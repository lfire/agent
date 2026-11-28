---
title: 逐讲实操任务卡
description: 13 个阶段的动手清单，每阶段一个可验收的交付物。
---

# 逐阶段实操任务卡

每阶段只列**必须动手做出来**的东西。做完再对照「验收」一栏自检，通过后进入下一阶段。

| 阶段 | 动手任务 | 验收标准 |
| --- | --- | --- |
| [L0 导学](/guide/) | 手写一次裸模型调用，打印 `usage` 与 `finish_reason` | 不依赖框架，能解释响应每个字段 |
| [L1 模型](/llm/) | 实现成本估算函数、结构化输出解析与带上限修复重试 | 故意返回坏 JSON 时能重试一次并安全失败 |
| [L2 工具](/tools/) | 交付 `MiniAgent v1`：工具白名单、步数预算、结构化错误、Trace | 三个用例：正常/参数错误重试/重复调用安全终止 |
| [L3 协议](/mcp/) | 自研 MCP Server：文件 + 只读 SQL + 白名单 HTTP | 路径穿越、非 SELECT、越权域名全部被拦 |
| [L4 知识](/rag/) | 构建可增量更新、带 acl 过滤、会拒答的知识库 | Recall@8 / Faithfulness / 权限隔离三项可量化 |
| [L5 运行时](/runtime/) | 手写 Runtime：guard / execute / verify / checkpoint / trace | 能逐行解释控制流，并复现一次失败恢复 |
| [L6 记忆](/memory/) | 实现 Checkpointer + Store + 安全裁剪 + 冲突合并 | 服务重启后恢复，且 tool_calls 配对不破损 |
| [L7 框架](/frameworks/) | 用 LangGraph 复刻[第 048 讲](/runtime/runtime-source) Runtime，写一个预算中间件 | 能画出图内流转并说明框架的接管范围 |
| [L8 工作流](/workflow/) | 交付演示文稿流水线：审批中断、局部重做、失败续做 | 三个回归场景断言节点数与产物版本 |
| [L9 深度](/deep/) | 写两个 Skills + Workspace + write_todos + 围栏中间件 | 技能按需加载，越权与重复动作被拦截 |
| [L10 协作](/multi/) | 搭 Supervisor 团队并实现一对 A2A Server/Client | 产物契约可校验，远程工件本地复验 |
| [L11 多模态](/multimodal/) | 交付数据分析 Agent：质量报告、只读 SQL、沙箱、图表 | 每个数字能点开看到 SQL 与数据版本 |
| [L12 生产化](/production/) | 建评测集 + CI 门禁 + 红队靶场 + 成本账单 | 安全零容忍、逐维度不回退、P95 与成本达标 |

## 怎么用这些任务

<StepBox title="一讲的标准动作" :steps='[{"title":"先跑通","body":"运行 node examples/starter/run.mjs --stub，再对照本讲在 examples/lessons 里的片段，记录真实输出","tip":"不要只读不跑；片段不能直接运行，缺的模块都在 starter 里"},{"title":"再改坏","body":"故意构造错误参数、缺失字段、超长结果，观察报错与恢复","tip":"边界表现比成功路径更有信息量"},{"title":"做自检","body":"完成随堂检测、动手练习与阶段自检清单","tip":"答错要读解析，别只背答案"},{"title":"写交付物","body":"把本阶段产出提交到自己的仓库，附一段 Trade-off 说明","tip":"说清为什么不选另一种方案"}]' />

<CheckList id="task-habit" title="贯穿全程的习惯" items="每次调用都记录 usage 与 run_id|硬约束写成代码而不是提示词|失败路径与成功路径一起测|大块产物放 Workspace 不进消息|改动前先有基线评测" />

<Callout type="tip" title="结课项目" text="把所有阶段的产出挂到同一个 run_id 下，跑一次[第 104 讲](/production/atlas-capstone)的端到端验收：引用覆盖率 100%、越权 0、审批可中断可恢复、成本与 P95 在预算内。" />
