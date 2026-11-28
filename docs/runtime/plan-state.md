---
title: 第 044 讲 · Plan State、完成判据与 Replanning
description: 能写出可判定的完成判据，并实现局部重规划而不丢已完成产物
---

<StageHeader stage="L5 · Agent Runtime 与执行控制" level="★★★★" time="35 分钟" goal="能写出可判定的完成判据，并实现局部重规划而不丢已完成产物" prereq="043" />

# 第 044 讲 · Plan State、完成判据与 Replanning

> 「把报告写好」不是完成判据；「报告含 3 个指标、每个带 `chunk_id` 引用、通过校验器」才是。

## 完成判据从形容词变成代码

Plan State 至少包含：任务清单与状态（pending/running/done/failed）、每个任务的产物引用、已完成证据、剩余预算、当前计划版本。

重规划时只改受影响的子图，保留已完成任务的产物与证据；全盘重来会浪费预算，还会把本来正确的结果冲掉。

「把报告写好」无法判定，模型只能自评完成。改成三条可检查条件：`state.tasks` 全部 done、`artifacts.length` ≥ 3、每个 artifact 的 `citations.length` > 0。写成 `isDone(state)` 后，循环条件就不再依赖模型判断。

重规划时只重置受影响的子图：找出 `failedTask` 的所有下游节点，把它们的 status 改回 pending，已完成任务的产物与证据原样保留。全盘重置会浪费已经付出的 Token，还会把本来正确的结果冲掉。

还要给计划加版本号。每次重规划 version + 1，并把「为什么重规划、影响了哪些节点」写进 Trace；否则复盘时你只能看到一堆状态变化，看不出是哪个观测推翻了哪条假设。

`isDone` 要能单测：给几组典型 state（全部完成但缺引用、引用齐但步数超预算、有失败节点）分别断言 true/false。完成判据是整个循环的闸门，它的测试比模型调用的测试更重要——闸门写错，后面所有控制都失效。

## 把「写完了」写成可判定的判据

坏判据：「报告已经写好」「模型说完成了」。好判据是三条同时成立：产物文件存在且非空、JSON Schema 校验通过、每个数字都能在 Trace 里找到对应计算步骤。atlas/`runtime.mjs` 收束时做的 verify 就是这个思路的最小版：若答案文本里出现「已退款 | 已发送」这类声称，而 Trace 里成功的 `tool.call` 数为 0，直接抛 `CLAIM_WITHOUT_EVIDENCE`。

这条断言值得单独体会：它不检查答案「像不像对的」，而是检查**声称的动作有没有证据**。[第 046 讲](/runtime/result-verification)把它扩成对空结果、证据冲突、幻觉动作的系统校验；[第 093 讲](/multimodal/evidence-chart)再扩成「报告里每个数字可追溯」。三者是同一条原则在不同层的展开。

**收束前的证据校验**

```js
const okTools = trace.events.filter(
  e => e.type === 'tool.call' && e.status === 'ok'
).length
const claims = /已退款|已发送/.test(String(reply.content || ''))
if (claims && okTools === 0) throw new Error('CLAIM_WITHOUT_EVIDENCE')
trace.emit({ step, type: 'verify.ok', reason: 'answer' })
```

> `examples/atlas/runtime.mjs` · 把正则换成业务动作清单，就是生产版的 verify。

## Plan State 该存什么

最小集合：每个节点的 status（pending/running/done/failed）、artifact 路径与版本、attempt 次数、`last_error`、以及一个全局 revision。缺 attempt，重试次数无法计入预算；缺 artifact 版本，局部重做后下游可能继续用旧产物；缺 revision，并发的两个执行器会互相覆盖状态。

atlas/`runtime.mjs` 的 checkpoints 数组已经演示了最小形态：`checkpoints.push({ step, state: { done:false, messages: messages.length } })`。[第 050 讲](/memory/checkpointer)的 Checkpointer 会把它持久化到数据库、[第 067 讲](/workflow/durable-execution)用它做服务重启后的断点恢复。先看懂这个内存版，再理解后面的持久化版会容易得多。

## 用三条断言把「完成」钉死在代码里

给自己写的 Plan State 配一组可跑的验收：构造一份产物，断言文件存在且非空；用 `output_schema` 校验一次，断言没有 missing 字段；把报告里的每个数值按输入重算一遍，断言误差在容差内。三条都过才算 done，任何一条不过就把节点状态退回 pending 并记 `last_error`。

实测里最有用的是第三条。某次任务所有节点都显示 done，产物也在，schema 也过，但报告里的同比数字是模型估的，因为聚合工具超时后走了降级路径，用一个默认值填了空。加上「按输入重算」这条断言后，这类静默降级会立刻暴露成 `ARTIFACT_INVALID`，而不是等用户发现报表不对。

**完成判据的三条断言**

```js
async function doneWhen(node, artifact) {
  const checks = [
    artifact.exists && artifact.size > 0,
    schemaValidate(artifact, node.output_schema).ok,
    everyNumberRecomputable(artifact, node.input_refs)
  ]
  if (checks.every(Boolean)) return { done: true }
  return {
    done: false,
    code:
      checks.indexOf(false) === 0
        ? 'NO_ARTIFACT'
        : checks.indexOf(false) === 1
          ? 'SCHEMA_INVALID'
          : 'ARTIFACT_INVALID'
  }
}
```

> 返回具体 code，[第 047 讲](/runtime/failure-recovery)的恢复策略表才能按类型选动作。

**可判定的完成判据**

```ts
function isDone(state: PlanState) {
  return (
    state.tasks.every(t => t.status === 'done') &&
    state.artifacts.length >= 3 &&
    state.artifacts.every(a => a.citations.length > 0) &&
    state.budget.remainingSteps > 0
  )
}
// 重规划只标记受影响节点，已完成产物不重置
function replan(state, failedTask) {
  const affected = descendants(failedTask, state.tasks)
  return {
    ...state,
    version: state.version + 1,
    tasks: state.tasks.map(t => (affected.has(t.id) ? { ...t, status: 'pending' } : t))
  }
}
```

> 把完成判据写成代码，而不是写进提示词让模型自评。

<FillBlank tpl="完成判据必须是 ___ 的；重规划应只重置 ___ 的任务。" answers="可判定（程序可检查）|受影响子图" hint="一个讲判定主体，一个讲范围" explain="这两点决定长任务能不能稳定收束。" />

<ConceptDiagram type="flow3" title="任务状态流转" labels="pending 待执行|running 执行中|done / failed 终态" caption="重规划只把受影响子图改回 pending，已完成产物保留" />

**Plan State 每个字段的用途**

| 字段 | 用途 | 缺失后果 |
| --- | --- | --- |
| tasks[].status | 判断能否进入下一层 | 重复执行已完成节点 |
| artifacts[].uri | 产物外置、可局部重做 | 全文塞进消息撑爆预算 |
| `completedEvidence` | 保留已验证证据 | 重规划后无法回答依据 |
| `budget.remainingSteps` | 硬预算守卫 | 循环停不下来 |
| version | 重规划留痕 | 无法解释状态变化 |

<Quiz no="S-044" q="重规划后计划版本 +1，但已完成产物保持不变，这样做的主要收益是？" :options='["让提示词更短","保留已验证证据、避免重复消耗预算","让模型更聪明","自动提高完成判据"]' answer="1" explain="已完成工作是已付费且已验证的资产；局部重规划的价值正在于不推翻它们。" />

<Callout type="warn" title="把「报告写好」当完成判据" text="把「报告写好」当完成判据，等于让模型自评完成；重规划时全盘重置，会把已付费且已验证的产物一起冲掉。" />
