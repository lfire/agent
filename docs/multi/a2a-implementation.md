---
title: 第 087 讲 · A2A Server / Client 与远程执行
description: 能实现一对 A2A 端点，并正确处理鉴权、状态与失败
---

<StageHeader stage="L10 · 多智能体协作与协议" level="★★★★★" time="45 分钟" goal="能实现一对 A2A 端点，并正确处理鉴权、状态与失败" prereq="086" />

# 第 087 讲 · A2A Server / Client 与远程执行

> 把上一讲的状态机落到代码：服务端执行自己的 Runtime，客户端订阅状态并收集工件。

## 服务端该暴露什么、不该暴露什么

服务端不要把内部 messages 或 Trace 原样回传：那既泄露提示词，也把调用方绑死在你的实现上。只暴露任务状态、工件 URI 与结构化错误，内部变更才不会破坏契约。

needs-input 状态的具体载荷：`{ task_id: 't-9', state: 'input-required', issues: [{ clause: 'output.citations', message: '缺少第 3 条引用', severity: 'major' }], resume_hint: '补充 chunk_id 后重新提交' }`。客户端拿到后不该重新发一个任务，而是渲染补材料入口。

断线补偿也一样：客户端记下最后收到的事件 seq=7，重连时带 `{ task_id, from_seq: 7 }`，服务端补发 8–12 号事件。这样 working 期间用户切了网络也不会丢中间工件。Server 侧每次状态转换都记时间戳与触发者，跨组织争议才有裁决依据。

工件还要带哈希与生成时间：Client 本地复验时用哈希确认没被篡改，用时间判断是否过期。只给一个 URI 而不给元信息，跨组织信任链条就断在最后一步。把元信息作为工件的必填字段。

## 一对 A2A 端点的最小交互

Client 先取 Agent Card 确认能力与鉴权方式，再发 tasks/send 带 message 与 `taskId`；Server 立即回 submitted，随后异步推进并推送 `STATE_DELTA`；若需要补充材料，把状态置为 input-required 并在 Message 里说明缺什么；完成后产出 Artifact 并置 completed。Client 侧始终以 `taskId` 轮询或订阅事件，不假设一次请求就能拿到结果。

鉴权与失败是两个重点：Bearer Token 要按 Agent Card 声明的 scope 收窄，服务端每次请求都复验（[第 030 讲](/mcp/authorization)同款）；超时不能盲目重发 tasks/send，要用同一个 `taskId` 先查状态——否则对方可能已经开工，重复提交会生成两份任务、两份账单。

**重连后按 `taskId` 查状态，而不是重发任务**

```js
const prev = await client.getTask(taskId)
if (prev.status === 'completed') return prev.artifacts
if (prev.status === 'working') return await client.subscribe(taskId, { from: cursor })
if (prev.status === 'input-required') return await forwardToUser(prev.message)
return await client.sendTask(taskId, message)
```

> 与[第 029 讲](/mcp/transports)的 MCP 断线处理同构：先查状态，再决定是否重发写请求。

## 远程执行失败时保留哪些证据

四元组：`taskId`、`sessionId`、event step 游标、以及每个 Artifact 的版本。缺 `taskId`，无法向对方追责或查询；缺游标，断线后无法 `replay(from)`；缺版本，对方重做一版后本地还在展示旧的。`examples/atlas/events.mjs` 的 `replay(from)` 与 `summary()` 就是为这三项服务的。

跨组织时还要约定「失败的语义」：failed 是终态且不可自动重启，canceled 是调用方主动取消，input-required 是等待而非失败。把三者混成一个 `error`，前端会反复重试一个已经被对方判定失败的任务。

**Server 侧执行器**

```ts
class ReportExecutor {
  async execute(ctx: TaskContext, bus: EventBus) {
    await bus.publish({ state: 'working', message: '读取大纲' })
    const outline = await readArtifact(ctx.inputs[0])
    const parts = await runtime.run({
      goal: '按大纲写报告',
      constraints: ctx.constraints
    })
    await bus.publish({
      state: 'working',
      artifact: { uri: parts.draft, name: 'draft.md' }
    })
    const review = await reviewer.check(parts.draft, ctx.contract)
    if (!review.passed) throw new TaskError('needs-input', review.issues)
    await bus.publish({
      state: 'completed',
      artifact: { uri: parts.final, name: 'report.md' }
    })
  }
}
```

> Server 暴露的是任务与工件，不把自己的 messages 暴露给调用方。

<SequenceDiagram title="一次远程任务" actors="Client Agent|A2A Server|Runtime|工件存储" :steps='[{"from":"Client Agent","to":"A2A Server","label":"tasks/send(含契约与鉴权)","kind":"call"},{"from":"A2A Server","to":"Runtime","label":"启动本地执行","kind":"call"},{"from":"Runtime","to":"工件存储","label":"写入中间产物","kind":"call"},{"from":"A2A Server","to":"Client Agent","label":"状态事件 working + 工件 URI","kind":"return"},{"from":"A2A Server","to":"Client Agent","label":"completed + 最终工件","kind":"return"}]' caption="客户端订阅事件，而不是轮询整个响应" />

<Quiz no="S-087" q="跨组织调用远程 Agent，最不能省略的是？" :options='["统一的提示词","独立鉴权、任务级预算与可撤销的任务 id","相同的模型供应商","共享消息历史"]' answer="1" explain="信任边界之外要按任务授权与计量，且必须能取消；共享内部状态反而是风险。" />

<StepBox title="Client 发 tasks/send" :steps='[{"title":"Client 发 tasks/send","body":"带契约、鉴权与 task_id","tip":"Card 只用于发现"},{"title":"Server 发布状态与工件","body":"内部 messages 不回传","tip":"needs-input 带 issues"},{"title":"断线按 task_id 补偿事件","body":"带 from_seq 游标","tip":"不要重新提交任务"}]' />

**客户端与服务端各自的契约**

| 方 | 必须做 | 禁止 |
| --- | --- | --- |
| Client | 带契约与鉴权、按 `task_id` 补偿事件 | 断线就重新提交任务 |
| Server | 发布状态与工件、不回传内部消息 | 把 messages 当工件 |
| 双方 | 记录时间戳与触发者 | 共享内部状态 |

<Callout type="idea" title="任务 id 要可撤销" text="跨组织调用除了鉴权，还要能取消任务、撤销授权，否则长任务会一直占着对方资源。" />

<Quiz no="S-087-B" q="远程 A2A 任务进入 working 后客户端断连，正确设计是？" :options='["重新提交一个新任务","按 task_id 重连并补偿错过的状态事件","轮询完整日志","忽略中间工件"]' answer="1" explain="任务 id 与事件补偿机制，是长任务跨网络协作区别于一次性 RPC 的关键。" />
