---
title: 第 059 讲 · LCEL 与可组合运行时
description: 能用 LCEL 组合一条带失败处理与并行的链
---

<StageHeader stage="L7 · 框架与源码" level="★★★★" time="30 分钟" goal="能用 LCEL 组合一条带失败处理与并行的链" prereq="058" />

# 第 059 讲 · LCEL 与可组合运行时

> LCEL 把「管道」写成声明式表达式，同时保留每个节点的可替换性。

## 一条并行分支链的数据怎么流动

LCEL 表达的是数据流动，不是业务状态。审批状态、预算、租户这些确定性问题仍要放在显式 state 与外部存储里；把链写得很漂亮却把业务事实藏在中间变量里，是后期最难维护的形态。

`RunnableSequence.from` 的第一个元素是对象：policy 分支走 retriever → `promptA` → model，orders 分支走 `lookupOrders`，question 分支直接透传输入。框架等三个分支都完成后，把结果合并成一个对象再交给下一个节点。

把互不依赖的检索放在链首并行，能缩短墙钟时间；但反过来把生成节点并行，就会引入状态合并问题。`promptB.withFallbacks([simplePrompt])` 表示降级换实现，`model.withRetry` 表示失败重试，JsonOutputParser 负责把文本收敛成结构。

最容易忽略的是输出契约：降级节点换掉的是实现，不是返回值类型。如果降级后下游解析器拿到的结构变了，整条链会在最不显眼的地方崩掉。所以每次加 `withFallbacks` 都要补一条「降级后 schema 仍成立」的测试。

一条链的单元测试可以拆成三份：prompt 模板用固定输入断言渲染结果；parser 用合法与非法两段文本断言解析/修复；整链用 stub 模型跑一次并断言输出 schema。三份都不启动真实模型，CI 里几秒跑完；只有集成测试才接真模型，且固定 fixture 与采样参数。

LCEL 的降级节点要保持输出契约：`withFallbacks` 换掉的是实现，不是返回值类型。

为什么并行分支要放在链首？先把互不依赖的检索并行掉，再进入串行生成，才能缩短墙钟时间又不破坏顺序依赖；反过来并行生成只会让状态合并变复杂。

并行分支的失败也要定义：是等全部完成，还是任一失败就整链失败？用 `allSettled` 时要在下一个节点显式处理 rejected 分支，否则下游拿到 undefined 会在解析器里爆掉。给「部分分支失败」写一条用例，断言降级后输出契约仍成立。

## 用管道拼一条带失败处理的链

LCEL 的写法形如 `const chain = prompt.pipe(model).withFallback(fallbackModel).pipe(parser)`，可读性来自「数据从左往右流」。三条实用能力都由同一套 Runnable 约定派生：并行分支（把一份输入同时送给两个组件再合并）、失败回退（`withFallback`）、批量（batch，让有限并发受控）。

但「可读」不等于「可靠」。管道把执行顺序写在表达式里，[第 042 讲](/runtime/trace)要求的逐步 Trace 就必须显式打开回调或自己加包装，否则出问题时只能看到整条链的最终结果。这一点在工程评审里要提前约定：每个组件在 invoke 前后 emit 一条带 step 与耗时的事件。

**管道 + 回退 + 显式埋点**

```js
const traced = (name, runnable) => ({
  async invoke(input, opts) {
    const t = Date.now()
    try {
      return await runnable.invoke(input, opts)
    } finally {
      trace.emit({ step, type: 'component', name, ms: Date.now() - t })
    }
  }
})
const chain = traced('prompt', prompt)
  .pipe(traced('model', model).withFallback(fallbackModel))
  .pipe(traced('parser', parser))
```

> finally 里埋点，失败也留痕；与[第 031 讲](/mcp/build-mcp-server)的审计写法一致。

## 管道什么时候不够用

三条信号：需要根据中间结果**循环**（[第 041 讲](/runtime/react-loop)的 ReAct）、需要分支后再汇合并保留状态（[第 063 讲](/frameworks/langgraph-state)的状态图）、需要跨请求暂停与恢复（[第 068 讲](/workflow/human-approval)的人工审批）。出现任一条，就该从链升级到图或工作流，而不是往管道里塞越来越多的条件判断。

降级也要验证：换链之后下游解析器拿到的结构变了，整条链会在最不显眼的地方崩掉。用[第 012 讲](/llm/structured-output)的 schema 校验 + 固定评测集跑一遍才能确认「回退」真的是回退而不是换了种输出格式。

## 并行分支与 batch 的实测对照

同一条链处理 20 条问题：串行逐条 invoke 约 20×620ms=12.4s；用并行分支把 20 条一次展开约 1.9s（受下游并发上限约束）；用 batch 并设置 `maxConcurrency=5` 约 3.1s。三者答案完全一致，但失败表现不同：并行分支里任一条抛错会让整批失败，batch 能逐条收集成功与失败。

所以交互路径优先 batch 而不是无限并行：既能压延迟，又能保留单条失败信息。再用 20 条固定样本跑一次，断言开启并行前后六个维度分数不变——若「停止条件」一维下降，多半是并发下 Trace 的 step 编号重复，导致预算统计错乱。

**带并发上限的批量调用**

```js
const results = await chain.batch(inputs, { maxConcurrency: 5, returnExceptions: true })
const failed = results.filter(r => r instanceof Error)
trace.emit({ type: 'batch', total: results.length, failed: failed.length })
if (failed.length)
  return { partial: true, succeeded: results.filter(r => !(r instanceof Error)) }
```

> `returnExceptions` 让单条失败不拖垮整批，与[第 020 讲](/tools/parallel-calls)的部分失败处理一致。

**并行分支 + 回退**

```ts
const chain = RunnableSequence.from([
  {
    policy: retriever.pipe(promptA).pipe(model),
    orders: RunnableLambda.from(lookupOrders),
    question: input => input.question
  },
  promptB.withFallbacks([simplePrompt]),
  model.withRetry({ stopAfterAttempt: 2 }),
  new JsonOutputParser()
])
const result = await chain.invoke(
  { question },
  { callbacks: [tracer], tags: ['lesson-059'] }
)
```

> 并行分支会在进入下一节点前合并结果；tags 让 Trace 可按实验分组。

<Quiz no="S-059" q="`withFallbacks` 最适合解决哪类问题？" :options='["模型永久不可用时的业务降级","让输出更有创意","减少 Token 消耗","提高检索召回"]' answer="0" explain="回退是可靠性工具，不是效果优化工具；它要保证降级后输出契约仍然成立。" />

<ConceptDiagram type="flow3" title="LCEL 管道" labels="prompt 模板|model 模型|parser 解析器" caption="每个节点都能单独 invoke，调试时不必把整条链当黑盒" />

**链上三个增强点的作用域**

| 增强 | 作用对象 | 不该用来解决 |
| --- | --- | --- |
| `withFallbacks` | 单个节点的实现 | 输出契约变化 |
| `withRetry` | 偶发失败 | 业务规则拒绝 |
| OutputParser | 文本 → 结构 | 模型能力不足 |

<Quiz no="S-059-B" q="链里某个节点偶发失败，最合适的处理是？" :options='["重写整条链以避开异常节点","包装该节点并保持输出契约","提高 temperature 重新生成一次","把错误吞掉并返回空结果"]' answer="1" explain="局部可靠性只需包装局部节点；关键是降级后的输出仍满足下游 schema。" />
