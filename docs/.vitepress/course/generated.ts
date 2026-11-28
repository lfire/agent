// 本文件由 tools/course/gen_course.py 自动生成，请勿直接编辑。
// 修改课程结构 / 导航 / 场景请改 content/ 下的数据后重新运行生成脚本。

export interface LessonMeta {
  path: string; title: string; stage: string; level?: number; time?: string; goal?: string
}

export const STAGES = [
  {
    "lv": "L0 · 导学",
    "name": "导学 · 建立地图",
    "desc": "Agent 的边界、演进路径、能力分级、价值判断与全课地图",
    "link": "/guide/",
    "color": "#868e96",
    "meta": "8 讲",
    "goal": "建立正确的认知坐标，跑通第一次模型调用",
    "exit": "能判断一个需求该不该用 Agent，说清分界与自主度，并零密钥跑通最小闭环"
  },
  {
    "lv": "L1 · 模型",
    "name": "大模型与上下文工程",
    "desc": "Token、Message、采样、结构化输出、上下文预算、模型选型与多模态",
    "link": "/llm/",
    "color": "#4c47b5",
    "meta": "8 讲",
    "goal": "把一次模型调用拆成可计算、可控制、可复现的工程对象",
    "exit": "能算清成本、稳定拿到结构化结果、按任务选模型"
  },
  {
    "lv": "L2 · 工具",
    "name": "工具调用与 Function Calling",
    "desc": "工具循环、JSON Schema 契约、结果回注、并行调用、幂等与错误分类",
    "link": "/tools/",
    "color": "#1c7ed6",
    "meta": "8 讲",
    "goal": "让模型从「会说」变成「能做」，且每个副作用可控",
    "exit": "手写 MiniAgent v1：能查、能算、能答"
  },
  {
    "lv": "L3 · 协议",
    "name": "MCP 协议与能力连接",
    "desc": "Host/Client/Server、四类能力、三种传输、授权作用域与多服务治理",
    "link": "/mcp/",
    "color": "#7048e8",
    "meta": "8 讲",
    "goal": "把工具从应用内部搬到可复用、可发现、可授权的服务",
    "exit": "自研 MCP Server，并治理多个远程服务"
  },
  {
    "lv": "L4 · 知识",
    "name": "RAG 与知识工程",
    "desc": "分块与元数据、向量与混合检索、查询改写、Rerank、引用拒答与评估",
    "link": "/rag/",
    "color": "#0ca678",
    "meta": "8 讲",
    "goal": "让 Agent 可靠地使用企业私有资料，而不是编造",
    "exit": "构建可更新、可鉴权、可评估、会拒答的知识库"
  },
  {
    "lv": "L5 · 运行时",
    "name": "Agent Runtime 与执行控制",
    "desc": "ReAct、执行轨迹、规划调度、完成判据、执行预算、校验与失败恢复",
    "link": "/runtime/",
    "color": "#e8590c",
    "meta": "8 讲",
    "goal": "掌握 Runtime 真正负责什么，给自主性装上确定性护栏",
    "exit": "能逐行解释 Runtime 主干的循环、预算、重复检测与每条终止条件"
  },
  {
    "lv": "L6 · 记忆",
    "name": "上下文、记忆与会话",
    "desc": "四类状态、Checkpointer、裁剪摘要、长期记忆、冲突遗忘、精确召回与 Agentic RAG",
    "link": "/memory/",
    "color": "#495057",
    "meta": "8 讲",
    "goal": "让 Agent 记住该记的、忘掉该忘的，且不会撑爆上下文",
    "exit": "实现跨会话恢复与按需记忆召回"
  },
  {
    "lv": "L7 · 框架",
    "name": "框架与源码",
    "desc": "选型矩阵、LangChain 1.x 组件协议、createAgent 源码、Middleware、LangGraph 状态图",
    "link": "/frameworks/",
    "color": "#1c7ed6",
    "meta": "8 讲",
    "goal": "看懂框架接管了什么，知道什么时候该逃回自研",
    "exit": "能追踪 createAgent 的完整控制流并写一个中间件"
  },
  {
    "lv": "L8 · 工作流",
    "name": "工作流、HITL 与持久化",
    "desc": "DDD 三层状态、持久化执行、人工审批、局部重做、幂等补偿与长任务编排",
    "link": "/workflow/",
    "color": "#7048e8",
    "meta": "8 讲",
    "goal": "让跨天、跨重启、需要人工审核的任务可靠跑完",
    "exit": "交付可暂停、可续做、可局部重做的流水线"
  },
  {
    "lv": "L9 · 深度",
    "name": "Skills、Workspace 与深度智能体",
    "desc": "Harness Engineering、SKILL.md、渐进披露、Workspace、write_todos 与中间件围栏",
    "link": "/deep/",
    "color": "#c92a2a",
    "meta": "8 讲",
    "goal": "把专业方法沉淀成可复用能力，用结构化约束驾驭复杂任务",
    "exit": "构建带规划、人格、文件系统与安全围栏的深度智能体"
  },
  {
    "lv": "L10 · 协作",
    "name": "多智能体协作与协议",
    "desc": "四种拓扑、产物契约、Reviewer 返工、消息总线、框架横评、A2A 与 AG-UI",
    "link": "/multi/",
    "color": "#495057",
    "meta": "8 讲",
    "goal": "为任务选择合适的协作结构，并让智能体跨进程通信",
    "exit": "能设计协作拓扑与 A2A 任务状态机，并用 events.mjs 复现可重放的事件流"
  },
  {
    "lv": "L11 · 多模态",
    "name": "多模态、数据与受控执行",
    "desc": "图片理解、表格解析、Text-to-SQL、沙箱执行、语音链路、浏览器与终端工具",
    "link": "/multimodal/",
    "color": "#e8590c",
    "meta": "8 讲",
    "goal": "扩展输入输出边界，同时保证每个结论可追溯、每段代码受控",
    "exit": "能设计多模态数据链路，并用引用校验与复算断言保证每个数字可追溯"
  },
  {
    "lv": "L12 · 生产化",
    "name": "评测、安全与生产化",
    "desc": "六层评测、LLM-as-a-Judge、Trace 归因、红队、权限合规、成本延迟与 SRE",
    "link": "/production/",
    "color": "#c92a2a",
    "meta": "8 讲",
    "goal": "量化可靠性、扛住攻击、把系统稳定放到生产环境",
    "exit": "整合 Atlas 平台并通过端到端评测与安全门禁"
  }
]

export const LESSONS: LessonMeta[] = [
  {
    "path": "/guide/",
    "title": "阶段导览 · 导学 · 建立地图",
    "stage": "L0"
  },
  {
    "path": "/guide/opening",
    "title": "第 001 讲 · 开篇：Agent 到底是什么，和 Chatbot 差在哪",
    "stage": "L0",
    "level": 1,
    "time": "25 分钟",
    "goal": "能用自己的话说清 Agent 与 Chatbot 的分界，并判断一个产品是不是真 Agent"
  },
  {
    "path": "/guide/evolution",
    "title": "第 002 讲 · 演进路径：Prompt → RAG → Tool → Agent → Multi-Agent",
    "stage": "L0",
    "level": 1,
    "time": "30 分钟",
    "goal": "能把任意一个 AI 产品拆到它所处的能力层级，并说明下一层要补什么"
  },
  {
    "path": "/guide/autonomy-levels",
    "title": "第 003 讲 · 能力分级：L0–L5 自主度与责任边界",
    "stage": "L0",
    "level": 1,
    "time": "25 分钟",
    "goal": "能为业务场景选定合适的自主度，并写出对应的审批与回滚策略"
  },
  {
    "path": "/guide/roi-checklist",
    "title": "第 004 讲 · 价值判断：什么时候不该上 Agent",
    "stage": "L0",
    "level": 1,
    "time": "25 分钟",
    "goal": "能用一张决策清单否掉伪需求，也能为真实需求写出可验证的成功指标"
  },
  {
    "path": "/guide/tech-map",
    "title": "第 005 讲 · 技术地图：模型 / 工具 / 协议 / 运行时 / 评测五层",
    "stage": "L0",
    "level": 1,
    "time": "30 分钟",
    "goal": "能把任意一个 Agent 系统的组件归到五层里，并指出层与层之间的契约"
  },
  {
    "path": "/guide/setup",
    "title": "第 006 讲 · 环境准备：Node、Python、uv、API Key 与本地模型",
    "stage": "L0",
    "level": 1,
    "time": "35 分钟",
    "goal": "搭好一套可复现的开发环境，并让第一次调用不受网络与密钥问题干扰"
  },
  {
    "path": "/guide/first-call",
    "title": "第 007 讲 · 第一次调用：手写一条最小 messages 请求",
    "stage": "L0",
    "level": 1,
    "time": "35 分钟",
    "goal": "不用任何框架，手写一次模型调用并读懂请求与响应里的每个字段"
  },
  {
    "path": "/guide/course-map",
    "title": "第 008 讲 · 全课地图：MiniAgent → Atlas 的十三次演进",
    "stage": "L0",
    "level": 1,
    "time": "25 分钟",
    "goal": "理解贯穿项目如何逐阶段长大，并选一条适合自己的学习路线"
  },
  {
    "path": "/llm/",
    "title": "阶段导览 · 大模型与上下文工程",
    "stage": "L1"
  },
  {
    "path": "/llm/token-cost",
    "title": "第 009 讲 · Token、分词与计费：一次请求成本怎么算",
    "stage": "L1",
    "level": 2,
    "time": "35 分钟",
    "goal": "能估算一次调用的 Token 与费用，并说出常见的降本位置与副作用"
  },
  {
    "path": "/llm/messages",
    "title": "第 010 讲 · Message 与角色：system / user / assistant / tool",
    "stage": "L1",
    "level": 2,
    "time": "30 分钟",
    "goal": "能手工构造一条完整消息链，并判断某类信息该放在哪个角色里"
  },
  {
    "path": "/llm/sampling",
    "title": "第 011 讲 · 采样参数：temperature / top_p / seed 与可复现性",
    "stage": "L1",
    "level": 2,
    "time": "25 分钟",
    "goal": "能按任务类型设置采样参数，并解释为什么评测必须固定随机性"
  },
  {
    "path": "/llm/structured-output",
    "title": "第 012 讲 · 结构化输出：JSON Schema、解析器与修复重试",
    "stage": "L1",
    "level": 2,
    "time": "35 分钟",
    "goal": "能让模型稳定返回可解析的结构，并写出有上限的修复重试"
  },
  {
    "path": "/llm/context-budget",
    "title": "第 013 讲 · 上下文窗口与预算：把有限上下文当内存用",
    "stage": "L1",
    "level": 3,
    "time": "35 分钟",
    "goal": "能为一轮 Agent 执行做预算分配，并在接近上限时选择正确的压缩策略"
  },
  {
    "path": "/llm/prompt-engineering",
    "title": "第 014 讲 · 提示词工程：模板、Few-shot、指令层级与注入面",
    "stage": "L1",
    "level": 2,
    "time": "35 分钟",
    "goal": "能把提示词当资产管理，并识别不可信内容进入指令层的路径"
  },
  {
    "path": "/llm/model-routing",
    "title": "第 015 讲 · 模型选型：普通 / 推理 / 多模态与小模型路由",
    "stage": "L1",
    "level": 3,
    "time": "35 分钟",
    "goal": "能按任务复杂度、延迟与成本设计一条模型路由，而不是全站用一个模型"
  },
  {
    "path": "/llm/transformer-intuition",
    "title": "第 016 讲 · 多模态输入输出与 Transformer 直觉",
    "stage": "L1",
    "level": 3,
    "time": "35 分钟",
    "goal": "能解释上下文为什么有效、为什么长上下文又贵又容易稀释，以及多模态输入如何变成 Token"
  },
  {
    "path": "/tools/",
    "title": "阶段导览 · 工具调用与 Function Calling",
    "stage": "L2"
  },
  {
    "path": "/tools/function-calling-loop",
    "title": "第 017 讲 · 从文本到动作：手写第一条 Function Calling 循环",
    "stage": "L2",
    "level": 2,
    "time": "40 分钟",
    "goal": "不用框架写出一个能终止的工具循环，并说清每轮消息如何变化"
  },
  {
    "path": "/tools/tool-schema",
    "title": "第 018 讲 · 工具契约：JSON Schema 设计与参数校验",
    "stage": "L2",
    "level": 2,
    "time": "35 分钟",
    "goal": "能写出让模型少犯错的工具描述，并在服务端做真正的参数校验"
  },
  {
    "path": "/tools/tool-message",
    "title": "第 019 讲 · 工具结果回注：ToolMessage 与消息链",
    "stage": "L2",
    "level": 2,
    "time": "30 分钟",
    "goal": "能画出一次工具调用的完整时序，并处理乱序与并发配对"
  },
  {
    "path": "/tools/parallel-calls",
    "title": "第 020 讲 · 并行工具调用与依赖排序",
    "stage": "L2",
    "level": 3,
    "time": "35 分钟",
    "goal": "能判断哪些调用可并行、哪些必须串行，并写出有依赖的调度"
  },
  {
    "path": "/tools/idempotency",
    "title": "第 021 讲 · 副作用、幂等键与重试安全",
    "stage": "L2",
    "level": 3,
    "time": "35 分钟",
    "goal": "能为写操作设计幂等键，并区分重试、重复调用与补偿"
  },
  {
    "path": "/tools/tool-errors",
    "title": "第 022 讲 · 工具错误：可恢复错误 vs 终止错误",
    "stage": "L2",
    "level": 3,
    "time": "30 分钟",
    "goal": "能设计一套让模型看得懂、又能被程序分类的错误回传格式"
  },
  {
    "path": "/tools/anti-patterns",
    "title": "第 023 讲 · 工具设计的十个反模式与重写",
    "stage": "L2",
    "level": 3,
    "time": "35 分钟",
    "goal": "能审查一份工具清单，指出会引发幻觉、越权或死循环的写法"
  },
  {
    "path": "/tools/mini-agent-v1",
    "title": "第 024 讲 · 阶段综合：MiniAgent v1（能查能算能答）",
    "stage": "L2",
    "level": 3,
    "time": "50 分钟",
    "goal": "交付第一个可运行 Agent：带工具白名单、步数预算、结构化错误与完整 Trace"
  },
  {
    "path": "/mcp/",
    "title": "阶段导览 · MCP 协议与能力连接",
    "stage": "L3"
  },
  {
    "path": "/mcp/why-mcp",
    "title": "第 025 讲 · MCP 解决什么问题：从 N×M 集成到 N+M",
    "stage": "L3",
    "level": 2,
    "time": "30 分钟",
    "goal": "能说清协议层存在的意义，并判断什么时候其实不需要 MCP"
  },
  {
    "path": "/mcp/host-client-server",
    "title": "第 026 讲 · Host / Client / Server 与能力发现握手",
    "stage": "L3",
    "level": 3,
    "time": "35 分钟",
    "goal": "能画出一次 MCP 会话的握手时序，并指出每一方的信任责任"
  },
  {
    "path": "/mcp/four-capabilities",
    "title": "第 027 讲 · Tools / Resources / Prompts / Sampling 四类能力",
    "stage": "L3",
    "level": 3,
    "time": "35 分钟",
    "goal": "能为业务需求选对能力类型，并说明各自的控制方是谁"
  },
  {
    "path": "/mcp/stdio",
    "title": "第 028 讲 · stdio 传输：手写本地 Server 与 Client",
    "stage": "L3",
    "level": 3,
    "time": "45 分钟",
    "goal": "能实现一对通过标准输入输出通信的 MCP 端点，并知道它的适用边界"
  },
  {
    "path": "/mcp/transports",
    "title": "第 029 讲 · SSE 与 Streamable HTTP：远程服务与会话",
    "stage": "L3",
    "level": 3,
    "time": "35 分钟",
    "goal": "能为远程服务选对传输方式，并处理断线重连与会话状态"
  },
  {
    "path": "/mcp/authorization",
    "title": "第 030 讲 · 授权、作用域与工具白名单",
    "stage": "L3",
    "level": 4,
    "time": "35 分钟",
    "goal": "能为 MCP 服务设计最小权限模型，并拦截常见的越权路径"
  },
  {
    "path": "/mcp/build-mcp-server",
    "title": "第 031 讲 · 自研 MCP Server：文件 + SQL + HTTP 三合一",
    "stage": "L3",
    "level": 4,
    "time": "50 分钟",
    "goal": "交付一个带权限、限流、审计与结构化错误的 MCP Server"
  },
  {
    "path": "/mcp/multi-mcp-governance",
    "title": "第 032 讲 · 多 MCP 治理：注册、健康检查、降级与审计",
    "stage": "L3",
    "level": 4,
    "time": "40 分钟",
    "goal": "能在十几个 MCP 服务同时在线时保持可控：动态注册、限流、降级与可追溯"
  },
  {
    "path": "/rag/",
    "title": "阶段导览 · RAG 与知识工程",
    "stage": "L4"
  },
  {
    "path": "/rag/why-rag",
    "title": "第 033 讲 · 为什么需要 RAG：私有知识与时效性边界",
    "stage": "L4",
    "level": 2,
    "time": "30 分钟",
    "goal": "能判断一个问题该用提示词、微调还是检索来解决"
  },
  {
    "path": "/rag/chunking",
    "title": "第 034 讲 · 文档解析、清洗与分块策略",
    "stage": "L4",
    "level": 3,
    "time": "40 分钟",
    "goal": "能为不同文档类型选分块策略，并解释分块如何同时影响召回与生成"
  },
  {
    "path": "/rag/chunk-id-metadata",
    "title": "第 035 讲 · Chunk ID、Metadata 与版本更新",
    "stage": "L4",
    "level": 3,
    "time": "35 分钟",
    "goal": "能设计支持增量更新、权限过滤与引用的块元数据"
  },
  {
    "path": "/rag/embedding-vector",
    "title": "第 036 讲 · Embedding、相似度、TopK 与向量库",
    "stage": "L4",
    "level": 3,
    "time": "40 分钟",
    "goal": "能从零算一次余弦相似度，并说明 TopK 与阈值各自的取舍"
  },
  {
    "path": "/rag/hybrid-search",
    "title": "第 037 讲 · BM25 与混合检索",
    "stage": "L4",
    "level": 3,
    "time": "35 分钟",
    "goal": "能实现向量 + 关键词的混合召回，并解释融合分数怎么归一"
  },
  {
    "path": "/rag/query-rewrite",
    "title": "第 038 讲 · Query Rewrite / Multi-Query / HyDE",
    "stage": "L4",
    "level": 3,
    "time": "35 分钟",
    "goal": "能针对「问题与文档说法不一致」设计改写策略，并控制额外成本"
  },
  {
    "path": "/rag/rerank-citation",
    "title": "第 039 讲 · Rerank、引用溯源与资料不足拒答",
    "stage": "L4",
    "level": 4,
    "time": "40 分钟",
    "goal": "能实现「有依据才回答」的生成链路，并让每个结论带可点击来源"
  },
  {
    "path": "/rag/rag-evaluation",
    "title": "第 040 讲 · RAG 评估：Recall@K / MRR / Faithfulness + 权限隔离",
    "stage": "L4",
    "level": 4,
    "time": "45 分钟",
    "goal": "能建一个最小评测集，把「检索」与「生成」分开量化，并验证权限过滤"
  },
  {
    "path": "/runtime/",
    "title": "阶段导览 · Agent Runtime 与执行控制",
    "stage": "L5"
  },
  {
    "path": "/runtime/react-loop",
    "title": "第 041 讲 · ReAct 循环：Thought → Action → Observation",
    "stage": "L5",
    "level": 3,
    "time": "40 分钟",
    "goal": "能解释 ReAct 每一步的状态变化，并指出它什么时候会失效"
  },
  {
    "path": "/runtime/trace",
    "title": "第 042 讲 · 执行轨迹：状态、事件与可观测性",
    "stage": "L5",
    "level": 3,
    "time": "35 分钟",
    "goal": "能设计一份足以复现任意一次失败的执行轨迹"
  },
  {
    "path": "/runtime/plan-execute",
    "title": "第 043 讲 · Plan-and-Execute 与依赖调度",
    "stage": "L5",
    "level": 4,
    "time": "40 分钟",
    "goal": "能把复杂任务拆成带依赖的计划，并说明它与 ReAct 的适用边界"
  },
  {
    "path": "/runtime/plan-state",
    "title": "第 044 讲 · Plan State、完成判据与 Replanning",
    "stage": "L5",
    "level": 4,
    "time": "35 分钟",
    "goal": "能写出可判定的完成判据，并实现局部重规划而不丢已完成产物"
  },
  {
    "path": "/runtime/budget",
    "title": "第 045 讲 · 执行预算、步数上限与死循环检测",
    "stage": "L5",
    "level": 4,
    "time": "35 分钟",
    "goal": "能设计多维度预算，并识别重复 Action 与振荡"
  },
  {
    "path": "/runtime/result-verification",
    "title": "第 046 讲 · 结果校验：空结果、证据冲突、幻觉动作",
    "stage": "L5",
    "level": 4,
    "time": "35 分钟",
    "goal": "能在执行层加入校验器，区分「结果不好」和「结果根本没发生」"
  },
  {
    "path": "/runtime/failure-recovery",
    "title": "第 047 讲 · 失败恢复：重试、回退、替代工具与人工升级",
    "stage": "L5",
    "level": 4,
    "time": "40 分钟",
    "goal": "能为不同失败类型选择恢复策略，并保证恢复过程不破坏幂等与预算"
  },
  {
    "path": "/runtime/runtime-source",
    "title": "第 048 讲 · 阶段综合：手写 Runtime 主干与控制流",
    "stage": "L5",
    "level": 5,
    "time": "55 分钟",
    "goal": "能逐行解释一个生产级 Runtime 的控制流，并指出每处确定性保证"
  },
  {
    "path": "/memory/",
    "title": "阶段导览 · 上下文、记忆与会话",
    "stage": "L6"
  },
  {
    "path": "/memory/four-states",
    "title": "第 049 讲 · 四类状态：State / 短期 / 长期 / Workspace",
    "stage": "L6",
    "level": 3,
    "time": "35 分钟",
    "goal": "能把任意一条信息归到正确的存储层，并说明为什么不能全塞进 Messages"
  },
  {
    "path": "/memory/checkpointer",
    "title": "第 050 讲 · Thread 与 Checkpointer：会话恢复",
    "stage": "L6",
    "level": 3,
    "time": "35 分钟",
    "goal": "能实现带 thread_id 的断点恢复，并解释服务重启后如何继续"
  },
  {
    "path": "/memory/trimming-summary",
    "title": "第 051 讲 · 消息安全裁剪与自动摘要",
    "stage": "L6",
    "level": 3,
    "time": "35 分钟",
    "goal": "能在不破坏工具调用配对与系统约束的前提下压缩历史"
  },
  {
    "path": "/memory/store-profile",
    "title": "第 052 讲 · Store、用户画像与跨会话信息",
    "stage": "L6",
    "level": 3,
    "time": "35 分钟",
    "goal": "能设计带命名空间、来源与过期时间的长期记忆存储"
  },
  {
    "path": "/memory/memory-extraction",
    "title": "第 053 讲 · 记忆提取：写什么、何时写、谁审核",
    "stage": "L6",
    "level": 4,
    "time": "35 分钟",
    "goal": "能定义记忆写入规则，避免把噪声与敏感信息沉淀成长期事实"
  },
  {
    "path": "/memory/conflict-forgetting",
    "title": "第 054 讲 · 去重、冲突修正、过期与遗忘",
    "stage": "L6",
    "level": 4,
    "time": "35 分钟",
    "goal": "能处理互相矛盾的记忆，并设计可审计的遗忘机制"
  },
  {
    "path": "/memory/precise-recall",
    "title": "第 055 讲 · 精确召回与记忆注入位置",
    "stage": "L6",
    "level": 4,
    "time": "35 分钟",
    "goal": "能按当前任务精准取出少量记忆，并放在不会被稀释的位置"
  },
  {
    "path": "/memory/agentic-rag",
    "title": "第 056 讲 · Agentic RAG：按需检索、多轮补查与证据判断",
    "stage": "L6",
    "level": 4,
    "time": "45 分钟",
    "goal": "能把 RAG 从一次性前缀升级成由 Agent 决策的检索循环"
  },
  {
    "path": "/frameworks/",
    "title": "阶段导览 · 框架与源码",
    "stage": "L7"
  },
  {
    "path": "/frameworks/framework-matrix",
    "title": "第 057 讲 · 框架选型矩阵：接管范围与逃逸成本",
    "stage": "L7",
    "level": 4,
    "time": "35 分钟",
    "goal": "能按团队与任务特征选择框架，并说清「用框架之后还剩下什么要自己写」"
  },
  {
    "path": "/frameworks/component-protocol",
    "title": "第 058 讲 · LangChain 1.x 组件协议与 Runnable",
    "stage": "L7",
    "level": 4,
    "time": "35 分钟",
    "goal": "能解释 Runnable 接口为什么让组件可以任意组合"
  },
  {
    "path": "/frameworks/lcel",
    "title": "第 059 讲 · LCEL 与可组合运行时",
    "stage": "L7",
    "level": 4,
    "time": "30 分钟",
    "goal": "能用 LCEL 组合一条带失败处理与并行的链"
  },
  {
    "path": "/frameworks/create-agent-build",
    "title": "第 060 讲 · createAgent：状态构建与图编译",
    "stage": "L7",
    "level": 5,
    "time": "40 分钟",
    "goal": "能追踪 createAgent 从参数到可执行图的构建链路"
  },
  {
    "path": "/frameworks/create-agent-control",
    "title": "第 061 讲 · createAgent 控制流：模型节点、工具节点、消息回注",
    "stage": "L7",
    "level": 5,
    "time": "40 分钟",
    "goal": "能画出一次 invoke 在图里的完整流转，并解释条件边如何决定终止"
  },
  {
    "path": "/frameworks/middleware",
    "title": "第 062 讲 · Middleware：日志、限额、重试、围栏的插入点",
    "stage": "L7",
    "level": 4,
    "time": "40 分钟",
    "goal": "能在模型调用前后插入横切逻辑，且不破坏流式与状态"
  },
  {
    "path": "/frameworks/langgraph-state",
    "title": "第 063 讲 · LangGraph：State / Node / Edge / 条件边",
    "stage": "L7",
    "level": 4,
    "time": "40 分钟",
    "goal": "能用状态图表达带分支与人工节点的业务流程"
  },
  {
    "path": "/frameworks/checkpoint-stream",
    "title": "第 064 讲 · Checkpointer、子图、流式事件与生态边界",
    "stage": "L7",
    "level": 5,
    "time": "40 分钟",
    "goal": "能把大图拆成子图、接上持久化与流式，并判断何时该停止依赖框架"
  },
  {
    "path": "/workflow/",
    "title": "阶段导览 · 工作流、HITL 与持久化",
    "stage": "L8"
  },
  {
    "path": "/workflow/why-workflow",
    "title": "第 065 讲 · 为什么长任务需要工作流：从请求到业务对象",
    "stage": "L8",
    "level": 3,
    "time": "30 分钟",
    "goal": "能区分「一次请求」与「一个可暂停的业务对象」"
  },
  {
    "path": "/workflow/ddd-states",
    "title": "第 066 讲 · DDD：Agent State / Workflow State / Domain State",
    "stage": "L8",
    "level": 4,
    "time": "40 分钟",
    "goal": "能用领域建模划分三层状态，避免把业务规则塞进提示词"
  },
  {
    "path": "/workflow/durable-execution",
    "title": "第 067 讲 · 持久化执行与断点恢复",
    "stage": "L8",
    "level": 4,
    "time": "40 分钟",
    "goal": "能让工作流在服务重启后从正确节点继续，且不重复副作用"
  },
  {
    "path": "/workflow/human-approval",
    "title": "第 068 讲 · 人工审批：中断、__interrupt__ 与恢复",
    "stage": "L8",
    "level": 4,
    "time": "40 分钟",
    "goal": "能实现可等待、可驳回、可恢复的人工节点，并把它接进前端"
  },
  {
    "path": "/workflow/redo-version",
    "title": "第 069 讲 · 局部重做、版本控制与产物契约",
    "stage": "L8",
    "level": 4,
    "time": "35 分钟",
    "goal": "能设计带版本的产物结构，使局部修改不牵动全局"
  },
  {
    "path": "/workflow/idempotent-compensation",
    "title": "第 070 讲 · 幂等、补偿事务与失败续做",
    "stage": "L8",
    "level": 5,
    "time": "40 分钟",
    "goal": "能为跨多个系统的长任务设计补偿路径"
  },
  {
    "path": "/workflow/long-task",
    "title": "第 071 讲 · 长任务编排：队列、超时、心跳与通知",
    "stage": "L8",
    "level": 4,
    "time": "35 分钟",
    "goal": "能把长任务放进可靠队列，并让用户始终知道进展"
  },
  {
    "path": "/workflow/ppt-pipeline",
    "title": "第 072 讲 · 阶段综合：AI 演示文稿流水线",
    "stage": "L8",
    "level": 5,
    "time": "55 分钟",
    "goal": "交付一条可暂停、可审核、可局部重做、可失败续做的完整流水线"
  },
  {
    "path": "/deep/",
    "title": "阶段导览 · Skills、Workspace 与深度智能体",
    "stage": "L9"
  },
  {
    "path": "/deep/harness",
    "title": "第 073 讲 · Harness Engineering：结构化约束如何驯服模型",
    "stage": "L9",
    "level": 4,
    "time": "40 分钟",
    "goal": "能解释 Harness 的约束层次，并把「靠提示词」改成「靠结构」"
  },
  {
    "path": "/deep/skill-anatomy",
    "title": "第 074 讲 · Skills 结构：SKILL.md、渐进披露与加载",
    "stage": "L9",
    "level": 4,
    "time": "40 分钟",
    "goal": "能写出一个可被发现、按需加载、边界清晰的 Skill"
  },
  {
    "path": "/deep/command-skill",
    "title": "第 075 讲 · Command 与提示词融合、技能自动选用",
    "stage": "L9",
    "level": 4,
    "time": "35 分钟",
    "goal": "能实现技能注册、匹配与提示词融合，并避免误触发"
  },
  {
    "path": "/deep/skill-lifecycle",
    "title": "第 076 讲 · 技能生命周期：安装 / 更新 / 回滚 / 反馈沉淀",
    "stage": "L9",
    "level": 4,
    "time": "35 分钟",
    "goal": "能把 Skill 当软件制品管理，并设计从失败经验到新能力的沉淀回路"
  },
  {
    "path": "/deep/workspace",
    "title": "第 077 讲 · Workspace：中间产物为什么不进 Messages",
    "stage": "L9",
    "level": 4,
    "time": "35 分钟",
    "goal": "能设计文件系统级的产物层，并让 Agent 通过路径引用工作"
  },
  {
    "path": "/deep/write-todos",
    "title": "第 078 讲 · DeepAgents：write_todos 规划与子任务委派",
    "stage": "L9",
    "level": 5,
    "time": "45 分钟",
    "goal": "能用显式任务清单驱动深度任务，并解释它与「隐式计划」的差别"
  },
  {
    "path": "/deep/persona-filesystem",
    "title": "第 079 讲 · AGENT.md 人格注入与 FilesystemBackend",
    "stage": "L9",
    "level": 4,
    "time": "35 分钟",
    "goal": "能用文件定义稳定人格与边界，并让文件系统成为真实后端"
  },
  {
    "path": "/deep/middleware-guard",
    "title": "第 080 讲 · 中间件实战：安全围栏 + 耗时与 Token 统计",
    "stage": "L9",
    "level": 5,
    "time": "45 分钟",
    "goal": "能写一个同时做围栏与计量的中间件，并用它产出可归因的成本报告"
  },
  {
    "path": "/multi/",
    "title": "阶段导览 · 多智能体协作与协议",
    "stage": "L10"
  },
  {
    "path": "/multi/topologies",
    "title": "第 081 讲 · 协作拓扑：Router / Supervisor / Handoff / Swarm",
    "stage": "L10",
    "level": 4,
    "time": "40 分钟",
    "goal": "能为任务选择合适的协作结构，并指出每种结构的瓶颈"
  },
  {
    "path": "/multi/delegation-contract",
    "title": "第 082 讲 · 任务委派与产物契约",
    "stage": "L10",
    "level": 4,
    "time": "40 分钟",
    "goal": "能写出让子 Agent 无法「自由发挥」的委派契约"
  },
  {
    "path": "/multi/reviewer",
    "title": "第 083 讲 · Reviewer 与返工闭环",
    "stage": "L10",
    "level": 4,
    "time": "35 分钟",
    "goal": "能设计带明确驳回理由与次数上限的返工循环"
  },
  {
    "path": "/multi/shared-state",
    "title": "第 084 讲 · 共享状态、消息总线与冲突合并",
    "stage": "L10",
    "level": 5,
    "time": "40 分钟",
    "goal": "能设计多 Agent 之间的状态共享机制，并处理并发写冲突"
  },
  {
    "path": "/multi/framework-survey",
    "title": "第 085 讲 · AutoGen / CrewAI / MetaGPT 横评",
    "stage": "L10",
    "level": 4,
    "time": "35 分钟",
    "goal": "能按协作范式而非功能清单选择多 Agent 框架"
  },
  {
    "path": "/multi/a2a-protocol",
    "title": "第 086 讲 · A2A 协议：Agent Card、任务与工件",
    "stage": "L10",
    "level": 5,
    "time": "40 分钟",
    "goal": "能解释 A2A 与 MCP 的分工，并读懂一次远程任务的状态机"
  },
  {
    "path": "/multi/a2a-implementation",
    "title": "第 087 讲 · A2A Server / Client 与远程执行",
    "stage": "L10",
    "level": 5,
    "time": "45 分钟",
    "goal": "能实现一对 A2A 端点，并正确处理鉴权、状态与失败"
  },
  {
    "path": "/multi/ag-ui-trust",
    "title": "第 088 讲 · AG-UI、事件流与跨组织信任边界",
    "stage": "L10",
    "level": 5,
    "time": "40 分钟",
    "goal": "能把 Agent 执行过程变成前端可消费的事件流，并建立跨组织信任模型"
  },
  {
    "path": "/multimodal/",
    "title": "阶段导览 · 多模态、数据与受控执行",
    "stage": "L11"
  },
  {
    "path": "/multimodal/vision",
    "title": "第 089 讲 · 图片理解：截图、表格与版面结构",
    "stage": "L11",
    "level": 3,
    "time": "35 分钟",
    "goal": "能把图片作为消息输入，并知道哪些信息必须靠程序提取而不是靠模型看图"
  },
  {
    "path": "/multimodal/tabular",
    "title": "第 090 讲 · Excel / CSV 解析与数据质量检查",
    "stage": "L11",
    "level": 3,
    "time": "35 分钟",
    "goal": "能把结构化文件变成可计算的 DataFrame，并在分析前发现脏数据"
  },
  {
    "path": "/multimodal/text-to-sql",
    "title": "第 091 讲 · Text-to-SQL 与只读查询生成",
    "stage": "L11",
    "level": 4,
    "time": "40 分钟",
    "goal": "能把业务问题变成受控 SQL，并拦住危险语句与全表扫描"
  },
  {
    "path": "/multimodal/sandbox",
    "title": "第 092 讲 · 受限执行：沙箱、白名单与资源配额",
    "stage": "L11",
    "level": 5,
    "time": "40 分钟",
    "goal": "能设计一个让模型生成代码但无法伤害宿主的执行环境"
  },
  {
    "path": "/multimodal/evidence-chart",
    "title": "第 093 讲 · 图表、依据与每个数字可追溯",
    "stage": "L11",
    "level": 4,
    "time": "35 分钟",
    "goal": "能让报告里的每个数字与图表都绑定到一次可复现的计算"
  },
  {
    "path": "/multimodal/voice",
    "title": "第 094 讲 · ASR / TTS、流式语音与打断",
    "stage": "L11",
    "level": 3,
    "time": "35 分钟",
    "goal": "能串起一条低延迟语音链路，并处理打断与半句识别"
  },
  {
    "path": "/multimodal/browser-terminal",
    "title": "第 095 讲 · 浏览器 / 终端 / 文件系统工具与 HTML 瘦身",
    "stage": "L11",
    "level": 4,
    "time": "40 分钟",
    "goal": "能实现受控的浏览器与终端工具，并把网页内容压到可用大小"
  },
  {
    "path": "/multimodal/data-agent",
    "title": "第 096 讲 · 阶段综合：多模态数据分析 Agent",
    "stage": "L11",
    "level": 5,
    "time": "50 分钟",
    "goal": "交付一个能看图、读表、写 SQL、出图且每个数字可追溯的分析 Agent"
  },
  {
    "path": "/production/",
    "title": "阶段导览 · 评测、安全与生产化",
    "stage": "L12"
  },
  {
    "path": "/production/eval-layers",
    "title": "第 097 讲 · 评测分层：答案 / 工具 / 参数 / 步骤 / 停止 / 结果",
    "stage": "L12",
    "level": 4,
    "time": "40 分钟",
    "goal": "能把「做得对不对」拆成六层可量化指标"
  },
  {
    "path": "/production/judge",
    "title": "第 098 讲 · 数据集、规则评分与 LLM-as-a-Judge",
    "stage": "L12",
    "level": 4,
    "time": "45 分钟",
    "goal": "能建一个可重复运行的评测集，并校准模型裁判的偏差"
  },
  {
    "path": "/production/trace-regression",
    "title": "第 099 讲 · Trace、失败归因与回归门禁",
    "stage": "L12",
    "level": 5,
    "time": "45 分钟",
    "goal": "能从一次失败轨迹定位根因，并把评测接进 CI 做版本门禁"
  },
  {
    "path": "/production/redteam",
    "title": "第 100 讲 · 红队：提示注入、越权、记忆污染、数据外泄",
    "stage": "L12",
    "level": 5,
    "time": "45 分钟",
    "goal": "能设计攻击样本集并量化围栏前后的风险变化"
  },
  {
    "path": "/production/compliance",
    "title": "第 101 讲 · 权限隔离、工具白名单、审计与合规",
    "stage": "L12",
    "level": 5,
    "time": "40 分钟",
    "goal": "能写出一份可审计的权限矩阵与数据留存方案"
  },
  {
    "path": "/production/cost-latency",
    "title": "第 102 讲 · 成本与延迟：缓存、批处理、模型路由",
    "stage": "L12",
    "level": 4,
    "time": "40 分钟",
    "goal": "能定位一次 Agent 任务的成本与延迟构成，并给出可验证的优化"
  },
  {
    "path": "/production/reliability",
    "title": "第 103 讲 · 可靠性工程：幂等、重试、限流、多租户、灰度、SRE",
    "stage": "L12",
    "level": 5,
    "time": "50 分钟",
    "goal": "能画出生产拓扑，并说明每个可靠性机制保护的是哪类故障"
  },
  {
    "path": "/production/atlas-capstone",
    "title": "第 104 讲 · 结课：Atlas 平台整合与端到端验收",
    "stage": "L12",
    "level": 5,
    "time": "55 分钟",
    "goal": "把 103 讲的能力整合成一个可交付平台，并完成端到端验收"
  }
]

export const SCENARIOS = [
  {
    "cat": "研发效能",
    "name": "代码审查助手",
    "desc": "diff 分块 + 规则与模型双通道评审，输出可定位的问题清单",
    "level": 2,
    "prereq": "L2 工具",
    "link": "/tools/mini-agent-v1"
  },
  {
    "cat": "研发效能",
    "name": "自动化测试生成",
    "desc": "从函数签名与分支生成用例骨架，失败用例自动回补",
    "level": 3,
    "prereq": "L2 工具",
    "link": "/tools/mini-agent-v1"
  },
  {
    "cat": "研发效能",
    "name": "缺陷定位与修复",
    "desc": "日志 + 堆栈 + 代码检索，按证据链收敛到最小改动",
    "level": 4,
    "prereq": "L5 运行时",
    "link": "/runtime/failure-recovery"
  },
  {
    "cat": "研发效能",
    "name": "遗留系统重构与迁移",
    "desc": "多角色分工：静态分析、迁移方案、回归验证与返工闭环",
    "level": 5,
    "prereq": "L10 协作",
    "link": "/multi/framework-survey"
  },
  {
    "cat": "运维与 SRE",
    "name": "日志异常巡检",
    "desc": "结构化日志采样、模式聚类与可疑时间段标注",
    "level": 1,
    "prereq": "L2 工具",
    "link": "/tools/mini-agent-v1"
  },
  {
    "cat": "运维与 SRE",
    "name": "告警降噪与根因定位",
    "desc": "告警聚合、拓扑关联与执行轨迹驱动的归因",
    "level": 3,
    "prereq": "L5 运行时",
    "link": "/runtime/trace"
  },
  {
    "cat": "运维与 SRE",
    "name": "值班问答助手",
    "desc": "Runbook 检索 + 引用溯源 + 资料不足拒答",
    "level": 3,
    "prereq": "L4 知识",
    "link": "/rag/rag-evaluation"
  },
  {
    "cat": "运维与 SRE",
    "name": "变更风险评估",
    "desc": "变更单、依赖图与历史故障的交叉校验，给出灰度建议",
    "level": 4,
    "prereq": "L12 生产化",
    "link": "/production/reliability"
  },
  {
    "cat": "数据与分析",
    "name": "报表问答",
    "desc": "把自然语言问题映射到指标口径，先校验口径再计算",
    "level": 2,
    "prereq": "L11 多模态",
    "link": "/multimodal/text-to-sql"
  },
  {
    "cat": "数据与分析",
    "name": "Text-to-SQL 只读查询",
    "desc": "Schema 白名单 + SQL 静态检查 + 结果行数上限",
    "level": 3,
    "prereq": "L11 多模态",
    "link": "/multimodal/text-to-sql"
  },
  {
    "cat": "数据与分析",
    "name": "指标归因分析",
    "desc": "多维拆解、贡献度排序与反例检查，避免虚构因果",
    "level": 4,
    "prereq": "L11 多模态",
    "link": "/multimodal/evidence-chart"
  },
  {
    "cat": "数据与分析",
    "name": "经营分析报告生成",
    "desc": "多轮补查、图表与依据绑定，每个数字可回溯到查询",
    "level": 5,
    "prereq": "L11 多模态",
    "link": "/multimodal/data-agent"
  },
  {
    "cat": "客服与售后",
    "name": "意图分诊",
    "desc": "路由到政策、订单、物流、退款等专家分支",
    "level": 2,
    "prereq": "L4 知识",
    "link": "/rag/rerank-citation"
  },
  {
    "cat": "客服与售后",
    "name": "政策问答与引用",
    "desc": "混合检索 + Rerank + 逐条来源引用，无依据即拒答",
    "level": 3,
    "prereq": "L4 知识",
    "link": "/rag/rerank-citation"
  },
  {
    "cat": "客服与售后",
    "name": "订单与物流查询",
    "desc": "MCP 工具只读封装，按用户身份做数据隔离",
    "level": 3,
    "prereq": "L3 协议",
    "link": "/mcp/build-mcp-server"
  },
  {
    "cat": "客服与售后",
    "name": "退换货审批闭环",
    "desc": "敏感动作进入人工审核，中断后持久化恢复",
    "level": 4,
    "prereq": "L8 工作流",
    "link": "/workflow/human-approval"
  },
  {
    "cat": "销售与 CRM",
    "name": "线索智能评分",
    "desc": "规则分 + 行为信号 + 模型解释，输出可审计评分卡",
    "level": 2,
    "prereq": "L11 多模态",
    "link": "/multimodal/tabular"
  },
  {
    "cat": "销售与 CRM",
    "name": "跟进建议生成",
    "desc": "基于长期记忆里的客户画像生成下一步动作",
    "level": 3,
    "prereq": "L6 记忆",
    "link": "/memory/store-profile"
  },
  {
    "cat": "销售与 CRM",
    "name": "会议纪要与待办",
    "desc": "ASR 转写、决议抽取、责任人与截止时间结构化",
    "level": 3,
    "prereq": "L11 多模态",
    "link": "/multimodal/voice"
  },
  {
    "cat": "销售与 CRM",
    "name": "合同风险初筛",
    "desc": "条款检索 + 风险分类 + 人工复核清单，保留全部引用",
    "level": 4,
    "prereq": "L12 生产化",
    "link": "/production/compliance"
  },
  {
    "cat": "财务与法务",
    "name": "智能记账助手",
    "desc": "MCP Tools + Resources 暴露 Schema，Sampling 判科目",
    "level": 2,
    "prereq": "L3 协议",
    "link": "/mcp/build-mcp-server"
  },
  {
    "cat": "财务与法务",
    "name": "报销单据核验",
    "desc": "图片理解提取字段，与规则引擎交叉校验",
    "level": 3,
    "prereq": "L11 多模态",
    "link": "/multimodal/vision"
  },
  {
    "cat": "财务与法务",
    "name": "对账与异常检测",
    "desc": "结构化数据必须真实计算，模型只负责解释差异",
    "level": 4,
    "prereq": "L11 多模态",
    "link": "/multimodal/evidence-chart"
  },
  {
    "cat": "财务与法务",
    "name": "合同条款审查",
    "desc": "权限隔离的多轮检索、证据冲突处理与合规留痕",
    "level": 5,
    "prereq": "L12 生产化",
    "link": "/production/compliance"
  },
  {
    "cat": "人力与招聘",
    "name": "简历解析与筛选",
    "desc": "PDF 解析 + 字段结构化 + JD 规则匹配，避免主观描述",
    "level": 2,
    "prereq": "L11 多模态",
    "link": "/multimodal/tabular"
  },
  {
    "cat": "人力与招聘",
    "name": "JD 匹配打分",
    "desc": "评分器与 LLM-as-a-Judge 对齐，输出可解释差异",
    "level": 3,
    "prereq": "L12 生产化",
    "link": "/production/judge"
  },
  {
    "cat": "人力与招聘",
    "name": "AI 面试教练",
    "desc": "跨会话保存薄弱点，按记忆召回生成复测题",
    "level": 3,
    "prereq": "L6 记忆",
    "link": "/memory/agentic-rag"
  },
  {
    "cat": "人力与招聘",
    "name": "入职知识助手",
    "desc": "权限隔离的企业知识库，按部门过滤可召回文档",
    "level": 4,
    "prereq": "L4 知识",
    "link": "/rag/rag-evaluation"
  },
  {
    "cat": "内容生产",
    "name": "热点选题打分",
    "desc": "多源聚合、去重与选题打分，输出可追溯素材卡",
    "level": 1,
    "prereq": "L11 多模态",
    "link": "/multimodal/tabular"
  },
  {
    "cat": "内容生产",
    "name": "多平台文案改写",
    "desc": "同一素材按平台调性生成多版本，参数化提示词模板",
    "level": 2,
    "prereq": "L1 模型",
    "link": "/llm/prompt-engineering"
  },
  {
    "cat": "内容生产",
    "name": "短剧脚本与分镜",
    "desc": "多角色委派：编剧、分镜、资产生成与一致性 Reviewer",
    "level": 4,
    "prereq": "L10 协作",
    "link": "/multi/delegation-contract"
  },
  {
    "cat": "内容生产",
    "name": "文稿转视频流水线",
    "desc": "样板先行、章节并行、口播合成与录屏导出，支持局部重做",
    "level": 5,
    "prereq": "L8 工作流",
    "link": "/workflow/ppt-pipeline"
  },
  {
    "cat": "知识与办公",
    "name": "企业知识库问答",
    "desc": "文档增量更新、版本化 Chunk ID 与混合检索",
    "level": 2,
    "prereq": "L4 知识",
    "link": "/rag/rag-evaluation"
  },
  {
    "cat": "知识与办公",
    "name": "会议录音转待办",
    "desc": "Whisper 转写、任务抽取、状态机与邮件推送",
    "level": 3,
    "prereq": "L11 多模态",
    "link": "/multimodal/voice"
  },
  {
    "cat": "知识与办公",
    "name": "日报周报生成",
    "desc": "结构化输入 + 模板化输出 + 人工确认后发布",
    "level": 2,
    "prereq": "L1 模型",
    "link": "/llm/prompt-engineering"
  },
  {
    "cat": "知识与办公",
    "name": "演示文稿自动生成",
    "desc": "大纲审核、逐页生成、失败续做与版本控制",
    "level": 4,
    "prereq": "L8 工作流",
    "link": "/workflow/ppt-pipeline"
  },
  {
    "cat": "电商与供应链",
    "name": "评论情感与卖点提炼",
    "desc": "批量评论聚类，引用原始评论作为每条结论依据",
    "level": 2,
    "prereq": "L11 多模态",
    "link": "/multimodal/evidence-chart"
  },
  {
    "cat": "电商与供应链",
    "name": "库存预警与补货建议",
    "desc": "只读查询 + 阈值规则 + 建议动作人工确认",
    "level": 3,
    "prereq": "L3 协议",
    "link": "/mcp/build-mcp-server"
  },
  {
    "cat": "电商与供应链",
    "name": "动态定价辅助",
    "desc": "成本/竞品/库存多源证据，输出建议与不下单的边界",
    "level": 4,
    "prereq": "L12 生产化",
    "link": "/production/cost-latency"
  },
  {
    "cat": "电商与供应链",
    "name": "交易反欺诈",
    "desc": "红队视角的特征注入检测与越权请求拦截",
    "level": 5,
    "prereq": "L12 生产化",
    "link": "/production/redteam"
  },
  {
    "cat": "教育与培训",
    "name": "习题讲解助手",
    "desc": "先给提示再给解析，用 Predict 组件驱动主动回忆",
    "level": 1,
    "prereq": "L1 模型",
    "link": "/llm/prompt-engineering"
  },
  {
    "cat": "教育与培训",
    "name": "个性化学习路径",
    "desc": "长期记忆保存掌握度，按薄弱点调整下一讲",
    "level": 3,
    "prereq": "L6 记忆",
    "link": "/memory/agentic-rag"
  },
  {
    "cat": "教育与培训",
    "name": "作业批改与反馈",
    "desc": "规则评分 + 模型点评 + 评分一致性回归",
    "level": 3,
    "prereq": "L12 生产化",
    "link": "/production/judge"
  },
  {
    "cat": "教育与培训",
    "name": "题库自动生成",
    "desc": "产物契约约束难度分布，Reviewer 校验后入库",
    "level": 4,
    "prereq": "L8 工作流",
    "link": "/workflow/ppt-pipeline"
  },
  {
    "cat": "医疗与健康",
    "name": "医学文献检索",
    "desc": "证据分级与来源引用，明确「不替代诊断」边界",
    "level": 2,
    "prereq": "L4 知识",
    "link": "/rag/rag-evaluation"
  },
  {
    "cat": "医疗与健康",
    "name": "病历结构化",
    "desc": "版面理解 + 字段抽取 + 敏感信息脱敏",
    "level": 3,
    "prereq": "L11 多模态",
    "link": "/multimodal/vision"
  },
  {
    "cat": "医疗与健康",
    "name": "分诊问答（合规边界）",
    "desc": "限定问题范围、拒答越界请求、全程审计留痕",
    "level": 4,
    "prereq": "L12 生产化",
    "link": "/production/compliance"
  },
  {
    "cat": "医疗与健康",
    "name": "随访提醒编排",
    "desc": "定时长任务、心跳与失败续做，人工可随时接管",
    "level": 3,
    "prereq": "L8 工作流",
    "link": "/workflow/long-task"
  },
  {
    "cat": "安全与风控",
    "name": "钓鱼邮件识别",
    "desc": "把不可信文本当数据而非指令，测提示注入面",
    "level": 1,
    "prereq": "L12 生产化",
    "link": "/production/redteam"
  },
  {
    "cat": "安全与风控",
    "name": "依赖漏洞审计",
    "desc": "工具白名单 + SBOM 解析 + 只读执行沙箱",
    "level": 2,
    "prereq": "L12 生产化",
    "link": "/production/redteam"
  },
  {
    "cat": "安全与风控",
    "name": "提示注入红队靶场",
    "desc": "构造攻击样本，量化围栏前后的越权成功率",
    "level": 4,
    "prereq": "L12 生产化",
    "link": "/production/redteam"
  },
  {
    "cat": "安全与风控",
    "name": "越权与数据外泄测试",
    "desc": "多租户隔离、记忆污染与工具参数越界的回归测试",
    "level": 5,
    "prereq": "L12 生产化",
    "link": "/production/redteam"
  },
  {
    "cat": "浏览器与自动化",
    "name": "网页信息抽取",
    "desc": "DOM 瘦身、去噪与结构化字段抽取",
    "level": 2,
    "prereq": "L11 多模态",
    "link": "/multimodal/browser-terminal"
  },
  {
    "cat": "浏览器与自动化",
    "name": "表单自动填报",
    "desc": "受控浏览器工具 + 每步截图证据 + 提交前确认",
    "level": 3,
    "prereq": "L11 多模态",
    "link": "/multimodal/browser-terminal"
  },
  {
    "cat": "浏览器与自动化",
    "name": "E2E 用例生成",
    "desc": "从用户故事生成可回放脚本，失败自动归因",
    "level": 3,
    "prereq": "L2 工具",
    "link": "/tools/mini-agent-v1"
  },
  {
    "cat": "浏览器与自动化",
    "name": "竞品监控日报",
    "desc": "定时采集、差异比对、摘要生成与多渠道分发",
    "level": 4,
    "prereq": "L8 工作流",
    "link": "/workflow/long-task"
  },
  {
    "cat": "设备与物联网",
    "name": "设备告警归集",
    "desc": "时序数据采样、事件聚类与执行轨迹关联",
    "level": 2,
    "prereq": "L5 运行时",
    "link": "/runtime/trace"
  },
  {
    "cat": "设备与物联网",
    "name": "巡检工单生成",
    "desc": "结构化字段映射，幂等写入与重复告警去重",
    "level": 3,
    "prereq": "L3 协议",
    "link": "/mcp/build-mcp-server"
  },
  {
    "cat": "设备与物联网",
    "name": "边缘日志摘要",
    "desc": "上下文预算受限下的裁剪与自动摘要",
    "level": 3,
    "prereq": "L6 记忆",
    "link": "/memory/trimming-summary"
  },
  {
    "cat": "设备与物联网",
    "name": "故障处置编排",
    "desc": "多系统补偿、灰度执行与 SRE 可观测闭环",
    "level": 5,
    "prereq": "L12 生产化",
    "link": "/production/reliability"
  },
  {
    "cat": "多智能体平台",
    "name": "Agent 能力注册中心",
    "desc": "MCP / Skills 统一注册、健康检查与降级",
    "level": 3,
    "prereq": "L3 协议",
    "link": "/mcp/multi-mcp-governance"
  },
  {
    "cat": "多智能体平台",
    "name": "A2A 跨组织任务",
    "desc": "Agent Card 能力发现、任务状态与工件回传",
    "level": 4,
    "prereq": "L10 协作",
    "link": "/multi/a2a-implementation"
  },
  {
    "cat": "多智能体平台",
    "name": "Supervisor 任务委派",
    "desc": "产物契约 + Reviewer 返工，主 Agent 只管进度",
    "level": 4,
    "prereq": "L10 协作",
    "link": "/multi/topologies"
  },
  {
    "cat": "多智能体平台",
    "name": "多租户 Agent 平台",
    "desc": "权限隔离、配额限流、灰度发布与全链路 Trace",
    "level": 5,
    "prereq": "L12 生产化",
    "link": "/production/reliability"
  }
]

export const SCENARIO_CATS: string[] = [
  "全部",
  "研发效能",
  "运维与 SRE",
  "数据与分析",
  "客服与售后",
  "销售与 CRM",
  "财务与法务",
  "人力与招聘",
  "内容生产",
  "知识与办公",
  "电商与供应链",
  "教育与培训",
  "医疗与健康",
  "安全与风控",
  "浏览器与自动化",
  "设备与物联网",
  "多智能体平台"
]

export const STAGE_LABEL: Record<string, string> = {
  "L0": "导学 · 建立地图",
  "L1": "大模型与上下文工程",
  "L2": "工具调用与 Function Calling",
  "L3": "MCP 协议与能力连接",
  "L4": "RAG 与知识工程",
  "L5": "Agent Runtime 与执行控制",
  "L6": "上下文、记忆与会话",
  "L7": "框架与源码",
  "L8": "工作流、HITL 与持久化",
  "L9": "Skills、Workspace 与深度智能体",
  "L10": "多智能体协作与协议",
  "L11": "多模态、数据与受控执行",
  "L12": "评测、安全与生产化"
}

export const STAGE_COLOR: Record<string, string> = {
  "L0": "#868e96",
  "L1": "#4c47b5",
  "L2": "#1c7ed6",
  "L3": "#7048e8",
  "L4": "#0ca678",
  "L5": "#e8590c",
  "L6": "#495057",
  "L7": "#1c7ed6",
  "L8": "#7048e8",
  "L9": "#c92a2a",
  "L10": "#495057",
  "L11": "#e8590c",
  "L12": "#c92a2a"
}

export const STAGE_IDS: string[] = [
  "L0",
  "L1",
  "L2",
  "L3",
  "L4",
  "L5",
  "L6",
  "L7",
  "L8",
  "L9",
  "L10",
  "L11",
  "L12"
]

export const STATS = {
  "stages": 13,
  "lessons": 104,
  "scenarios": 64,
  "components": 29
}

export const NAV = [
  {
    "text": "开始之前",
    "link": "/guide/before-you-start"
  },
  {
    "text": "课程总目录",
    "link": "/guide/curriculum"
  },
  {
    "text": "学习路线",
    "link": "/guide/roadmap"
  },
  {
    "text": "阶段课程",
    "items": [
      {
        "text": "导学 · 建立地图",
        "link": "/guide/"
      },
      {
        "text": "大模型与上下文工程",
        "link": "/llm/"
      },
      {
        "text": "工具调用与 Function Calling",
        "link": "/tools/"
      },
      {
        "text": "MCP 协议与能力连接",
        "link": "/mcp/"
      },
      {
        "text": "RAG 与知识工程",
        "link": "/rag/"
      },
      {
        "text": "Agent Runtime 与执行控制",
        "link": "/runtime/"
      },
      {
        "text": "上下文、记忆与会话",
        "link": "/memory/"
      },
      {
        "text": "框架与源码",
        "link": "/frameworks/"
      },
      {
        "text": "工作流、HITL 与持久化",
        "link": "/workflow/"
      },
      {
        "text": "Skills、Workspace 与深度智能体",
        "link": "/deep/"
      },
      {
        "text": "多智能体协作与协议",
        "link": "/multi/"
      },
      {
        "text": "多模态、数据与受控执行",
        "link": "/multimodal/"
      },
      {
        "text": "评测、安全与生产化",
        "link": "/production/"
      }
    ]
  },
  {
    "text": "工程场景",
    "link": "/scenarios/"
  },
  {
    "text": "贯穿项目",
    "link": "/projects/"
  },
  {
    "text": "练习与速查",
    "link": "/practice/"
  },
  {
    "text": "示例代码",
    "link": "/examples/"
  },
  {
    "text": "组件自检",
    "link": "/playground/"
  },
  {
    "text": "关于",
    "link": "/about/"
  }
]

export const SIDEBAR = {
  "/guide/": [
    {
      "text": "L0 · 导学 · 建立地图",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 导学",
          "link": "/guide/"
        },
        {
          "text": "开始之前 · 教程使用说明",
          "link": "/guide/before-you-start"
        },
        {
          "text": "课程总目录（104 讲）",
          "link": "/guide/curriculum"
        },
        {
          "text": "学习路线",
          "link": "/guide/roadmap"
        },
        {
          "text": "学习契约",
          "link": "/guide/learning-contract"
        },
        {
          "text": "001 开篇：Agent 到底是什么，和 Chatbot 差在哪",
          "link": "/guide/opening"
        },
        {
          "text": "002 演进路径：Prompt → RAG → Tool → Agent → Multi-Agent",
          "link": "/guide/evolution"
        },
        {
          "text": "003 能力分级：L0–L5 自主度与责任边界",
          "link": "/guide/autonomy-levels"
        },
        {
          "text": "004 价值判断：什么时候不该上 Agent",
          "link": "/guide/roi-checklist"
        },
        {
          "text": "005 技术地图：模型 / 工具 / 协议 / 运行时 / 评测五层",
          "link": "/guide/tech-map"
        },
        {
          "text": "006 环境准备：Node、Python、uv、API Key 与本地模型",
          "link": "/guide/setup"
        },
        {
          "text": "007 第一次调用：手写一条最小 messages 请求",
          "link": "/guide/first-call"
        },
        {
          "text": "008 全课地图：MiniAgent → Atlas 的十三次演进",
          "link": "/guide/course-map"
        }
      ]
    }
  ],
  "/llm/": [
    {
      "text": "L1 · 大模型与上下文工程",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 大模型与上下文工程",
          "link": "/llm/"
        },
        {
          "text": "009 Token、分词与计费：一次请求成本怎么算",
          "link": "/llm/token-cost"
        },
        {
          "text": "010 Message 与角色：system / user / assistant / tool",
          "link": "/llm/messages"
        },
        {
          "text": "011 采样参数：temperature / top_p / seed 与可复现性",
          "link": "/llm/sampling"
        },
        {
          "text": "012 结构化输出：JSON Schema、解析器与修复重试",
          "link": "/llm/structured-output"
        },
        {
          "text": "013 上下文窗口与预算：把有限上下文当内存用",
          "link": "/llm/context-budget"
        },
        {
          "text": "014 提示词工程：模板、Few-shot、指令层级与注入面",
          "link": "/llm/prompt-engineering"
        },
        {
          "text": "015 模型选型：普通 / 推理 / 多模态与小模型路由",
          "link": "/llm/model-routing"
        },
        {
          "text": "016 多模态输入输出与 Transformer 直觉",
          "link": "/llm/transformer-intuition"
        }
      ]
    }
  ],
  "/tools/": [
    {
      "text": "L2 · 工具调用与 Function Calling",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 工具调用与 Function Calling",
          "link": "/tools/"
        },
        {
          "text": "017 从文本到动作：手写第一条 Function Calling 循环",
          "link": "/tools/function-calling-loop"
        },
        {
          "text": "018 工具契约：JSON Schema 设计与参数校验",
          "link": "/tools/tool-schema"
        },
        {
          "text": "019 工具结果回注：ToolMessage 与消息链",
          "link": "/tools/tool-message"
        },
        {
          "text": "020 并行工具调用与依赖排序",
          "link": "/tools/parallel-calls"
        },
        {
          "text": "021 副作用、幂等键与重试安全",
          "link": "/tools/idempotency"
        },
        {
          "text": "022 工具错误：可恢复错误 vs 终止错误",
          "link": "/tools/tool-errors"
        },
        {
          "text": "023 工具设计的十个反模式与重写",
          "link": "/tools/anti-patterns"
        },
        {
          "text": "024 阶段综合：MiniAgent v1（能查能算能答）",
          "link": "/tools/mini-agent-v1"
        }
      ]
    }
  ],
  "/mcp/": [
    {
      "text": "L3 · MCP 协议与能力连接",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · MCP 协议与能力连接",
          "link": "/mcp/"
        },
        {
          "text": "025 MCP 解决什么问题：从 N×M 集成到 N+M",
          "link": "/mcp/why-mcp"
        },
        {
          "text": "026 Host / Client / Server 与能力发现握手",
          "link": "/mcp/host-client-server"
        },
        {
          "text": "027 Tools / Resources / Prompts / Sampling 四类能力",
          "link": "/mcp/four-capabilities"
        },
        {
          "text": "028 stdio 传输：手写本地 Server 与 Client",
          "link": "/mcp/stdio"
        },
        {
          "text": "029 SSE 与 Streamable HTTP：远程服务与会话",
          "link": "/mcp/transports"
        },
        {
          "text": "030 授权、作用域与工具白名单",
          "link": "/mcp/authorization"
        },
        {
          "text": "031 自研 MCP Server：文件 + SQL + HTTP 三合一",
          "link": "/mcp/build-mcp-server"
        },
        {
          "text": "032 多 MCP 治理：注册、健康检查、降级与审计",
          "link": "/mcp/multi-mcp-governance"
        }
      ]
    }
  ],
  "/rag/": [
    {
      "text": "L4 · RAG 与知识工程",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · RAG 与知识工程",
          "link": "/rag/"
        },
        {
          "text": "033 为什么需要 RAG：私有知识与时效性边界",
          "link": "/rag/why-rag"
        },
        {
          "text": "034 文档解析、清洗与分块策略",
          "link": "/rag/chunking"
        },
        {
          "text": "035 Chunk ID、Metadata 与版本更新",
          "link": "/rag/chunk-id-metadata"
        },
        {
          "text": "036 Embedding、相似度、TopK 与向量库",
          "link": "/rag/embedding-vector"
        },
        {
          "text": "037 BM25 与混合检索",
          "link": "/rag/hybrid-search"
        },
        {
          "text": "038 Query Rewrite / Multi-Query / HyDE",
          "link": "/rag/query-rewrite"
        },
        {
          "text": "039 Rerank、引用溯源与资料不足拒答",
          "link": "/rag/rerank-citation"
        },
        {
          "text": "040 RAG 评估：Recall@K / MRR / Faithfulness + 权限隔离",
          "link": "/rag/rag-evaluation"
        }
      ]
    }
  ],
  "/runtime/": [
    {
      "text": "L5 · Agent Runtime 与执行控制",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · Agent Runtime 与执行控制",
          "link": "/runtime/"
        },
        {
          "text": "041 ReAct 循环：Thought → Action → Observation",
          "link": "/runtime/react-loop"
        },
        {
          "text": "042 执行轨迹：状态、事件与可观测性",
          "link": "/runtime/trace"
        },
        {
          "text": "043 Plan-and-Execute 与依赖调度",
          "link": "/runtime/plan-execute"
        },
        {
          "text": "044 Plan State、完成判据与 Replanning",
          "link": "/runtime/plan-state"
        },
        {
          "text": "045 执行预算、步数上限与死循环检测",
          "link": "/runtime/budget"
        },
        {
          "text": "046 结果校验：空结果、证据冲突、幻觉动作",
          "link": "/runtime/result-verification"
        },
        {
          "text": "047 失败恢复：重试、回退、替代工具与人工升级",
          "link": "/runtime/failure-recovery"
        },
        {
          "text": "048 阶段综合：手写 Runtime 主干与控制流",
          "link": "/runtime/runtime-source"
        }
      ]
    }
  ],
  "/memory/": [
    {
      "text": "L6 · 上下文、记忆与会话",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 上下文、记忆与会话",
          "link": "/memory/"
        },
        {
          "text": "049 四类状态：State / 短期 / 长期 / Workspace",
          "link": "/memory/four-states"
        },
        {
          "text": "050 Thread 与 Checkpointer：会话恢复",
          "link": "/memory/checkpointer"
        },
        {
          "text": "051 消息安全裁剪与自动摘要",
          "link": "/memory/trimming-summary"
        },
        {
          "text": "052 Store、用户画像与跨会话信息",
          "link": "/memory/store-profile"
        },
        {
          "text": "053 记忆提取：写什么、何时写、谁审核",
          "link": "/memory/memory-extraction"
        },
        {
          "text": "054 去重、冲突修正、过期与遗忘",
          "link": "/memory/conflict-forgetting"
        },
        {
          "text": "055 精确召回与记忆注入位置",
          "link": "/memory/precise-recall"
        },
        {
          "text": "056 Agentic RAG：按需检索、多轮补查与证据判断",
          "link": "/memory/agentic-rag"
        }
      ]
    }
  ],
  "/frameworks/": [
    {
      "text": "L7 · 框架与源码",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 框架与源码",
          "link": "/frameworks/"
        },
        {
          "text": "057 框架选型矩阵：接管范围与逃逸成本",
          "link": "/frameworks/framework-matrix"
        },
        {
          "text": "058 LangChain 1.x 组件协议与 Runnable",
          "link": "/frameworks/component-protocol"
        },
        {
          "text": "059 LCEL 与可组合运行时",
          "link": "/frameworks/lcel"
        },
        {
          "text": "060 createAgent：状态构建与图编译",
          "link": "/frameworks/create-agent-build"
        },
        {
          "text": "061 createAgent 控制流：模型节点、工具节点、消息回注",
          "link": "/frameworks/create-agent-control"
        },
        {
          "text": "062 Middleware：日志、限额、重试、围栏的插入点",
          "link": "/frameworks/middleware"
        },
        {
          "text": "063 LangGraph：State / Node / Edge / 条件边",
          "link": "/frameworks/langgraph-state"
        },
        {
          "text": "064 Checkpointer、子图、流式事件与生态边界",
          "link": "/frameworks/checkpoint-stream"
        }
      ]
    }
  ],
  "/workflow/": [
    {
      "text": "L8 · 工作流、HITL 与持久化",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 工作流、HITL 与持久化",
          "link": "/workflow/"
        },
        {
          "text": "065 为什么长任务需要工作流：从请求到业务对象",
          "link": "/workflow/why-workflow"
        },
        {
          "text": "066 DDD：Agent State / Workflow State / Domain State",
          "link": "/workflow/ddd-states"
        },
        {
          "text": "067 持久化执行与断点恢复",
          "link": "/workflow/durable-execution"
        },
        {
          "text": "068 人工审批：中断、__interrupt__ 与恢复",
          "link": "/workflow/human-approval"
        },
        {
          "text": "069 局部重做、版本控制与产物契约",
          "link": "/workflow/redo-version"
        },
        {
          "text": "070 幂等、补偿事务与失败续做",
          "link": "/workflow/idempotent-compensation"
        },
        {
          "text": "071 长任务编排：队列、超时、心跳与通知",
          "link": "/workflow/long-task"
        },
        {
          "text": "072 阶段综合：AI 演示文稿流水线",
          "link": "/workflow/ppt-pipeline"
        }
      ]
    }
  ],
  "/deep/": [
    {
      "text": "L9 · Skills、Workspace 与深度智能体",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · Skills、Workspace 与深度智能体",
          "link": "/deep/"
        },
        {
          "text": "073 Harness Engineering：结构化约束如何驯服模型",
          "link": "/deep/harness"
        },
        {
          "text": "074 Skills 结构：SKILL.md、渐进披露与加载",
          "link": "/deep/skill-anatomy"
        },
        {
          "text": "075 Command 与提示词融合、技能自动选用",
          "link": "/deep/command-skill"
        },
        {
          "text": "076 技能生命周期：安装 / 更新 / 回滚 / 反馈沉淀",
          "link": "/deep/skill-lifecycle"
        },
        {
          "text": "077 Workspace：中间产物为什么不进 Messages",
          "link": "/deep/workspace"
        },
        {
          "text": "078 DeepAgents：write_todos 规划与子任务委派",
          "link": "/deep/write-todos"
        },
        {
          "text": "079 AGENT.md 人格注入与 FilesystemBackend",
          "link": "/deep/persona-filesystem"
        },
        {
          "text": "080 中间件实战：安全围栏 + 耗时与 Token 统计",
          "link": "/deep/middleware-guard"
        }
      ]
    }
  ],
  "/multi/": [
    {
      "text": "L10 · 多智能体协作与协议",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 多智能体协作与协议",
          "link": "/multi/"
        },
        {
          "text": "081 协作拓扑：Router / Supervisor / Handoff / Swarm",
          "link": "/multi/topologies"
        },
        {
          "text": "082 任务委派与产物契约",
          "link": "/multi/delegation-contract"
        },
        {
          "text": "083 Reviewer 与返工闭环",
          "link": "/multi/reviewer"
        },
        {
          "text": "084 共享状态、消息总线与冲突合并",
          "link": "/multi/shared-state"
        },
        {
          "text": "085 AutoGen / CrewAI / MetaGPT 横评",
          "link": "/multi/framework-survey"
        },
        {
          "text": "086 A2A 协议：Agent Card、任务与工件",
          "link": "/multi/a2a-protocol"
        },
        {
          "text": "087 A2A Server / Client 与远程执行",
          "link": "/multi/a2a-implementation"
        },
        {
          "text": "088 AG-UI、事件流与跨组织信任边界",
          "link": "/multi/ag-ui-trust"
        }
      ]
    }
  ],
  "/multimodal/": [
    {
      "text": "L11 · 多模态、数据与受控执行",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 多模态、数据与受控执行",
          "link": "/multimodal/"
        },
        {
          "text": "089 图片理解：截图、表格与版面结构",
          "link": "/multimodal/vision"
        },
        {
          "text": "090 Excel / CSV 解析与数据质量检查",
          "link": "/multimodal/tabular"
        },
        {
          "text": "091 Text-to-SQL 与只读查询生成",
          "link": "/multimodal/text-to-sql"
        },
        {
          "text": "092 受限执行：沙箱、白名单与资源配额",
          "link": "/multimodal/sandbox"
        },
        {
          "text": "093 图表、依据与每个数字可追溯",
          "link": "/multimodal/evidence-chart"
        },
        {
          "text": "094 ASR / TTS、流式语音与打断",
          "link": "/multimodal/voice"
        },
        {
          "text": "095 浏览器 / 终端 / 文件系统工具与 HTML 瘦身",
          "link": "/multimodal/browser-terminal"
        },
        {
          "text": "096 阶段综合：多模态数据分析 Agent",
          "link": "/multimodal/data-agent"
        }
      ]
    }
  ],
  "/production/": [
    {
      "text": "L12 · 评测、安全与生产化",
      "collapsed": false,
      "items": [
        {
          "text": "阶段导览 · 评测、安全与生产化",
          "link": "/production/"
        },
        {
          "text": "097 评测分层：答案 / 工具 / 参数 / 步骤 / 停止 / 结果",
          "link": "/production/eval-layers"
        },
        {
          "text": "098 数据集、规则评分与 LLM-as-a-Judge",
          "link": "/production/judge"
        },
        {
          "text": "099 Trace、失败归因与回归门禁",
          "link": "/production/trace-regression"
        },
        {
          "text": "100 红队：提示注入、越权、记忆污染、数据外泄",
          "link": "/production/redteam"
        },
        {
          "text": "101 权限隔离、工具白名单、审计与合规",
          "link": "/production/compliance"
        },
        {
          "text": "102 成本与延迟：缓存、批处理、模型路由",
          "link": "/production/cost-latency"
        },
        {
          "text": "103 可靠性工程：幂等、重试、限流、多租户、灰度、SRE",
          "link": "/production/reliability"
        },
        {
          "text": "104 结课：Atlas 平台整合与端到端验收",
          "link": "/production/atlas-capstone"
        }
      ]
    }
  ],
  "/practice/": [
    {
      "text": "练习与速查",
      "collapsed": false,
      "items": [
        {
          "text": "练习与速查",
          "link": "/practice/"
        },
        {
          "text": "语法与概念速查表",
          "link": "/practice/cheatsheet"
        },
        {
          "text": "常见坑与反模式",
          "link": "/practice/pitfalls"
        },
        {
          "text": "常见问题",
          "link": "/practice/faq"
        },
        {
          "text": "术语表",
          "link": "/practice/glossary"
        },
        {
          "text": "面试与能力自评",
          "link": "/practice/interview"
        },
        {
          "text": "逐讲实操任务卡",
          "link": "/practice/tasks"
        },
        {
          "text": "结课通关考核",
          "link": "/practice/final-exam"
        },
        {
          "text": "故障排查手册",
          "link": "/practice/debugging-playbook"
        },
        {
          "text": "能力覆盖地图",
          "link": "/practice/coverage-map"
        }
      ]
    }
  ],
  "/scenarios/": [
    {
      "text": "工程场景矩阵",
      "collapsed": false,
      "items": [
        {
          "text": "工程场景矩阵",
          "link": "/scenarios/"
        }
      ]
    }
  ],
  "/projects/": [
    {
      "text": "贯穿项目与项目库",
      "collapsed": false,
      "items": [
        {
          "text": "贯穿项目与项目库",
          "link": "/projects/"
        }
      ]
    }
  ],
  "/examples/": [
    {
      "text": "示例代码索引",
      "collapsed": false,
      "items": [
        {
          "text": "示例代码索引",
          "link": "/examples/"
        }
      ]
    }
  ],
  "/playground/": [
    {
      "text": "组件自检",
      "collapsed": false,
      "items": [
        {
          "text": "组件自检",
          "link": "/playground/"
        }
      ]
    }
  ],
  "/about/": [
    {
      "text": "关于本站",
      "collapsed": false,
      "items": [
        {
          "text": "关于本站",
          "link": "/about/"
        },
        {
          "text": "本地运行与 Pages 部署",
          "link": "/about/deploy"
        }
      ]
    }
  ]
}

