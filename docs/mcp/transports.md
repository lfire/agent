---
title: 第 029 讲 · SSE 与 Streamable HTTP：远程服务与会话
description: 能为远程服务选对传输方式，并处理断线重连与会话状态
---

<StageHeader stage="L3 · MCP 协议与能力连接" level="★★★" time="35 分钟" goal="能为远程服务选对传输方式，并处理断线重连与会话状态" prereq="028" />

# 第 029 讲 · SSE 与 Streamable HTTP：远程服务与会话

> 能力要被团队共享、被多个 Host 访问，就必须跨网络。这时传输层从「管道」变成「服务」，会话、鉴权与幂等都要重新考虑。

## 跨网络之后多出来的状态不确定性

本地 stdio 跑通之后，能力要被团队共享就得跨网络。这时多出来的不是代码量，而是会话、鉴权、断线重连和网关超时。这一讲把三种传输方式摆在同一张表里比较，给出生产默认选择。

本地 stdio 下，进程死了请求就没了，重试的语义很干净。换成 HTTP 之后，会出现「请求到底执行了没有」这个经典问题：客户端超时断开，服务端可能已经把退款提交了。所以每个写类调用必须带幂等键，并且断线后先按 session id / task id 查询状态，而不是盲目重发。

传统 SSE 需要两条通道：一条 GET 长连接收服务端推送，一条 POST 发客户端请求；两条通道要分别处理重连、鉴权与网关超时，故障面翻倍。Streamable HTTP 把收发收敛到单个端点，可返回普通 JSON 也可返回 SSE 流，更容易走网关、做观测与鉴权，是生产默认选择。

还有一条运维经验：网关超时必须大于单次工具超时。否则网关先断，应用以为失败而重试，服务端其实还在跑，最后产生两次副作用。

为什么推荐 Streamable HTTP 单端点？传统 SSE 要维护一条推送长连接和一条 POST 通道，重连、鉴权与网关超时各处理一遍，故障面直接翻倍。

远程调用还要区分「连接断了」与「任务还在跑」：前者按 session id 重连并补偿事件，后者按 task id 查询状态，两条路径不能混。把这两种恢复分别写成评测用例，注入一次断网与一次服务端超时，断言都不会产生重复写操作。

## 远程传输选型的三个判据

SSE（服务端流式推送）适合服务器需要持续向 Client 推事件、且基础设施对长连接友好的场景；Streamable HTTP 用普通 HTTP 请求承载，可按需开启流式响应，在代理、网关、负载均衡后面更容易部署。判据是三条：是否要跨公网与网关、是否需要服务端主动推、运维侧是否允许长连接。三条都不满足，stdio 反而更简单。

远程化会立刻带来两件本地没有的事：鉴权（每个请求带 Token / mTLS）与会话状态（多请求要归属同一个 session）。断线后不能盲目重发所有请求——写操作可能已经生效。规范做法是给会话一个稳定 id、给写请求带幂等键，重连后先查状态再决定是否续做，这正好接回 021 讲的幂等与 019 讲的结果配对。

## 断线重连时最危险的一秒

故障复盘：Client 发 `tools/call`(refund) 后网络超时，Server 其实已执行成功；Client 重连并重试，如果没有幂等键，退款发生两次。SSE 侧可以用 Last-Event-ID 从断点续收事件，但它只解决「事件没收到」，不解决「调用是否生效」——后者必须由 Server 侧按幂等键去重，并在响应里带 deduped 标记。

因此远程 MCP 的最小可观测集是四元组：`session_id`、`request_id`、`idempotency_key`、`event_id`。Trace 里四条齐全，才能在事后回答「这一笔到底执行了几次」。[第 042 讲](/runtime/trace)设计执行轨迹、[第 099 讲](/production/trace-regression)做失败归因，都会要求这四元组；本地 stdio 阶段可以先不建，但远程化那天必须补上。

**重连后先查状态，再决定重试**

```js
const prev = await server.taskStatus({ sessionId, requestId })
if (prev.status === 'completed') return prev.result // 已生效，不重发
if (prev.status === 'running') return await wait(prev) // 在途，等结果
return await server.call('tools/call', { name, arguments, idempotencyKey })
```

> 把「超时」一律当失败重试，是分布式场景里最贵的一类 bug。

<Callout type="note" title="缩写速记：SSE" text="SSE = Server-Sent Events（服务端单向推送事件），常用于流式输出；这里说的「传统 SSE」是 MCP 早期远程传输方式，需要一条 GET 长连接加一条 POST 通道。" />

**三种传输对照**

| 传输 | 形态 | 适合 | 注意 |
| --- | --- | --- | --- |
| stdio | 本地子进程 + stdin/stdout | 本机文件、CLI 工具 | 日志走 stderr，单机 |
| SSE（旧） | 长连接单向推 + 独立 POST | 早期远程服务 | 需两条通道，代理兼容差 |
| Streamable HTTP | 单个 HTTP 端点，可流式可普通响应 | 生产远程服务 | 会话 ID、断线续传与网关超时 |

<CodeTabs title="远程服务端两种写法" :tabs='[{"label":"Streamable HTTP（推荐）","code":"app.post(\u0027/mcp\u0027, async (req, res) => {\n  const session = await getOrCreate(req.headers[\u0027mcp-session-id\u0027]);\n  await session.handle(req, res);   // 可返回 SSE 流或普通 JSON\n});","note":"单端点，易于走网关、鉴权与观测"},{"label":"传统 SSE","code":"app.get(\u0027/sse\u0027, (req, res) => openEventStream(res));\napp.post(\u0027/messages\u0027, (req, res) => deliver(req.body));","note":"两条通道，部署与重连更复杂"}]' />

**远程传输的四道检查**

| 检查项 | 不做会怎样 | 落地方式 |
| --- | --- | --- |
| 会话 ID 校验 | 重连后执行两次写操作 | `getOrCreate` + 状态查询 |
| 写类幂等键 | 超时重试产生重复副作用 | 业务语义 key + 唯一索引 |
| 网关超时 > 工具超时 | 假失败引发重试 | 分层配置超时 |
| 鉴权头不透传 | 工具参数夹带凭据 | 连接层校验后剥离 |

<Quiz no="S-029" q="远程 MCP 服务断线重连后，最需要显式处理的是？" :options='["重新拉取模型权重","会话 ID 与未完成请求的幂等/续传","换一个端口","清空所有工具定义"]' answer="1" explain="网络边界让「请求到底执行了没有」变得不确定，这正是[第 021 讲](/tools/idempotency)幂等键要覆盖的场景。" />

<CheckList id="check-029" title="远程传输上线前自检" items="会话 ID 有生成与校验逻辑|断线后能查询未完成任务状态|写类调用带幂等键|网关超时大于单次工具超时|鉴权头不随工具参数透传" />

<Callout type="warn" title="会话 ID 不做校验" text="会话 ID 不做校验，断线重连后可能把一次写操作执行两遍；网关超时若短于工具超时，会收获一批「假失败」。" />
