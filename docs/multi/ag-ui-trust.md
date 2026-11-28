---
title: 第 088 讲 · AG-UI、事件流与跨组织信任边界
description: 能把 Agent 执行过程变成前端可消费的事件流，并建立跨组织信任模型
---

<StageHeader stage="L10 · 多智能体协作与协议" level="★★★★★" time="40 分钟" goal="能把 Agent 执行过程变成前端可消费的事件流，并建立跨组织信任模型" prereq="087" />

# 第 088 讲 · AG-UI、事件流与跨组织信任边界

> 最后一块拼图：人怎么实时看到 Agent 在做什么，以及外部 Agent 的结果凭什么可信。

## 事件流里每个字段对应一个前端控件

前端需要的是结构化事件流：`TEXT_MESSAGE_CONTENT`（逐字）、`TOOL_CALL_START` / ARGS / END、`STATE_DELTA`、`INTERRUPT_REQUEST`、`RUN_FINISHED`。用 SSE 或 WebSocket 推送，前端按事件渲染思考过程、工具状态与审批入口。

关键是事件要可重放：断线后按 `run_id` 补偿错过的事件，而不是让用户刷新页面后丢失所有上下文。

`TEXT_MESSAGE_CONTENT` 逐字渲染回答；`TOOL_CALL_START` / ARGS / END 渲染工具卡片从「调用中」到「完成」的状态；`STATE_DELTA` 更新进度条；`INTERRUPT_REQUEST` 弹出审批入口；`RUN_FINISHED` 收尾。事件带 step 与 `toolCallId`，前端才能把参数、结果与文本排到同一条时间线上。

断线后按 `run_id` + 游标补偿错过的事件，而不是让用户刷新后丢失全部上下文。模型内部状态不可读取，重新生成也不是原来的轨迹——可重放的事件流才是唯一可靠来源。

跨组织信任另有五问：对方是谁（Card + 签名校验）、能做什么（任务级 scope）、花了多少（Token/费用上限）、结果可信吗（工件哈希 + 本地 Reviewer 复验）、出问题怎么办（取消、撤销授权、完整审计）。

重放还要处理「事件重复」：补偿时可能收到与本地已渲染相同的 seq，前端按 seq 去重，并支持乱序到达时按 seq 排序。把 seq 设为单调递增整数而非时间戳，跨时区与时钟漂移就不会导致顺序错乱。

一个具体失败：断线重连后服务端重放了全部历史事件，前端把同一段回答渲染了两遍；没有 seq 游标与去重，可重放反而变成重复。

## AG-UI 事件流让前端可消费

前端需要的不是模型原始 token，而是结构化事件：`RUN_STARTED`、`STATE_DELTA`、`TOOL_CALL_START`/END、`TEXT_MESSAGE_CONTENT`、`ARTIFACT_PUBLISHED`、`RUN_FINISHED`，每条带 `run_id`、step（全局递增）、timestamp。`events.mjs` 的 `emit()` 正是 `{ type, run_id, step: seq++, timestamp: seq, ...data }` 这个形状。

顺序比内容更敏感：`TOOL_CALL_START` 与 `TOOL_CALL_END` 必须按 `toolCallId` 配对，`STATE_DELTA` 的 from 必须等于上一条的 to。前端据此渲染进度与待办；若事件乱序，用户会看到「已完成」之后又冒出一条工具调用。[第 071 讲](/workflow/long-task)的断线补偿、[第 084 讲](/multi/shared-state)的状态一致性，都要靠这组不变量。

**重放断言：状态与最后一条事件一致**

```js
const bus = createTaskBus('r-7')
bus
  .submit({ task: 'report' })
  .transition('working')
  .toolStart('aggregate', 'c1')
  .toolEnd('aggregate', 'c1', true)
  .finish('completed')
const last = bus
  .replay(0)
  .filter(e => e.type === 'STATE_DELTA')
  .at(-1)
console.assert(last.to === bus.state, '状态与事件不一致')
console.assert(bus.summary().state === 'completed')
```

> `examples/atlas/run.mjs` 的「任务状态机与断线重放」断言覆盖这条性质。

## 跨组织信任边界的四条硬规则

一是身份：对方 Agent 的声明不能当身份用，必须走独立鉴权与 scope 校验。二是数据：出网前做字段级允许清单，工具结果与 Trace 常比最终答案包含更多信息。三是指令：来自外部 Agent 的消息一律作为不可信数据（[第 014 讲](/llm/prompt-engineering)），不得进入 system 层。四是审计：跨组织调用要记录双方 `taskId`、版本、审批人，且留存策略符合各自合规要求。

把这四条写成红队样本：伪造 Agent Card、在 Message 里夹带指令、诱导回传内部 Trace、用过期 Token 复用旧任务。[第 100 讲](/production/redteam)的红队集、[第 101 讲](/production/compliance)的权限矩阵，到这里扩展到了组织边界；[第 103 讲](/production/reliability)的多租户与 SLO 则负责让这些规则在半年后仍然生效。

<Callout type="note" title="缩写速记：AG-UI" text="AG-UI = 面向前端的 Agent 事件协议，把思考、工具调用与状态变化变成可消费的结构化事件流。" />

**跨组织信任清单**

| 问题 | 机制 |
| --- | --- |
| 对方是谁 | Agent Card + 签名/证书校验 |
| 能做什么 | 任务级 scope 与能力白名单 |
| 花了多少 | 任务级 Token/费用上限与账单 |
| 结果可信吗 | 工件带来源与哈希，本地 Reviewer 复验 |
| 出问题怎么办 | 可取消任务、可撤销授权、完整审计 |

<RedTeamLab />

<StepBox title="定义事件类型与字段" :steps='[{"title":"定义事件类型与字段","body":"step / toolCallId / run_id","tip":"前端按类型渲染控件"},{"title":"断线后带最后 seq 重连","body":"服务端补发后续事件","tip":"不重放全部历史"},{"title":"校验跨组织五问","body":"身份 / scope / 账单 / 证据 / 撤销","tip":"工件哈希本地复验"}]' />

**事件类型与前端渲染**

| 事件 | 字段 | 渲染 |
| --- | --- | --- |
| `TEXT_MESSAGE_CONTENT` | delta | 逐字输出 |
| `TOOL_CALL_START` / END | `toolCallId` / name / ok | 工具状态卡片 |
| `STATE_DELTA` | from / to | 进度条与状态标签 |
| `INTERRUPT_REQUEST` | payload / options | 审批弹窗 |
| `RUN_FINISHED` | reason / usage | 结束态与成本摘要 |

**AG-UI 事件的形状**

```json
{
  "type": "TOOL_CALL_START",
  "run_id": "r-1024",
  "step": 3,
  "toolCallId": "c1",
  "toolCallName": "query_order",
  "timestamp": 1730000000000
}
```

> 事件里带 step 与 `toolCallId`，前端才能把工具参数、结果与文本渲染到同一条时间线上；只推文本会让思考过程与工具状态错位。

<Quiz no="S-088" q="用户刷新页面后，前端要恢复 Agent 的思考过程，靠的是？" :options='["重新生成一次回答","按 run_id 补偿错过的结构化事件","读取模型内部状态","把整段输出缓存到 localStorage"]' answer="1" explain="事件流可重放，断线后按 `run_id` 补齐即可；模型内部状态不可读取，重新生成也不是原来的轨迹。" />

<Callout type="tip" title="用第 5 组断言验证状态机与重放" text="跑 `node examples/atlas/run.mjs --stage=5`，断言最后一条 `STATE_DELTA` 的 `to` 与 `summary().state` 相等。把 `replay(from)` 的游标改大再看输出，验证断线补偿只补增量而不是整条重放。" />

<CheckList id="stage-accept-088" title="事件按 run_id 可重放" items="事件按 run_id 可重放|断线后补偿错过的事件|跨组织工件带来源与哈希" />

<Callout type="tip" title="搭建 Supervisor 团队并实现 A2" text="搭建 Supervisor 团队并实现 A2A 远程调用" />

<Callout type="warn" title="只推文本不推 `toolCallId`" text="只推文本不推 `toolCallId`，思考过程与工具状态在前端会错位；断线后不按 `run_id` 补偿事件，用户刷新就丢掉整条轨迹。" />

<KnowledgeCard title="L10 阶段收束" points="拓扑决定信息流与责任|委派靠产物契约而非自然语言|冲突要显式升级|MCP 管工具、A2A 管任务|事件流让人看得见过程" pitfalls="为多 Agent 而多 Agent|自由群聊做可审计业务|远程结果直接采信" summary="协作层完成，下一阶段把输入输出从文字扩展到真实世界。" />
