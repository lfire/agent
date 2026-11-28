---
title: 第 068 讲 · 人工审批：中断、__interrupt__ 与恢复
description: 能实现可等待、可驳回、可恢复的人工节点，并把它接进前端
---

<StageHeader stage="L8 · 工作流、HITL 与持久化" level="★★★★" time="40 分钟" goal="能实现可等待、可驳回、可恢复的人工节点，并把它接进前端" prereq="067" />

# 第 068 讲 · 人工审批：中断、__interrupt__ 与恢复

> Human-in-the-Loop 不是「在提示词里问一句要不要继续」，而是让图真正停下来，把决定权交给外部系统。

## 中断载荷里应该带什么

中断恢复最容易漏的是审批意见：只记录 approved=true 不够，还要带上审批人、时间与修改意见，并写回领域状态，否则局部重做时不知道该按哪一版要求改。

`interruptBefore`: `['approve']` 让图在审批节点前停下，返回 `__interrupt__` 与待审内容。待审载荷至少要有：产物引用、当前版本、申请原因、可选项（批准 / 驳回 / 修改意见）、以及超时后的终态。

审批通过后用同一个 `thread_id` 与 `Command({ resume: { approved, comment } })` 恢复，而不是新开一次运行。审批结果要写回领域状态，带上审批人、时间与修改意见——只记 approved=true 不够，局部重做时不知道该按哪一版要求改。

还要设计超时分支：三天没人审批，任务不能永远挂在 working，应有明确终态（expired）与提醒记录。前端展示待审内容时，读的是领域状态与产物 URI，不是模型聊天记录。

审批 UI 要展示「审批后会发生什么」：列出待执行的节点与不可逆动作，让审批人知道自己在批准什么。只显示一个「通过」按钮，等于把责任推给一个不知情的人。把节点清单从领域状态生成，避免前端硬编码。

## 一次中断与恢复的完整交互

调用 createWorkflow('r-7').run(0, false)：走到 approve 节点时，把 interrupted={ node:`'approve'`, payload:`{ outline:'待审大纲 v1' }` } 存下，快照记 cursor=2，返回 `{ status:'interrupted', interrupt }`。前端据此渲染待办卡片并展示大纲。几小时后用户点通过，调用 `resume({ approved:true, comment:'可以' })`，返回 `{ thread_id:'r-7', approved, comment, from:2 }`，执行器再用 `run(2, true)` 续做。

「可驳回」同样重要：`resume({ approved:false })` 后不能只是从 approve 往下走，而要按驳回理由回到 outline 重做（[第 069 讲](/workflow/redo-version)的局部重做）。「可恢复」还要求中断本身可查询：只存在进程内存里的 interrupted 指针，服务一重启待办就消失了——生产里必须持久化，并带过期时间与负责人。

**中断、恢复、驳回三条路径**

```js
const wf = createWorkflow('r-7')
const r1 = await wf.run(0, false) // -> interrupted at approve, cursor=2
const r2 = wf.resume({ approved: true, comment: '通过' }) // { from: 2 }
await wf.run(r2.from, true) // 从 generate 继续，不重做 outline
// 驳回：wf.resume({ approved: false }) + wf.redo('outline', '补充成本页')
```

> `resume()` 在没有中断时会抛 `NOTHING_TO_RESUME`——重复点击不会静默产生第二次提交。

## 把人工节点接进前端的四项数据

前端需要：待办是什么（`interrupt.payload`）、当前进度（done / cursor）、可执行动作列表（通过 / 驳回 / 带意见重做）、以及超时策略（多久无人处理自动升级）。少第一项，审批人只能盲点；少第三项，驳回只能靠备注文字表达，系统不知道该回哪个节点。

事件侧用 `STATE_DELTA` 把 working → input-required 与 input-required → working 两次迁移都推给前端，并带 `run_id` 与 step；断线时 `replay(from)` 补齐。[第 088 讲](/multi/ag-ui-trust)的 AG-UI 事件流、[第 071 讲](/workflow/long-task)的通知，都是这套数据的传输层。

<AgentLoop title="带人工节点的执行轨迹" :steps='[{"kind":"action","label":"生成大纲","detail":"产物写入 Workspace，等待审核"},{"kind":"human","label":"interruptBefore: approve","detail":"图暂停，返回 __interrupt__ 与待审内容"},{"kind":"observation","label":"主管批准并附修改意见","detail":"外部系统以 thread_id 恢复执行"},{"kind":"replan","label":"只重做受影响的两个章节","detail":"已完成页面保留"},{"kind":"final","label":"导出文件","detail":"流程结束，状态归档"}]' :budget="8" />

**中断与恢复**

```ts
const app = graph.compile({ checkpointer, interruptBefore: ['approve'] })
const first = await app.invoke({ ...input }, { configurable: { thread_id } })
if (first.__interrupt__) return renderApprovalUI(first.__interrupt__.value)

// 审批通过后，用同一个 thread_id 继续，而不是新开一次运行
const resumed = await app.invoke(new Command({ resume: { approved: true, comment } }), {
  configurable: { thread_id }
})
```

> 审批结果必须写回领域状态，并留下谁在何时批准了什么。

<FillBlank tpl="恢复执行必须带上同一个 ___；中断返回的待审内容通常放在 ___ 字段里。" answers="thread_id|__interrupt__" hint="一个是隔离键，一个是中断载荷" explain="两者配合才能让「等待」成为状态而不是轮询。" />

<StepBox title="在 approve 前设 interrupt" :steps='[{"title":"在 approve 前设 interruptBefore","body":"返回 __interrupt__ 与待审载荷","tip":"载荷含版本与可选项"},{"title":"等审批结果并写回领域状态","body":"带审批人、时间、意见","tip":"只记 approved 不够"},{"title":"用同一 thread_id 恢复","body":"设超时 expired 终态","tip":"不要新开一次运行"}]' />

**审批节点的四种结局**

| 结局 | 状态变更 | 后续动作 |
| --- | --- | --- |
| 批准 | `awaiting_approval` → generating | 按意见局部重做或继续 |
| 驳回 | → draft | 只重跑受影响节点 |
| 超时 | → expired | 发提醒并归档 |
| 撤销授权 | → canceled | 释放资源并留审计 |

<CheckList id="check-068" title="人工节点验收" items="中断时返回待审内容而非空响应|恢复带同一 thread_id|审批人/时间/意见写入领域状态|驳回后只重做受影响节点|超时未审批有明确终态与提醒" />
