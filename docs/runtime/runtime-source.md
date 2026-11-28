---
title: 第 048 讲 · 阶段综合：手写 Runtime 主干与控制流
description: 能逐行解释一个生产级 Runtime 的控制流，并指出每处确定性保证
---

<StageHeader stage="L5 · Agent Runtime 与执行控制" level="★★★★★" time="55 分钟" goal="能逐行解释一个生产级 Runtime 的控制流，并指出每处确定性保证" prereq="041–047" />

# 第 048 讲 · 阶段综合：手写 Runtime 主干与控制流

> 把前七讲的护栏装进同一条主干。读完之后，任何框架的 Agent 抽象对你都只是同一套结构的不同封装。

## 把主干按五个扩展点逐行读一遍

读这段主干时按五个位置对照：guard 在哪里、execute 在哪里、verify 在哪里、checkpoint 在哪里、Trace 在哪里。能指出这五处，就等于读懂了后面所有框架的 Agent 抽象。

constructor 把 Config、ToolRegistry、Trace 注入进来，这是可测试性的前提：换 FakeTools 就能复现任意故障，不必真的调外部服务。`run()` 第一行从 store 加载状态，说明它默认支持服务重启后续做，而不是每次从头开始。

while (!`isDone(state)`) 的循环条件由程序判定；每轮第一句是 `this.guard(state)`，硬约束先于任何推理。this.model(`state.messages`, this.tools.visible(ctx)) 表明工具可见范围按身份动态计算，不是启动时固定一份清单。

看到 `reply.final` 时先 `verify(reply, this.trace)` 再返回，答案不能越过事实校验。for 循环里的 `this.execute` 封装了校验、鉴权、幂等与超时；state.messages.push(toolMessage(...)) 完成结果回注；`this.trace.tool` 留痕；`replanIfNeeded` 只重置受影响子图；checkpoint 每步落盘。把这五个位置记住，后面读框架的状态图源码时，你会发现它们只是同一套结构的不同封装。

读这段主干时，可以顺手做一个替换练习：把 store 从内存 Map 换成文件实现，看哪些代码需要改。若只有 store 的 load / save / checkpoint 三个方法变化，说明抽象边界干净；若循环里到处出现文件路径与序列化细节，说明持久化逻辑已经泄漏。这个练习也是后面[第 057 讲](/frameworks/framework-matrix)「逃逸成本」的具体测法。

为什么把五个扩展点抽出来？框架会换、API 会变，但 guard / execute / verify / checkpoint / trace 是任何 Agent 系统都逃不掉的位置；认准它们，迁移只是换适配层。

再补一个可运行练习：把 trace 换成空实现，看哪些断言失败；再换成只记 `tool.call` 的实现，看失败归因在哪一步断链。这两个练习能直观说明 Trace 不是可选装饰，而是 verify、评测与账单共同的数据底座。

## 逐行说出 Runtime 的六处确定性保证

读 `examples/atlas/runtime.mjs` 时按六处对照：① `for (step < maxSteps)` 是步数硬预算；② `trace.emit model.call` 保证每轮模型调用可计账；③ `messages.push(assistant)` 与后面的 `messages.push(tool)` 保证消息链配对；④ `seen` Map 保证重复动作在执行前被拦；⑤ `CLAIM_WITHOUT_EVIDENCE` 保证收束答案有证据；⑥ `checkpoints.push` 保证任意一步的状态可恢复。

再看 `execute()` 一侧的两处：`tools.mjs` 的 scope 复验保证身份不被模型入参覆盖，effects Map 保证写操作幂等。八处合起来，就是这个 Runtime 相对「把模型输出直接当结果」多出来的全部工程价值。[第 048 讲](/runtime/runtime-source)的通关标准不是背下这八条，而是能指着源码行号说出来。

## 用四个变体验证自己真的读懂了

动手做四次小改动，每次预测输出再验证：把 `maxSteps` 从 8 改成 1，normal 场景应返回 `STEP_LIMIT`；把 seen 的阈值从 2 改成 3，loop 场景会多跑一步才停；把 verify 的正则删掉，人为构造一条「已退款」但无工具事件的脚本，应不再抛错（说明这层保障失效）；把 `checkpoints.push` 注释掉，断点恢复就无从谈起（[第 050 讲](/memory/checkpointer)会直接暴露）。

这种「改一处 → 预测 → 观察」的练法，比通读十遍源码有效。[第 099 讲](/production/trace-regression)做失败归因、[第 103 讲](/production/reliability)做灰度回滚时，判断依据同样来自对这八处保证的熟悉程度：知道哪一处的改动会带来哪种可观测的变化。

**一条命令复跑 Runtime 相关断言**

```bash
node examples/atlas/run.mjs
# 14 条断言中与本阶段直接相关的：
#   工具白名单与参数校验 / 重复动作终止 / 声称无证据被拒 / 检查点可恢复
```

> 完整断言清单见 `examples/atlas/README.md`；[第 104 讲](/production/atlas-capstone)会用它做端到端验收。

<LineByLine title="Runtime 主干逐行解析" code="export class Runtime {\n  constructor(\n    private cfg: Config,\n    private tools: ToolRegistry,\n    private trace: Trace\n  ) {}\n\n  async run(task: Task, ctx: Context) {\n    const state = (await this.store.load(task.id)) ?? initState(task)\n    while (!isDone(state)) {\n      this.guard(state) // 步数/Token/写次数/重复动作\n      const reply = await this.model(state.messages, this.tools.visible(ctx))\n      this.trace.model(reply)\n      if (reply.final) {\n        verify(reply, this.trace)\n        await this.store.save(state)\n        return reply\n      }\n      for (const call of reply.calls) {\n        const res = await this.execute(call, ctx) // 校验/鉴权/幂等/超时\n        state.messages.push(toolMessage(call.id, res))\n        this.trace.tool(call, res)\n      }\n      state = replanIfNeeded(state) // 只重置受影响子图\n      await this.store.checkpoint(state) // 可断点恢复\n    }\n    return this.finish(state)\n  }\n}" notes="依赖注入让模型、工具、存储、审计都可替换与测试|从存储加载状态，支持服务重启后续做|循环条件由程序判定，不靠模型自评|每轮先跑护栏，硬约束优先于任何推理|工具可见范围按身份动态计算|模型事件进 Trace|最终答案先做事实校验再返回|工具执行封装所有安全边界|结果回注形成闭环|失败或冲突时局部重规划|每步落检查点|统一收束出口" />

<ArchBlueprint title="Runtime 的五个扩展点" :layers='[{"name":"策略","note":"可替换","protocol":"Config","items":[{"label":"预算","sub":"guard","detail":"步数/Token/写次数","tone":"red"},{"label":"可见工具","sub":"registry","detail":"按租户与任务动态注册","tone":"blue"}]},{"name":"执行","note":"可测试","protocol":"ToolCall","items":[{"label":"execute","sub":"安全边界","detail":"校验/鉴权/幂等/超时","tone":"purple"},{"label":"verify","sub":"事实对齐","detail":"答案与 Trace 比对","tone":"green"}]},{"name":"状态","note":"可回放","items":[{"label":"checkpoint","sub":"持久化","detail":"断点恢复与局部重做","tone":"gray"}]}]' caption="框架提供的能力，大多能映射到这五个扩展点" />

<Exercise title="动手：给 Runtime 加一个可注入故障" task="替换 execute 为可注入 stub，分别注入超时、参数错误、越权三种故障，断言 guard/verify/checkpoint 各自被触发一次。" hints="不要真的调用外部服务|断言 Trace 事件类型与顺序" solution="用依赖注入的 FakeTools，按 case 返回 fixtures；断言 events.map(e=&gt;e.type)。" explain="Runtime 的可测性来自依赖注入与结构化事件，这也是自研相对黑盒框架的优势。" />

<StepBox title="先圈出五个扩展点" :steps='[{"title":"先圈出五个扩展点","body":"guard / execute / verify / checkpoint / trace","tip":"在源码旁标注行号"},{"title":"逐个问「换实现要动几个文件」","body":"依赖注入是否让替换变容易","tip":"抽象泄漏的位置"},{"title":"用 FakeTools 注入三种故障","body":"断言 Trace 事件顺序","tip":"可测试性来自结构"}]' />

**五个扩展点与替换它们的代价**

| 扩展点 | 自研时负责 | 框架通常给什么 |
| --- | --- | --- |
| guard | 预算与重复检测 | 中间件钩子 |
| execute | 校验/鉴权/幂等/超时 | 工具节点封装 |
| verify | 答案与事实对齐 | 需自己补 |
| checkpoint | 状态持久化 | Checkpointer |
| trace | 结构化事件 | 回调 / 事件流 |

<Callout type="tip" title="用第 3 组断言验证预算与证据校验" text="跑 `node examples/atlas/run.mjs --stage=3`，看重复动作终止与「声称无证据被拒」。再把 `examples/atlas/runtime.mjs` 里 `seen` 的阈值从 2 改成 3，先预测输出变化再验证，最后还原。" />

<Callout type="tip" title="手写 200 行 Runtime 并解释每条" text="手写 200 行 Runtime 并解释每条终止条件" />

<KnowledgeCard title="L5 阶段收束" points="闭环反馈 + 程序化护栏|Trace 是评测与归因的底座|完成判据写成代码|失败恢复要保留幂等与状态" pitfalls="把终止条件交给模型|重规划时全盘重置|答案与事实不校验" summary="Runtime 已经可控，下一阶段让它在时间维度上记住东西。" />
