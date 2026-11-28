---
title: 第 061 讲 · createAgent 控制流：模型节点、工具节点、消息回注
description: 能画出一次 invoke 在图里的完整流转，并解释条件边如何决定终止
---

<StageHeader stage="L7 · 框架与源码" level="★★★★★" time="40 分钟" goal="能画出一次 invoke 在图里的完整流转，并解释条件边如何决定终止" prereq="060" />

# 第 061 讲 · createAgent 控制流：模型节点、工具节点、消息回注

> 把框架黑盒拆成三个节点 + 一条条件边，前面的手写 Runtime 知识就能直接迁移过来。

## 三个节点加一条条件边

先用时序图把黑盒拆开：模型节点、条件边、工具节点。看懂这三者之间的箭头，后面的流式事件才有意义。

入口把 `state.messages` 交给模型节点；模型返回 AIMessage，可能带 `tool_calls`。条件边检查有没有 `tool_calls`：有 → 进工具节点；工具节点把 ToolMessage 回注到 state，再回到模型节点；没有 → END。

这就是[第 017 讲](/tools/function-calling-loop)手写循环的图化版本。区别在于终止条件固化在图结构里，模型绕不过去；而额外的步数预算、Token 限额仍要 middleware 补上，框架不会因为「有 END」就自动帮你控成本。

流式事件要分开读：messages 模式给的是生成内容，适合逐字输出；updates 模式给的是节点状态变化，适合渲染「正在调用哪个工具」。两者混用会让前端重复渲染或漏掉工具节点。

为什么终止条件放在条件边而不是提示词？图结构是程序判定的，模型绕不过去；提示词会随上下文变长被稀释，「请适时停止」不是可靠约束。

条件边里的判断函数要纯：只读 state，不查外部服务、不依赖时间。否则同一份输入在图里可能走不同分支，回放就失去意义。把判断函数单测覆盖高/低风险与边界值三类，图的确定性才有保障。

## 一次 invoke 在图里怎么流转

固定脚本轨迹分三段：入口进 model 节点，返回带 `tool_calls` 的 AIMessage；条件边读到 `tool_calls` 非空，转 tools 节点批量执行并产出 ToolMessage；再回到 model 节点，这次没有 `tool_calls`，条件边指向 `__end__`，返回最终 state。若把条件边写反（有 `tool_calls` 就直接结束），会出现「工具声明了却一次都没执行」这种极难察觉的故障。

与自研 Runtime 逐项对照：model 节点对应 `trace.emit model.call`、tools 节点对应 `execute()` + 回注、条件边对应 `if (!reply.tool_calls?.length)`、`__end__` 对应 `verify.ok` 与 checkpoints。第 041 / 044 / 048 讲的内容在这里全部复用，只是换了实现位置。

**条件边的判定逻辑**

```js
function route(state) {
  const last = state.messages.at(-1)
  return last?.tool_calls?.length ? 'tools' : '__end__'
}
graph.addConditionalEdges('model', route, { tools: 'tools', __end__: '__end__' })
graph.addEdge('tools', 'model')
```

> 把 route 改成永远返回 `'__end__'`，就能复现「一次工具都不执行」的故障。

## 流式事件与终止条件

流式输出让前端逐块看到 token，但要注意**事件顺序**：模型节点开始、工具调用提出、工具执行完成、模型再次开始、最终答案，五类事件要带同一个 `run_id` 与递增 step，否则前端会交错显示。[第 088 讲](/multi/ag-ui-trust)的 AG-UI（面向前端的结构化事件流协议）会把这件事标准化。

终止条件不能只看「模型不再提工具」。还要叠加：步数上限、Token 预算、重复动作检测、以及[第 044 讲](/runtime/plan-state)的业务完成判据。框架给的是图上的终止边，业务给的是「什么算完成」，两者缺一都会在长任务里出问题。

## 改一处条件边，复现「一次工具都没执行」

实验：把 `route(state)` 改成永远返回 `'__end__'`，用固定脚本跑一次 invoke。期望输出是最终答案里出现了「已查询订单」之类的话，但 Trace 里 `tool.call` 事件数为 0。这个组合正是[第 044 讲](/runtime/plan-state) `CLAIM_WITHOUT_EVIDENCE` 要拦的形状，只是这次故障发生在图结构层而不是答案层。

修回条件边后，同一脚本应产生 1 条 `tool.call` 与 1 条 ToolMessage，messages 长度从 3 变 5。把这两个数字写成断言放进 CI，以后任何人改动条件边都会被立刻发现。排查顺序也因此固定：先看编译后的边列表，再看本次 invoke 的事件数，最后才看模型输出。

**结构断言：有工具声明就必须有工具事件**

```js
const out = await agent.invoke({ messages }, { configurable: { thread_id } })
const toolEvents = trace.events.filter(e => e.type === 'tool.call')
console.assert(TOOLS.length > 0 && toolEvents.length > 0, '条件边可能被写反')
console.assert(out.messages.length >= 5, '工具结果没有回注')
```

> 两个断言分别覆盖「有没有执行」与「有没有回注」，对应[第 019 讲](/tools/tool-message)。

<SequenceDiagram title="一次调用的图内流转" actors="入口|模型节点|条件边|工具节点" :steps='[{"from":"入口","to":"模型节点","label":"state.messages","kind":"call"},{"from":"模型节点","to":"条件边","label":"AIMessage(可能含 tool_calls)","kind":"return"},{"from":"条件边","to":"工具节点","label":"有 tool_calls → 继续","kind":"call"},{"from":"工具节点","to":"模型节点","label":"ToolMessage 回注到 state","kind":"call"},{"from":"条件边","to":"入口","label":"无 tool_calls → END","kind":"return"}]' caption="条件边就是[第 017 讲](/tools/function-calling-loop)那个「是否有工具调用」的分支" />

**流式事件里能读到什么**

```ts
for await (const [mode, chunk] of await graph.stream(input, {
  streamMode: ['updates', 'messages']
})) {
  if (mode === 'messages') renderToken(chunk) // 逐 Token 输出
  if (mode === 'updates') console.log('节点状态更新:', Object.keys(chunk))
}
```

> updates 适合做「思考过程」展示，messages 适合做逐字输出。

<Quiz no="S-061" q="条件边判断「无 `tool_calls` → END」，这说明终止条件本质上是？" :options='["模型自己决定不说话","程序化的图结构判断","提示词写得足够长","工具数量为 0"]' answer="1" explain="框架把终止条件固化在图结构里，这正是它比裸循环可靠的地方；额外预算仍需 middleware 补上。" />

**一次 invoke 的五个时刻与可观察事件**

| 时刻 | 图内位置 | Trace 事件 |
| --- | --- | --- |
| 1 | 入口 → 模型节点 | `model.call` 请求 |
| 2 | 模型节点 → 条件边 | `model.call` 响应 |
| 3 | 条件边 → 工具节点 | `tool.call` 开始 |
| 4 | 工具节点 → 模型节点 | `tool.call` 结果 + 回注 |
| 5 | 条件边 → END | verify + `run.finished` |

<Callout type="idea" title="别把 `streamMode` 当日志" text="messages 模式给的是生成内容，updates 模式给的是节点状态变化。思考过程可视化用后者，逐字输出用前者；两者混用会让前端重复渲染或漏掉工具节点。" />
