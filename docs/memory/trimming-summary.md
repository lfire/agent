---
title: 第 051 讲 · 消息安全裁剪与自动摘要
description: 能在不破坏工具调用配对与系统约束的前提下压缩历史
---

<StageHeader stage="L6 · 上下文、记忆与会话" level="★★★" time="35 分钟" goal="能在不破坏工具调用配对与系统约束的前提下压缩历史" prereq="050" />

# 第 051 讲 · 消息安全裁剪与自动摘要

> 裁剪不是删最早的几条那么简单：删掉 assistant 的 `tool_calls` 却留下 tool 结果，消息链就坏了。

## 裁剪是维护消息链的可解析性

按结构裁剪有四条硬规则：system 常驻不裁；工具调用意图与对应结果成对处理；最近 N 轮完整保留；早期的大结果先换成摘要与 URI 引用。

摘要回写要写成结构化条目（已完成步骤、关键事实、未解决问题、产物引用），而不是一段抒情总结，否则会把完成判据与约束一起抹掉。

假设窗口 8192，裁剪前第 8 步的 messages 累计 7420 Token，`usage.prompt_tokens` 每轮都在涨；裁剪后把前 5 轮压成一条 320 Token 的结构化摘要，第 8 步降到 3180 Token，8 步累计输入从约 4.2 万降到 1.9 万。

摘要写成四条键值：completed: `[t1,t2]`、facts: [订单 9527 已发货]、open: [物流中转原因未确认]、constraints: [不得编造状态、只答中文]。把「裁掉了什么、摘要版本、剩余预算」写成一条 trim 事件，例如 `{ trim: 'step1-5', summaryVersion: 3, free: 5012 }`。

裁剪前后直接对比 messages 数组：裁剪前 18 条、约 7400 Token；裁剪后 system 1 条 + summary 1 条 + 最近 6 轮 12 条、约 3100 Token。断言 system 仍在首位、每条 tool 消息都有配对的 `tool_calls`、summary 里包含「仍生效的约束」。三条断言能在每次模型调用前跑，成本极低。

裁剪什么时候触发，比怎么裁剪更容易写错。应在每次模型调用之前用预算函数判定，而不是等接口报 `context_length_exceeded` 再补救；触发后把「裁掉了什么、摘要版本、剩余预算」写进 Trace，否则后续复盘无法解释答案为什么变了。

摘要生成本身也要花 Token，所以裁剪不是越早越好：给一个触发阈值（例如 free/limit < 20%），并限制摘要调用的最大次数，否则「为了省预算而做的摘要」反而变成新的成本来源。把 trim 次数与摘要 Token 一起记进账单。

一个具体失败：为了省 Token 把 tool 结果删掉却保留了 assistant 的 `tool_calls`，下一次请求被接口直接拒绝，整轮任务中断；而日志里只显示一条泛化的 400。配对检查必须在裁剪函数里断言。

## 摘要不能破坏工具调用配对

压缩历史时，一条 assistant 消息若带 `tool_calls`，它后面所有对应的 tool 消息必须一起保留或一起替换成同一段摘要；只删 tool 消息会让消息链不成对，服务端返回 400。同理，system 约束永远保留（[第 013 讲](/llm/context-budget)），且保留在开头与结尾两处最稳妥。

可操作的规则：把 messages 按「一轮」分组，一轮 = assistant + 其全部 tool 结果。摘要时以轮为单位，从最老的完整轮开始替换，绝不切半个轮。摘要文本里要带上「本轮做了什么、结果是什么、产物路径在哪」，让后续模型知道该去哪里读原始结果，而不是只知道「曾经查过点什么」。

**以「轮」为原子单位压缩**

```js
const turns = groupByTurn(messages) // assistant + 它的 tool 结果
const system = messages.filter(m => m.role === 'system')
while (tokens(system) + tokens(turns) > LIMIT) {
  const oldest = turns.shift()
  turns[0].summary = summarize(oldest) // 保留一轮摘要，不切断配对
}
return [...system, ...flatten(turns)]
```

> [第 007 讲](/guide/first-call)说过 assistant 带 `tool_calls` 时 content 为 null；摘要时别把它改成空串。

## 摘要本身也要可验证

摘要写完别直接扔进上下文，先跑两条断言：摘要后消息链通过服务端格式校验（配对完整、角色合法）、用同一批 20 道题对比压缩前后的规则遵守率与事实召回率。若第二条明显下降，说明摘要丢掉了关键约束，要改摘要模板而不是调低压缩比例。

还有一类隐蔽损失：摘要把「工具返回的原始数值」改写成「查到了订单状态」，下游就没法再基于数值做计算了。保留数值或保留产物路径，是[第 077 讲](/deep/workspace) Workspace 与[第 093 讲](/multimodal/evidence-chart)「每个数字可追溯」的共同要求。

**保持配对的消息裁剪**

```ts
function trim(messages: Msg[], keepLast = 6) {
  const head = messages.filter(m => m.role === 'system')
  const tail = messages.slice(-keepLast * 2)
  const middle = messages.slice(head.length, messages.length - tail.length)
  const protectedIds = new Set(
    tail.filter(m => m.role === 'tool').map(m => m.tool_call_id)
  )
  const kept = middle.filter(m => m.role !== 'tool' || protectedIds.has(m.tool_call_id))
  return [...head, summaryMessage(kept), ...tail]
}
```

> 摘要里必须保留「哪些约束仍然生效」，否则模型会开始无视最初的边界。

<ContextBudget title="压缩前后对比预算" :limit="4096" />

<Quiz no="S-051" q="裁剪时最容易造成请求直接报错的是？" :options='["删掉 system","只删 tool 结果却留下对应的 tool_calls","把 temperature 调低","减少 TopK"]' answer="1" explain="很多实现要求 `assistant(tool_calls)` 与 tool 消息严格配对，残缺会被 API 拒绝。" />

**裁剪规则与违反后果**

| 规则 | 违反后的具体报错/现象 |
| --- | --- |
| system 常驻 | 模型开始无视最初约束 |
| `tool_calls` 与 tool 成对 | 接口报 invalid messages |
| 最近 N 轮完整 | 关键上下文被过早压缩 |
| 摘要保留完成判据 | 模型自评完成或反复重做 |
| 触发写进 Trace | 答案变化无法复盘 |

<Callout type="warn" title="删掉 tool 结果却留下 assistan" text="删掉 tool 结果却留下 assistant 的 `tool_calls`，下一次请求会被接口直接拒绝；摘要写成抒情总结，完成判据与早期约束会一起消失。" />
