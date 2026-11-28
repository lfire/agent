---
title: 第 058 讲 · LangChain 1.x 组件协议与 Runnable
description: 能解释 Runnable 接口为什么让组件可以任意组合
---

<StageHeader stage="L7 · 框架与源码" level="★★★★" time="35 分钟" goal="能解释 Runnable 接口为什么让组件可以任意组合" prereq="057" />

# 第 058 讲 · LangChain 1.x 组件协议与 Runnable

> LangChain 的核心不是某个 Agent 类，而是一套统一调用协议：invoke / batch / stream / 配置透传。

## 统一调用协议带来三个好处

模型、提示词模板、解析器、检索器都实现 Runnable，因此可以用同样的 invoke/stream 调用并串成管道。配置（回调、标签、超时、最大并发）沿链传递，Trace 与回调也因此能统一挂载。

代价是抽象层：出问题时需要知道当前这一层到底包了什么，所以调试要习惯打印中间结果，而不是只看链尾。

模型、提示词模板、解析器、检索器都实现 Runnable，于是同一个 invoke / batch / stream 可以作用在任意节点上。第一个好处是可单测：链出问题时把某个节点单独 invoke，打印中间快照，不必把整条链当黑盒重跑。

第二个好处是配置透传：callbacks、tags、超时、`maxConcurrency` 沿链传递，Trace 与回调可以统一挂载在一处，而不是每个组件各写一份。第三个好处是组合：prompt.pipe(model).pipe(parser) 把三段职责显式串起来，替换任意一段不影响其它段。

代价是抽象层会藏住中间状态。调试习惯要跟着变：先在每个节点后打印一次快照，再看链尾输出；batch 一定要显式设 `maxConcurrency`，默认并发可能一次打满外部 API 配额，收获一堆 429。

自定义 Runnable 只需实现 `invoke(input, config)`：把输入转成上游需要的形状、调用下层、把结果包装回约定格式，并把 tags 与 callbacks 透传。写完后单独 invoke 一次，断言输出 schema 不变，再挂进链里跑 batch 与 stream。三个模式都过了，这个组件才算真的符合协议。

批量调用要显式设 `maxConcurrency`：默认并发可能一次打满外部 API 配额，batch 看起来更快，实际收获一堆 429。把 batch 大小与并发上限一起写进配置，才能和[第 045 讲](/runtime/budget)的执行预算对上。

配置透传也要防泄漏：callbacks 里若挂了打印完整请求体的调试回调，上线后会把密钥写进日志。给回调加环境开关，生产环境只允许结构化摘要。把这条写进组件封装层，比靠每个调用点自觉更可靠。

## Runnable 为什么能让组件任意组合

核心不是某个基类，而是一个**统一调用约定**：每个组件都实现 `invoke(input, options)` → output，并可选地提供 stream / batch / transform。只要遵守这个约定，提示词模板、模型、输出解析器、检索器、甚至一个普通函数都能串成同一条链，因为它们对上下游而言长得一样。

一个具体例子：`promptTemplate.invoke({ question })` 返回 messages；`model.invoke(messages)` 返回 AIMessage；`parser.invoke(AIMessage)` 返回字符串。三者类型不同，但都满足 invoke 约定，因此可以被同一个 `|` 管道连接。[第 059 讲](/frameworks/lcel)的 LCEL 就是把这个约定变成可组合的语法。

**统一约定下的三个组件**

```js
const prompt = {
  invoke: ({ question }) => [
    { role: 'system', content: '只依据资料回答' },
    { role: 'user', content: question }
  ]
}
const model = { invoke: async messages => llm(messages) }
const parser = { invoke: msg => String(msg.content ?? '').trim() }
// 三者都能被同一套 pipe / withFallback / batch 包装
```

> 这里用最朴素的形状演示协议；真实框架里 Runnable 还带配置传播与流式事件。

## 统一约定的代价在哪

把万物塞进 `invoke(input)` → output，会让「需要多个输入源」「需要中途暂停」「需要访问历史状态」的组件变得别扭。比如人工审批要等待几小时，就不是一次 invoke 能表达的；这也是[第 065 讲](/workflow/why-workflow)要区分「一次请求」与「一个可暂停的业务对象」的原因。

另一个代价是错误被抽象掉：管道里某一环抛错，若框架统一包装成 ChainError 而没保留原始 `error_code`，[第 047 讲](/runtime/failure-recovery)的恢复策略表就无从按类型分支。选型时要专门验证：框架的错误对象里能否拿到自定义 code 与 retryable 字段。

**同一接口，三种用法**

```ts
const chain = prompt.pipe(model).pipe(parser)
await chain.invoke({ question: '什么是 Agent？' })
await chain.batch([{ question: 'A' }, { question: 'B' }], { maxConcurrency: 2 })
for await (const chunk of await chain.stream({ question: '解释 MCP' })) {
  process.stdout.write(String(chunk))
}
```

> stream 是后面做「思考过程可视化」的基础。

<FillBlank tpl="Runnable 统一的三个典型方法是 invoke / batch / ___；配置通过 ___ 沿链传递。" answers="stream|RunnableConfig" hint="一个用于流式，一个用于回调与超时" explain="统一协议是回调、Trace 与中间件能插入的前提。" />

<Callout type="tip" title="调试习惯" text="链出问题时先在每个节点后打印中间快照，再看链尾输出。统一接口的好处是任何节点都能单独 invoke，不必把整条链当成黑盒重跑。" />

**三种调用方式各自的坑**

| 方式 | 适合 | 容易踩的坑 |
| --- | --- | --- |
| invoke | 单次请求 | 失败即抛，无批量隔离 |
| batch | 批量任务 | 默认并发过高触发 429 |
| stream | 逐字输出 | 把生成内容与状态更新混为一谈 |

<ConceptDiagram type="flow3" title="Runnable 的三种调用" labels="invoke 单次|batch 批量|stream 流式" caption="统一接口是回调、Trace 与中间件能插入的前提" />

<Callout type="warn" title="只看链尾输出" text="只看链尾输出，中间节点被抽象藏住，排错只能靠猜；batch 不设 `maxConcurrency`，一次就会打满外部配额收一堆 429。" />
