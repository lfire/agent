---
title: 第 030 讲 · 授权、作用域与工具白名单
description: 能为 MCP 服务设计最小权限模型，并拦截常见的越权路径
---

<StageHeader stage="L3 · MCP 协议与能力连接" level="★★★★" time="35 分钟" goal="能为 MCP 服务设计最小权限模型，并拦截常见的越权路径" prereq="029" />

# 第 030 讲 · 授权、作用域与工具白名单

> 协议把能力暴露出来了，也把攻击面暴露出来了。授权必须落在服务端，而不是靠 Host 自觉。

## 三层权限里最容易漏的第三层

连接层：谁可以连这个 Server（Token / mTLS / OAuth）。能力层：这个身份能看到哪些 tools / resources（能力清单按租户过滤）。参数层：这次调用的参数是否在允许范围内（路径白名单、SQL 只读、域名白名单）。

三层都要有，且第三层最容易漏：很多系统在 `tools/list` 时做了过滤，却在 `tools/call` 时不再校验，导致模型直接按名字调用一个未授权工具。

能力层回答「这个身份能看到哪些 tools / resources」：`tools/list` 按租户过滤。

很多系统在 `tools/list` 做了过滤就以为安全了，但模型可以直接按名字发 `tools/call` 调用一个未列出的工具——清单是展示层，不是安全边界。正确做法是在 CallToolRequestSchema 的 handler 里重新读 `policy.allowed(identity, name)`，再用 schema 解析参数，最后 `assertScope` 检查路径/租户/域名。

身份必须从可信上下文取（连接建立时由 Host 注入），永远不要读模型传来的 `userId` 或 `tenantId`。这条规则在[第 018 讲](/tools/tool-schema)的工具契约里出现过，到了协议层只是换了个执行位置，本质没变。

授权最容易漏的是「每次调用重新校验」。很多实现在 `tools/list` 时按租户过滤了清单，`tools/call` 却直接执行，模型只要按名字调用就能绕过。清单是展示层，服务端校验才是边界。

权限矩阵最好能反向查询：给定工具名，列出所有可调用的角色与 scope；给定角色，列出它能碰到的全部工具。两张视图都能从同一份配置生成，评审时用哪张都能对上。把配置放进仓库并加一条 CI 断言：任何工具没有 owner 或没有 scope 就不允许注册。

## 三层权限，少一层就漏

连接层回答「谁可以连这个 Server」：Token、mTLS 或 OAuth。工具层回答「这个身份能看见并调用哪些工具」：`toolsList(identity)` 按 scope 过滤，`execute()` 再复验一次 `if (def.scope.length && !def.scope.includes(ctx.identity.role)) return fail('FORBIDDEN', …)`。参数层回答「这次调用的参数是否在允许范围内」：路径白名单、SQL 只读、域名白名单、金额上限、租户隔离。

为什么工具层要验两次：清单过滤只是「不给模型看见」，模型仍可能从历史、文档或注入内容里猜出工具名直接发起调用。`examples/atlas/tools.mjs` 的注释专门写了「清单按身份过滤；但调用时仍会重新校验」，[第 100 讲](/production/redteam)的越权红队就有一条样本专门打这个缺口。参数层更不能省——即使工具合法，把 `tenantId` 写成别人的租户一样是数据泄漏。

**服务端覆盖身份，而不是信任模型入参**

```js
export async function execute(call, ctx) {
  const def = registry.get(call.name)
  if (!def) return fail('UNKNOWN_TOOL', `工具 ${call.name} 不在白名单内`)
  if (def.scope.length && !def.scope.includes(ctx.identity.role))
    return fail('FORBIDDEN', '角色无权调用')
  const safe = { ...args, tenantId: ctx.identity.tenantId }
  // 只读分支还会校验 safe.id 的类型，再按 tenant 过滤
}
```

> 模型传来的 `tenantId` 会被覆盖；`assertAcl('t1')` 断言永远召不回 p3，是这一层的自动化验证。

## 把权限矩阵写成可断言的表

别把权限散落在 if 里，写成一张表：行是工具名，列是角色、scope、参数上限、可写、需审批、审计级别。例如 refund 允许 supervisor、上限 5000、可写、需审批、审计 P1；`query_order` 允许所有角色、只读、审计 P3。Code review 时看这张表，比读十个散落的判断快得多。

[第 101 讲](/production/compliance)会把这张表扩成完整权限矩阵并接进 CI：每条红队样本都对应表里的一行，任何放宽都要有评审记录。这里先做一步实证——把 role 从 supervisor 改成 viewer 再调 refund，应当拿到 `FORBIDDEN` 且 Trace 里留下拦截事件；如果拿到的是 `INVALID_PARAM`，说明校验顺序反了，把「无权」误报成了「参数错」，会误导排障。

**调用时再校验一次**

```ts
server.setRequestHandler(CallToolRequestSchema, async (req, ctx) => {
  const ability = await policy.allowed(ctx.identity, req.params.name)
  if (!ability) throw new McpError('FORBIDDEN') // 不能只靠 list 过滤
  const args = schemaOf(req.params.name).parse(req.params.arguments)
  assertScope(ability.scope, args) // 路径/租户/域名
  return run(req.params.name, args, ctx.identity)
})
```

> 身份从可信上下文取，永远不要读模型传来的 `userId`。

<RedTeamLab />

<Quiz no="S-030" q="「`tools/list` 里没出现 `delete_order`，模型就不可能删单」这句话？" :options='["正确，清单过滤就是权限边界","错误，tools/call 仍须服务端重新校验","只在 stdio 本地传输下正确","取决于是否启用 Streamable HTTP"]' answer="1" explain="清单是展示层，不是安全边界。每次调用都要在服务端重新鉴权。" />

**每次调用都重新校验，而不只在列清单时**

```ts
server.setRequestHandler(CallToolRequestSchema, async (req, ctx) => {
  // 1) 能力层：不依赖 tools/list 的过滤结果
  const ability = await policy.allowed(ctx.identity, req.params.name)
  if (!ability) throw new McpError('FORBIDDEN')
  // 2) 参数层：schema 解析 + 作用域断言
  const args = schemaOf(req.params.name).parse(req.params.arguments)
  assertScope(ability.scope, args) // 路径前缀 / 只读 SQL / 域名白名单
  // 3) 身份注入：覆盖模型可能夹带的字段
  return run(
    req.params.name,
    { ...args, tenantId: ctx.identity.tenantId },
    ctx.identity
  )
})
```

> `examples/atlas/tools.mjs` 的 `execute()` 就是这段逻辑的可运行版。

<CheckList id="accept-030" title="每次 tools/call 都重新鉴权" items="每次 tools/call 都重新鉴权|身份来自可信上下文而非模型参数|权限变更有审计记录" />
