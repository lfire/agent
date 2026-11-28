---
title: 第 084 讲 · 共享状态、消息总线与冲突合并
description: 能设计多 Agent 之间的状态共享机制，并处理并发写冲突
---

<StageHeader stage="L10 · 多智能体协作与协议" level="★★★★★" time="40 分钟" goal="能设计多 Agent 之间的状态共享机制，并处理并发写冲突" prereq="083" />

# 第 084 讲 · 共享状态、消息总线与冲突合并

> 多 Agent 最难的不是让它们说话，而是让它们对「当前事实」保持一致。

## 共享状态的粒度比加锁更重要

把频繁写的字段按 owner 分区，比给整个 state 加锁更有效：每个子 Agent 只写自己的命名空间，共享区只放不可变事实与产物引用。冲突检测因此从「整份状态」缩小到「少数几个键」，性能与可诊断性都会好很多。

一次冲突的时间线：t0 子 Agent A 写 `state.summary` = 'A 版本'(version=7)，t1 子 Agent B 基于 version=6 的快照写 `state.summary` = 'B 版本'(version=7)。合并器按 version 排序时发现同 key 的两个 patch 版本相同且内容不兼容，抛 ConflictError 并把两者都交给 Supervisor。

如果这里改成「后写覆盖」，A 的证据会凭空消失，而 Trace 上只留一条看似正常的写入事件，事故极难被发现。给每条消息带 `message_id` 后，消费端按 (`agent_id`, `message_id`) 去重，还能避免网络重传让同一任务做两遍。

共享区字段应该小到能一眼看完：`run_id`、`task_id`、当前阶段、产物 URI 列表、预算余额。其余全部放各 Agent 的私有命名空间。共享区每多一个可写字段，就多一处需要冲突检测与版本管理；把「中间思考」也放进去，几乎必然出现并发覆盖，而且 Trace 上很难看出是谁改的。

消息总线要处理重复投递：给每条消息带 `message_id` 与 version，消费端按 (`agent_id`, `message_id`) 去重。没有幂等消费，一次网络重传就会让子 Agent 把同一任务做两遍。

冲突升级时也要带上两个候选的完整上下文（版本、来源 Agent、写入时间），否则 Supervisor 只知道「冲突了」却无法裁决。把 ConflictError 做成结构化对象而不是异常字符串，人工介入时一眼能看清分歧在哪。

## 共享状态与消息总线各管什么

共享状态放「大家都必须看到的事实」：任务状态、产物版本、审批结论、预算余额；消息总线放「发生了什么」：`STATE_DELTA`、`TOOL_CALL_START`/END、`ARTIFACT_PUBLISHED`、`RUN_FINISHED`。把状态塞进消息（反之亦然）会导致两种典型故障：新加入的 Agent 无法从消息流重建当前状态，或者状态改了却没有事件通知前端。

`examples/atlas/events.mjs` 的 `createTaskBus(runId)` 里 `let state = 'submitted'` 与 `events[]` 是分开的两个字段，`transition()` 同时改状态并 emit `STATE_DELTA`，正是这个分离。`summary()` 返回 `{ state, eventCount, types }`，可以断言「最后一个 `STATE_DELTA.to` 与 state 相等」。

**状态与事件同一次更新**

```js
transition(next, payload = {}) {
  if (!STATES.includes(next)) throw new Error(`UNKNOWN_STATE ${next}`)
  const prev = state
  state = next
  emit('STATE_DELTA', { from: prev, to: next, ...payload })
  return this
}
```

> 返回 this 支持链式调用；[第 087 讲](/multi/a2a-implementation)曾因漏掉 return 导致断线重放断言失败。

## 并发写冲突用版本，不用「最后写的赢」

两个 Agent 同时更新同一份产物时，乐观锁的做法是：提交时带上读到的 version，服务端只在 version 匹配时写入并 +1，否则返回 `VERSION_CONFLICT` 让发起方合并后重试。Reducers（合并规则）要按字段声明：列表类追加、状态类取最新、数值类由权威来源计算而不是相加。

一个具体事故：两个 Agent 各写了一条「已发送通知」，列表追加 reducer 正确；但任务状态一个写 completed 一个写 failed，取最新导致最终状态是 failed 而通知已发出。修法是把终态收敛交给 Supervisor 单点决策，其余 Agent 只能提出建议而不能直接写终态。

**三种共享方式**

| 方式 | 适合 | 风险 |
| --- | --- | --- |
| 共享 State 对象 | 同进程内的图 | 并发写覆盖，需要 reducer |
| 消息总线 | 跨进程 / 异步 | 顺序与重复消息 |
| Workspace 文件 | 产物型协作 | 版本冲突与脏读 |

**带版本的乐观合并**

```ts
function mergeState(base: State, patches: Patch[]) {
  const byKey = new Map<string, Patch>()
  for (const p of patches.sort((a, b) => a.version - b.version)) {
    const prev = byKey.get(p.key)
    if (prev && !compatible(prev, p)) throw new ConflictError(prev, p) // 不静默覆盖
    byKey.set(p.key, p)
  }
  return apply(base, [...byKey.values()])
}
```

> 冲突要显式抛出并升级，静默「后写覆盖」是多 Agent 最隐蔽的错误来源。

<StepBox title="给共享区定最小字段集" :steps='[{"title":"给共享区定最小字段集","body":"run_id / task_id / 阶段 / 产物 URI / 预算","tip":"其余放私有命名空间"},{"title":"给每条消息带 message_id","body":"消费端按组合键去重","tip":"防网络重传"},{"title":"合并时检测同 key 版本冲突","body":"不兼容抛 ConflictError","tip":"禁止后写覆盖"}]' />

<Quiz no="S-084" q="两个子 Agent 同时写 `state.summary`，最不该做的是？" :options='["用带版本的冲突检测","让最后到达的覆盖前者","按 owner 分区写不同字段","把冲突升级给 Supervisor"]' answer="1" explain="后写覆盖会让先完成的一方证据凭空消失，且 Trace 上很难看出发生了什么。" />

**三种共享方式的冲突特征**

| 方式 | 冲突形态 | 处理 |
| --- | --- | --- |
| 共享 State 对象 | 并发写覆盖 | reducer / owner 分区 |
| 消息总线 | 顺序与重复 | `message_id` 幂等消费 |
| Workspace 文件 | 版本冲突与脏读 | 文件锁 + stale 标记 |

<CheckList id="accept-084" title="字段按 owner 分区" items="字段按 owner 分区|冲突显式抛出而非静默覆盖|冲突处理结果进 Trace" />
