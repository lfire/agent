---
title: 第 007 讲 · 第一次调用：手写一条最小 messages 请求
description: 不用任何框架，手写一次模型调用并读懂请求与响应里的每个字段
---

<StageHeader stage="L0 · 建立地图" level="★" time="35 分钟" goal="不用任何框架，手写一次模型调用并读懂请求与响应里的每个字段" prereq="006" />

# 第 007 讲 · 第一次调用：手写一条最小 messages 请求

> 框架再复杂，底层也只是往一个 HTTP 端点发 messages 数组。下面是为逐行讲解精简过的片段；完整可运行版本在 `examples/starter/`（`llm.mjs` + `config.mjs`），零密钥即可跑通。

## 请求体与响应体逐字段拆开

这一讲直接给一段逐行代码。建议先点开左侧行号看第一遍，再对照右侧说明；想立刻跑起来，用[第 006 讲](/guide/setup)装好的起步工程。

model 决定用哪个模型快照，工程上必须和评测记录一起存档：同一段提示词换模型后效果变了，没有这一项就无法归因。messages 是模型唯一的任务输入载体，它没有内存，所谓「记住了」只是应用把历史重新拼进这个数组。

temperature 缩放模型输出的原始分数，0 适合结构化抽取与工具参数，0.7 以上适合创意文案。stream 决定是否逐段返回：不开时用户要等整段生成完，开了之后可以把首包延迟压到几百毫秒，但前端要能处理分片。tools 字段是后面几讲的主角，它把「可以做哪些动作」以 JSON Schema 形式告诉模型。

一个常被忽略的细节：请求里少写一个字段通常不会报错，只会让行为悄悄变化。所以生产代码里要把「完整请求体」作为一条结构化事件写进 Trace，而不是只记最终答案。

choices[0].message.content 是回答文本，但遇到工具调用时它可能是 null，真正的意图在 `tool_calls` 里。choices[0].finish_reason 说明这次生成为什么结束：stop 是正常结束，length 是被最大长度截断（答案可能不完整），`tool_calls` 是模型请求调用工具，`content_filter` 是被安全策略拦下。

usage 里 `prompt_tokens` 与 `completion_tokens` 分开计价，后者通常更贵；`total_tokens` 是后面所有成本估算与预算守卫的输入。id 用于把一次请求与日志、账单、用户会话关联起来。

把这四个字段写成一张检查表，出问题时按表核对，比反复改提示词有效得多。

为什么先手写裸调用而不是直接用框架？框架会把请求体与响应字段藏起来，出问题时你连 usage 和 `finish_reason` 都看不见。先看清底层，后面读任何抽象都不慌。

还有一个常被忽略的字段是 `stream_options`：开启流式后，有些接口默认不返回 usage，要显式请求才会带上。没有 usage，成本与预算守卫就失去了输入，后面[第 045 讲](/runtime/budget)的所有硬限制都会退化成只能数步数。第一次接通接口时就把 usage 是否随流式返回验证清楚，比上线后补账单便宜得多。

## 一条请求里每个字段各管什么

去掉框架手写一次：messages 是有序数组，role 决定这条内容的权限级别；system 放稳定约束，user 放本轮输入，assistant 放模型历史输出，tool 放工具结果。model 与 temperature 控制生成行为；tools 是一组 JSON Schema 声明，告诉模型「可以调用什么、参数长什么样」——注意它只是声明，真正的执行永远在应用侧。stream 决定是整段返回还是逐块推送。

响应里 choices[0].message 可能有 content、`tool_calls` 或两者之一；`finish_reason` 是 stop（该收束）、`tool_calls`（该执行工具）、length（被上下文或输出上限截断）三类中至少一类。usage 的 `prompt_tokens` / `completion_tokens` / `total_tokens` 是后面 009 讲算钱、102 讲做成本账单的唯一数据源。第一次调用最值得练的不是「让它回答对」，而是把这几个字段逐个打印出来看一眼。

**不用 SDK 的最小请求**

```js
const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`
  },
  body: JSON.stringify({
    model: cfg.model,
    temperature: 0,
    messages: [
      { role: 'system', content: '只用工具获取事实，不得编造。' },
      { role: 'user', content: '订单 9527 发货了吗？' }
    ]
  })
})
const choice = (await res.json()).choices[0]
console.log({ content: choice.message.content, finish_reason: choice.finish_reason })
```

> `examples/starter/llm.mjs` 的 `makeRealLlm` 就是这段的规范化版本；先看懂这段再去看它。

## 把三种 `finish_reason` 分别处理掉

stop：把 content 作为答案，并做一次事实校验（本轮答案声称的动作，Trace 里有没有对应的成功工具事件）。`tool_calls`：解析每个调用的 name 与 arguments，交给工具层校验执行，把结果以 role=tool 且带 `tool_call_id` 的消息回注，然后**再调一次模型**——很多初学者漏掉最后这一步，于是工具白调了。length：不要直接把截断内容当答案，要么压缩历史重试，要么明确告诉用户「本轮上下文不足」。

还有一个容易踩的细节：assistant 带 `tool_calls` 时，content 常常是 null，回注历史时不能把它写成空字符串丢掉字段，否则有些服务端会拒绝后续带 tool 结果的消息链。`run.mjs` 的 `assistantMessage()` 专门处理了这一点：content 用 ?? null 保留，`tool_calls` 逐个映射成 `{ id, type, function }` 结构。019 讲会完整画出这条链。

<LineByLine title="最小调用逐行讲解" code="const body = {\n  model: process.env.MODEL_NAME,\n  messages: [\n    { role: &#x27;system&#x27;, content: &#x27;你是严谨的技术助手，只回答被问到的问题。&#x27; },\n    { role: &#x27;user&#x27;, content: &#x27;用一句话解释什么是 Agent。&#x27; }\n  ],\n  temperature: 0.2\n}\nconst res = await fetch(`${process.env.OPENAI_BASE_URL}/chat/completions`, {\n  method: &#x27;POST&#x27;,\n  headers: {\n    &#x27;Content-Type&#x27;: &#x27;application/json&#x27;,\n    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`\n  },\n  body: JSON.stringify(body)\n})\nconst data = await res.json()\nconsole.log(data.choices[0].message.content)" notes="模型名从配置读，避免散落在代码里|messages 是唯一的任务输入载体|system 定义行为边界，user 是当前请求|temperature 压低让输出更稳定|端点用环境变量拼接，方便切供应商|必须显式声明 JSON 与鉴权头|请求体序列化|响应是结构化对象，不是纯文本|真正要读的是 choices[0].message" />

<OutputBox title="猜一猜响应里还有什么" output="{\n  &quot;id&quot;: &quot;chatcmpl-...&quot;,\n  &quot;choices&quot;: [{ &quot;index&quot;: 0, &quot;message&quot;: { &quot;role&quot;: &quot;assistant&quot;, &quot;content&quot;: &quot;...&quot; }, &quot;finish_reason&quot;: &quot;stop&quot; }],\n  &quot;usage&quot;: { &quot;prompt_tokens&quot;: 38, &quot;completion_tokens&quot;: 24, &quot;total_tokens&quot;: 62 }\n}" note="usage 是后面做成本与预算的基础；finish_reason 决定这次生成是正常结束还是被长度截断。" guess="true" />

<FillBlank tpl="响应里记录 Token 消耗的字段是 ___；判断生成是否正常结束要看 ___。" answers="usage|finish_reason" hint="一个在顶层，一个在 choices 里" explain="这两个字段是后面执行预算、成本归因与截断重试的入口。" />

<Exercise title="动手：让它返回结构化结果" task="在 examples/starter/llm.mjs 的 chatJson() 基础上，故意让 stub 返回一段坏 JSON，观察带上限的修复重试；打印两次 usage 差异。" hints="`JSON.parse` 要包在 try 里|重试时不要悄悄丢掉第一次的失败|用 `examples/starter/run.mjs` --stub 先跑通主流程" solution="node examples/starter/run.mjs --stub；再在 llm.mjs 的 chatJson() 里把 maxRetry 从 1 改成 0，对比「能修复」与「达上限安全失败」两种结果。" explain="这一步已经在做「结果校验 + 失败恢复」，[第 012 讲](/llm/structured-output)会把它系统化。" />

<Callout type="note" title="片段与工程" text="本讲 LineByLine 里的代码省略了 import 与配置读取，方便一屏看完。要做到「复制就能跑」，请用 `examples/starter/` 工程；[第 006 讲](/guide/setup)已经把它装好并验证过。" />

**`finish_reason` 取值与工程动作**

| 取值 | 含义 | 应用该怎么处理 |
| --- | --- | --- |
| stop | 正常结束 | 直接交付答案 |
| length | 被最大长度截断 | 提示不完整并重试或分段生成 |
| `tool_calls` | 请求调用工具 | 进入执行与结果回注流程 |
| `content_filter` | 被安全策略拦截 | 不重试，记录审计并给用户明确提示 |

**响应里要盯住的四个字段**

| 字段 | 位置 | 用途 |
| --- | --- | --- |
| usage | 顶层 | Token 消耗，成本与预算入口 |
| `finish_reason` | choices[0] | 判断是否被长度截断 |
| `message.content` | choices[0] | 真正要读的回答 |
| id | 顶层 | 按请求排查日志 |

<KnowledgeCard title="先把裸调用跑通" points="一次调用的输入是 messages 数组|system 管边界，user 管本次任务|usage 与 finish_reason 必须记录" pitfalls="把 API Key 写进源码|只取 content 不看 finish_reason" summary="先把裸调用跑通，再加框架。" />
