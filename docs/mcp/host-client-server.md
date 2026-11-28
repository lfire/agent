---
title: 第 026 讲 · Host / Client / Server 与能力发现握手
description: 能画出一次 MCP 会话的握手时序，并指出每一方的信任责任
---

<StageHeader stage="L3 · MCP 协议与能力连接" level="★★★" time="35 分钟" goal="能画出一次 MCP 会话的握手时序，并指出每一方的信任责任" prereq="025" />

# 第 026 讲 · Host / Client / Server 与能力发现握手

> Host 是用户正在用的 Agent 应用，Client 是 Host 内部与某个 Server 保持连接的协议端点，Server 才是暴露能力的一方。三者常被混为一谈。

## 握手三段报文与各自的信任含义

握手时序看着抽象，其实只有三步：协商版本、拉清单、按名调用。先记住这三步，再看每一步谁负责信任。

第一段 Client → Server：initialize，带 `protocolVersion`、capabilities（声明自己支持 tools / resources / sampling 中的哪些）与 `clientInfo`。Server 回一段版本与能力声明；双方不一致就要协商降级，而不是各自假设。

第二段 Client → Server：notifications/initialized，表示握手完成。注意方向是发给 Server，不是发给 Host——这一步常被画反，导致后面「清单什么时候可缓存」的理解出错。

第三段才是 `tools/list`、resources/list，Server 返回带 schema 的能力清单。之后每次 `tools/call` 都要重新鉴权：清单可能随租户、权限、版本变化，它是展示层，不是安全边界。把这三段分开记，排查「工具为什么不可见」时能立刻定位到是协商、清单还是调用阶段。

Server 声明能力并保证自己不越权；Client 负责协议、超时、重连与清单缓存；Host 负责把能力呈现给模型、决定哪些工具进入本次上下文，并在执行前做用户确认。

一句话：Server 说「我能做什么」，Host 决定「这次允许做什么」。

为什么先协商版本与能力再拉清单？工具清单会随协议版本、租户与权限变化，不握手就缓存一套错误描述，后面每次调用都在旧假设上。

清单缓存要有失效条件：租户权限变更、Server 版本升级、协议降级都该让缓存立即失效。实现上给缓存键带上 identity 与 `protocolVersion`，并在收到 notifications 时主动清掉对应条目。只按时间过期的做法，会在权限调整后继续把旧工具暴露给模型。

## 一次握手四个报文，方向别画反

顺序是：Client 发 initialize，带 `protocolVersion` 与 capabilities；Server 回 initialize 结果，声明自己支持 tools / resources / prompts 中的哪几类；Client 发 notifications/initialized 表示就绪——**这一步是 Client → Server，不是 → Host**，方向画反会让学生误以为 Host 参与协议协商；此后 Client 才能发 `tools/list` 取清单，再发 `tools/call` 执行。

三方信任责任要分清：Host 是承载 Agent 的应用，负责决定「把哪些 Server 的能力暴露给模型」以及用户授权界面；Client 是与某个 Server 维持会话的协议端点，负责序列化、超时与重连；Server 是能力提供方，负责鉴权、参数校验与审计——它**不能**因为调用方是自家 Agent 就跳过校验。[第 030 讲](/mcp/authorization)的越权路径，多数都来自把这三方的责任混在一起。

## capabilities 协商失败该怎么处理

真实故障：Client 声明支持 sampling，Server 也回了支持，但 Client 后续没实现对应处理，Server 反过来发起请求时会话卡死。排查方式是把 initialize 的请求与响应原文都落进 Trace，逐字段比对两边 capabilities；只记「握手成功」这一个布尔值，出问题时什么也看不出来。

另一个常见问题是版本不兼容：Server 只支持 2024-11-05，Client 用 2025-06-18 发起。规范做法是 Client 带上自己支持的版本、Server 在响应里回一个双方都能用的版本，Client 若不接受就明确断开并报错，而不是「先连上再说」。这和 012 讲的结构化输出是一个道理：可判定的失败比含糊的成功更有用。

**握手请求与响应的最小形状**

```json
// Client → Server
{ "jsonrpc": "2.0", "id": 1, "method": "initialize",
  "params": { "protocolVersion": "2025-06-18",
    "capabilities": { "roots": { "listChanged": true } },
    "clientInfo": { "name": "atlas", "version": "1.0" } } }
// Client → Server（就绪通知，无 id）
{ "jsonrpc": "2.0", "method": "notifications/initialized" }
```

> 通知没有 id，因此不会等响应；把它写成带 id 的请求，Server 会一直不回。

<SequenceDiagram title="一次会话怎么建立" actors="Host|Client|Server" :steps='[{"from":"Host","to":"Client","label":"按配置创建连接","kind":"call"},{"from":"Client","to":"Server","label":"initialize(协议版本, 能力)","kind":"call"},{"from":"Server","to":"Client","label":"返回版本与能力声明","kind":"return"},{"from":"Client","to":"Server","label":"notifications/initialized → Server","kind":"call"},{"from":"Client","to":"Server","label":"tools/list、resources/list","kind":"call"},{"from":"Server","to":"Client","label":"返回带 schema 的能力清单","kind":"return"},{"from":"Host","to":"Client","label":"tools/call 按名调用","kind":"call"}]' caption="握手先协商版本与能力，再拉取清单，最后才是调用" />

<FillBlank tpl="负责与某个 Server 保持协议连接的是 ___；决定本次把哪些工具交给模型的是 ___。" answers="Client|Host" hint="一个是连接端点，一个是应用主体" explain="把连接管理与策略决策分开，才能让同一个 Server 接不同 Host 而策略各异。" />

**三方各自的信任责任**

| 角色 | 负责什么 | 绝不能做什么 |
| --- | --- | --- |
| Host | 决定本次暴露哪些工具、是否弹确认 | 把 Server 的能力清单当授权结果 |
| Client | 协议、超时、重连、清单缓存 | 缓存清单后不再校验 |
| Server | 声明能力、执行前校验参数与 scope | 信任模型传来的 `userId` / `tenantId` |

<Callout type="warn" title="清单不是常量" text="`tools/list` 的结果可能随权限、租户、版本变化。缓存要带失效条件，且每次调用前都要重新校验，不能只在启动时拉一次就永久信任。" />

**initialize 请求长什么样**

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2025-06-18",
    "capabilities": {
      "tools": {},
      "resources": {}
    },
    "clientInfo": {
      "name": "mini-agent",
      "version": "1.0.0"
    }
  }
}
```

> 握手先协商版本与能力，之后才有 `tools/list` 与 `tools/call`。

<KnowledgeCard title="Server 说能做什么" points="握手先协商版本与能力|清单按租户动态过滤|每次调用服务端重新校验" pitfalls="启动拉一次清单就永久信任" summary="Server 说能做什么，Host 决定这次允许做什么。" />
