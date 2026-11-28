---
title: 贯穿项目 · 从 MiniAgent 到 Atlas
description: 一条主线项目在 13 个阶段里如何长大，以及每个阶段的独立工程场景。
---

# 贯穿项目：MiniAgent → Atlas

整站不是 104 篇互不相干的文章。你会维护**同一个代码库**：每阶段给它加一层能力，[第 104 讲](/production/atlas-capstone)收束成一个能上线、能评测、能扛攻击的平台。

<FlowTimeline title="十三次能力叠加" direction="vertical" :steps='[{"title":"L0–L1 · 会调用","desc":"裸调用、成本估算、结构化输出","tone":"blue"},{"title":"L2–L4 · 会连接","desc":"工具循环 → MCP → 知识库","tone":"green"},{"title":"L5–L6 · 会执行","desc":"Runtime、Trace、记忆与会话恢复","tone":"purple"},{"title":"L7–L8 · 会编排","desc":"框架源码、持久化工作流与 HITL","tone":"orange"},{"title":"L9–L10 · 会协作","desc":"Skills / Workspace / 多智能体 / A2A","tone":"red"},{"title":"L11–L12 · 会上线","desc":"多模态、评测、安全、成本与 SRE","tone":"gray"}]' />

## 主线项目的演进表

| 阶段 | 给项目加的一层 | 代码层面的产出 |
| --- | --- | --- |
| L0 | 认知与配置 | `config.ts`、裸调用脚本 |
| L1 | 可计算的调用 | 成本估算、结构化输出与修复重试 |
| L2 | 工具闭环 | `tools.ts` / `runtime.ts` / `trace.ts` / `cli.ts`（MiniAgent v1） |
| L3 | 标准协议 | 自研 MCP Server + Client 池 + 注册中心 |
| L4 | 私有知识 | 分块管线、混合检索、Rerank、引用校验 |
| L5 | 确定性执行 | guard / verify / checkpoint / replan |
| L6 | 时间维度 | Checkpointer、Store、裁剪摘要、Agentic RAG |
| L7 | 框架对照 | 用 LangGraph 复刻 Runtime + 中间件 |
| L8 | 长任务 | 领域对象、产物版本、审批与局部重做 |
| L9 | 复杂任务 | Skills、Workspace、write_todos、围栏中间件 |
| L10 | 协作 | Supervisor、产物契约、A2A 端点、事件流 |
| L11 | 真实世界 | 多模态输入、只读 SQL、沙箱、证据链 |
| L12 | 生产 | 评测集、CI 门禁、红队、成本账单、SLO |

## 每阶段的独立工程场景

| 阶段 | 独立项目 | 阶段 | 独立项目 |
| --- | --- | --- | --- |
| L0 | 学习路径规划助手 | L7 | 框架迁移评估 |
| L1 | 多模型路由网关 | L8 | AI 演示文稿流水线 |
| L2 | 命令行运维小助手 | L9 | 复杂任务研究助手 |
| L3 | 企业文件与数据 MCP 服务 | L10 | 多角色内容生产团队 |
| L4 | 企业制度问答知识库 | L11 | 经营数据分析 Agent |
| L5 | 带预算的调研 Agent | L12 | Atlas 平台（结课） |
| L6 | AI 面试教练 | | |

<Callout type="tip" title="怎么管理自己的版本" text="每阶段结束打一个 git tag（如 stage-L5），并用 stub 模型把上一阶段的回归用例再跑一遍。这样任何一次「升级」都能证明没有把已有能力弄坏。" />

<Exercise title="结课验收" task="用一个企业售后场景串起全部能力：上传政策文档与订单表 → 带引用回答 → 触发退款人工审批 → 注入一次提示注入攻击 → 生成评测报告与成本账单。" hints="固定 fixture 与数据版本|安全指标零容忍|每个结论都能追溯到 metric 或 chunk" solution="验收清单：引用覆盖率 100%、越权 0、审批可中断可恢复、P95 与成本在预算内、所有评测维度不低于基线。" explain="详见[第 104 讲](/production/atlas-capstone)的端到端验收任务。" />
