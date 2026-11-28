---
title: 第 050 讲 · Thread 与 Checkpointer：会话恢复
description: 能实现带 thread_id 的断点恢复，并解释服务重启后如何继续
---

<StageHeader stage="L6 · 上下文、记忆与会话" level="★★★" time="35 分钟" goal="能实现带 thread_id 的断点恢复，并解释服务重启后如何继续" prereq="049" />

# 第 050 讲 · Thread 与 Checkpointer：会话恢复

> 把状态写进磁盘，Agent 才从「一次函数调用」变成「可以被暂停、被重启的业务过程」。

## 服务重启后恢复的到底是什么

`thread_id` 通常对应一个会话或一个业务单据。Checkpointer 在每个关键点保存状态快照（消息、计划、预算、产物引用），并按 (`thread_id`, `checkpoint_id`) 寻址。

恢复时不是「把历史文本再发一遍」，而是加载结构化状态后从下一个未完成节点继续。这样才能避免重复执行已经成功的写操作。

Checkpointer 在审批节点前保存快照：messages、当前节点、计划项、剩余预算、产物引用，以及「哪些外部动作已经生效」。恢复时 Runtime 加载这份结构化状态，从第一个未完成节点继续。

关键区别：不是把历史聊天文本重新发给模型。那样既昂贵，又会让模型把已经执行过的动作再提一次。结构化状态让应用能直接把已生效步骤标成 skipped。

实现上 put / `getTuple` / list 三个方法就够了：put 写快照，`getTuple` 按 thread 取最新，list 支持回溯到某个历史版本用于局部重做。文件、Redis、Postgres 都只是在实现这三个方法，Runtime 代码不用改。

快照格式要向前兼容：新增字段要给默认值，旧快照加载失败时要能明确报错而不是静默丢字段。给 Checkpointer 写一组「旧版本快照」的兼容测试，升级时才不会出现「服务重启后任务莫名从头跑」的怪事。

## 服务重启后从哪一步继续

`examples/atlas/runtime.mjs` 已经在每步末尾 `checkpoints.push({ step, state:{ done:false, messages: messages.length } })`。把它持久化到数据库并按 `thread_id` 索引，就得到 Checkpointer（检查点）：服务在第 3 步崩溃，重启后用 `thread_id` 取回最近一次 checkpoint，恢复 messages 与 Plan State，从 step+1 继续，而不是从头重跑。

恢复时有三个坑：一是写操作的副作用可能已经发生，恢复前要按 `idempotencyKey` 查状态（第 029 / 021 讲）；二是 messages 里不能有孤立的 `assistant(tool_calls)` 而没有对应 tool 消息，否则服务端拒收；三是同一 `thread_id` 同时被两个执行器恢复会互相覆盖，需要租约或版本号。[第 067 讲](/workflow/durable-execution)会把这三点做成正式的工作流恢复。

## `thread_id` 该绑定到什么

`thread_id` 通常对应一个会话或一张业务单据，不要图省事用 `user_id` 代替：同一个用户的两个独立任务会共享检查点，互相覆盖状态。也不要用 `run_id` 代替：断点恢复的意义恰恰是「同一个 thread 可以有多个 run」。合理的层级是 `user_id` → `thread_id`（一次对话 / 一张单据）→ `run_id`（一次执行 attempt）。

一个具体故障：把 `thread_id` 设成 `user_id` 后，用户上午的报销任务卡在人工审批，下午来问订单状态，恢复逻辑把上午的 Plan State 加载回来，Agent 开始追问报销单号。排查时看 Trace 里 `thread_id` 与 `run_id` 的映射就能立刻定位；这两个字段从[第 042 讲](/runtime/trace)起就该一直带着。

**恢复前先确认副作用状态**

```js
const cp = await store.latestCheckpoint(threadId)
const pending = cp.state.pendingWrites || []
for (const w of pending) {
  const applied = await ledger.exists(w.idempotencyKey)
  if (applied) markDone(w) // 已生效，不再执行
}
return runtime.resume(cp.messages, cp.step + 1)
```

> 「先查再续」是断点恢复里最容易被跳过、代价又最高的一步。

## 把一次崩溃恢复的打印结果读明白

实验做法：让任务跑到第 2 步后手动抛异常模拟进程退出，再新建一个执行器用同一 `thread_id` 调用 `run()`。期望看到三行：resume from cursor=2、effects keys 数量与崩溃前相同、final done=`['intake','outline','approve','generate','export']` 且无重复节点。第三行如果多出一个 intake，说明恢复时错误地从 0 开始。

再验一次并发：同时起两个执行器恢复同一 `thread_id`，应当只有一个拿到租约，另一个收到 `VERSION_CONFLICT` 或直接等待。没有这层保护时，两边都会执行 export，用户会收到两份文件与两条完成通知。

**恢复日志里该出现的四个数**

```text
thread_id=r-7  resume_from=2  version=3
effects_before=2  effects_after=5   （只新增第 3/4/5 步）
checkpoint.messages=9  paired_tool_messages=2
final_status=completed  duplicate_nodes=0
```

> `paired_tool_messages` 用来确认消息链配对完整，见[第 051 讲](/memory/trimming-summary)。

**最小 Checkpointer 接口**

```ts
interface Checkpointer {
  put(thread: string, ns: string, ckpt: string, state: State): Promise<void>
  getTuple(thread: string, ns: string): Promise<{ ckpt: string; state: State } | null>
  list(thread: string): Promise<CheckpointMeta[]> // 支持回溯到某个版本
}

async function resume(thread: string) {
  const snap = await store.getTuple(thread, 'main')
  return snap ? runtime.continueFrom(snap.state) : runtime.start()
}
```

> put / `get_tuple` 是文件、Redis、Postgres 实现都要满足的最小契约。

<SequenceDiagram title="一次暂停与恢复" actors="Runtime|Checkpointer|存储|人工" :steps='[{"from":"Runtime","to":"Checkpointer","label":"到达审批节点，写快照","kind":"call"},{"from":"Checkpointer","to":"存储","label":"持久化 state + 版本","kind":"call"},{"from":"存储","to":"人工","label":"展示待审内容","kind":"return"},{"from":"人工","to":"Runtime","label":"批准并带 thread_id 恢复","kind":"call"},{"from":"Runtime","to":"存储","label":"加载快照继续","kind":"call"}]' caption="恢复只需 `thread_id`，不需要把聊天记录重放一遍" />

<FillBlank tpl="状态快照按 ___ 隔离；恢复时加载的是 ___ 而不是历史文本。" answers="thread_id|结构化状态" hint="一个是隔离键，一个是恢复对象" explain="这也是长任务能跨服务重启继续的原因。" />

**快照里少一项会出什么事**

| 缺失项 | 恢复后的表现 |
| --- | --- |
| 当前节点 | 从头重跑，重复副作用 |
| 产物引用 | 已生成的页面被重新生成 |
| 外部副作用状态 | 邮件重复发送 |
| 剩余预算 | 预算被重置，任务可能失控 |
| 计划项版本 | 局部重做依据丢失 |

<Callout type="warn" title="只存 messages 不存副作用状态" text="只存 messages 不存副作用状态，重启后会重复发邮件；快照与副作用记录不同事务，会出现「状态已推进、记录却没写」的窗口。" />
