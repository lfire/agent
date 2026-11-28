---
title: 第 063 讲 · LangGraph：State / Node / Edge / 条件边
description: 能用状态图表达带分支与人工节点的业务流程
---

<StageHeader stage="L7 · 框架与源码" level="★★★★" time="40 分钟" goal="能用状态图表达带分支与人工节点的业务流程" prereq="062" />

# 第 063 讲 · LangGraph：State / Node / Edge / 条件边

> 当流程有分支、回退、人工审核与局部重做时，链式结构不够用了，需要显式的图。

## 一张最小审核图怎么读

本讲从一张最小审核图入手：四个节点、一条条件边、一个中断点。先能画出这张图，再补 State 类型与 reducer，比一上来读 API 列表容易得多。

四个节点：triage 判断风险、expert 用 RAG 回答、approve 等人审批、commit 写回业务库。条件边 `r => r.risky ? 'approve' : 'expert'` 把「高风险」这个业务判断变成图结构的一部分，而不是提示词里的请求。

图里每条边都要回答「什么条件下走这条」：triage 的 risky 字段从哪来、谁负责计算、计算错了由哪条断言发现。把条件写成可测试函数而不是内联箭头，评审时才能逐条问「这个分支有没有回归用例」。

State 的 reducer 决定多个节点并发写同一个字段时怎么合并。没有 reducer，先写的结果会被后写的覆盖；默认通常是追加消息。把「谁决定下一个发言者/下一个节点」画清楚，就是读图的核心。

状态图的测试夹具可以很轻：给每个节点一个 Fake 实现，固定返回预设 state；再写三条用例——低风险走 expert、高风险进 approve、approve 驳回回到 draft。三条都不需要真实模型。图结构改了，夹具先失败，比线上才发现分支丢失便宜得多。

图的测试夹具要覆盖「驳回后回到 draft」这条回边，它最容易被漏掉。回边若没接好，驳回后任务会卡在 approve，用户反复点也没反应。把四条路径（低风险、高风险批准、高风险驳回、超时）都画进测试矩阵。

## 用 State / Node / Edge 表达带人工节点的流程

LangGraph（状态图）把流程写成显式三元组：State 定义共享数据结构与合并规则、Node 是纯函数（收 state、返回部分 state 更新）、Edge 决定下一步走哪（可以是条件函数）。相比[第 059 讲](/frameworks/lcel)的管道，图的优势是**能循环、能分支、能持久化中间状态**。

一个报销流程的 State：`{ messages, draft, approval: 'pending'|'approved'|'rejected', revision, total }`；节点：collect → calculate → `human_review` → publish；条件边：`human_review` 后按 approval 分别回到 calculate（驳回重做）或去 publish。Reducer（合并规则）要写明 messages 是追加而不是覆盖，否则每个节点返回 messages 时会把历史清掉。

**状态定义与条件边**

```js
const State = Annotation.Root({
  messages: Annotation(reducerAppend), // 追加，不覆盖
  approval: Annotation({ reducer: (a, b) => b ?? a }),
  revision: Annotation({ reducer: (a, b) => b ?? a })
})
graph.addNode('human_review', waitForHuman)
graph.addConditionalEdges('human_review', s =>
  s.approval === 'rejected' ? 'calculate' : 'publish'
)
```

> reducer 写错是状态图最常见的静默 bug：症状是「历史莫名只剩最后一条」。

## 图上的循环要有显式出口

驳回 → 重算 → 再审批 是一个环，必须给环加最大重试次数或 revision 上限，并在超限时指向一个明确的 escalate 节点。否则模型和人可能在两个节点之间无限来回，而[第 045 讲](/runtime/budget)的步数预算只管 Agent 循环、管不到工作流层的环。

另外一个实务点：人工节点可能等待数小时，图实例不能常驻内存。这正是[第 067 讲](/workflow/durable-execution)持久化执行、[第 068 讲](/workflow/human-approval) `__interrupt__` 要解决的问题——图要能被序列化、唤醒、并从同一条边继续。

## Reducer 写成覆盖，历史是怎么丢的

把 messages 字段的合并规则从 `reducerAppend` 误写成 `(a, b) => b` 后跑一个三节点图：collect 返回一条消息，calculate 返回一条，publish 再返回一条。期望最终 `messages.length=3`，实际只有 1，且是 publish 那一条。症状是模型「忽然忘了前面说过什么」，但每个节点单独看都没问题。

这类问题不会抛错，只能靠断言发现：图跑完后检查 messages 长度等于各节点追加数之和，并与 Trace 里 `model.call` 的次数交叉验证。状态图的 Reducer 属于结构配置，一旦写错影响全图，所以[第 060 讲](/frameworks/create-agent-build)要求先打印编译后的结构、再看单次流转。

**状态图跑完后的历史完整性断言**

```js
const final = await graph.invoke(initial, { configurable: { thread_id } })
const appended = trace.events.filter(e => e.type === 'node.append').length
console.assert(
  final.messages.length === initial.messages.length + appended,
  'Reducer 可能把 messages 覆盖掉了'
)
console.assert(final.messages.at(-1).role === 'assistant')
```

> 第二个断言确认最后一条是模型输出，而不是被某个工具节点覆盖。

**一张最小审核图**

```ts
const graph = new StateGraph(OrderState)
  .addNode('triage', triage)
  .addNode('expert', answerWithRag)
  .addNode('approve', humanApproval)
  .addNode('commit', writeBack)
  .addEdge(START, 'triage')
  .addConditionalEdges('triage', r => (r.risky ? 'approve' : 'expert'))
  .addEdge('approve', 'commit')
  .addEdge('expert', END)

const app = graph.compile({ checkpointer, interruptBefore: ['approve'] })
```

> `interruptBefore` 让「等待人工」成为图的一等公民，而不是靠 sleep 轮询。

<AgentTopology />

<Quiz no="S-063" q="State reducer 的作用是？" :options='["压缩提示词","定义多个节点写回同一字段时如何合并（如追加消息）","决定模型温度","生成工具 schema"]' answer="1" explain="没有 reducer，多节点并发写 messages 会互相覆盖；默认通常是追加。" />

**图的四个元素与自研 Runtime 的对应**

| 图元素 | 作用 | 对应扩展点 |
| --- | --- | --- |
| State | 节点间数据契约 | checkpoint / trace |
| Node | 一段确定性逻辑 | execute / verify |
| Edge | 固定流转 | 编排 |
| 条件边 | 动态分支 | guard |

<Callout type="idea" title="State 的 reducer" text="多个节点并发写 messages 时，靠 reducer 决定如何合并；没有它，先写的结果会被后写的覆盖。" />

<Quiz no="S-063-B" q="想让「高风险请求」自动走人工审批，最贴合图模型的做法是？" :options='["在提示词里请求模型自己等待","用条件边路由到 approve 并中断","额外增加一次模型调用","把风险说明写进工具描述"]' answer="1" explain="分支与等待都属于流程结构，应该由图的边与中断表达，而不是交给模型判断。" />

<Callout type="warn" title="没有 reducer" text="没有 reducer，多个节点并发写 messages 会互相覆盖；把「等待人工」写成 sleep 轮询，服务一重启审批状态就丢了。" />
