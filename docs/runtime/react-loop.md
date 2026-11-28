---
title: 第 041 讲 · ReAct 循环：Thought → Action → Observation
description: 能解释 ReAct 每一步的状态变化，并指出它什么时候会失效
---

<StageHeader stage="L5 · Agent Runtime 与执行控制" level="★★★" time="40 分钟" goal="能解释 ReAct 每一步的状态变化，并指出它什么时候会失效" prereq="024 / 039" />

# 第 041 讲 · ReAct 循环：Thought → Action → Observation

> ReAct 把推理与行动交替进行：模型先说明为什么做，再调用工具，看到结果后再想。它的力量来自反馈，风险也来自反馈。

## 一次 ReAct 轨迹逐步看状态怎么变

L4 的检索链路会答了，但多步任务仍靠模型自觉。L5 把循环、预算与终止条件收进 Runtime。

任务：查订单 9527 是否发货。Thought 1：现有上下文只有用户问题，需要订单状态 → 提出 `query_order`(9527)。Action 1：应用校验参数后执行。Observation 1：返回「订单不存在」。到这里，闭环第一次显示出它的价值：结果与假设冲突，模型不能继续按原计划写答案。

Thought 2：可能是订单号记错，改用模糊检索；Action 2 执行 `search_order`(like='9527')；Observation 2：找到一条相似订单，但仍不能确认是同一笔。Thought 3：证据不足，升级人工确认，而不是自行补全事实。

注意反馈的双刃剑：如果 Observation 1 本身来自一个被污染的缓存，模型会把它当事实写进后续所有推理，形成「越错越自信」。所以 Runtime 不能只实现循环，还要给每条观测标注来源、检测重复动作、处理证据冲突，并提供一个不依赖模型判断的硬终止条件。

观测结果让模型能纠错，但也会把错误放大：一次错误的工具结果会被当作事实写进后续推理，形成「越错越自信」的链路。

因此 Runtime 不能只负责循环，还要负责：结果的来源标注、重复动作检测、证据冲突时的升级路径，以及一个不依赖模型判断的硬终止条件。

轨迹里还要记「模型为什么提这个动作」：把 Thought 的结构化摘要写进 `model.call` 事件，复盘时能区分「模型误判了任务」与「工具返回了错数据」。没有这一步，Trace 只有动作没有理由，失败归因仍然靠猜。

## 把 ReAct 的一步拆成五个动作

`examples/atlas/runtime.mjs` 的 createRuntime().run() 里，每一步固定做五件事：guard（循环开头检查硬预算，代码里是 `for (let step = 0; step < maxSteps; step++)`）、model（取脚本里下一条 reply 并 `trace.emit` `model.call`）、observe（把 assistant 消息 push 进 messages）、act（遍历 `tool_calls` 调 `execute()` 并回注 tool 消息）、checkpoint（把 { step, state:`{ done:false, messages: messages.length }` } 存进 checkpoints）。

Thought → Action → Observation 的教学说法容易让人误以为 Thought 是一段必须生成给模型看的文字。工程上更准确的是：**Thought 就是这一轮模型的输出，Action 是其中的 `tool_calls`，Observation 是随后被回注的 tool 消息**。三者都是 messages 里的具体条目，不是抽象概念。跑 node `examples/atlas/run.mjs` 打印 `trace.events`，能逐条看到它们。

**一步的骨架（guard → 模型 → 执行 → 回注）**

```js
for (let step = 0; step < maxSteps; step++) {
  const reply = script[Math.min(cursor++, script.length - 1)]
  trace.emit({ step, type: 'model.call', tokens: reply.usage?.total_tokens || 0 })
  messages.push({
    role: 'assistant',
    content: reply.content ?? null,
    ...(reply.tool_calls?.length ? { tool_calls: reply.tool_calls } : {})
  })
  if (!reply.tool_calls?.length)
    return { answer: reply.content, steps: step + 1, trace }
  for (const call of reply.tool_calls) {
    /* execute + 回注 */
  }
}
```

> [第 045 讲](/runtime/budget)会在这段前面补重复检测与多维预算；[第 048 讲](/runtime/runtime-source)要求你能逐行解释每一处确定性保证。

## ReAct 什么时候会失效

三类失效要能一眼认出。一是不需要多步却硬循环：问「今天星期几」也走两步 ReAct，白白多一次模型调用。二是需要全局规划：写一份 12 页报告，ReAct 每一步只看眼前，写到第 8 页才发现第 2 页的结构选错了，回头代价极高——这是 043 讲 Plan-and-Execute 的用武之地。三是重复与振荡：参数稍变但语义相同的动作反复出现，靠[第 045 讲](/runtime/budget)的 seen Map 拦。

判断准则：任务是否能被「下一步该做什么」这个局部问题完整决定？能，ReAct 足够；不能，需要显式计划与依赖图。别把 ReAct 当默认架构，它只是最简单的一类控制流。

<AgentLoop title="一个会重规划的 ReAct 轨迹" :steps='[{"kind":"thought","label":"先查订单状态","detail":"把任务拆成可验证的一步"},{"kind":"action","label":"query_order","detail":"执行只读查询"},{"kind":"observation","label":"订单不存在","detail":"结果与假设冲突，需要重规划"},{"kind":"replan","label":"改用订单号模糊检索","detail":"更新计划，保留已完成步骤的证据"},{"kind":"observation","label":"找到相似订单","detail":"仍需确认是否是同一笔"},{"kind":"human","label":"请用户确认订单号","detail":"证据不足时升级给人工，而不是猜"},{"kind":"final","label":"给出确认后的结论","detail":"完成判据满足"}]' :budget="10" />

<Quiz no="S-041" q="ReAct 循环最需要 Runtime 兜底的是？" :options='["让提示词更漂亮","硬性的步数/成本上限与重复动作检测","换更大的上下文窗口","增加工具数量"]' answer="1" explain="模型自己判断「我该停了」并不可靠；终止条件必须是程序化的。" />

**三种失效模式与 Runtime 的兜底位置**

| 失效 | 轨迹里的信号 | 兜底代码位置 |
| --- | --- | --- |
| 错误观测被当事实 | 结果与前后证据矛盾 | verify + 来源标注 |
| 探索漂移 | 每步都在换主题 | 任务清单 + 相关性检查 |
| 反馈循环 | 相同 name+args 重复 | guard 的重复检测 |
| 该停不停 | 信息已足够仍继续调用 | 完成判据校验 |

**ReAct 失效的三种典型**

| 失效 | 表现 | Runtime 兜底 |
| --- | --- | --- |
| 错误观测被当事实 | 越错越自信 | 来源标注 + 证据校验 |
| 探索漂移 | 越跑越远 | 任务清单 + 相关性检查 |
| 反馈循环 | 同一步反复 | 重复动作检测 + 预算 |

<Callout type="tip" title="带走一句话" text="带走一句话：反馈让 Agent 能纠错，也让错误被放大；所以终止条件必须来自代码。" />

<CheckList id="concept-check-041" title="能画出 Thought → Action →" items="能画出 Thought → Action → Observation 三步|能说出反馈为什么会放大错误|能指出硬终止条件放在哪一层" />
