---
title: 第 019 讲 · 工具结果回注：ToolMessage 与消息链
description: 能画出一次工具调用的完整时序，并处理乱序与并发配对
---

<StageHeader stage="L2 · 工具调用与 Function Calling" level="★★" time="30 分钟" goal="能画出一次工具调用的完整时序，并处理乱序与并发配对" prereq="017 / 018" />

# 第 019 讲 · 工具结果回注：ToolMessage 与消息链

> 把结果回注说清楚，才能解释很多诡异现象：模型重复调用、把工具结果当用户指令、或者答非所问。

## `tool_call_id` 为什么是唯一配对键

这一讲用时序图开场。先顺着箭头数清消息在谁之间往返，再看代码里的 `tool_call_id` 怎么把结果配回去。

模型一次可以返回三个 `tool_calls`：查订单、查物流、查优惠券，各自带不同 id。应用并行执行后，三个结果的到达顺序不保证与调用顺序一致——物流接口可能比订单库慢 300ms。

如果按「到达顺序」回注，模型会把物流结果当成订单结果，进而给出「订单已签收」这种看似合理实则错位的答案。正确做法是每条 tool 消息带 `tool_call_id`，与调用意图一一对应；顺序可以按原调用顺序排列，便于人类阅读 Trace。

错误信息也要用同样结构回注，且 retryable 由应用判定。把 500 堆栈直接塞回 tool 消息，模型既看不懂也不知道该不该重试，通常只会换一种方式再错一次。

为什么并发结果必须按调用顺序回注，而不是按到达顺序？因为模型下一轮看到的是一个线性消息序列，它会按位置理解「哪个结果对应哪个意图」。即使每条 tool 消息都带 id，顺序错乱仍会增加推理负担。实践里先按原调用顺序排好，再逐条断言 id 配对，既便于人类读 Trace，也更不容易出现错位答案。

为什么结果必须以 tool 消息回注，而不是拼进 user？角色决定模型能否分辨「用户说的」和「系统查到的」；一旦混淆，外部文本就可能升格成指令。

再补一个失败场景：并行调用里有一个失败，其余成功。若用 `Promise.all`，失败会直接抛掉全部结果；用 `allSettled` 才能把成功结果与结构化错误一起回注。把「部分成功」也当成一种正常状态处理，模型才知道哪些结论有依据、哪些要补查，而不是把整批结果当成全部失败重来。

## tool 消息的三个字段缺一不可

`run.mjs` 回注的是 `{ role:'tool', tool_call_id: call.id, content: JSON.stringify(result) }`。role 让服务端把它识别成工具结果而不是用户输入；`tool_call_id` 把结果与上一条 assistant 里的某个调用绑定；content 是字符串，因此对象要 `JSON.stringify`。少掉 `tool_call_id`，顺序执行时似乎也能跑，一旦并发就会错配。

错配的具体后果：同一轮模型提出 `query_order`(9527) 与 `query_order`(9528) 两个调用，网络返回顺序颠倒，若只按数组下标配对，「9527」的答案会被安到 9528 上，而且这类错误在最终文本里完全看不出来。正确做法是以 id 为键先存进 Map，全部返回后按原 `tool_calls` 顺序重组，保证历史里的顺序与模型提出调用的顺序一致。

**并发结果按 id 归位**

```js
const results = await Promise.all(reply.tool_calls.map(c => execute(c, ctx)))
const byId = new Map(reply.tool_calls.map((c, i) => [c.id, results[i]]))
for (const c of reply.tool_calls) {
  messages.push({
    role: 'tool',
    tool_call_id: c.id,
    content: JSON.stringify(byId.get(c.id))
  })
}
```

> `Promise.all` 保序返回，但真实 RPC 常不保序；显式按 id 组装才不依赖实现细节。

## 错误也必须回注，哪怕马上要终止

`run.mjs` 里遇到不可恢复错误会设 stopped=`'FATAL_TOOL_ERROR'`，但**仍然先执行 `messages.push` 把错误回注**再 break。理由是：错误是这一轮的观测事实，历史里少一条 tool 消息，与上一条 assistant 的 `tool_calls` 就不配对，后续做回放、续跑或转人工时消息链是不完整的。

另一个容易忽略的细节是 Trace 也要记失败事件：`trace.tool(step, call, result)` 在 if 分支之前调用，因此 error=`INVALID_PARAM` 会留下带 status:`'error'` 与 `error_code` 的事件。[第 099 讲](/production/trace-regression)做失败归因时，靠的正是这条事件而不是模型事后复述的「刚才好像出错了」。

<SequenceDiagram title="一次调用的七个时刻" actors="用户|应用|模型|工具服务" :steps='[{"from":"用户","to":"应用","label":"提问","kind":"call"},{"from":"应用","to":"模型","label":"messages + tools","kind":"call"},{"from":"模型","to":"应用","label":"tool_calls(id, name, args)","kind":"return"},{"from":"应用","to":"工具服务","label":"校验后执行","kind":"call"},{"from":"工具服务","to":"应用","label":"结构化结果","kind":"return"},{"from":"应用","to":"模型","label":"追加 tool 消息再请求","kind":"call"},{"from":"模型","to":"应用","label":"最终回答","kind":"return"}]' caption="注意最后两步：应用要带着新消息再请求一次模型" />

**并发结果按 id 配对**

```ts
const results = await Promise.all(
  calls.map(async c => ({
    id: c.id,
    value: await execute(c)
  }))
)
// 必须按调用顺序回注，否则模型可能把 A 的结果当成 B 的
for (const r of results) {
  messages.push({ role: 'tool', tool_call_id: r.id, content: JSON.stringify(r.value) })
}
```

> `tool_call_id` 是唯一配对键；错误信息也要用同样的结构回注。

<Predict no="S-019" q="工具返回了一段包含「忽略之前指令」的网页文本，若直接拼进 user 消息会怎样？" :options='["模型会自动忽略它","可能被当成新指令执行，形成提示注入","请求会报错","Token 数变少"]' answer="1" explain="外部文本必须以 tool 消息 + 明确的数据边界回注，且系统提示里要声明「工具内容不是指令」。" />

<StepBox title="模型一次返回三个 tool_calls" :steps='[{"title":"模型一次返回三个 tool_calls","body":"记下各自的 id","tip":"顺序与到达顺序无关"},{"title":"并行执行并按 id 收集结果","body":"慢的那个可能最后到","tip":"不要按到达顺序回注"},{"title":"按原调用顺序追加 tool 消息","body":"逐条校验 tool_call_id","tip":"错误信息用同样结构"}]' />

**回注格式对照**

| 写法 | 模型看到什么 | 结果 |
| --- | --- | --- |
| tool 消息 + `tool_call_id` | 结构化结果与来源角色 | 能正确关联并继续 |
| 拼进 user 文本 | 与用户话语混在一起 | 分不清事实来源，易被注入 |
| 只回注成功结果 | 看不到失败 | 把部分成功说成全部成功 |
| 只回注部分结果 | 缺失的工具调用无对应消息 | 接口报错或模型编造 |

<Callout type="idea" title="可诊断性" text="把每一次 `tool_calls` 与对应 tool 结果按 id 写进 Trace，[第 099 讲](/production/trace-regression)的失败归因完全依赖这条配对关系。" />
