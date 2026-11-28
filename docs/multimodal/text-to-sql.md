---
title: 第 091 讲 · Text-to-SQL 与只读查询生成
description: 能把业务问题变成受控 SQL，并拦住危险语句与全表扫描
---

<StageHeader stage="L11 · 多模态、数据与受控执行" level="★★★★" time="40 分钟" goal="能把业务问题变成受控 SQL，并拦住危险语句与全表扫描" prereq="090" />

# 第 091 讲 · Text-to-SQL 与只读查询生成

> 让模型写 SQL 很常见，让模型直接执行 SQL 很危险。中间必须隔一层静态检查。

## 四道闸分别挡住哪类攻击或事故

只读校验之外还要防「合法但昂贵」的查询：没有 `WHERE` 的聚合、跨大表 `JOIN`、返回十万行都可能拖垮数据库。AST 检查应同时输出代价估计，超阈值就拒绝并让模型改写。

第一道：模型生成 SQL 时同时给出口径说明（「按支付时间归期」「有效订单排除已取消」），人能复核语义。第二道：AST 解析后判断只允许 `SELECT`、表在白名单、没有注释与多语句、必须有 `WHERE` 或 LIMIT；字符串 `startsWith('SELECT')` 会被 CTE、注释和多语句绕过。

第三道：代价估计。一条「合法但昂贵」的跨大表 `JOIN`、没有 `WHERE` 的聚合、返回十万行的查询，都能拖垮数据库；AST 检查应输出代价估计，超阈值就拒绝并让模型改写。

第四道：数据库只读账号 + 行级权限 + 行数上限 + 超时。结论要连同 SQL 与口径一起给用户，用户点开就能复核「这个数是怎么算出来的」。

只读账号还要限制可见行：即便 SQL 本身是 `SELECT`，若账号能看全租户数据，模型一句「查所有订单」仍会泄露。把行级权限放在数据库侧，应用层只传 `tenantId`，不靠 `WHERE` 字符串拼接。这是最容易被忽略的一道闸。

## Text-to-SQL 的四道闸

第一道：只允许只读连接，数据库账号本身没有写权限。第二道：SQL 生成后先做 AST 解析，拒绝任何非 `SELECT` 语句、拒绝多语句、拒绝系统表与危险函数。第三道：代价估计，扫描行数或 `JOIN` 复杂度超阈值就拒绝并让模型改写或加条件。第四道：强制租户条件，由服务端在 `WHERE` 里注入 `tenant_id`，不信任模型写的过滤。

四道里最容易被跳过的是第三道：一条没有 LIMIT 的全表 `JOIN` 在测试库里 200ms 返回，上生产就是几十秒并拖慢整库。把代价估计写成硬拒绝而不是事后超时，是[第 092 讲](/multimodal/sandbox)资源配额的同款思路。

**生成之后、执行之前的静态检查**

```js
const ast = parseSQL(sql)
if (ast.type !== 'select' || ast.statements !== 1) return fail('UNSAFE_SQL')
if (ast.tables.some(t => SYSTEM_TABLES.has(t))) return fail('FORBIDDEN_TABLE')
if (ast.estimatedRows > 100_000) return fail('SCAN_TOO_LARGE', '请补充时间范围')
return executeReadonly(injectTenant(sql, ctx.identity.tenantId), { timeoutMs: 3000 })
```

> `injectTenant` 由服务端改写 `WHERE`，模型无法覆盖；呼应[第 030 讲](/mcp/authorization)的身份注入。

## SQL 错了要让模型看得懂

拒绝时回结构化错误（code + 可操作 message + retryable），例如 `SCAN_TOO_LARGE`「请补充时间范围，当前预计扫描 120 万行」，让下一轮模型自己改写。只回「执行失败」会让它在原地反复提交同一条语句，白耗预算。

还要把每次生成的 SQL、AST 检查结果、扫描行数写进 Trace。[第 099 讲](/production/trace-regression)做失败归因时，「是模型写错了 SQL 还是权限拦得太严」必须能一眼分辨；[第 101 讲](/production/compliance)的审计也会检查有没有人绕过只读账号。

<SequenceDiagram title="一次查询的四道闸" actors="用户|Agent|校验器|只读库" :steps='[{"from":"用户","to":"Agent","label":"自然语言问题","kind":"call"},{"from":"Agent","to":"校验器","label":"生成 SQL + 口径说明","kind":"call"},{"from":"校验器","to":"只读库","label":"SELECT 检查 / 表白名单 / WHERE 必需","kind":"call"},{"from":"只读库","to":"Agent","label":"受限行数结果","kind":"return"},{"from":"Agent","to":"用户","label":"结论 + 查询语句 + 口径","kind":"return"}]' caption="结论要连同 SQL 与口径一起给出，便于复核" />

**静态校验示例**

```ts
function guardSql(sql: string) {
  const ast = parse(sql)
  if (ast.type !== 'select') throw new SqlError('ONLY_SELECT')
  if (ast.tables.some(t => !ALLOW_TABLES.has(t.name)))
    throw new SqlError('TABLE_FORBIDDEN')
  if (ast.hasComment || ast.hasMultiStatement) throw new SqlError('SUSPICIOUS')
  if (!ast.where && !ast.limit) throw new SqlError('UNBOUNDED')
  return sql
}
const rows = await readonlyDb.query(guardSql(sql), { maxRows: 500, timeoutMs: 3000 })
```

> 还要配合数据库只读账号、行级权限与资源配额。

<Quiz no="S-091" q="「用字符串判断是否以 `SELECT` 开头」为什么不够安全？" :options='["字符串解析的速度太慢","注释与多语句可绕过字符串判断","该写法只支持英文关键字","需要额外安装解析依赖"]' answer="1" explain="必须用 AST 解析 + 只读账号 + 配额三重叠加。" />

<StepBox title="模型生成 SQL 并给口径说明" :steps='[{"title":"模型生成 SQL 并给口径说明","body":"按支付时间归期","tip":"人能复核语义"},{"title":"AST 判定只读与白名单","body":"拒绝注释、多语句、无 WHERE","tip":"同时估代价"},{"title":"只读账号执行并限行数","body":"结论连同 SQL 与口径交付","tip":"用户点开可复核"}]' />

**四类危险 SQL 与拦截方式**

| 写法 | 风险 | 拦截 |
| --- | --- | --- |
| `SELECT` 后接 ; `DROP` | 多语句 | AST `hasMultiStatement` |
| /*注释*/ `SELECT` | 伪装关键字 | AST 归一化 |
| `WITH` cte AS ... | 绕过 `startsWith` | 解析语句类型 |
| `SELECT` * `FROM` orders | 全表扫描 | `WHERE` / LIMIT 必需 + 行数上限 |

<CheckList id="check-091" title="Text-to-SQL 四道闸" items="AST 判定仅 SELECT|表与字段白名单|必须有 WHERE 或 LIMIT|数据库只读账号 + 行数上限 + 超时" />

<Callout type="warn" title="用 `startsWith(SELECT)` 判" text="用 `startsWith(&#x27;SELECT&#x27;)` 判断只读，注释、多语句与 CTE 都能绕过；不做 `WHERE` / LIMIT 检查，一条合法聚合就能拖垮数据库。" />
