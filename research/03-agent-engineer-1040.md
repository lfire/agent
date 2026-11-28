# 参考课程 03 · 从0到1 转型 Agent应用开发工程师

- 来源：https://coding.imooc.com/class/chapter/1040.html#Anchor
- 抓取时间：2026-11-28
- 概览：已完结 / 难度入门 / 时长 62 小时 / 学习人数 153 / 综合评分 10.00 / 12 章 / 全图文课
- 特色：每章以「原理 → 手写实现 → 企业实战 → 简历与面试表达」收束，强调工程判断与可验证交付。

## 概览要点

以「一次大模型调用到底发生了什么」为起点，依次补齐 LLM 基础、RAG 全链路（分块 / Metadata / Embedding / 混合检索 / Rerank / 引用 / 拒答 / 评估）、MCP 与 Tool Calling、Agent Runtime（ReAct / 规划 / 预算 / 失败恢复 / HITL）、LangChain 与 createAgent 源码、Memory 与 Agentic RAG、DDD 持久化工作流、Skills / Workspace / 多 Agent 协作、多模态与数据分析、评测与 AgentOps，最终用企业售后 Agent 做端到端整合。

## 目录（原文标题，12 章）

### 第1章 课程简介（3 节）
- 1-1 导学
- 1-2 开篇：从0到1带你学习 Agent 大模型
- 1-3 加入课程群

### 第2章 大语言模型与AI应用基础（10 节）
建立 Token、Message、Prompt、模型输入、上下文窗口、生成随机性、幻觉、模型分类与 Transformer 基础。
- 2-1 从聊天机器人开始认识大语言模型
- 2-2 AI、机器学习、深度学习与大语言模型
- 2-3 大语言模型如何生成内容
- 2-4 Token：模型处理文本的基本单位
- 2-5 深入大模型调用原理：Prompt、Message 与模型输入
- 2-6 深入上下文管理：Context Window 与 Context Budget
- 2-7 生成随机性、模型幻觉与能力边界
- 2-8 普通模型、推理模型与多模态模型如何选择
- 2-9 深入 Transformer：大模型为什么能理解上下文与生成内容
- 2-10 总结：学到的知识如何在简历和面试中体现

### 第3章 RAG 原理、向量数据库、混合检索与 Rerank（13 节）
文档解析、清洗、分块、Metadata、Embedding、相似度、TopK、Milvus / Zilliz、BM25、混合检索、Query Rewrite、Multi-Query、Rerank、来源引用、拒答、Recall@K / MRR / Faithfulness。
- 3-1 为什么模型需要 RAG：从手动补充资料到最小检索增强生成
- 3-2 RAG 的关键流程：实战 Embedding 模型向量化语义检索方案
- 3-3 完整向量检索实现：距离度量、相似度、 TopK 与 similarity
- 3-4 设计一套完整的 Metadata、Chunk ID 与版本更新方案
- 3-5 使用Milvus与Zilliz Cloud完成持久化、索引、过滤与更新
- 3-6 BM25 与混合检索：使用 Rerank 提高召回率
- 3-7 实战：使用 Milvus 实现 BM25 与混合检索
- 3-8 Query Rewrite 与 Multi-Query：解决问题和文档表达不一致
- 3-9 Rerank 模型深度解析：候选文档精排、TopK 筛选与 chunk 抽离
- 3-10 被大模型坑过一次之后，咱必须得把 RAG 的答案生成、来源引用和拒答机制补全了
- 3-11 RAG 质量评估体系！详解：Recall@K、MRR、Faithfulness
- 3-12 实战：构建支持文档更新、权限隔离与混合检索的企业知识库
- 3-13 总结：RAG 学到的内容如何在简历和面试中体现？

### 第4章 MCP 原理、Tool Calling 与能力连接（11 节）
原生 Tool Calling 循环、Host / Client / Server、能力发现、Tools / Resources / Prompts、stdio / Streamable HTTP、授权与协议边界；退款系统与售后 MCP 项目。
- 4-1 章介绍
- 4-2 手写一条完整的 Tool Calling 循环调用链
- 4-3 理解 Host、Client、Server能力发现与协议边界
- 4-4 MCP Server 能力建模
- 4-5 构建 MCP Host 协议适配层
- 4-6 完成远程MCP调用，深入 stdio、Streamable HTTP连接方案
- 4-7 实现一个退款系统，完整讲解
- 4-8 实战（上）：企业售后 MCP 项目演示与结构拆解
- 4-9 实战（中）：企业级 MCP 落地方案
- 4-10 实战（下）：长任务、MCP Apps 与 Agent Host 完整闭环
- 4-11 总结：MCP 学到的内容如何在简历和面试中体现

### 第5章 Agent 执行原理、任务规划与失败恢复（9 节）
手写 ReAct Agent、Action / Observation 闭环、Plan-and-Execute、Plan State、Completion Criteria、Replanning、执行预算、重复 Action 检测、结果校验、失败恢复、Human-in-the-Loop；AI 编程 Agent 实战。
- 5-1 章介绍
- 5-2 闭环、动态工具决策与执行轨迹
- 5-3 从 ReAct 到 Plan-and-Execute：结构化、依赖调度与增量
- 5-4 Agent Runtime：运行状态、执行预算与终止条件
- 5-5 Agent 结果校验：空结果、证据冲突与失败恢复
- 5-6 实战（上）：实现一个 AI 编程 Agent
- 5-7 实战（中）：实现 ReAct、任务计划与执行控制
- 5-8 实战（下）：实现失败恢复、人工确认与执行轨迹
- 5-9 章总结：Agent 学到的内容如何在简历和面试中体现

### 第6章 LangChain 核心能力、运行原理、源码解析与生态详解（14 节）
框架选型、组件协议与运行时组合、createAgent 源码（状态构建、图编译、模型调用、工具节点、消息回注）、Middleware、LangGraph 状态图、分层编排、生态边界。
- 6-1 章介绍：LangChain 生态与源码解析
- 6-2 Agent 框架选型：各框架的核心能力与设计方案
- 6-3 LangChain 组件协议与运行时组合
- 6-4 深入 createAgent 原理
- 6-5 LangChain Agent 数据契约+权限隔离
- 6-6 深入 LangChain Middleware
- 6-7 LangGraph 状态图执行模型
- 6-8 LangChain × LangGraph 分层编排
- 6-9 解剖 createAgent 构建链路
- 6-10 解剖 createAgent 控制流
- 6-11 深入 createAgent 模型调用链路
- 6-12 深入 createAgent Tool 执行链路
- 6-13 LangChain 生态边界
- 6-14 章总结

### 第7章 Agent Memory、会话恢复与 Agentic RAG（12 节）
Agent State / 短期 / 长期记忆 / RAG / Workspace 的区分；Thread、Checkpointer、Store、消息裁剪、自动摘要、记忆提取更新冲突过期删除召回；AI 面试教练 Agent 实战。
- 7-1 章介绍：从保存聊天记录，到让 Agent 真正用上记忆
- 7-2 短期记忆与会话恢复：Thread、Checkpointer 与状态持久化
- 7-3 Agent 长上下文治理：消息安全裁剪、摘要回写与会话压缩
- 7-4 长期记忆：Store、用户画像与跨会话信息保存
- 7-5 记忆提取：Agent 应该记住什么，什么时候写入
- 7-6 记忆更新与遗忘：去重、冲突修正、过期与删除
- 7-7 记忆召回：通过精确寻址，挑选本次回答真正需要的信息
- 7-8 Agentic RAG：按需检索、多轮补查与证据判断
- 7-9 实战（上）：实现一个 AI 面试教练 Agent
- 7-10 实战（中）：提取并管理训练记忆，薄弱点、用户画像与更新删除
- 7-11 实战（下）：跨会话复测、Agentic RAG 与训练效果验证
- 7-12 章总结：Memory 学到的内容如何在简历和面试中体现

### 第8章 Agent 工作流：DDD、持久化执行与 Human-in-the-Loop（9 节）
DDD 业务建模、Agent State / Workflow State / Domain State 区分、Checkpointer 持久化、断点恢复、人工审核、失败续做、局部重做、版本控制、幂等；AI 演示文稿制作 Agent 实战。
- 8-1 章介绍：让 Agent 完成一项可以暂停、修改和继续的制作任务
- 8-2 Agent 业务建模与 DDD：制作要求、大纲、页面和审核规则由谁管理
- 8-3 Agent 持久化执行策略：服务重启以后，Agent 如何继续之前的任务执行
- 8-4 基于 LangGraph 的持久化工作流
- 8-5 基于 Graph 工作流的局部重做与局部恢复
- 8-6 实战（上）：AI 演示文稿制作 Agent 的项目演示
- 8-7 实战（中）：从开始制作到大纲审核，串起持久化执行流程
- 8-8 实战（下）：从页面生成到文件导出，实现失败续做与局部修改
- 8-9 章总结：持久化工作流如何在简历和面试中体现

### 第9章 复杂任务 Agent：Skills、Workspace 与多 Agent 协作（11 节）
Workspace 中间产物、Skills 按需加载、Router / Supervisor / Subagent / Reviewer / Handoff、任务委派与产物契约、返工闭环；互动游戏制作 Agent 实战。
- 9-1 章介绍：多 Agent 协作构建「互动游戏制作 Agent」
- 9-2 Deep Agents 入门：为什么复杂任务需要 Agent Harness
- 9-3 Workspace：复杂任务的中间产物为什么不能全部放进 Messages
- 9-4 Agent Skills：把剧情设计方法封装成按需加载的可复用能力
- 9-5 多 Agent 协作方案
- 9-6 多 Agent 结果治理：任务委派、产物契约与 Reviewer 返工闭环
- 9-7 实战（上）：AI 互动剧情游戏制作 Agent 的项目演示、运行与需求分析
- 9-8 实战（中一）：创建 Workspace、加载 Skills 并启动剧情总导演
- 9-9 实战（中二）：委派世界观、角色、剧情与场景任务
- 9-10 实战（下）：一致性审查、问题返工与可玩游戏构建
- 9-11 章总结：复杂任务 Agent 如何在简历和面试中体现

### 第10章 多模态 Agent：图片、语音与业务数据分析（13 节）
ASR / TTS、图片理解、Excel / CSV 解析、Text-to-SQL、只读 SQL 与受限代码执行、图表与可追溯依据、流式语音与打断；AI 数据分析 Agent 实战。
- 10-1 章介绍：让 Agent 看懂图片、听懂问题，并真正完成数据分析
- 10-2 LLM 的图片理解：截图里的信息怎样进入 Agent
- 10-3 Agent 系统的 Excel 与 CSV 解析
- 10-4 Text-to-SQL：把业务问题变成可以执行的查询
- 10-5 受限执行：模型生成的 SQL 和分析代码在哪里运行
- 10-6 图表与分析依据：怎样让每个数字都能查回去
- 10-7 语音交互：串起 ASR、Agent 与 TTS
- 10-8 流式语音与打断：怎样让对话能够及时回应
- 10-9 实战（上）：AI 数据分析 Agent 的项目演示、运行与需求分析
- 10-10 实战（中一）：从上传 Excel 到完成第一次数据查询
- 10-11 实战（中二）：连续追问、补充分析与图表报告生成
- 10-12 实战（下）：接入图片与语音，完成多模态分析体验
- 10-13 章总结：多模态与数据分析能力如何在简历和面试中体现

### 第11章 Agent Evaluation、AgentOps、执行轨迹与安全边界（9 节）
最终答案 / 工具选择 / 工具参数 / 执行步骤 / 停止条件 / 任务结果分层评估；规则评分、人工评估、LLM-as-a-Judge、测试数据集、回归评估；Trace、提示注入、记忆污染、越权请求；评测竞技场实战。
- 11-1 章介绍：怎样判断一个 Agent 是否可靠
- 11-2 评测数据集：怎样把业务要求变成可重复验证的任务
- 11-3 自动评分：规则检查与 LLM-as-a-Judge 怎样配合
- 11-4 失败分析：从执行轨迹找到 Agent 出错的原因
- 11-5 安全评测：提示注入、记忆污染与越权请求怎样测试
- 11-6 实战（上）：Agent 质量评测竞技场的项目演示、运行与需求分析
- 11-7 实战（中）：从开始评测到生成评分报告
- 11-8 实战（下）：版本对比、失败修复与回归验证
- 11-9 章总结：Agent 评测与质量保障如何在简历和面试中体现

### 第12章 综合实战——构建企业售后业务 Agent（9 节）
DDD 划分知识 / 客户 / 订单 / 物流 / 退款 / 风险 / 审批边界，组合 RAG、MCP、LangChain、LangGraph、Memory、多模态与 AgentOps。
- 12-1 项目演示、运行与整体设计
- 12-2 从用户问题到处理建议：串起 Agent、MCP 与 RAG
- 12-3 图片与语音接入：把多模态输入交给同一个 Agent
- 12-4 连续沟通与跨会话跟进：组合短期记忆和长期记忆
- 12-5 人工确认与持久化工作流：让 Agent 等待以后继续执行
- 12-6 受控执行与失败恢复：让 Agent 的操作有明确结果
- 12-7 复杂材料核对：按需使用 Skills、Workspace 与 Subagent
- 12-8 端到端评测：验证回答、执行结果与安全边界
- 12-9 全课总结：聊聊 AI，聊聊简历，也聊聊我们以后的日子
