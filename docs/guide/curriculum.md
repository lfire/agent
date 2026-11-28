---
title: 课程总目录 · 104 讲
description: 13 个递进阶段、104 讲的完整目录，按阶段分组。
---

# 课程总目录

13 个阶段 / 104 讲。顺序按认知负担设计：先能对，再能连；先会执行，再会编排；先能跑通，再能上线。

<ProgressTracker />

## L0 · 导学 · 建立地图

Agent 的边界、演进路径、能力分级、价值判断与全课地图 · 出口：能判断一个需求该不该用 Agent，说清分界与自主度，并零密钥跑通最小闭环

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 001 | 开篇：Agent 到底是什么，和 Chatbot 差在哪 | ★ | 25 分钟 | [进入](/guide/opening) |
| 002 | 演进路径：Prompt → RAG → Tool → Agent → Multi-Agent | ★ | 30 分钟 | [进入](/guide/evolution) |
| 003 | 能力分级：L0–L5 自主度与责任边界 | ★ | 25 分钟 | [进入](/guide/autonomy-levels) |
| 004 | 价值判断：什么时候不该上 Agent | ★ | 25 分钟 | [进入](/guide/roi-checklist) |
| 005 | 技术地图：模型 / 工具 / 协议 / 运行时 / 评测五层 | ★ | 30 分钟 | [进入](/guide/tech-map) |
| 006 | 环境准备：Node、Python、uv、API Key 与本地模型 | ★ | 35 分钟 | [进入](/guide/setup) |
| 007 | 第一次调用：手写一条最小 messages 请求 | ★ | 35 分钟 | [进入](/guide/first-call) |
| 008 | 全课地图：MiniAgent → Atlas 的十三次演进 | ★ | 25 分钟 | [进入](/guide/course-map) |

## L1 · 大模型与上下文工程

Token、Message、采样、结构化输出、上下文预算、模型选型与多模态 · 出口：能算清成本、稳定拿到结构化结果、按任务选模型

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 009 | Token、分词与计费：一次请求成本怎么算 | ★★ | 35 分钟 | [进入](/llm/token-cost) |
| 010 | Message 与角色：system / user / assistant / tool | ★★ | 30 分钟 | [进入](/llm/messages) |
| 011 | 采样参数：temperature / top_p / seed 与可复现性 | ★★ | 25 分钟 | [进入](/llm/sampling) |
| 012 | 结构化输出：JSON Schema、解析器与修复重试 | ★★ | 35 分钟 | [进入](/llm/structured-output) |
| 013 | 上下文窗口与预算：把有限上下文当内存用 | ★★★ | 35 分钟 | [进入](/llm/context-budget) |
| 014 | 提示词工程：模板、Few-shot、指令层级与注入面 | ★★ | 35 分钟 | [进入](/llm/prompt-engineering) |
| 015 | 模型选型：普通 / 推理 / 多模态与小模型路由 | ★★★ | 35 分钟 | [进入](/llm/model-routing) |
| 016 | 多模态输入输出与 Transformer 直觉 | ★★★ | 35 分钟 | [进入](/llm/transformer-intuition) |

## L2 · 工具调用与 Function Calling

工具循环、JSON Schema 契约、结果回注、并行调用、幂等与错误分类 · 出口：手写 MiniAgent v1：能查、能算、能答

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 017 | 从文本到动作：手写第一条 Function Calling 循环 | ★★ | 40 分钟 | [进入](/tools/function-calling-loop) |
| 018 | 工具契约：JSON Schema 设计与参数校验 | ★★ | 35 分钟 | [进入](/tools/tool-schema) |
| 019 | 工具结果回注：ToolMessage 与消息链 | ★★ | 30 分钟 | [进入](/tools/tool-message) |
| 020 | 并行工具调用与依赖排序 | ★★★ | 35 分钟 | [进入](/tools/parallel-calls) |
| 021 | 副作用、幂等键与重试安全 | ★★★ | 35 分钟 | [进入](/tools/idempotency) |
| 022 | 工具错误：可恢复错误 vs 终止错误 | ★★★ | 30 分钟 | [进入](/tools/tool-errors) |
| 023 | 工具设计的十个反模式与重写 | ★★★ | 35 分钟 | [进入](/tools/anti-patterns) |
| 024 | 阶段综合：MiniAgent v1（能查能算能答） | ★★★ | 50 分钟 | [进入](/tools/mini-agent-v1) |

## L3 · MCP 协议与能力连接

Host/Client/Server、四类能力、三种传输、授权作用域与多服务治理 · 出口：自研 MCP Server，并治理多个远程服务

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 025 | MCP 解决什么问题：从 N×M 集成到 N+M | ★★ | 30 分钟 | [进入](/mcp/why-mcp) |
| 026 | Host / Client / Server 与能力发现握手 | ★★★ | 35 分钟 | [进入](/mcp/host-client-server) |
| 027 | Tools / Resources / Prompts / Sampling 四类能力 | ★★★ | 35 分钟 | [进入](/mcp/four-capabilities) |
| 028 | stdio 传输：手写本地 Server 与 Client | ★★★ | 45 分钟 | [进入](/mcp/stdio) |
| 029 | SSE 与 Streamable HTTP：远程服务与会话 | ★★★ | 35 分钟 | [进入](/mcp/transports) |
| 030 | 授权、作用域与工具白名单 | ★★★★ | 35 分钟 | [进入](/mcp/authorization) |
| 031 | 自研 MCP Server：文件 + SQL + HTTP 三合一 | ★★★★ | 50 分钟 | [进入](/mcp/build-mcp-server) |
| 032 | 多 MCP 治理：注册、健康检查、降级与审计 | ★★★★ | 40 分钟 | [进入](/mcp/multi-mcp-governance) |

## L4 · RAG 与知识工程

分块与元数据、向量与混合检索、查询改写、Rerank、引用拒答与评估 · 出口：构建可更新、可鉴权、可评估、会拒答的知识库

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 033 | 为什么需要 RAG：私有知识与时效性边界 | ★★ | 30 分钟 | [进入](/rag/why-rag) |
| 034 | 文档解析、清洗与分块策略 | ★★★ | 40 分钟 | [进入](/rag/chunking) |
| 035 | Chunk ID、Metadata 与版本更新 | ★★★ | 35 分钟 | [进入](/rag/chunk-id-metadata) |
| 036 | Embedding、相似度、TopK 与向量库 | ★★★ | 40 分钟 | [进入](/rag/embedding-vector) |
| 037 | BM25 与混合检索 | ★★★ | 35 分钟 | [进入](/rag/hybrid-search) |
| 038 | Query Rewrite / Multi-Query / HyDE | ★★★ | 35 分钟 | [进入](/rag/query-rewrite) |
| 039 | Rerank、引用溯源与资料不足拒答 | ★★★★ | 40 分钟 | [进入](/rag/rerank-citation) |
| 040 | RAG 评估：Recall@K / MRR / Faithfulness + 权限隔离 | ★★★★ | 45 分钟 | [进入](/rag/rag-evaluation) |

## L5 · Agent Runtime 与执行控制

ReAct、执行轨迹、规划调度、完成判据、执行预算、校验与失败恢复 · 出口：能逐行解释 Runtime 主干的循环、预算、重复检测与每条终止条件

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 041 | ReAct 循环：Thought → Action → Observation | ★★★ | 40 分钟 | [进入](/runtime/react-loop) |
| 042 | 执行轨迹：状态、事件与可观测性 | ★★★ | 35 分钟 | [进入](/runtime/trace) |
| 043 | Plan-and-Execute 与依赖调度 | ★★★★ | 40 分钟 | [进入](/runtime/plan-execute) |
| 044 | Plan State、完成判据与 Replanning | ★★★★ | 35 分钟 | [进入](/runtime/plan-state) |
| 045 | 执行预算、步数上限与死循环检测 | ★★★★ | 35 分钟 | [进入](/runtime/budget) |
| 046 | 结果校验：空结果、证据冲突、幻觉动作 | ★★★★ | 35 分钟 | [进入](/runtime/result-verification) |
| 047 | 失败恢复：重试、回退、替代工具与人工升级 | ★★★★ | 40 分钟 | [进入](/runtime/failure-recovery) |
| 048 | 阶段综合：手写 Runtime 主干与控制流 | ★★★★★ | 55 分钟 | [进入](/runtime/runtime-source) |

## L6 · 上下文、记忆与会话

四类状态、Checkpointer、裁剪摘要、长期记忆、冲突遗忘、精确召回与 Agentic RAG · 出口：实现跨会话恢复与按需记忆召回

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 049 | 四类状态：State / 短期 / 长期 / Workspace | ★★★ | 35 分钟 | [进入](/memory/four-states) |
| 050 | Thread 与 Checkpointer：会话恢复 | ★★★ | 35 分钟 | [进入](/memory/checkpointer) |
| 051 | 消息安全裁剪与自动摘要 | ★★★ | 35 分钟 | [进入](/memory/trimming-summary) |
| 052 | Store、用户画像与跨会话信息 | ★★★ | 35 分钟 | [进入](/memory/store-profile) |
| 053 | 记忆提取：写什么、何时写、谁审核 | ★★★★ | 35 分钟 | [进入](/memory/memory-extraction) |
| 054 | 去重、冲突修正、过期与遗忘 | ★★★★ | 35 分钟 | [进入](/memory/conflict-forgetting) |
| 055 | 精确召回与记忆注入位置 | ★★★★ | 35 分钟 | [进入](/memory/precise-recall) |
| 056 | Agentic RAG：按需检索、多轮补查与证据判断 | ★★★★ | 45 分钟 | [进入](/memory/agentic-rag) |

## L7 · 框架与源码

选型矩阵、LangChain 1.x 组件协议、createAgent 源码、Middleware、LangGraph 状态图 · 出口：能追踪 createAgent 的完整控制流并写一个中间件

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 057 | 框架选型矩阵：接管范围与逃逸成本 | ★★★★ | 35 分钟 | [进入](/frameworks/framework-matrix) |
| 058 | LangChain 1.x 组件协议与 Runnable | ★★★★ | 35 分钟 | [进入](/frameworks/component-protocol) |
| 059 | LCEL 与可组合运行时 | ★★★★ | 30 分钟 | [进入](/frameworks/lcel) |
| 060 | createAgent：状态构建与图编译 | ★★★★★ | 40 分钟 | [进入](/frameworks/create-agent-build) |
| 061 | createAgent 控制流：模型节点、工具节点、消息回注 | ★★★★★ | 40 分钟 | [进入](/frameworks/create-agent-control) |
| 062 | Middleware：日志、限额、重试、围栏的插入点 | ★★★★ | 40 分钟 | [进入](/frameworks/middleware) |
| 063 | LangGraph：State / Node / Edge / 条件边 | ★★★★ | 40 分钟 | [进入](/frameworks/langgraph-state) |
| 064 | Checkpointer、子图、流式事件与生态边界 | ★★★★★ | 40 分钟 | [进入](/frameworks/checkpoint-stream) |

## L8 · 工作流、HITL 与持久化

DDD 三层状态、持久化执行、人工审批、局部重做、幂等补偿与长任务编排 · 出口：交付可暂停、可续做、可局部重做的流水线

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 065 | 为什么长任务需要工作流：从请求到业务对象 | ★★★ | 30 分钟 | [进入](/workflow/why-workflow) |
| 066 | DDD：Agent State / Workflow State / Domain State | ★★★★ | 40 分钟 | [进入](/workflow/ddd-states) |
| 067 | 持久化执行与断点恢复 | ★★★★ | 40 分钟 | [进入](/workflow/durable-execution) |
| 068 | 人工审批：中断、__interrupt__ 与恢复 | ★★★★ | 40 分钟 | [进入](/workflow/human-approval) |
| 069 | 局部重做、版本控制与产物契约 | ★★★★ | 35 分钟 | [进入](/workflow/redo-version) |
| 070 | 幂等、补偿事务与失败续做 | ★★★★★ | 40 分钟 | [进入](/workflow/idempotent-compensation) |
| 071 | 长任务编排：队列、超时、心跳与通知 | ★★★★ | 35 分钟 | [进入](/workflow/long-task) |
| 072 | 阶段综合：AI 演示文稿流水线 | ★★★★★ | 55 分钟 | [进入](/workflow/ppt-pipeline) |

## L9 · Skills、Workspace 与深度智能体

Harness Engineering、SKILL.md、渐进披露、Workspace、write_todos 与中间件围栏 · 出口：构建带规划、人格、文件系统与安全围栏的深度智能体

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 073 | Harness Engineering：结构化约束如何驯服模型 | ★★★★ | 40 分钟 | [进入](/deep/harness) |
| 074 | Skills 结构：SKILL.md、渐进披露与加载 | ★★★★ | 40 分钟 | [进入](/deep/skill-anatomy) |
| 075 | Command 与提示词融合、技能自动选用 | ★★★★ | 35 分钟 | [进入](/deep/command-skill) |
| 076 | 技能生命周期：安装 / 更新 / 回滚 / 反馈沉淀 | ★★★★ | 35 分钟 | [进入](/deep/skill-lifecycle) |
| 077 | Workspace：中间产物为什么不进 Messages | ★★★★ | 35 分钟 | [进入](/deep/workspace) |
| 078 | DeepAgents：write_todos 规划与子任务委派 | ★★★★★ | 45 分钟 | [进入](/deep/write-todos) |
| 079 | AGENT.md 人格注入与 FilesystemBackend | ★★★★ | 35 分钟 | [进入](/deep/persona-filesystem) |
| 080 | 中间件实战：安全围栏 + 耗时与 Token 统计 | ★★★★★ | 45 分钟 | [进入](/deep/middleware-guard) |

## L10 · 多智能体协作与协议

四种拓扑、产物契约、Reviewer 返工、消息总线、框架横评、A2A 与 AG-UI · 出口：能设计协作拓扑与 A2A 任务状态机，并用 events.mjs 复现可重放的事件流

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 081 | 协作拓扑：Router / Supervisor / Handoff / Swarm | ★★★★ | 40 分钟 | [进入](/multi/topologies) |
| 082 | 任务委派与产物契约 | ★★★★ | 40 分钟 | [进入](/multi/delegation-contract) |
| 083 | Reviewer 与返工闭环 | ★★★★ | 35 分钟 | [进入](/multi/reviewer) |
| 084 | 共享状态、消息总线与冲突合并 | ★★★★★ | 40 分钟 | [进入](/multi/shared-state) |
| 085 | AutoGen / CrewAI / MetaGPT 横评 | ★★★★ | 35 分钟 | [进入](/multi/framework-survey) |
| 086 | A2A 协议：Agent Card、任务与工件 | ★★★★★ | 40 分钟 | [进入](/multi/a2a-protocol) |
| 087 | A2A Server / Client 与远程执行 | ★★★★★ | 45 分钟 | [进入](/multi/a2a-implementation) |
| 088 | AG-UI、事件流与跨组织信任边界 | ★★★★★ | 40 分钟 | [进入](/multi/ag-ui-trust) |

## L11 · 多模态、数据与受控执行

图片理解、表格解析、Text-to-SQL、沙箱执行、语音链路、浏览器与终端工具 · 出口：能设计多模态数据链路，并用引用校验与复算断言保证每个数字可追溯

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 089 | 图片理解：截图、表格与版面结构 | ★★★ | 35 分钟 | [进入](/multimodal/vision) |
| 090 | Excel / CSV 解析与数据质量检查 | ★★★ | 35 分钟 | [进入](/multimodal/tabular) |
| 091 | Text-to-SQL 与只读查询生成 | ★★★★ | 40 分钟 | [进入](/multimodal/text-to-sql) |
| 092 | 受限执行：沙箱、白名单与资源配额 | ★★★★★ | 40 分钟 | [进入](/multimodal/sandbox) |
| 093 | 图表、依据与每个数字可追溯 | ★★★★ | 35 分钟 | [进入](/multimodal/evidence-chart) |
| 094 | ASR / TTS、流式语音与打断 | ★★★ | 35 分钟 | [进入](/multimodal/voice) |
| 095 | 浏览器 / 终端 / 文件系统工具与 HTML 瘦身 | ★★★★ | 40 分钟 | [进入](/multimodal/browser-terminal) |
| 096 | 阶段综合：多模态数据分析 Agent | ★★★★★ | 50 分钟 | [进入](/multimodal/data-agent) |

## L12 · 评测、安全与生产化

六层评测、LLM-as-a-Judge、Trace 归因、红队、权限合规、成本延迟与 SRE · 出口：整合 Atlas 平台并通过端到端评测与安全门禁

| # | 讲名 | 难度 | 建议用时 | 页面 |
| --- | --- | --- | --- | --- |
| 097 | 评测分层：答案 / 工具 / 参数 / 步骤 / 停止 / 结果 | ★★★★ | 40 分钟 | [进入](/production/eval-layers) |
| 098 | 数据集、规则评分与 LLM-as-a-Judge | ★★★★ | 45 分钟 | [进入](/production/judge) |
| 099 | Trace、失败归因与回归门禁 | ★★★★★ | 45 分钟 | [进入](/production/trace-regression) |
| 100 | 红队：提示注入、越权、记忆污染、数据外泄 | ★★★★★ | 45 分钟 | [进入](/production/redteam) |
| 101 | 权限隔离、工具白名单、审计与合规 | ★★★★★ | 40 分钟 | [进入](/production/compliance) |
| 102 | 成本与延迟：缓存、批处理、模型路由 | ★★★★ | 40 分钟 | [进入](/production/cost-latency) |
| 103 | 可靠性工程：幂等、重试、限流、多租户、灰度、SRE | ★★★★★ | 50 分钟 | [进入](/production/reliability) |
| 104 | 结课：Atlas 平台整合与端到端验收 | ★★★★★ | 55 分钟 | [进入](/production/atlas-capstone) |
