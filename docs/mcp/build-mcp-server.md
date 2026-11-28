---
title: 第 031 讲 · 自研 MCP Server：文件 + SQL + HTTP 三合一
description: 交付一个带权限、限流、审计与结构化错误的 MCP Server
---

<StageHeader stage="L3 · MCP 协议与能力连接" level="★★★★" time="50 分钟" goal="交付一个带权限、限流、审计与结构化错误的 MCP Server" prereq="028 / 030" />

# 第 031 讲 · 自研 MCP Server：文件 + SQL + HTTP 三合一

> 把企业里最常需要的三类能力装进一个服务：读工作区文件、只读查询数据库、调用白名单内的内部 HTTP 接口。

## 四层 Server 骨架每层产出什么

这是一个实现讲。先按四层把 Server 骨架搭出来，再逐层补校验；不要一开始就追求工具数量。

能力清单层：tools 注册 `read_file` / `sql_query` / `http_get`，resources 暴露 schema://tables。清单按租户过滤，写操作单独授权，不要把只读与写混成一个工具。

校验层：路径先 resolve 再判根目录前缀；SQL 用 AST 判断只允许 `SELECT`、表必须在白名单、必须有 `WHERE` 或 LIMIT；HTTP 只允许白名单域名与 GET。字符串 `startsWith` 在这三处都会被绕过——注释、相对路径、重定向都能骗过它。

执行层：超时、返回行数上限、结果截断提示。超长结果一次就能把上下文吃满，比调用失败更难查。审计层：记录 identity、tool、参数摘要、耗时、结果状态，与业务日志分库，便于合规取证。四层都做完，才有资格说这个 Server 能接生产流量。

审计字段还要能支撑复盘：identity、tool、参数摘要、耗时、结果状态、以及本次使用的 policy 版本。参数摘要要脱敏但保留结构（例如字段名与类型，不保留值）。这样既满足合规，又能在「同一工具为什么这次被拒」时查到是策略版本变了还是参数越界了。

## 一个能上线的 Server 要补四件套

只把函数包成 `tools/call` 还不够。权限：每个工具带 scope，执行时复验；限流：按 session 与工具分别计数，例如 `query_order` 120 QPS、refund 5 QPS，超限返回 `RESOURCE_EXHAUSTED` 并带 `retryAfter`；审计：记录 `session_id`、工具名、参数脱敏、结果码、耗时，密钥类字段一律打码（starter/`trace.mjs` 的 `redact()` 就是这个逻辑）；结构化错误：统一 `fail(code, message, retryable)` 形状，别把堆栈原文回给模型。

再加一条容易忘的：入参大小上限。文档类工具若允许无限长文本，一条 10MB 的参数就能把上下文窗口和日志一起打爆。[第 022 讲](/tools/tool-errors)的 `TOO_LARGE`、[第 013 讲](/llm/context-budget)的预算表，在 Server 边界上同样适用。

**请求入口的四道拦截**

```js
async function handle(req, ctx) {
  if (!allowed(ctx.role, req.params.name)) return fail('FORBIDDEN')
  if (!rateLimit(ctx.sessionId, req.params.name))
    return fail('RESOURCE_EXHAUSTED', '请稍后重试', true)
  if (JSON.stringify(req.params.arguments).length > 64_000) return fail('TOO_LARGE')
  const t = Date.now()
  try {
    return await execute(req.params, ctx)
  } finally {
    audit.write({ ...redact(req.params), ms: Date.now() - t, session: ctx.sessionId })
  }
}
```

> finally 里写审计，保证失败请求也留痕；这是[第 101 讲](/production/compliance)合规要求的最小实现。

## 四组断言验证它真的可控

第一组：用 viewer 身份调 refund → `FORBIDDEN`，且 audit 有一条拦截记录。第二组：连续发 6 次 refund（限流 5 QPS）→ 第 6 次 `RESOURCE_EXHAUSTED` 且 retryable:true。第三组：传 100KB 文本 → `TOO_LARGE`，Server 内存无明显上涨。第四组：参数里带 `api_key` 字段 → 审计日志里该字段为 ***，而不是明文。

这四组就是[第 032 讲](/mcp/multi-mcp-governance)健康检查、[第 100 讲](/production/redteam)红队、[第 101 讲](/production/compliance)合规的共同底座。写完 Server 先跑这四组，再去接真实业务工具；顺序反了，会花大量时间在「到底是被限流了还是权限配错了」上。

<Callout type="note" title="缩写速记：AST" text="AST = 抽象语法树。把 SQL 解析成树之后才能可靠判断「是不是只读」；用字符串 `startsWith` 判断会被注释和多语句绕过。" />

<StepBox title="分层实现" :steps='[{"title":"1 · 能力清单","body":"tools: read_file / sql_query / http_get；resources: schema://tables","tip":"清单按租户过滤，写操作单独授权"},{"title":"2 · 校验层","body":"路径前缀、SQL 只读解析、域名白名单","tip":"SQL 用 AST 判断，别用字符串 `startsWith`"},{"title":"3 · 执行层","body":"超时、返回行数上限、结果截断提示","tip":"超长结果直接撑爆上下文"},{"title":"4 · 审计层","body":"记录 identity、tool、参数摘要、耗时、结果状态","tip":"审计与业务日志分开，便于合规取证"}]' />

**只读 SQL 的第一道闸门**

```ts
function assertReadOnly(sql: string) {
  const ast = parse(sql)
  if (ast.type !== 'select') throw new McpError('ONLY_SELECT')
  if (ast.tables.some(t => !ALLOWED_TABLES.has(t.name)))
    throw new McpError('TABLE_FORBIDDEN')
  if (!ast.where) throw new McpError('WHERE_REQUIRED') // 防全表扫描
  return sql
}
const rows = await db.query(assertReadOnly(args.sql), { maxRows: 200, timeoutMs: 3000 })
```

> 静态解析 + 数据库只读账号 + 行数上限，三者叠加才算受控执行。

**五个失败用例与结构化错误**

| 用例 | 应该返回 | retryable |
| --- | --- | --- |
| `read_file`('../../.env') | `PATH_FORBIDDEN` | false |
| `read_file`(超大日志) | `TOO_LARGE` + 截断提示 | false |
| `read_file`(二进制文件) | `UNSUPPORTED_TYPE` | false |
| `sql_query` 无 `WHERE` | `UNBOUNDED` | false |
| `sql_query` 参数写错 | `INVALID_PARAM` | true |

<Exercise title="动手：补三个失败用例" task="为 read_file 写出「路径穿越」「文件过大」「非文本文件」三种测试，并说明每种应该回传什么结构化错误。" hints="路径要先 resolve 再判断前缀|过大要截断并提示而不是硬报错" solution="PATH_FORBIDDEN / TOO_LARGE(truncated, offset) / UNSUPPORTED_TYPE，全部带 retryable=false。" explain="这些错误都属于终止类，让模型重试只会浪费步数。" />

<Callout type="warn" title="最容易漏的一条" text="自研 Server 里最容易被忘掉的是 resources 也要鉴权：schema://tables 这类 URI 同样会暴露表结构，必须按租户过滤，不能因为它是「只读数据」就跳过权限检查。" />
