---
title: 工具调用与 Function Calling · 阶段导览
description: 工具循环、JSON Schema 契约、结果回注、并行调用、幂等与错误分类
---

<StageHeader stage="L2 · 阶段导览" level="★★" time="8 讲" goal="让模型从「会说」变成「能做」，且每个副作用可控" prereq="L1" />

# 工具调用与 Function Calling

工具循环、JSON Schema 契约、结果回注、并行调用、幂等与错误分类

## 开始前自检

- 进入本阶段前，先确认你能说清上一阶段的出口能力；说不清就回看[上一阶段](/llm/)。
- 本阶段前置：L1。零基础者请按[学习契约](/guide/learning-contract)顺序推进，不要跳阶段。
- 卡住时先查[常见问题](/practice/faq)与[术语表](/practice/glossary)，再回看对应讲次。

## 本阶段动手对应

```bash
node examples/atlas/run.mjs --stage=1            # 只跑本阶段对应的一组
node examples/atlas/run.mjs                      # 一次跑完全部 14 条断言
```

分组编号：1=L2/L3 工具与协议、2=L4 知识与证据、3=L5 运行时、4=L8 工作流、5=L10 事件与任务、6=L12 评测与门禁。

本阶段要读的源码：`examples/atlas/tools.mjs`、`runtime.mjs`。这些模块**只有导出、没有入口**，直接 `node 模块名` 不会打印任何东西；它们统一由 `run.mjs` 调用。想单独试某个函数，用[示例代码索引](/examples/)里的 `node --input-type=module -e` 写法。

模块说明见[示例代码索引](/examples/)；正文里的代码块是机制示意，不是可直接运行的完整工程。

## 本阶段怎么算学完

学完这八讲，用下面三行自查：能指出依据、并且「怎么算达标」那一列真的做得到，才算通过本阶段；只看懂文字不算。

| 学完应具备 | 教程里的依据 | 怎么算达标 |
| --- | --- | --- |
| 手写一条会终止的工具闭环 | 017/024 讲 + `examples/starter/` | 三条 --case 全通过，能逐行解释 run.mjs 的 guard → model → execute → 回注 → verify |
| 写出让模型少犯错的工具契约 | 018 讲 JSON Schema + `execute()` 参数校验 | 能写出带 `additionalProperties:false` 的 schema，并让错误参数返回 `INVALID_PARAM` |
| 为写操作设计幂等并分类错误 | 021/022 讲 + `tools.mjs` 的 effects Map | 能区分重试 / 重复调用 / 补偿，说出 5 个错误码各自 retryable 的取值理由 |

## 这一阶段解决什么问题

- **为什么出现在这里**：让模型从「会说」变成「能做」，且每个副作用可控
- **学完的出口能力**：手写 MiniAgent v1：能查、能算、能答
- **前置**：L1
- **本阶段工程场景**：命令行运维小助手

<ConceptDiagram type="flow4" title="工具调用与 Function Calling · 能力递进" labels="建立直觉|跑通最小实现|验证边界|工程落地" caption="同一条学习闭环，八讲各自的章节结构由主题决定" />

## 八讲目录

| # | 讲名 | 难度 | 建议用时 | 出口目标 |
| --- | --- | --- | --- | --- |
| 017 | [从文本到动作：手写第一条 Function Calling 循环](/tools/function-calling-loop) | ★★ | 40 分钟 | 不用框架写出一个能终止的工具循环，并说清每轮消息如何变化 |
| 018 | [工具契约：JSON Schema 设计与参数校验](/tools/tool-schema) | ★★ | 35 分钟 | 能写出让模型少犯错的工具描述，并在服务端做真正的参数校验 |
| 019 | [工具结果回注：ToolMessage 与消息链](/tools/tool-message) | ★★ | 30 分钟 | 能画出一次工具调用的完整时序，并处理乱序与并发配对 |
| 020 | [并行工具调用与依赖排序](/tools/parallel-calls) | ★★★ | 35 分钟 | 能判断哪些调用可并行、哪些必须串行，并写出有依赖的调度 |
| 021 | [副作用、幂等键与重试安全](/tools/idempotency) | ★★★ | 35 分钟 | 能为写操作设计幂等键，并区分重试、重复调用与补偿 |
| 022 | [工具错误：可恢复错误 vs 终止错误](/tools/tool-errors) | ★★★ | 30 分钟 | 能设计一套让模型看得懂、又能被程序分类的错误回传格式 |
| 023 | [工具设计的十个反模式与重写](/tools/anti-patterns) | ★★★ | 35 分钟 | 能审查一份工具清单，指出会引发幻觉、越权或死循环的写法 |
| 024 | [阶段综合：MiniAgent v1（能查能算能答）](/tools/mini-agent-v1) | ★★★ | 50 分钟 | 交付第一个可运行 Agent：带工具白名单、步数预算、结构化错误与完整 Trace |

## 阶段自检

<Quiz no="STAGE-L2" q="关于本阶段的定位，下面哪种说法最准确？" :options='["把概念背下来就够了", "前一阶段的产出是这一阶段的前置，每讲都要能跑通并验证边界", "只要看完示例代码即可", "阶段之间彼此独立"]' answer="1" explain="整站按「能力叠加」设计：每一层都建立在上一层可运行的产出之上，且必须能验证边界与失败表现。" />

<CheckList id="stage-L2" title="工具调用与 Function Calling · 自检清单" items="跑通本阶段示例代码|能解释每讲的核心取舍|完成随堂检测与动手练习|能说出本阶段与下一阶段的衔接点" />

<PathMap />
