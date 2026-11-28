---
title: Skills、Workspace 与深度智能体 · 阶段导览
description: Harness Engineering、SKILL.md、渐进披露、Workspace、write_todos 与中间件围栏
---

<StageHeader stage="L9 · 阶段导览" level="★★★★" time="8 讲" goal="把专业方法沉淀成可复用能力，用结构化约束驾驭复杂任务" prereq="L8" />

# Skills、Workspace 与深度智能体

Harness Engineering、SKILL.md、渐进披露、Workspace、write_todos 与中间件围栏

## 开始前自检

- 进入本阶段前，先确认你能说清上一阶段的出口能力；说不清就回看[上一阶段](/workflow/)。
- 本阶段前置：L8。零基础者请按[学习契约](/guide/learning-contract)顺序推进，不要跳阶段。
- 卡住时先查[常见问题](/practice/faq)与[术语表](/practice/glossary)，再回看对应讲次。

## 本阶段动手对应

```bash
node examples/atlas/run.mjs --stage=3            # 只跑本阶段对应的一组
node examples/atlas/run.mjs                      # 一次跑完全部 14 条断言
```

分组编号：1=L2/L3 工具与协议、2=L4 知识与证据、3=L5 运行时、4=L8 工作流、5=L10 事件与任务、6=L12 评测与门禁。

本阶段要读的源码：`examples/atlas/runtime.mjs`、`eval.mjs`。这些模块**只有导出、没有入口**，直接 `node 模块名` 不会打印任何东西；它们统一由 `run.mjs` 调用。想单独试某个函数，用[示例代码索引](/examples/)里的 `node --input-type=module -e` 写法。

模块说明见[示例代码索引](/examples/)；正文里的代码块是机制示意，不是可直接运行的完整工程。

## 本阶段怎么算学完

学完这八讲，用下面三行自查：能指出依据、并且「怎么算达标」那一列真的做得到，才算通过本阶段；只看懂文字不算。

| 学完应具备 | 教程里的依据 | 怎么算达标 |
| --- | --- | --- |
| 把约束从提示词搬进结构 | 073 讲四层强制力 | 能把一条「超额需审批」的规则改到 L2 执行层以上，并指出违反时程序能否拒绝 |
| 写技能、管产物、用清单 | 074/077/078 讲 | 能写出带 `allowed_tools` 与不适用段的 SKILL.md，把 18KB 工具结果改成路径引用 |
| 做围栏并产出可归因账单 | 080 讲中间件 + `costBill` | 能指出账单里最贵的一步，并解释围栏前后六维分数不应漂移 |

## 这一阶段解决什么问题

- **为什么出现在这里**：把专业方法沉淀成可复用能力，用结构化约束驾驭复杂任务
- **学完的出口能力**：构建带规划、人格、文件系统与安全围栏的深度智能体
- **前置**：L8
- **本阶段工程场景**：复杂任务研究助手

<ConceptDiagram type="flow4" title="Skills、Workspace 与深度智能体 · 能力递进" labels="建立直觉|跑通最小实现|验证边界|工程落地" caption="同一条学习闭环，八讲各自的章节结构由主题决定" />

## 八讲目录

| # | 讲名 | 难度 | 建议用时 | 出口目标 |
| --- | --- | --- | --- | --- |
| 073 | [Harness Engineering：结构化约束如何驯服模型](/deep/harness) | ★★★★ | 40 分钟 | 能解释 Harness 的约束层次，并把「靠提示词」改成「靠结构」 |
| 074 | [Skills 结构：SKILL.md、渐进披露与加载](/deep/skill-anatomy) | ★★★★ | 40 分钟 | 能写出一个可被发现、按需加载、边界清晰的 Skill |
| 075 | [Command 与提示词融合、技能自动选用](/deep/command-skill) | ★★★★ | 35 分钟 | 能实现技能注册、匹配与提示词融合，并避免误触发 |
| 076 | [技能生命周期：安装 / 更新 / 回滚 / 反馈沉淀](/deep/skill-lifecycle) | ★★★★ | 35 分钟 | 能把 Skill 当软件制品管理，并设计从失败经验到新能力的沉淀回路 |
| 077 | [Workspace：中间产物为什么不进 Messages](/deep/workspace) | ★★★★ | 35 分钟 | 能设计文件系统级的产物层，并让 Agent 通过路径引用工作 |
| 078 | [DeepAgents：write_todos 规划与子任务委派](/deep/write-todos) | ★★★★★ | 45 分钟 | 能用显式任务清单驱动深度任务，并解释它与「隐式计划」的差别 |
| 079 | [AGENT.md 人格注入与 FilesystemBackend](/deep/persona-filesystem) | ★★★★ | 35 分钟 | 能用文件定义稳定人格与边界，并让文件系统成为真实后端 |
| 080 | [中间件实战：安全围栏 + 耗时与 Token 统计](/deep/middleware-guard) | ★★★★★ | 45 分钟 | 能写一个同时做围栏与计量的中间件，并用它产出可归因的成本报告 |

## 阶段自检

<Quiz no="STAGE-L9" q="关于本阶段的定位，下面哪种说法最准确？" :options='["把概念背下来就够了", "前一阶段的产出是这一阶段的前置，每讲都要能跑通并验证边界", "只要看完示例代码即可", "阶段之间彼此独立"]' answer="1" explain="整站按「能力叠加」设计：每一层都建立在上一层可运行的产出之上，且必须能验证边界与失败表现。" />

<CheckList id="stage-L9" title="Skills、Workspace 与深度智能体 · 自检清单" items="跑通本阶段示例代码|能解释每讲的核心取舍|完成随堂检测与动手练习|能说出本阶段与下一阶段的衔接点" />

<PathMap />
