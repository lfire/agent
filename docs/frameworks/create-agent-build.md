---
title: 第 060 讲 · createAgent：状态构建与图编译
description: 能追踪 createAgent 从参数到可执行图的构建链路
---

<StageHeader stage="L7 · 框架与源码" level="★★★★★" time="40 分钟" goal="能追踪 createAgent 从参数到可执行图的构建链路" prereq="059" />

# 第 060 讲 · createAgent：状态构建与图编译

> `createAgent` 并不神秘：它把模型、工具、提示词、状态 schema 与中间件编译成一张状态图。

<ArchBlueprint title="构建链路" :layers='[{"name":"输入","note":"声明式配置","protocol":"AgentOptions","items":[{"label":"model","sub":"模型实例","detail":"由配置创建，可注入 baseURL","tone":"blue"},{"label":"tools","sub":"带 schema","detail":"注册为可调用节点","tone":"purple"},{"label":"systemPrompt","sub":"静态或函数","detail":"可依赖当前 state 动态生成","tone":"green"}]},{"name":"编译","note":"生成图","protocol":"StateGraph","items":[{"label":"State schema","sub":"messages + 自定义字段","detail":"定义 reducer 如何合并消息","tone":"orange"},{"label":"middleware","sub":"包装节点","detail":"在模型调用前后插入钩子","tone":"gray"}]},{"name":"产物","note":"可执行","items":[{"label":"compiled graph","sub":"invoke / stream","detail":"带 checkpointer 时可断点恢复","tone":"brand"}]}]' caption="点击模块查看它在构建期的作用" />

## 编译期决定结构，运行期决定路径

知道 state schema 怎么定义，才能把业务字段（审批状态、预算、租户）带进图里；知道 middleware 包装在哪里，才能把日志、限额与围栏插到正确的位置。

否则很容易出现「在提示词里反复强调预算，但图里根本没有 budget 字段」这种无效努力。

`createAgent` 在构建期把 model、tools、`systemPrompt`、state schema 与 middleware 编译成一张 StateGraph。state schema 里定义 messages 的 reducer（多个节点并发写时如何合并）、`tenantId` 的来源（只能由应用注入）、`remainingSteps` 的默认值（预算）。

middleware 在构建期被包装到模型节点前后，决定日志、限额、围栏插在哪里；而运行期才决定这次输入走哪条边、调用哪个工具、什么时候到 END。把这两期分开看，排错顺序就清楚了：先确认「图是不是按预期编译的」，再看「这次输入走了哪条路径」。

顺序反了会把结构问题误判成模型问题。一个典型症状是在提示词里反复强调预算，图里却根本没有 budget 字段——再怎么调文案也不会生效。

构建期决定图长什么样、state 有哪些字段、哪些中间件包住哪些节点；运行期才决定走哪条边、调用什么工具。排错时先确认「图是不是按预期编译的」，再看「这次输入走了哪条路径」，顺序反了会把结构问题误判成模型问题。

构建产物最好能导出成图描述并存档：每次发布比较两份图，就能看出是新增节点、改了边还是换了 state 字段。把图描述与提示词版本一起进 CI 对比，比只看代码 diff 更容易发现「悄悄改了终止条件」这类高风险变更。

## `create_agent` 从参数到可执行图做了什么

调用形如 `create_agent({ model, tools, systemPrompt, checkpointer, middleware })`，内部大致做四件事：把 `systemPrompt` 与工具声明规范化成一组节点配置、给每个工具生成对应的执行节点、按「模型节点 → 条件边 → 工具节点 → 回到模型节点」连边、最后 compile 成可 invoke 的图。理解这四步，就能把「框架帮我做了什么」逐条对回[第 041 讲](/runtime/react-loop)的循环骨架。

排错时先确认「图是不是按预期编译的」，再看「这次输入走了哪条路径」，顺序反了会把结构问题误判成模型问题。可操作的检查：打印编译后的节点列表与边列表，确认工具名都在、条件边的终止分支存在；然后再用固定脚本跑一次 invoke 看实际流转。

**编译前后各看一次结构**

```js
const agent = create_agent({ model, tools: TOOLS, systemPrompt, checkpointer })
console.log(agent.nodes) // 应含 model / tools / __end__
const out = await agent.invoke({ messages }, { configurable: { thread_id } })
// 与自研 Runtime 对照：examples/atlas/runtime.mjs 的六处确定性保证是否都还在
```

> `thread_id` 传进 configurable，是[第 050 讲](/memory/checkpointer)检查点在框架侧的落法。

## 状态构建里最容易漏的两项

一是身份与租户：不要把 `tenantId` 放进模型可见的 state 让模型有机会改写，应由服务端在执行工具时注入（[第 030 讲](/mcp/authorization)）。二是预算：框架的默认循环往往有 `recursion_limit` 一类的上限，但它只管步数，不管 Token 与金额，也不管[第 045 讲](/runtime/budget)的重复动作检测；这些要用中间件或自定义节点补上。

把框架默认参数当成「起步值」而不是「安全保证」。[第 062 讲](/frameworks/middleware)的 Middleware 正是补这些横切逻辑的插入点；[第 080 讲](/deep/middleware-guard)会写一个同时做围栏与计量的中间件，并用它产出可归因的成本报告。

<Quiz no="S-060" q="想让 Agent 在每步都带上 `tenant_id` 做权限判断，最合理的做法是？" :options='["在 system 提示词里反复强调","注入 state 字段并在工具节点校验","让模型在长上下文里自己记住","在工具 description 里写清楚"]' answer="1" explain="身份属于确定性状态，必须由应用注入 state，不能交给模型记忆或提示词。" />

**AgentOptions 每项在编译后变成什么**

| 配置项 | 编译产物 | 运行期表现 |
| --- | --- | --- |
| model | 模型节点 | 每次循环调用 |
| tools | 工具节点 + 条件边 | 有 `tool_calls` 才进入 |
| `systemPrompt` | 静态或依赖 state 的前缀 | 每轮重发 |
| state schema | 节点间的数据契约 | 字段如何合并 |
| middleware | 包装后的钩子 | 调用前后执行 |

**`createAgent` 的 state schema（示意）**

```ts
const State = Annotation.Root({
  messages: Annotation<Msg[]>({ reducer: appendOrReplace, default: () => [] }),
  tenantId: Annotation<string>({ reducer: keepFromServer, default: () => '' }),
  remainingSteps: Annotation<number>({ reducer: (a, b) => b, default: () => 8 })
})
// tenantId 只能由应用注入，reducer 不接受模型写入
```

> 业务字段能不能带进图，取决于 state schema 与 reducer，而不是提示词。

<KnowledgeCard title="编译期定结构" points="业务字段靠 state schema 带入|reducer 决定并发写如何合并|tenantId 只由应用注入" pitfalls="把身份写进提示词" summary="编译期定结构，运行期才决定走哪条边。" />
