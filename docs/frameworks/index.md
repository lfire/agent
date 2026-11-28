---
title: 框架与源码 · 阶段导览
description: 选型矩阵、LangChain 1.x 组件协议、createAgent 源码、Middleware、LangGraph 状态图
---

<StageHeader stage="L7 · 阶段导览" level="★★★★" time="8 讲" goal="看懂框架接管了什么，知道什么时候该逃回自研" prereq="L6" />

# 框架与源码

选型矩阵、LangChain 1.x 组件协议、createAgent 源码、Middleware、LangGraph 状态图

## 开始前自检

- 进入本阶段前，先确认你能说清上一阶段的出口能力；说不清就回看[上一阶段](/memory/)。
- 本阶段前置：L6。零基础者请按[学习契约](/guide/learning-contract)顺序推进，不要跳阶段。
- 卡住时先查[常见问题](/practice/faq)与[术语表](/practice/glossary)，再回看对应讲次。

## 本阶段动手对应

```bash
node examples/atlas/run.mjs --stage=3            # 只跑本阶段对应的一组
node examples/atlas/run.mjs                      # 一次跑完全部 14 条断言
```

分组编号：1=L2/L3 工具与协议、2=L4 知识与证据、3=L5 运行时、4=L8 工作流、5=L10 事件与任务、6=L12 评测与门禁。

本阶段要读的源码：`examples/atlas/workflow.mjs`。这些模块**只有导出、没有入口**，直接 `node 模块名` 不会打印任何东西；它们统一由 `run.mjs` 调用。想单独试某个函数，用[示例代码索引](/examples/)里的 `node --input-type=module -e` 写法。

模块说明见[示例代码索引](/examples/)；正文里的代码块是机制示意，不是可直接运行的完整工程。

## 本阶段怎么算学完

学完这八讲，用下面三行自查：能指出依据、并且「怎么算达标」那一列真的做得到，才算通过本阶段；只看懂文字不算。

| 学完应具备 | 教程里的依据 | 怎么算达标 |
| --- | --- | --- |
| 按接管范围选框架 | 057 讲选型矩阵 | 能说出换框架后仍然必须自己写的六件事 |
| 追踪控制流与插入中间件 | 061/062 讲 + 钩子顺序日志 | 能复现「条件边写反 → 一次工具都不执行」，并用事件数断言 |
| 用状态图表达分支 | 063 讲 Reducer | 能解释把 messages 的 Reducer 写成覆盖会丢什么，以及环为什么必须有显式出口 |

## 这一阶段解决什么问题

- **为什么出现在这里**：看懂框架接管了什么，知道什么时候该逃回自研
- **学完的出口能力**：能追踪 createAgent 的完整控制流并写一个中间件
- **前置**：L6
- **本阶段工程场景**：框架迁移评估

<ConceptDiagram type="flow4" title="框架与源码 · 能力递进" labels="建立直觉|跑通最小实现|验证边界|工程落地" caption="同一条学习闭环，八讲各自的章节结构由主题决定" />

## 八讲目录

| # | 讲名 | 难度 | 建议用时 | 出口目标 |
| --- | --- | --- | --- | --- |
| 057 | [框架选型矩阵：接管范围与逃逸成本](/frameworks/framework-matrix) | ★★★★ | 35 分钟 | 能按团队与任务特征选择框架，并说清「用框架之后还剩下什么要自己写」 |
| 058 | [LangChain 1.x 组件协议与 Runnable](/frameworks/component-protocol) | ★★★★ | 35 分钟 | 能解释 Runnable 接口为什么让组件可以任意组合 |
| 059 | [LCEL 与可组合运行时](/frameworks/lcel) | ★★★★ | 30 分钟 | 能用 LCEL 组合一条带失败处理与并行的链 |
| 060 | [createAgent：状态构建与图编译](/frameworks/create-agent-build) | ★★★★★ | 40 分钟 | 能追踪 createAgent 从参数到可执行图的构建链路 |
| 061 | [createAgent 控制流：模型节点、工具节点、消息回注](/frameworks/create-agent-control) | ★★★★★ | 40 分钟 | 能画出一次 invoke 在图里的完整流转，并解释条件边如何决定终止 |
| 062 | [Middleware：日志、限额、重试、围栏的插入点](/frameworks/middleware) | ★★★★ | 40 分钟 | 能在模型调用前后插入横切逻辑，且不破坏流式与状态 |
| 063 | [LangGraph：State / Node / Edge / 条件边](/frameworks/langgraph-state) | ★★★★ | 40 分钟 | 能用状态图表达带分支与人工节点的业务流程 |
| 064 | [Checkpointer、子图、流式事件与生态边界](/frameworks/checkpoint-stream) | ★★★★★ | 40 分钟 | 能把大图拆成子图、接上持久化与流式，并判断何时该停止依赖框架 |

## 阶段自检

<Quiz no="STAGE-L7" q="关于本阶段的定位，下面哪种说法最准确？" :options='["把概念背下来就够了", "前一阶段的产出是这一阶段的前置，每讲都要能跑通并验证边界", "只要看完示例代码即可", "阶段之间彼此独立"]' answer="1" explain="整站按「能力叠加」设计：每一层都建立在上一层可运行的产出之上，且必须能验证边界与失败表现。" />

<CheckList id="stage-L7" title="框架与源码 · 自检清单" items="跑通本阶段示例代码|能解释每讲的核心取舍|完成随堂检测与动手练习|能说出本阶段与下一阶段的衔接点" />

<PathMap />
