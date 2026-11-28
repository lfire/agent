---
title: 第 024 讲 · 阶段综合：MiniAgent v1（能查能算能答）
description: 交付第一个可运行 Agent：带工具白名单、步数预算、结构化错误与完整 Trace
---

<StageHeader stage="L2 · 工具调用与 Function Calling" level="★★★" time="50 分钟" goal="交付第一个可运行 Agent：带工具白名单、步数预算、结构化错误与完整 Trace" prereq="017–023" />

# 第 024 讲 · 阶段综合：MiniAgent v1（能查能算能答）

> 把前七讲的东西装进一个可运行的小工程。它能查订单、能算金额、能在信息足够时停下来，并且每一步都可回放。

## 五个文件的职责切分与三个验收用例

这是一个动手讲。先按五个文件把目录建出来，再回头对照每讲概念；不用一次写全，跑通最小循环即可。

`config.mjs` 把所有上限集中管理：模型、端点、`MAX_STEPS`、工具白名单。评测时要调步数预算，只改一个地方。`llm.mjs` 负责裸调用与响应规范化，让上层永远拿到 `{ content, tool_calls, usage }` 这一种形状，换供应商不改循环。

`tools.mjs` 每个工具导出 schema、validate、execute，写操作带幂等键；身份由调用参数显式传入，不读全局会话。`trace.mjs` 记录 `model.call` / `tool.call` / `guard.stop` 结构化事件。`run.mjs` 是循环本身：只做编排，不做业务判断。

这样切分之后，「加一个工具」只动 `tools.mjs`，「换模型」只动 `llm.mjs`，「调预算」只动 `config.mjs`。如果这些职责混在一个文件里，任何改动都要重读全部代码——这正是后面框架与分层设计的雏形。

为什么先做命令行版本？没有 UI 与并发干扰时，消息链、预算与 Trace 这三件事最容易被看清；界面可以后面再加，骨架错了却很难回头。

手写 MiniAgent v1：能查、能算、能答

再把三个验收用例接进 CI：用 FakeTools 与固定 stub 脚本，断言 steps、最终答案、Trace 事件序列三项。这样每次改循环代码都能自动确认闭环没坏。真实模型只用于每周一次的集成抽检，且固定 fixture 与采样参数，两者分开跑，回归结果才稳定。

## MiniAgent v1 的七个文件各管哪一段

`config.mjs` 读环境变量并给出 `MAX_STEPS=8` 与 `systemPrompt`；`llm.mjs` 把厂商响应规范化成统一 reply；`stub.mjs` 提供 normal / param-error / loop 三条固定脚本；`tools.mjs` 声明 `TOOLS` 并在 `execute()` 里做白名单与参数校验；`trace.mjs` 记录 `model.call` / `tool.call` / `guard.stop` 三类事件；`run.mjs` 把它们串成 guard → model → execute → 回注 → verify 的循环；.env.example 是真实模式的配置模板。

对照前面七讲：017 是 `run.mjs` 的循环骨架，018 是 `tools.mjs` 的 schema，019 是 `messages.push` 那三行，020 是并行调度（这一版还没做，留到 L5），021 是 `execute()` 的幂等（starter 用只读工具演示，Atlas 版才落地），022 是 `fail()` 的分类，023 是 `TOOLS` 的写法。每一讲都能在文件里指到具体行，这就是「讲完能交付」的检验方式。

## 三条命令就是本阶段的验收

node `examples/starter/run.mjs` --stub 应得到最终答案且 Trace 中有一条 ok 的 `tool.call`；--case=param-error 应看到 error=`INVALID_PARAM` 后修正并成功；--case=loop 应看到 `guard.stop` `REPEATED_ACTION` 而不是最终答案。三条都跑通，才说明闭环、错误恢复、预算终止这三项能力真的在代码里，而不是只在文字里。

一个常见的自测误区：三条命令都跑通了，就把 `MAX_STEPS` 从 8 改成 2 再跑一次。正常闭环只需 2 步仍会通过，但 param-error 需要 3 步会被 `STEP_LIMIT` 截断——这恰好说明「步数预算」和「可恢复错误重试」会互相挤占预算。[第 045 讲](/runtime/budget)会把预算拆成步数、Token、墙钟时间三维，避免这种隐性冲突。

**把验收写成可重复执行的检查**

```bash
for c in normal param-error loop; do
  echo "--- $c ---"
  node examples/starter/run.mjs --stub --case=$c \
    | grep -E '最终答案|终止原因|tool.call|guard.stop'
done
```

> 三条输出分别覆盖：成功收束、可恢复错误、程序强制终止；对应 024 讲交付清单。

**本阶段交付物与后续阶段的接续点**

| 交付物 | 现在能做什么 | 哪一阶段会扩展它 |
| --- | --- | --- |
| `stub.mjs` 固定脚本 | 免密钥复现三条轨迹 | L5 换成真实 Runtime 的 script |
| `tools.mjs` 白名单+校验 | 拒绝未知工具与错误参数 | L3 接 MCP、L12 加权限矩阵 |
| `trace.mjs` 三类事件 | 在控制台复现一次运行 | L5 落盘、L12 做失败归因 |
| `run.mjs` 五步循环 | guard → 模型 → 执行 → 回注 → 收束 | L5 补 checkpoint、L8 补人工中断 |

<StepBox title="五个文件搭起来（对应 examples/starter/）" :steps='[{"title":"1 · config.mjs","body":"读环境变量，定义模型、端点、MAX_STEPS=8、工具白名单","tip":"所有上限集中配置，方便评测时调参"},{"title":"2 · llm.mjs","body":"裸 HTTP 调用 + 响应规范化 + chatJson 修复重试（对应 007 / 012 讲）","tip":"把不同供应商的响应统一成 `{ content, tool_calls, usage }`"},{"title":"3 · tools.mjs","body":"每个工具导出 schema、validate、execute；写操作带幂等键","tip":"身份由调用参数显式传入，不读全局会话"},{"title":"4 · trace.mjs","body":"记录每步的 model.call / tool.call / guard.stop 与 usage","tip":"Trace 从第一天就要有，事后补几乎不可能"},{"title":"5 · run.mjs","body":"循环入口，同时也是命令行入口（不再单独写 cli.ts）","tip":"node `examples/starter/run.mjs` --stub 直接跑通"}]' />

**运行时骨架（可直接扩展）**

```ts
import { config } from './config'
import { TOOLS, execute } from './tools'
import { trace } from './trace'

export async function agent(input: string, ctx: { userId: string; tenantId: string }) {
  const messages = [system(config.systemPrompt), { role: 'user', content: input }]
  for (let step = 0; step < config.MAX_STEPS; step++) {
    const reply = await llm(messages, { tools: TOOLS, temperature: 0 })
    trace.model(step, reply)
    messages.push(reply)
    if (!reply.tool_calls?.length) return { answer: reply.content, steps: step + 1 }
    for (const call of reply.tool_calls) {
      const result = await execute(call, ctx) // 校验 + 权限 + 幂等
      trace.tool(step, call, result)
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result)
      })
    }
  }
  throw new Error('budget_exceeded')
}
```

> 注意 ctx 由应用传入，模型无法指定 `userId` 或 `tenantId`。这里是 TS 示意写法；`examples/starter/` 里同名模块为 .mjs，零依赖可直接运行。

<Exercise title="动手：三个必做的验收用例" task="写出并跑通：① 正常单工具回答；② 工具返回参数错误后重试成功；③ 故意制造重复工具调用，验证是否由 Runtime 的重复动作检测或步数上限安全终止。" hints="用例要断言步数与最终答案|③ 不要靠模型自觉停止|直接对应 starter 的三个 --case 场景" solution="node examples/starter/run.mjs --stub（normal）/ --case=param-error / --case=loop；三种轨迹分别断言最终答案、恢复路径与 REPEATED_ACTION 终止。" explain="用 stub 模型做确定性测试，是后面评测阶段的雏形。" />

**三个必做验收用例的断言写法**

| 用例 | 固定 stub 输出 | 断言 |
| --- | --- | --- |
| 正常单工具 | 一次 `tool_calls` + 一次最终回答 | steps=2 且答案含工具结果 |
| 参数错误后恢复 | 第一次 bad args，第二次 good args | 出现 error 事件后仍给出正确答案 |
| 重复动作 | 连续四次相同调用 | stopped=`REPEATED_ACTION` 而不是 `STEP_LIMIT` |

<Callout type="tip" title="五个文件的可运行版本" text="`examples/starter/` 提供了 config、llm、tools、trace、stub、run 的完整实现；`--stub` 模式无需密钥，可稳定复现正常、参数错误、重复动作三条轨迹，正好对应本讲的三个验收用例。三条命令见[示例代码索引](/examples/)。" />

把三条轨迹的输出各存一份，后面 017、022、045 讲会回来对照：normal 用来确认消息链配对，param-error 用来确认错误也作为 tool 消息回注，loop 用来确认终止由程序判定而不是模型自评。这三份输出才是本阶段最实在的交付物，比记下概念更重要。

<Callout type="tip" title="为什么要用固定 stub 模型" text="真实模型有随机性，同一段代码的轨迹可能每次不同，断言就会时红时绿。把 `llm()` 换成返回预设脚本的 stub，三种轨迹都能稳定复现，才能把「跑通了」变成「可回归」。`examples/starter/stub.mjs` 与 `examples/atlas/runtime.mjs` 都是这个思路。" />

<Callout type="tip" title="MiniAgent v1 已经是一个可控系统" text="到这里它已经具备白名单、参数校验、步数预算、重复检测与完整 Trace。下一阶段 L3 会把这套工具契约搬到 MCP 协议边界上，先别急着加新工具。" />

<KnowledgeCard title="L2 阶段收束" points="闭环 = 意图 + 执行 + 回注 + 再决策|契约在 schema，权限在服务端|步数预算与 Trace 是默认配置" pitfalls="只测成功路径|把身份交给模型|错误直接抛堆栈" summary="MiniAgent v1 已经是一个可控系统，下一步是把工具搬进标准协议。" />
