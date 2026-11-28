---
title: MCP 协议与能力连接 · 阶段导览
description: Host/Client/Server、四类能力、三种传输、授权作用域与多服务治理
---

<StageHeader stage="L3 · 阶段导览" level="★★★" time="8 讲" goal="把工具从应用内部搬到可复用、可发现、可授权的服务" prereq="L2" />

# MCP 协议与能力连接

Host/Client/Server、四类能力、三种传输、授权作用域与多服务治理

## 开始前自检

- 进入本阶段前，先确认你能说清上一阶段的出口能力；说不清就回看[上一阶段](/tools/)。
- 本阶段前置：L2。零基础者请按[学习契约](/guide/learning-contract)顺序推进，不要跳阶段。
- 卡住时先查[常见问题](/practice/faq)与[术语表](/practice/glossary)，再回看对应讲次。

## 本阶段动手对应

```bash
node examples/mcp/run.mjs                      # L3 的 stdio MCP 端点：9 条断言
node examples/atlas/run.mjs --stage=1            # 工具白名单与身份注入
node examples/atlas/run.mjs                      # 一次跑完全部 14 条断言
```

分组编号：1=L2/L3 工具与协议、2=L4 知识与证据、3=L5 运行时、4=L8 工作流、5=L10 事件与任务、6=L12 评测与门禁。

本阶段要读的源码：`examples/mcp/` 的 server / client / run 三个文件，以及 `examples/atlas/tools.mjs`。`examples/mcp/` 是本阶段独立的可运行端点：server.mjs 只有协议消息写 stdout，日志全部走 stderr；client.mjs 演示按 id 配对；run.mjs 的 9 条断言把 026/028/030/031 讲的结论变成可观察现象。而 `examples/atlas/*.mjs` 仍只有导出，直接 `node 模块名` 不会打印任何东西。

模块说明见[示例代码索引](/examples/)；正文里的代码块是机制示意，不是可直接运行的完整工程。

## 本阶段怎么算学完

学完这八讲，用下面三行自查：能指出依据、并且「怎么算达标」那一列真的做得到，才算通过本阶段；只看懂文字不算。

| 学完应具备 | 教程里的依据 | 怎么算达标 |
| --- | --- | --- |
| 判断什么时候不需要协议层 | 025 讲 N×M 算例与三种反例 | 能用「是否要被另一个进程/团队使用」这一问给出结论 |
| 画出握手并实现一对 stdio 端点 | 026/028 讲 + `node examples/mcp/run.mjs` | 9 条断言全绿；能手工用 `echo '...' \| node examples/mcp/server.mjs` 看到一行 initialize 响应，并解释未发 initialized 时 tools/list 为什么被拒 |
| 设计三层权限并治理多个服务 | 030/032 讲 + `--stage=1` 与 MCP 自检第 3/5/6/7 条 | 能说出工具层为什么要验两次、身份为什么由服务端覆盖、审计为什么必须脱敏，以及探活为什么打真实 `tools/list` |

## 这一阶段解决什么问题

- **为什么出现在这里**：把工具从应用内部搬到可复用、可发现、可授权的服务
- **学完的出口能力**：自研 MCP Server，并治理多个远程服务
- **前置**：L2
- **本阶段工程场景**：企业文件与数据 MCP 服务

<ConceptDiagram type="flow4" title="MCP 协议与能力连接 · 能力递进" labels="建立直觉|跑通最小实现|验证边界|工程落地" caption="同一条学习闭环，八讲各自的章节结构由主题决定" />

## 八讲目录

| # | 讲名 | 难度 | 建议用时 | 出口目标 |
| --- | --- | --- | --- | --- |
| 025 | [MCP 解决什么问题：从 N×M 集成到 N+M](/mcp/why-mcp) | ★★ | 30 分钟 | 能说清协议层存在的意义，并判断什么时候其实不需要 MCP |
| 026 | [Host / Client / Server 与能力发现握手](/mcp/host-client-server) | ★★★ | 35 分钟 | 能画出一次 MCP 会话的握手时序，并指出每一方的信任责任 |
| 027 | [Tools / Resources / Prompts / Sampling 四类能力](/mcp/four-capabilities) | ★★★ | 35 分钟 | 能为业务需求选对能力类型，并说明各自的控制方是谁 |
| 028 | [stdio 传输：手写本地 Server 与 Client](/mcp/stdio) | ★★★ | 45 分钟 | 能实现一对通过标准输入输出通信的 MCP 端点，并知道它的适用边界 |
| 029 | [SSE 与 Streamable HTTP：远程服务与会话](/mcp/transports) | ★★★ | 35 分钟 | 能为远程服务选对传输方式，并处理断线重连与会话状态 |
| 030 | [授权、作用域与工具白名单](/mcp/authorization) | ★★★★ | 35 分钟 | 能为 MCP 服务设计最小权限模型，并拦截常见的越权路径 |
| 031 | [自研 MCP Server：文件 + SQL + HTTP 三合一](/mcp/build-mcp-server) | ★★★★ | 50 分钟 | 交付一个带权限、限流、审计与结构化错误的 MCP Server |
| 032 | [多 MCP 治理：注册、健康检查、降级与审计](/mcp/multi-mcp-governance) | ★★★★ | 40 分钟 | 能在十几个 MCP 服务同时在线时保持可控：动态注册、限流、降级与可追溯 |

## 阶段自检

<Quiz no="STAGE-L3" q="关于本阶段的定位，下面哪种说法最准确？" :options='["把概念背下来就够了", "前一阶段的产出是这一阶段的前置，每讲都要能跑通并验证边界", "只要看完示例代码即可", "阶段之间彼此独立"]' answer="1" explain="整站按「能力叠加」设计：每一层都建立在上一层可运行的产出之上，且必须能验证边界与失败表现。" />

<CheckList id="stage-L3" title="MCP 协议与能力连接 · 自检清单" items="跑通本阶段示例代码|能解释每讲的核心取舍|完成随堂检测与动手练习|能说出本阶段与下一阶段的衔接点" />

<PathMap />
