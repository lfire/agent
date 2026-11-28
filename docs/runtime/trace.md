---
title: 第 042 讲 · 执行轨迹：状态、事件与可观测性
description: 能设计一份足以复现任意一次失败的执行轨迹
---

<StageHeader stage="L5 · Agent Runtime 与执行控制" level="★★★" time="35 分钟" goal="能设计一份足以复现任意一次失败的执行轨迹" prereq="041" />

# 第 042 讲 · 执行轨迹：状态、事件与可观测性

> 没有 Trace，Agent 的失败只能靠猜。有了 Trace，失败归因、成本分析与回归测试才有共同的数据底座。

<ArchBlueprint title="一条 Trace 的最小结构" :layers='[{"name":"任务层","note":"一次运行","protocol":"run_id / tenant / user","items":[{"label":"run_id","sub":"全局标识","detail":"串联所有步骤与成本","tone":"blue"},{"label":"输入快照","sub":"版本化","detail":"提示词版本、工具清单版本、模型快照","tone":"purple"}]},{"name":"步骤层","note":"每一步一个事件","protocol":"step_id / parent","items":[{"label":"model.call","sub":"请求/响应摘要","detail":"含 usage 与 finish_reason","tone":"green"},{"label":"tool.call","sub":"参数与结果","detail":"按 tool_call_id 配对，敏感字段脱敏","tone":"orange"}]},{"name":"状态层","note":"可回放","items":[{"label":"state.diff","sub":"状态变化","detail":"记录计划项、预算、完成判据的变化","tone":"gray"}]}]' caption="点击模块看它记录的字段" />

**事件而不是日志行**

```ts
trace.emit({
  run_id,
  step,
  type: 'tool.call',
  tool: call.name,
  args_redacted: redact(call.args),
  tool_call_id: call.id,
  status: result.ok ? 'ok' : 'error',
  duration_ms: Date.now() - t0,
  tokens: usage.total_tokens,
  state_diff: diff(before, after)
})
```

> 结构化事件才能被查询、聚合与回放；自由文本日志做不到。

## 一条能回放失败的 Trace 长什么样

任务层记录 `run_id`、tenant、user，以及输入快照：提示词版本、工具清单版本、模型快照、数据版本。没有这些，同样的代码跑两次结果不同时，你无法判断是改动还是环境漂移。

步骤层每一步一个事件：`model.call` 含请求摘要、usage、`finish_reason`；`tool.call` 含 `tool_call_id`、脱敏后的参数、结果状态、耗时；`guard.stop` 含终止原因；`state.diff` 记录计划项与预算的变化。

状态层保存检查点快照，支持按 (`thread_id`, `checkpoint_id`) 回放。一次「答案错了」的排查顺序是：从最终结果倒着找第一个与期望偏离的步骤 → 看该步的模型输入 → 看工具输出是否符合契约 → 看有没有被忽略的错误事件。自由文本日志做不到这种倒序查询，结构化事件才可以。

Trace 的存储取舍值得单独想：热数据放可查询的文档或时序存储，便于按 `run_id` 倒序排查；冷数据归档到对象存储满足合规留存。两类都要在写入前脱敏，审计日志与业务日志分库。还有一个细节——不要把完整请求体直接塞进日志服务，里面可能有密钥与个人信息；写摘要字段即可，完整请求另存受控位置。

事件命名要稳定：`model.call` / `tool.call` / `guard.stop` / `verify.ok` / `state.diff` 这些类型一旦改名，历史轨迹与新轨迹就无法一起聚合。把事件类型做成枚举并版本化，旧事件保留兼容映射。可观测平台的价值来自长期可比，而不是单次能看。

## 一条足以复现失败的 Trace 长什么样

最小事件集四类：`model.call`（step、tokens、`finish_reason`）、`tool.call`（step、tool、`tool_call_id`、status、`error_code`）、`guard.stop`（step、reason）、`verify.ok`（step、reason），再加 `run_id` 与 `session_id` 把一次任务串起来。`examples/starter/trace.mjs` 的 `model()`/tool()/guard() 三个方法、atlas/`runtime.mjs` 的 `emit()` 都是这个形状。缺 `error_code`，事后只能看到「失败」却不知道是哪类失败；缺 step，无法判断事件先后。

可复现的标准是：拿到 `run_id` 就能回答五个问题——当时跑了哪几步、每步调了什么工具、参数是什么（脱敏后）、哪一步失败及错误码、模型最后基于哪些观测收束。[第 099 讲](/production/trace-regression)的失败归因、[第 103 讲](/production/reliability)的 SLO 告警，全部建立在这五问可答之上。

**一条真实失败轨迹**

```text
run_id=r-2026-11-28-07  identity=viewer
#0 model.call   tokens=756
#0 tool.call    refund      status=error  error_code=FORBIDDEN
#1 model.call   tokens=1104
#1 tool.call    query_order status=ok
#1 verify.ok    reason=answer
#1 guard.stop   reason=none
```

> 看到 `FORBIDDEN` 就该查权限矩阵，而不是改提示词；字段齐全才能做这种一步归因。

## 脱敏与可追溯要同时满足

starter/`trace.mjs` 的 `redact(args)` 遍历参数键，命中 /key|token|secret|password/i 就把值换成 '***'，其余保留。这个取舍很重要：全部打码会让排障失去线索（不知道传了哪个订单号），完全不打码会把密钥写进日志。按字段名脱敏，是最小可用平衡。

还有一处容易漏：审计日志需要保留**原始长度与哈希**而不只是明文或星号，否则「这次传的和上次是不是同一份参数」无法判断。生产里再加访问控制和留存期限（[第 101 讲](/production/compliance)），日志本身也要按租户隔离——能读 Trace 的人往往能看到比答案更多的信息。

<Quiz no="S-042" q="线上一次 Agent 答错了，最有助于定位是哪一步坏了的记录是？" :options='["最终答案文本与人工评分","带配对 id 与状态变更的步骤事件","服务器 CPU 与内存监控曲线","用户满意度评分与留存"]' answer="1" explain="要能重放「模型看到什么 → 决定做什么 → 实际发生了什么」这条链。" />

**事件字段与它支撑的排查动作**

| 字段 | 支撑什么 | 缺了会怎样 |
| --- | --- | --- |
| `run_id` | 串联所有步骤与成本 | 无法跨服务关联 |
| step / parent | 倒序定位 | 只能从头读日志 |
| `tool_call_id` | 配对意图与结果 | 并发调用串位 |
| `args_redacted` | 审计与复现 | 脱敏前泄露密钥 |
| `state.diff` | 解释状态为何变化 | 重规划过程不可回放 |

<StepBox title="从最终答案倒着找第一个偏离步骤" :steps='[{"title":"从最终答案倒着找第一个偏离步骤","body":"看该步模型输入快照","tip":"不要从头读日志"},{"title":"看工具输出是否符合契约","body":"有没有被忽略的错误事件","tip":"结构化事件才能倒序查询"},{"title":"把根因打标签并统计","body":"召回错 / schema 错 / 权限错 / 预算紧","tip":"看哪类问题在变多"}]' />

<Callout type="tip" title="Trace 的存储取舍" text="热数据放可查询的时序/文档存储便于排障，冷数据归档到对象存储满足合规留存。无论哪种，敏感字段在写入前脱敏，且审计日志与业务日志分库。" />
