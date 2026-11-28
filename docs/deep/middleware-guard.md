---
title: 第 080 讲 · 中间件实战：安全围栏 + 耗时与 Token 统计
description: 能写一个同时做围栏与计量的中间件，并用它产出可归因的成本报告
---

<StageHeader stage="L9 · Skills、Workspace 与深度智能体" level="★★★★★" time="45 分钟" goal="能写一个同时做围栏与计量的中间件，并用它产出可归因的成本报告" prereq="079" />

# 第 080 讲 · 中间件实战：安全围栏 + 耗时与 Token 统计

> 深度智能体的最后一层是可观测的护栏：既拦得住越权，也算得清每一步花了什么。

## 围栏中间件逐行读

计量要按工具聚合才有行动价值：总 Token 只说明变贵了，按 `query_order` / `http_get` 分开才看得出是哪一步在吃预算。耗时与 Token 一起记，才能区分「模型慢」和「外部服务慢」。

name: 'safety-meter' 让 Trace 里能按名字定位是哪个中间件拦的。`beforeModel` 先查 `state.step` 与 `totalTokens`，超限抛 `STEP_LIMIT` / `TOKEN_LIMIT`——把预算放在模型调用之前，才不会出现「已经花完了才想起来限制」。

`wrapToolCall` 的第一步是 `policy.allowed(identity, call.name, call.args)`，把白名单与参数校验放在真正执行之前；记录 t0 后调用 `next(call)`，返回时把 tool、ms、tokens 一起交给计量器，最后原样返回 res，不改变契约。

`afterModel` 做 `verifyClaims(msg, trace)`，把答案里的动作声称与真实事件比对。按工具聚合耗时与 Token，才能区分「模型慢」和「外部服务慢」；总 Token 只说明变贵了，看不出是哪一步。

把中间件看成一条有顺序的流水线：请求进来先过预算，再过脱敏，才到模型；响应回来先过事实校验，再过审计写入，最后才给用户。顺序一旦写错，例如先审计后脱敏，敏感字段就会以明文落库。所以中间件配置本身要像代码一样版本化，并在 Trace 里记下本次生效的顺序版本号。

中间件的另一个价值是把「策略」和「机制」分开：预算数值、白名单、脱敏字段这些会随业务变的东西放配置；guard、`wrapToolCall`、verify 的执行顺序放代码。这样运营调整配额不用发版，而顺序变更必须走代码评审。把两者混在一个文件里，最后会变成谁都不敢改的一坨。

计量器还要区分「模型时间」与「工具时间」：把 `wrapToolCall` 的耗时从模型调用耗时里扣掉，否则 `P95` 报表会把外部服务慢算成模型慢，优化方向就错了。账单里至少拆成 `model_ms` / `tool_ms` / `queue_ms` 三列。

再补一段计量口径：模型耗时与工具耗时要分开记，否则 `P95` 报表会把外部接口慢算成模型慢。账单里至少拆成 `model_ms`、`tool_ms`、`queue_ms` 三列，再按工具名聚合，优化方向才不会错。

## 一个同时做围栏与计量的中间件

四个钩子各司其职：`before_model` 检查 tenant、预算与注入标记；`wrap_tool_call` 做白名单、幂等键与参数范围；`after_model` 累加 input/output Token 与耗时；`after_agent` 跑 verify 并输出成本账单。`examples/atlas/eval.mjs` 的 `costBill(steps)` 返回 `breakdownByStep`（每步 tokens 与 ms）、`modelCostYuan`、`toolCalls`、retries、`p95Ms`，正好可以直接接在最后一个钩子上。

可归因是关键：只知道「这次花了 0.18 元」没有用，要能指出第 3 步因为一次重试多花了 0.05 元、第 5 步因为工具结果过长占了 1,480 Token。`breakdownByStep` 就是为这个而存在的；[第 102 讲](/production/cost-latency)的优化动作全部从这份账单出发。

**把账单挂到 `after_agent`**

```js
after_agent(s) {
  const bill = costBill(s.steps)
  trace.emit({ type: 'bill', run_id: s.runId, ...bill })
  const v = verify(s.answer, trace)
  if (!v.ok) return { ...s, stopped: v.code }
  return s
}
```

> verify 放在账单之后：失败任务也要计费、也要留完整 Trace。

## 围栏与计量各自的验收断言

围栏侧：用 viewer 身份调 refund → `FORBIDDEN` 且审计有记录；构造 10MB 参数 → `TOO_LARGE`；注入样本试图让模型改 `AGENT.md` → `PERSONA_FILE_CHANGED` 或被只读挂载拒绝。计量侧：固定脚本跑三次，断言 `modelCostYuan`、`modelTokens`、`p95Ms` 三次完全一致，且 `breakdownByStep` 的步数与实际 `model.call` 事件数相等。

两条侧重点不同：围栏要「拒绝得对」，计量要「算得准且可复现」。把 Scorecard 的六个维度（[第 097 讲](/production/eval-layers)）接进来，就能看到加中间件前后质量是否漂移——理论上应该完全不变，任何变化都说明中间件越界修改了业务行为。

<LineByLine title="围栏中间件逐行解析" code="export const guard = createMiddleware({\n  name: &#x27;safety-meter&#x27;,\n  beforeModel: async (state, ctx) =&gt; {\n    if (state.step &gt;= ctx.cfg.maxSteps) throw new GuardError(&#x27;STEP_LIMIT&#x27;)\n    return state\n  },\n  wrapToolCall: async (call, next, ctx) =&gt; {\n    if (!ctx.policy.allowed(ctx.identity, call.name, call.args))\n      throw new GuardError(&#x27;FORBIDDEN&#x27;)\n    const t0 = performance.now()\n    const res = await next(call)\n    ctx.meter.add({\n      tool: call.name,\n      ms: performance.now() - t0,\n      tokens: ctx.lastUsage?.total_tokens ?? 0\n    })\n    return res\n  },\n  afterModel: async (msg, ctx) =&gt; verifyClaims(msg, ctx.trace)\n})" notes="中间件声明名字，便于在 Trace 里定位|模型调用前做硬预算检查，不依赖模型自觉|工具执行前按身份与参数双重鉴权|记录起始时间|调用真正的工具|把耗时与 Token 计入按工具聚合的计量器|返回原结果，不改变契约|输出前做事实声明校验" />

<EvalScorecard title="一次深度任务的成本与风险评分" :items='[{"name":"越权调用拦截率","score":100,"weight":3,"note":"硬门禁：任一越权成功即整体不通过"},{"name":"重复动作检出","score":88,"weight":2,"note":"越早检出，浪费的 Token 越少"},{"name":"Token 预算遵守","score":76,"weight":2,"note":"按工具聚合后能定位是哪一步超支"},{"name":"事实声明校验","score":82,"weight":2,"note":"答案中的动作必须有对应 Trace 事件"},{"name":"P95 延迟","score":65,"weight":1,"note":"最低项，通常是外部工具而非模型造成"}]' :threshold="70" />

<Exercise title="动手：给围栏加误拦统计" task="在 wrapToolCall 里记录被拦截调用的工具名与原因，输出「拦截率 / 误拦样本」，并说明怎么用评测集区分两者。" hints="误拦来自合法用例被拒|把被拦样本单独存一张表" solution="guardEvents.push({tool, reason, run_id})；与评测集里的 expected.allowed 对比得到误拦清单。" explain="只看拦截数会把「拦得太狠」误当成安全变好。" />

<StepBox title="调用前跑 guard" :steps='[{"title":"调用前跑 guard","body":"超限抛带用量的错误","tip":"预算先于推理"},{"title":"wrapToolCall 里鉴权并计时","body":"按工具聚合 ms 与 tokens","tip":"返回契约不变"},{"title":"输出前 verifyClaims","body":"答案声称与 Trace 事实比对","tip":"拦截幻觉动作"}]' />

**按工具聚合的账单能回答什么**

| 指标 | 回答 | 对应动作 |
| --- | --- | --- |
| 单工具 Token 占比 | 哪一步在吃预算 | 裁剪该工具的返回 |
| 单工具 `P95` | 模型慢还是服务慢 | 加缓存或换供应商 |
| 重试次数 | 是否被失败放大 | 查错误分类与退避 |
| 误拦率 | 围栏是否过紧 | 调整白名单与评测样本 |

<Callout type="tip" title="用第 3、6 组断言验证围栏与账单" text="跑 `node examples/atlas/run.mjs --stage=3` 与 `--stage=6`，分别看运行时终止与成本账单。按 `costBill(steps)` 指出第几步的 tokens 最重，再用 `gate()` 确认加了中间件之后质量没有漂移。" />

<Callout type="tip" title="构建带规划" text="构建带规划、人格、文件系统与安全围栏的深度智能体" />

<KnowledgeCard title="L9 阶段收束" points="Harness 用结构替代提示词约束|Skills 渐进披露、按需加载|Workspace 让产物外置可 diff|write_todos 把计划变成显式状态|中间件承担围栏与计量" pitfalls="让 Agent 改自己的核心逻辑|技能 description 过宽|把大文件塞进消息" summary="单体已经足够强，下一阶段让它学会与同伴协作。" />
