---
title: 第 067 讲 · 持久化执行与断点恢复
description: 能让工作流在服务重启后从正确节点继续，且不重复副作用
---

<StageHeader stage="L8 · 工作流、HITL 与持久化" level="★★★★" time="40 分钟" goal="能让工作流在服务重启后从正确节点继续，且不重复副作用" prereq="066" />

# 第 067 讲 · 持久化执行与断点恢复

> 持久化执行的难点不是「存下来」，而是「恢复时知道哪些动作已经生效」。

## 恢复必须知道哪些动作已经生效

流程位置（当前节点与分支）、领域产物引用（哪些页/文件已生成且通过校验）、外部副作用状态（哪封邮件已发、哪笔写操作已提交）。

所以外部动作统一带幂等键，并在检查点里记录其状态；副作用记录与检查点必须放在同一次数据库事务里。两者不一致就会出现「状态已推进、副作用记录却没写」的窗口，恢复时无法判断该跳过还是重做。

恢复流程：按 `thread_id` 加载快照 → 读副作用记录 → 把已生效步骤标为 skipped → 从第一个未完成节点继续。任何「从头再跑一遍」的方案在长任务里都不可接受。

同事务还有一个细节：副作用记录与检查点要用同一个事务 id，方便对账。每天跑一次对账任务，找出「有副作用无检查点」或「有检查点无副作用」的记录，这类不一致通常就是下一次重复执行的源头。把对账结果接进告警。

恢复失败的第一现场通常不是异常堆栈，而是用户收到两封通知邮件。定位顺序：按 `thread_id` 拉快照，对比 effects 里的 key 与检查点 cursor；若 key 数量比崩溃前多，说明恢复时执行了本该 skipped 的节点。最常见的错误是把副作用记录写在事务之外，状态已经推进、记录却没落盘，重启后无从判断该跳过还是重做。把这条对账做成定时任务，比等用户投诉再排查便宜得多。

## 副作用与状态必须同属一次提交

`examples/atlas/workflow.mjs` 里有一行关键注释：「副作用记录与状态同属一次提交；重复恢复不会重复执行」。代码里先算 key=`${runId}:${node}:${state.version}`，若 effects 里没有才记录，然后把 done 追加、cursor+1、写 snapshots——三步在同一段同步逻辑里完成。不能先执行副作用、再异步写状态，中间崩溃就会在恢复时重做一遍。

生产环境要把 effects 与 snapshots 放进同一个数据库事务，或用带唯一约束的副作用表；内存 Map 只是教学版。恢复时 `run(from = 0)` 从快照的 cursor 继续，而不是从 0 开始，所以第 0、1 步的产出不会重算。

**从 cursor 续做，而不是从头重跑**

```js
async run(from = 0, approved = true) {
  const state = snapshots.get(runId) || { done: [], cursor: from, version: 1 }
  for (let i = state.cursor; i < NODES.length; i++) {
    const node = NODES[i]
    const key = `${runId}:${node}:${state.version}`
    if (!effects.has(key)) effects.set(key, { node, at: Date.now() })
    state.done.push(node); state.cursor = i + 1
    snapshots.set(runId, { ...state })
  }
  return { status: 'completed', done: state.done }
}
```

> 把 `state.cursor` 打印出来，就能验证服务「重启」后确实接着第 3 步跑。

## 断点恢复要验三件事

一是不重复副作用：恢复后 effects 的 key 数量不增加。二是状态连续：done 数组里节点顺序不重复、不缺项。三是配对完整：若断点落在带工具调用的那一轮，messages 里 `assistant(tool_calls)` 与对应 tool 消息都在（[第 051 讲](/memory/trimming-summary)）。三条写成断言，比肉眼比对日志可靠。

还有一个并发陷阱：同一 `runId` 被两个 Worker 同时恢复，两边都从 cursor=2 开始，副作用各做一次。做法是给执行器加租约（lease）与版本号（乐观锁），提交快照时带上 version，落后版本直接拒绝。[第 071 讲](/workflow/long-task)的队列与心跳、[第 103 讲](/production/reliability)的多租户隔离，都建立在这层保护之上。

**节点执行模板**

```ts
async function durableNode(task, state) {
  const key = `${state.run_id}:${task.id}:${state.version}`
  const done = await effects.get(key)
  if (done) return { ...state, skipped: task.id } // 已生效，直接复用结果
  const result = await runWithTimeout(task)
  await db.transaction(async tx => {
    await effects.put(key, result, tx) // 副作用记录
    await checkpointer.save(task.id, state, tx) // 状态与副作用同事务
  })
  return state
}
```

> 副作用记录与检查点同事务，是恢复不重复的关键。

<Quiz no="S-067" q="服务在第 5 个节点后崩溃，恢复时最需要避免的是？" :options='["重新读取提示词","重复执行已成功的写操作","重新加载模型","清空 Trace"]' answer="1" explain="幂等键 + 同事务记录副作用，让恢复可以安全跳过已生效节点。" />

<SequenceDiagram title="崩溃后如何恢复" actors="Worker|存储|恢复器" :steps='[{"from":"Worker","to":"存储","label":"写副作用记录 + 检查点（同事务）","kind":"call"},{"from":"Worker","to":"Worker","label":"进程崩溃","kind":"self"},{"from":"恢复器","to":"存储","label":"按 thread_id 加载快照","kind":"call"},{"from":"存储","to":"恢复器","label":"返回已生效步骤","kind":"return"},{"from":"恢复器","to":"Worker","label":"跳过已完成节点继续","kind":"call"}]' />

**崩溃恢复的五个时刻**

| 时刻 | 发生了什么 | 依赖的数据 |
| --- | --- | --- |
| 1 | 写副作用记录 + 检查点（同事务） | 幂等键 + state |
| 2 | 进程崩溃 | 无 |
| 3 | 按 `thread_id` 加载快照 | checkpoint |
| 4 | 读已生效步骤 | effects 表 |
| 5 | 跳过已完成节点继续 | `state.cursor` |

<Quiz no="S-067-B" q="检查点与副作用记录为什么必须同事务？" :options='["为了让崩溃恢复跑得更快","避免状态推进而副作用漏记","为了减少检查点的存储占用","框架文档要求必须放在同事务"]' answer="1" explain="两者不一致就会产生「重跑已发送邮件」这类事故，事务是最简单的强一致保证。" />

<Callout type="warn" title="副作用记录与检查点不同事务" text="副作用记录与检查点不同事务，恢复时会重复执行；把已成功的节点从头再跑一遍，是长任务最常见的事故来源。" />
