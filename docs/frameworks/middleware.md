---
title: 第 062 讲 · Middleware：日志、限额、重试、围栏的插入点
description: 能在模型调用前后插入横切逻辑，且不破坏流式与状态
---

<StageHeader stage="L7 · 框架与源码" level="★★★★" time="40 分钟" goal="能在模型调用前后插入横切逻辑，且不破坏流式与状态" prereq="061" />

# 第 062 讲 · Middleware：日志、限额、重试、围栏的插入点

> 预算、审计、脱敏、重试这些横切关注点，不该散落在每个工具里。中间件是它们最合适的家。

## 中间件顺序本身就是策略

中间件的顺序本身就是策略：先预算还是先日志，先脱敏还是先写 Trace，结果完全不同。把顺序写进配置并随 `run_id` 记录，线上排查时才能复现当时经过了哪些拦截点。

先预算后日志，还是先脱敏后写 Trace，结果完全不同：前者能在超限时避免产生一条无用的日志事件，后者能保证敏感字段永远不以明文进入存储。

典型插入点：`beforeModel` 做步数与 Token 预算；before tool 做工具白名单与参数校验；around model 做重试与退避（必须保持同一幂等键）；after model 做结果校验，失败时回注结构化错误；before + after tool 共同构成安全围栏，参数与输出双向检查。

中间件抛出的错误要能被 Runtime 分类，而不是变成一串看不懂的堆栈。横切逻辑集中到这里之后，新增工具时不会漏掉审计，策略变更也只需改一处配置。

中间件还要支持短路：预算超限时直接返回结构化错误，不再调用模型，也不要触发后续日志写入。给每条短路写一条断言，确认没有产生额外的 `model.call` 事件。短路行为正确，预算才真的省钱，而不只是报错。

## Middleware（中间件）的四个插入点

常见四类钩子：`before_model`（改 messages、注入记忆、检查预算）、`after_model`（记录 token、检查是否越权工具）、`wrap_tool_call`（参数校验、幂等键、限流、审计）、`after_agent`（收束校验、成本账单）。把顺序写进配置并随 `run_id` 记录，线上排查时才能复现当时经过了哪些拦截点。

和[第 031 讲](/mcp/build-mcp-server)的 Server 四道拦截是同一套思路，只是位置从网络边界移到模型调用边界。一个具体组合：`before_model` 检查 tenant 与预算 → `wrap_tool_call` 做白名单与幂等 → `after_model` 累加 token → `after_agent` 跑 verify 并写成本账单。四个钩子各管一层，互不重叠。

**围栏 + 计量的中间件骨架**

```js
const guard = {
  before_model(s) {
    if (s.tokens > BUDGET) throw new GuardError('TOKEN_LIMIT')
    return { ...s, messages: injectConstraints(s.messages) }
  },
  wrap_tool_call(call, next, ctx) {
    if (!ALLOWED.has(call.name)) return fail('FORBIDDEN')
    return next({ ...call, idempotencyKey: `${ctx.runId}:${call.name}` })
  },
  after_agent(s) {
    trace.emit({ type: 'bill', ...costBill(s.steps) })
    return verify(s)
  }
}
```

> [第 080 讲](/deep/middleware-guard)会把这个骨架写成完整可运行版，并用 Scorecard 展示各维度分数。

## 别在中间件里破坏流式与状态

两条禁忌：一是 `before_model` 里同步做耗时 I/O（鉴权 RPC、长检索），会让首 token 延迟明显变长，流式体验崩掉；二是 `wrap_tool_call` 里改写返回结构却没同步改下游解析器，工具结果形状变了，最不显眼的地方会出错。

验证方式：打开流式跑一遍，断言事件顺序与总数不变；跑固定评测集，断言六个维度分数不因加了中间件而漂移。中间件是横切逻辑，理论上不该改变业务结果——任何分数变化都说明它越界了。

## 把四个钩子的执行顺序打出来

给一个中间件加四行日志后跑一次固定任务，控制台应当依次出现 `before_model`(step=0)、`wrap_tool_call`(`query_order`)、`after_model`(tokens=756)、`before_model`(step=1)、`after_agent`(bill)。顺序错乱通常意味着钩子被注册到了不同作用域，或者 `wrap_tool_call` 里的异步没有 await 就返回了。

再加一条数值断言：`after_model` 累计的 tokens 之和必须等于 `after_agent` 账单里的 `modelTokens`。两者对不上，说明有模型调用没经过埋点——最常见的是失败重试那一次绕过了钩子。[第 080 讲](/deep/middleware-guard)的可归因成本报告，前提正是这条等式成立。

**计量一致性断言**

```js
const observed = trace.events
  .filter(e => e.type === 'model.call')
  .reduce((n, e) => n + e.tokens, 0)
const bill = costBill(steps)
console.assert(
  observed === bill.modelTokens,
  `埋点漏记 ${bill.modelTokens - observed} tokens`
)
```

> 失败分支也要 emit `model.call`，否则重试调用会成为账单黑洞。

**典型中间件与插入位置**

| 关注点 | 插入点 | 注意 |
| --- | --- | --- |
| Trace / 日志 | before + after model | 脱敏，不阻塞流式 |
| 步数与 Token 预算 | before model | 超限抛可识别错误 |
| 工具白名单 | before tool | 按租户动态过滤 |
| 结果校验 | after model | 失败时回注结构化错误 |
| 重试与退避 | around model | 保持同一幂等键 |
| 安全围栏 | before tool + after model | 参数与输出双向检查 |

**一个预算中间件**

```ts
const budgetGuard = createMiddleware({
  name: 'budget-guard',
  beforeModel: async (state, ctx) => {
    if (state.stepCount >= ctx.config.MAX_STEPS) throw new BudgetError('STEP_LIMIT')
    if (state.totalTokens > ctx.config.MAX_TOKENS) throw new BudgetError('TOKEN_LIMIT')
    return state
  },
  wrapToolCall: async (call, next, ctx) => {
    const t0 = Date.now()
    const res = await next(call)
    ctx.trace.tool({ name: call.name, ms: Date.now() - t0, ok: res.ok })
    return res
  }
})
```

> 中间件抛出的错误要能被 Runtime 分类，而不是变成一串看不懂的堆栈。

<Quiz no="S-062" q="把「每步写操作都要审计」写在工具函数里，主要问题是？" :options='["代码太短","新增工具时容易漏，且策略无法统一变更","性能更好","无法拿到底层参数"]' answer="1" explain="横切逻辑应集中到中间件，否则策略漂移只是时间问题。" />

**六种横切关注点与插入点**

| 关注点 | 插入点 | 关键约束 |
| --- | --- | --- |
| Trace / 日志 | before + after model | 脱敏，不阻塞流式 |
| 步数与 Token 预算 | before model | 超限抛可识别错误 |
| 工具白名单 | before tool | 按租户动态过滤 |
| 结果校验 | after model | 失败回注结构化错误 |
| 重试与退避 | around model | 保持同一幂等键 |
| 安全围栏 | before tool + after model | 参数与输出双向检查 |

<CheckList id="check-062" title="中间件上线自检" items="错误类型可被 Runtime 分类|不破坏流式输出|脱敏在写入 Trace 之前|预算超限有明确错误码|中间件顺序写进配置并进 Trace" />
