---
title: 第 032 讲 · 多 MCP 治理：注册、健康检查、降级与审计
description: 能在十几个 MCP 服务同时在线时保持可控：动态注册、限流、降级与可追溯
---

<StageHeader stage="L3 · MCP 协议与能力连接" level="★★★★" time="40 分钟" goal="能在十几个 MCP 服务同时在线时保持可控：动态注册、限流、降级与可追溯" prereq="031" />

# 第 032 讲 · 多 MCP 治理：注册、健康检查、降级与审计

> 单个 Server 很好调，十几个 Server 一起上就会暴露新问题：工具重名、清单膨胀、某个服务挂掉拖垮整轮对话。

## 十几个 Server 同时在线会发生什么

治理的粒度决定排查速度：给每个 Server 一个 `serverName` 前缀后，Trace 里能直接看出是哪条链路超时。注册中心至少要记 owner、版本、能力范围与最后健康时间，否则熔断之后没人知道该找谁。

第一件是工具重名：订单系统和工单系统都叫 query，模型选错却没有任何提示。用 `serverName.toolName` 命名空间前缀，并在 Trace 里记录完整名字，才能在事后定位是哪条链路超时。

第二件是清单膨胀：20 个服务 × 每个 10 个工具 = 200 份 schema，每轮请求都要重发，上下文直接被吃满，模型选工具也更容易互相干扰。按任务动态注册子集，是规模化的前提。

第三件是单点故障：某个服务启动慢或挂掉，整轮对话跟着超时。注册中心要记 owner、版本、能力范围与最后健康时间；连接层做探活与熔断，失败服务自动摘除并降级（例如缓存上次清单、转人工）。策略层决定本次暴露什么，观测层把每次调用带上 identity 与结果状态，三者缺一，服务一多就失控。

治理结构落地时，注册中心往往是最先被省掉的模块，因为「反正就几个服务」。但一旦出现跨服务故障，没有 owner 与版本信息，就没人知道该找谁、该回滚哪一版。最小可用版本甚至可以是仓库里一个 `registry.json`：`serverName`、owner、version、capabilities、`last_healthy_at` 五个字段。先把信息记下来，再谈自动探活。

动态注册子集也要可解释：把「本次任务 → 选中哪些工具 → 命中哪条规则」写进 Trace。否则某次答案缺了关键能力，你分不清是注册规则没命中、Server 健康检查失败，还是模型没选对工具。把注册决策做成一条结构化事件，规模化之后排错才不会靠猜。

## 十几个服务同时在线时，先解决可发现性

动态注册要解决三个问题：服务上线后 Client 怎么知道、下线后怎么摘除、同一能力有多个实现时选哪个。最小做法是维护一张注册表，字段含 `server_id`、能力列表、版本号、健康状态、权重、owner；Client 每次会话开始时拉一次快照，运行中按 `listChanged` 通知增量更新。别让每个应用各存一份硬编码地址，那是把 N×M 又搬回来了。

健康检查不能只做 TCP 探活：进程活着但 `tools/list` 返回超时，对 Agent 而言等同于宕机。应发一次真实的 `tools/list` 并校验返回体形状，连续三次失败才摘除（避免网络抖动误摘），摘除时给正在运行的任务一个明确的服务降级结果而不是抛连接异常。

## 降级与审计的两条硬规则

降级规则：只读工具失败可返回「资料暂不可用」并让模型明确说明，写工具失败一律终止并升级人工，绝不自动换一个 Server 重试——两个 Server 可能都已部分执行。限流要按服务与工具双维度，且给每个 Client 配额，防止某一个应用的死循环拖垮所有人的共享服务。

审计规则：每次调用都记 `server_id`、版本、`session_id`、`request_id`、结果码、耗时，并能按 `session_id` 串起一次完整任务。[第 099 讲](/production/trace-regression)做失败归因时，最常问的就是「这次用的是哪个版本的服务」——没有版本号，同一段 Trace 在升级前后会得出完全不同的结论。[第 103 讲](/production/reliability)的多租户与灰度，也是建立在这张注册表之上。

**注册表的字段与摘除条件**

```js
const entry = {
  server_id: 'orders@2.4.1',
  capabilities: ['tools'],
  healthy: true,
  consecutiveFailures: 0,
  weight: 100,
  owner: 'trade-team'
}
if (probe.toolsListMs > 1500 || !Array.isArray(probe.tools)) entry.consecutiveFailures++
if (entry.consecutiveFailures >= 3) {
  entry.healthy = false
  registry.markDown(entry.server_id)
}
```

> 探活打的是真实 `tools/list`；只做端口探活会漏掉「能连但不可用」这一类故障。

<ArchBlueprint title="多服务治理架构" :layers='[{"name":"策略层","note":"Host 决定本次暴露什么","protocol":"白名单 / 配额","items":[{"label":"注册中心","sub":"服务与版本","detail":"记录 owner、能力、权限范围","tone":"blue"},{"label":"工具路由","sub":"命名空间","detail":"用 serverName.toolName 避免重名","tone":"purple"}]},{"name":"连接层","note":"Client 池","protocol":"stdio / HTTP","items":[{"label":"健康检查","sub":"探活与熔断","detail":"失败服务自动摘除并降级","tone":"green"},{"label":"限流","sub":"按租户配额","detail":"防止单个服务吃光预算","tone":"orange"}]},{"name":"观测层","note":"统一审计","items":[{"label":"Trace","sub":"调用链","detail":"每次调用带 identity 与结果状态","tone":"gray"}]}]' caption="点击模块查看职责；治理的目标是让能力再多也可控" />

**四个常见故障与应对**

| 故障 | 现象 | 应对 |
| --- | --- | --- |
| Server 启动慢 | 首轮超时 | 懒加载 + 启动预热 + 超时降级 |
| 工具重名 | 模型选错工具 | 命名空间前缀 + 描述去重 |
| 清单膨胀 | 上下文被吃满 | 按任务动态注册子集 |
| 服务挂掉 | 整轮对话失败 | 熔断 + 缓存上次清单 + 转人工 |

<Quiz no="S-032" q="接入 20 个 MCP Server 后，最该先做的是什么？" :options='["把所有工具都塞进上下文","按任务动态注册工具子集，并加命名空间","提高 temperature","关掉审计日志"]' answer="1" explain="工具清单本身要吃 Token，还会互相干扰选择；动态注册是规模化的前提。" />

<StepBox title="给新 Server 分配 serverName 前缀" :steps='[{"title":"给新 Server 分配 serverName 前缀","body":"所有工具名带命名空间","tip":"解决重名"},{"title":"按本次任务注册工具子集","body":"不要一次暴露 200 份 schema","tip":"清单动态失效"},{"title":"接健康检查与熔断","body":"失败服务摘除并降级","tip":"注册中心记 owner 与版本"}]' />

**治理结构里每个模块回答的问题**

| 模块 | 回答什么 | 缺了会怎样 |
| --- | --- | --- |
| 注册中心 | 谁拥有这个 Server、版本几 | 熔断后没人知道找谁 |
| 命名空间 | 这个工具来自哪个服务 | 选错工具无法归因 |
| 健康检查 | 服务现在还活着吗 | 一个慢服务拖垮整轮 |
| 动态注册 | 本次任务需要哪些工具 | 上下文被 200 份 schema 占满 |
| 统一审计 | 谁在何时调了什么 | 跨服务事故无法复盘 |

<Callout type="tip" title="用第 1 组断言验证白名单与身份注入" text="跑 `node examples/atlas/run.mjs --stage=1`，看普通角色看不到 refund、以及 `tenantId` 被服务端覆盖。再读 `examples/atlas/tools.mjs` 的 `toolsList()` 与 `execute()`，确认「清单过滤」和「执行时复验」两处都在。" />

<CheckList id="stage-accept-032" title="清单按租户过滤且每次调用重新校验" items="清单按租户过滤且每次调用重新校验|失败服务能熔断并降级|serverName 前缀避免工具重名" />

<Callout type="tip" title="自研 MCP Server" text="这是 L3 的出口能力；下一阶段解决知识从哪来。" />

<KnowledgeCard title="L3 阶段收束" points="协议解决组合爆炸与权限边界|四类能力按发起方区分|每次调用都要服务端鉴权|多服务必须动态注册与熔断" pitfalls="把 tools/list 当安全边界|stdio 日志写 stdout|清单永久缓存" summary="工具已经从函数变成服务，下一阶段解决知识从哪来。" />
