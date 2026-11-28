---
title: 第 022 讲 · 工具错误：可恢复错误 vs 终止错误
description: 能设计一套让模型看得懂、又能被程序分类的错误回传格式
---

<StageHeader stage="L2 · 工具调用与 Function Calling" level="★★★" time="30 分钟" goal="能设计一套让模型看得懂、又能被程序分类的错误回传格式" prereq="021" />

# 第 022 讲 · 工具错误：可恢复错误 vs 终止错误

> 把 500 堆栈直接塞回给模型，通常只会换来一段胡言乱语。错误必须被翻译成「可采取的动作」。

## 把错误翻译成模型能采取的动作

工具不可能永远成功。参数写错、权限不足、接口超时、业务规则拒绝，这四种失败需要完全不同的处理方式；如果都把堆栈丢回给模型，它会开始瞎猜。这一讲把错误翻译成「模型看得懂、程序能分类」的结构。

参数错误回注 `{ code: 'INVALID_PARAM', field: 'order_id', message: '需要 4–12 位数字', retryable: true }`，模型下一轮能直接改对；权限错误回注 `FORBIDDEN` 且 retryable=false，禁止它改 `tenant_id` 再试；429 回注 `RESOURCE_EXHAUSTED`（retryable=true）并由应用做指数退避，重试次数要占执行预算；业务拒绝（余额不足）回注规则说明，让模型换方案而不是重试。

结构性错误（如 schema 不匹配）不回注模型，直接终止并告警——它与工具执行失败不同，后者仍要按[第 019 讲](/tools/tool-message)回注，否则消息链不配对。判断 retryable 的权力在应用，不在模型：让模型自己决定「要不要再试」，等于把预算控制交出去。

还有一条容易漏的：错误信息也要带 `tool_call_id`，与成功结果用同一种回注结构，否则 Trace 里会缺一段，[第 099 讲](/production/trace-regression)的失败归因就断链了。

错误分类可以画成一棵小决策树：先看是不是参数格式问题（是→retryable），再看是不是权限（是→禁止重试、记审计），再看是不是外部临时故障（是→退避且占预算），最后看是不是业务规则拒绝（否重试、换方案）。把树写成配置表，新增错误码时只加一行，不必改循环代码。

错误码命名也要稳定：一旦把 `INVALID_PARAM` 改成 `BAD_ARGS`，Runtime 的恢复策略表和评测集断言都要跟着改。把错误码集中定义成一个常量文件，并在 CI 里断言策略表覆盖了全部错误码，新增错误时漏配策略就会在构建阶段被发现，而不是等线上出现一个没人处理的分支。

## 把错误码写成一张可执行的分支表

最小可用分类：`INVALID_PARAM`（参数不对，retryable:true，改对再试）、`NOT_FOUND`（查无此对象，retryable:false，换查询条件或转人工）、`UNKNOWN_TOOL`（不在白名单，retryable:false，属安全事件要记审计）、`FORBIDDEN`（身份无权，retryable:false，绝不重试）、`TOO_LARGE`（结果超预算，retryable:false，需截断或改路径引用）。atlas/`tools.mjs` 的 `fail(code, message, retryable)` 就是这五类的载体。

Runtime 只做一次判定：`if (!result.ok && !result.error.retryable)` → stopped=`'FATAL_TOOL_ERROR'` 并升级人工；可恢复错误则照常回注，让下一轮模型自己改。这张表的价值在于**新增一种错误只改表、不改循环**：[第 031 讲](/mcp/build-mcp-server)的限流、[第 101 讲](/production/compliance)的权限矩阵都只是往表里加行。

**Runtime 的单一错误分支**

```js
if (!result.ok && !result.error.retryable) {
  stopped = 'FATAL_TOOL_ERROR'
  trace.guard(step, result.error.code)
}
messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) })
```

> 错误回注在终止判定之后仍会执行——历史完整性优先，见[第 019 讲](/tools/tool-message)。

## 错误信息该写给谁看

同一个错误对象服务三类消费者：code 给程序做分支，message 给模型决定下一步，Trace 里的 `error_code` 给人做归因。所以 message 要写成「text 必须是字符串（当前收到 number）」这种可操作的话，而不是「执行失败，请稍后重试」——后者既没告诉模型错在哪，也没给排查留线索。

但不要把内部细节泄给模型：数据库堆栈、内网地址、租户信息都不该进 message，它们属于审计日志。[第 100 讲](/production/redteam)的数据外泄红队里，就有一类样本专门诱导模型把工具错误里的敏感字段复述出来。做法是拆成两个字段：对外 message 精简可操作，对内 detail 写全并只落 Trace。

**错误分类与回传策略**

| 类别 | 例子 | 回传给模型 | 应用动作 |
| --- | --- | --- | --- |
| 参数错误 | `order_id` 格式不对 | 指明字段与期望格式 | 允许重试一次 |
| 权限错误 | 越权访问别的租户 | 说明无权限，禁止改写参数重试 | 记审计，转人工 |
| 临时错误 | 429 / 超时 | 说明稍后可重试 | 退避重试，占预算 |
| 业务拒绝 | 余额不足 | 说明业务规则 | 不重试，换方案 |
| 致命错误 | Schema 不匹配 | 不回传，直接终止 | 告警并落 Trace |

**结构化错误回注**

```ts
const err = {
  code: 'INVALID_PARAM',
  field: 'order_id',
  message: '需要 4–12 位数字',
  retryable: true
}
messages.push({
  role: 'tool',
  tool_call_id: call.id,
  content: JSON.stringify({ error: err })
})
if (!err.retryable) stop(reason(err))
```

> retryable 由应用判定，不让模型自己决定要不要再试。

<Quiz no="S-022" q="工具返回「无权限访问该租户」时，最不该做的是？" :options='["把错误结构化回注","记录审计日志","让模型换一个 tenant_id 再试","终止并转人工"]' answer="2" explain="这属于权限边界，允许模型改写身份参数重试等于把越权风险交给模型自由发挥。" />

**错误对象每个字段的用途**

| 字段 | 谁用 | 用在哪 |
| --- | --- | --- |
| code | Runtime | 查恢复策略表 |
| field / message | 模型 | 下一轮纠错 |
| retryable | 应用 | 决定是否退避重试、是否占预算 |
| `tool_call_id` | Trace | 把失败与调用意图配对 |

<Exercise title="动手：分类四种错误" task="为超时、参数格式错、无权限、业务规则拒绝各写一条结构化错误对象，标出 retryable 字段并说明应用动作。" hints="权限类不允许模型改参数重试|超时要占预算" solution="TIMEOUT(true,退避重试)/INVALID_PARAM(true,纠错一次)/FORBIDDEN(false,审计转人工)/BUSINESS_REJECT(false,换方案)。" explain="错误分类决定恢复路径，是 Runtime 与工具层之间的契约。" />
