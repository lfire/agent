---
title: 第 027 讲 · Tools / Resources / Prompts / Sampling 四类能力
description: 能为业务需求选对能力类型，并说明各自的控制方是谁
---

<StageHeader stage="L3 · MCP 协议与能力连接" level="★★★" time="35 分钟" goal="能为业务需求选对能力类型，并说明各自的控制方是谁" prereq="026" />

# 第 027 讲 · Tools / Resources / Prompts / Sampling 四类能力

> MCP 不只是「远程工具」。把四类能力分清，才不会出现把静态文档硬塞进工具参数的尴尬设计。

<ArchBlueprint title="四类能力与控制方" :layers='[{"name":"模型主动调用","note":"Tools","protocol":"tools/call","items":[{"label":"Tools","sub":"带 schema 的函数","detail":"模型提出参数，服务端执行，副作用必须受控","tone":"purple"}]},{"name":"应用主动读取","note":"Resources / Prompts","protocol":"resources/read","items":[{"label":"Resources","sub":"可被寻址的数据","detail":"文档、Schema、样例数据，用 URI 标识","tone":"blue"},{"label":"Prompts","sub":"预置任务模板","detail":"把固化流程做成可选模板，便于复用","tone":"green"}]},{"name":"服务端反向请求","note":"Sampling","protocol":"sampling/createMessage","items":[{"label":"Sampling","sub":"Server 借 Host 的模型","detail":"必须经 Host 审核，防止服务端偷偷消耗 Token","tone":"orange"}]}]' caption="区分「谁发起」比记 API 名字更重要" />

**选型对照**

| 需求 | 用哪种 | 原因 |
| --- | --- | --- |
| 查订单状态 | Tools | 需要执行动作并返回结果 |
| 暴露数据库表结构 | Resources | 静态/半静态上下文，按 URI 读取 |
| 固化月报生成流程 | Prompts | 可复用的任务模板 |
| 服务端想让模型帮忙分类 | Sampling | 需 Host 明确授权与配额 |

## 四类能力按谁发起划分

Tools 由模型主动发起：模型提出参数，Server 执行动作，结果回到消息链。它适合「查订单状态」这种需要真实执行、可能有副作用的操作，因此必须带 schema、鉴权与幂等。

Resources 由应用主动读取：一份 200 页的产品手册、数据库表结构、样例数据，用 URI 标识，按需要取一段。它是可寻址数据，不是动作。把手册塞进 Tools 的返回值，等于每轮把整本书重发一遍。

Prompts 是预置任务模板，把「月报生成」这类固化流程做成可选模板；Sampling 则是 Server 反过来借用 Host 的模型做一次生成——方向反了，风险也反了：外部服务可能偷偷消耗 Token，所以必须经 Host 审核与配额控制。记住「谁发起、谁付钱、谁承担副作用」，比记 API 名字更牢。

把四类能力画成一张「谁发起」的表：Tools 是模型发起、Resources 是应用发起、Prompts 是人或流程发起、Sampling 是 Server 发起。发起方决定谁承担成本与副作用，也决定授权要落在哪一侧。很多集成事故，根源就是把 Sampling 当成了普通工具调用，忘了它其实是外部服务在借你的模型。

Sampling 的配额控制要落在 Host：由 Host 决定允许哪个 Server 借模型、每次最多多少 Token、按什么费率计入账单。Server 自己声明「需要采样」不构成授权。把这条写成配置项，跨组织接入时审的就是这份白名单，而不是逐行看对方代码。

## 三类能力的控制方不同

Tools 由**模型决定**何时调用，参数是模型生成的，典型如 `query_order`；Resources 由**应用决定**何时读取，用 URI 标识，典型如 file:///policy/refund.md，适合把长文档作为上下文而不占工具清单；Prompts 由**用户或应用主动选用**，是预置的提示词模板，典型如「生成本周复盘」斜杠命令。把三者选错，会出现「模型每次都去读同一份政策文件」或「把本该用户显式触发的操作做成了工具」。

一个具体对照：退款政策全文 6,000 字，如果做成 Tool，模型每轮都能调，且结果会重复进 messages；做成 Resource，应用在会话开始时读一次并只把相关段落放进上下文，Token 从每轮 6,000 降到一次 800。反过来，「查询订单状态」必须做成 Tool，因为要不要查、查哪个单号，取决于用户当场问什么，应用无法预先决定。

## 误把 Resource 当 Tool 的两个症状

症状一：工具清单里躺着十几个「读取某某文档」的工具，模型在无关任务上也会误选，`tools/list` 返回体变大、每轮请求多付几百 Token。症状二：同一份长文档在一轮任务里被读三次，Trace 里三条相同 `tool.call`，上下文被重复内容挤满，[第 013 讲](/llm/context-budget)的预算表直接失衡。

Resources 也不是万能：它要求应用侧有明确的读取时机与 URI 管理，且内容变化时要处理订阅更新（`listChanged`）。[第 035 讲](/rag/chunk-id-metadata)的块元数据、[第 056 讲](/memory/agentic-rag)的按需检索，本质上是在解决「什么时候读、读哪一段」这件事。三类能力可以组合使用：用户选 Prompts 起任务，应用注入 Resources 作背景，模型按需调 Tools 取实时数据。

**resources/read 与 `tools/call` 的请求对比**

```json
// 应用主动读：URI 由应用给出，模型不参与
{ "method": "resources/read",
  "params": { "uri": "file:///policy/refund.md" } }
// 模型主动调：name 与 arguments 由模型给出
{ "method": "tools/call",
  "params": { "name": "query_order", "arguments": { "id": "9527" } } }
```

> 把前者塞进 `tools/list`，等于放弃了「应用控制读取时机」这个最重要的性质。

<Quiz no="S-027" q="把一份 200 页的产品手册塞进某个工具返回值，最合适的替代是？" :options='["换成更大的模型","做成 Resources 并按 URI 按需读取，再配合检索","每次 tools/list 都返回全文","写进 system 提示"]' answer="1" explain="大块静态资料属于可寻址数据，应该按需读取，而不是占满工具结果或上下文。" />

<Callout type="note" title="Sampling 一句话" text="Sampling（采样）指 MCP Server 反过来借用 Host 的模型做一次生成。它必须经过 Host 审核与配额控制，否则一个外部服务就能偷偷消耗你的 Token——这也是蓝图里把它单独列出来的原因。" />

<StepBox title="判断需求是执行动作还是读取数据" :steps='[{"title":"判断需求是执行动作还是读取数据","body":"执行 → Tools；静态数据 → Resources","tip":"固化流程 → Prompts"},{"title":"看发起方是谁","body":"模型发起、Server 借用 Host 模型要分开","tip":"Sampling 需配额审核"},{"title":"写出能力描述与权限前提","body":"把不该用的场景也写进去","tip":"清单不是授权"}]' />

**同一个需求在四种能力里的落点**

| 需求 | 用哪种 | 为什么不是别的 |
| --- | --- | --- |
| 查订单 9527 状态 | Tools | 需要执行且结果影响下一步 |
| 按月提供政策原文 | Resources | 静态/半静态数据，按需 URI 读取 |
| 固化事故复盘流程 | Prompts | 流程模板，不是数据也不是动作 |
| Server 想让模型帮忙分类 | Sampling | 方向是 Server → Host，必须配额审核 |

<Quiz no="S-027-B" q="要把「本月报销政策原文」提供给多个不同 Host 使用，最合适的能力类型是？" :options='["Tools","Resources","Sampling","Prompts"]' answer="1" explain="静态/半静态资料属于可寻址数据，用 Resources 按 URI 读取；Tools 用于执行动作，Prompts 用于固化流程，Sampling 是服务端反向借用模型。" />

<CheckList id="concept-check-027" title="能把四类能力按发起方归类" items="能把四类能力按发起方归类|能说出 Sampling 为什么需要 Host 审核|能为一个需求选对能力类型" />

<Callout type="warn" title="把 200 页手册做成 Tools 的返回值" text="把 200 页手册做成 Tools 的返回值会直接撑爆上下文；Sampling 若不经 Host 配额审核，外部服务可以悄悄消耗你的 Token。" />
