---
title: 第 017 讲 · 从文本到动作：手写第一条 Function Calling 循环
description: 不用框架写出一个能终止的工具循环，并说清每轮消息如何变化
---

<StageHeader stage="L2 · 工具调用与 Function Calling" level="★★" time="40 分钟" goal="不用框架写出一个能终止的工具循环，并说清每轮消息如何变化" prereq="010 / 012" />

# 第 017 讲 · 从文本到动作：手写第一条 Function Calling 循环

> 这一讲是整站的转折点：从这里开始，模型不再只输出文本，而是输出可被程序执行的意图。

## 循环里每轮 messages 变成什么

L1 把一次调用变成可计算、可复现的对象，但模型还只会说。L2 让它开始做事，重点是「动作到底由谁执行」。

进入循环时 messages = `[system, user]`。第 1 轮模型返回 `assistant(tool_calls=[query_order])`，应用把它 push 进去，数组变成 3 条；执行工具后 push 一条 tool 消息，变成 4 条。第 2 轮请求发的就是这 4 条，模型这时才看到 `{ status: 'shipped' }`。

如果它判断信息足够，返回 `assistant(content='已发货')`，循环结束；如果它还要查物流，就会再发一次 `tool_calls`，数组继续增长到 6 条。也就是说，**每多一步，下一轮都要把前面所有内容重发一遍**，这正是[第 009 讲](/llm/token-cost)成本模型的来源。

三个要素缺一不可：结果回注（否则模型看不见）、终止条件（否则一直调用）、步数上限（否则模型判断失误时会烧到天亮）。其中步数上限必须由代码强制，不能写成提示词里的「请适时停止」。

循环还有一个隐蔽成本：每次重试都会把整条消息链重发，包括之前失败的工具结果。所以错误分类里「重试」必须占预算，否则一个总失败的接口能把整轮任务的 Token 吃光。把 `retryCount` 与 cumulative tokens 一起写进 guard 事件，值班时看这两个数就能判断是任务复杂还是失败放大。

## 逐轮把 messages 数组写出来

跑 node `examples/starter/run.mjs` --stub，normal 脚本只有两条回复。第 0 轮开始时 messages 是 `[system, user]` 两条；模型返回 `tool_calls=[echo]`，`run.mjs` 先用 `assistantMessage(reply)` 把它转成标准 assistant 消息并 push，数组变三条；随后执行 echo，把结果以 `{ role:'tool', tool_call_id:'c1-1', content:'…' }` push，变四条；第 1 轮模型看到这四条，返回 content 且 `tool_calls` 为空，再 push 一条 assistant，最终五条并收束。

把「工具调用」理解成**一轮额外的模型请求**是关键：第一次请求是为了决定做什么，第二次请求是为了读结果并决定还要不要接着做。很多初学者只发一次请求，拿到 `tool_calls` 后直接把结果格式化给用户，那不是 Agent，是 002 讲说的「带外挂的问答」。判断标准很简单：轨迹里 `model.call` 的次数是否大于 1。

**`assistantMessage`：把 reply 变成可回注的历史**

```js
function assistantMessage(reply) {
  const m = { role: 'assistant', content: reply.content ?? null }
  if (reply.tool_calls?.length) {
    m.tool_calls = reply.tool_calls.map(c => ({
      id: c.id,
      type: 'function',
      function: { name: c.name, arguments: JSON.stringify(c.args || {}) }
    }))
  }
  return m
}
```

> content 用 ?? null 而不是 || ''：带工具调用的 assistant 消息，content 就该是 null。

## 终止由程序判定，不由模型自评

`run.mjs` 的循环里，`if (!reply.tool_calls?.length)` 才是正常收束条件，且收束前还要做一次事实校验（统计 Trace 里成功的 `tool.call` 次数）。另外两条退出路径是 `REPEATED_ACTION`（同一 name+args 出现第二次）与 `STEP_LIMIT`（跑满 `cfg.MAX_STEPS=8`），结束时打印的「终止原因」来自程序变量 stopped，不是模型说的一句「我完成了」。

把三种 --case 各跑一次就能看出差别：normal 输出「最终答案」；param-error 输出「最终答案」但轨迹里多一条 error=`INVALID_PARAM` 的 `tool.call`；loop 输出「终止原因: `REPEATED_ACTION`」且没有最终答案。[第 045 讲](/runtime/budget)会把这三种终止和预算、死循环检测一起系统化，这里先记住：**模型的自我陈述永远不能作为终止依据**。

<AgentLoop title="先看一次完整循环" :steps='[{"kind":"thought","label":"需要先知道订单状态","detail":"模型判断现有上下文不足以回答"},{"kind":"action","label":"query_order(order_id=9527)","detail":"输出结构化调用意图，不执行任何动作"},{"kind":"observation","label":"收到 status=shipped","detail":"应用校验后执行工具，结果回注消息链"},{"kind":"thought","label":"信息已足够","detail":"完成判据满足，不再调用工具"},{"kind":"final","label":"回答：订单已发货","detail":"终止循环并返回答案"}]' :budget="8" />

**一个真的能停下来的循环**

```ts
async function run(userInput: string) {
  const messages = [system(), { role: 'user', content: userInput }]
  for (let step = 0; step < MAX_STEPS; step++) {
    const reply = await llm(messages, { tools: TOOLS, temperature: 0 })
    messages.push(reply)
    if (!reply.tool_calls?.length) return reply.content
    for (const call of reply.tool_calls) {
      const result = await execute(call) // 应用层校验 + 执行
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result)
      })
    }
  }
  throw new Error('超过执行预算，强制终止')
}
```

> 三个要素缺一不可：消息回注、明确的终止条件、步数上限。

<Quiz no="S-017" q="循环里最容易漏掉、导致「工具明明成功了但模型说不知道」的是哪一步？" :options='["设置 temperature","把工具结果作为 tool 消息回注","给工具起名字","压缩系统提示"]' answer="1" explain="模型是无状态的，看不见应用拿到的结果。回注是闭环成立的前提。" />

**循环里四种典型偏差与兜底**

| 偏差 | 在 Trace 里的样子 | 兜底 |
| --- | --- | --- |
| 忘记回注 | 有 `tool.call` 无后续 `model.call` | 断言每轮必有回注消息 |
| 重复同一动作 | 相同 name + args 连续出现 | 重复检测 + 步数上限 |
| 过早收束 | 只查一半就给结论 | 完成判据校验 |
| 工具失败仍继续 | `tool.call` status=error 却无处理 | 错误分类回注 + 恢复路径 |

<Callout type="warn" title="先别急着加框架" text="框架会替你写这段循环，但也会把「谁决定执行」藏起来。手写一遍之后，后面读 `createAgent` 源码会轻松很多。" />

<Callout type="tip" title="想立刻跑一遍？" text="上面这段循环依赖 `system()` / `llm()` / `TOOLS` / `execute()`，它们都在 `examples/starter/` 里补齐了。运行 node `examples/starter/run.mjs` --stub，就能看到同样的循环、结果回注与预算终止。" />
