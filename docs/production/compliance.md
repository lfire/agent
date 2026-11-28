---
title: 第 101 讲 · 权限隔离、工具白名单、审计与合规
description: 能写出一份可审计的权限矩阵与数据留存方案
---

<StageHeader stage="L12 · 评测、安全与生产化" level="★★★★★" time="40 分钟" goal="能写出一份可审计的权限矩阵与数据留存方案" prereq="100" />

# 第 101 讲 · 权限隔离、工具白名单、审计与合规

> 生产系统的最后一关是「谁在什么时候、以什么身份、对什么数据做了什么」能被完整回答。

<ArchBlueprint title="权限与审计架构" :layers='[{"name":"身份层","note":"可信来源","protocol":"SSO / Token","items":[{"label":"tenant / user","sub":"服务端注入","detail":"模型不可指定","tone":"blue"},{"label":"scope","sub":"任务级","detail":"按任务申请最小权限","tone":"purple"}]},{"name":"策略层","note":"强制执行","protocol":"Policy","items":[{"label":"工具白名单","sub":"按角色","detail":"每次调用重新校验","tone":"green"},{"label":"字段级脱敏","sub":"输入输出双向","detail":"手机号、密钥、病历等","tone":"orange"}]},{"name":"证据层","note":"可追溯","items":[{"label":"审计日志","sub":"不可篡改","detail":"身份、动作、参数摘要、结果、版本","tone":"gray"}]}]' caption="点击模块查看它记录的字段" />

<CheckList id="check-101" title="上线前合规自检" items="身份由服务端注入，模型不可覆盖|每次 tools/call 重新鉴权|敏感字段在 Trace 与日志中脱敏|审计日志不可由 Agent 修改|数据有留存期限与删除流程|人工可随时熔断并撤销授权|跨租户检索有硬过滤且被测试覆盖" />

**权限矩阵片段**

| 角色 | 可用工具 | scope | 服务端强制覆盖 |
| --- | --- | --- | --- |
| 客服 | `query_order` / retrieve | tenant=t1 | `tenantId`、`userId` |
| 主管 | `approve_refund` | tenant=t1 且金额 ≤ 500 | `tenantId`、审批人、时间 |
| 审计 | `audit_log.read` | 全部租户只读 | 不可写任何字段 |

## 权限矩阵要能回答反向问题

给定某个工具，谁可以调用、在哪些租户下可以调用、参数里哪些字段必须被服务端覆盖——这三点写成一份配置，每次 `tools/call` 都从它读取，人工评审时也只审这一份。

身份层由 SSO / Token 注入 tenant 与 user，scope 按任务申请最小权限；策略层每次调用重新校验工具白名单，并对手机号、密钥、病历等字段做输入输出双向脱敏；证据层把身份、动作、参数摘要、结果与版本写进不可篡改的审计日志。

脱敏必须放在统一写入层：Trace、日志、评测样本、错误回传都会复制一份数据，靠每个工具自己处理一定会漏，而最先漏的往往是错误堆栈和评测快照。审计日志还要与执行主体隔离，不可由 Agent 写入。

权限矩阵要能回答反向问题：给定某个工具，谁可以调用、在哪些租户下可以调用、参数里哪些字段必须被服务端覆盖。把这张矩阵当作配置而非文档，每次 `tools/call` 都从它读取，人工评审时也只需审这一份配置。

脱敏还要覆盖评测快照：很多团队把 Trace 与日志脱敏了，却把完整请求体存进了评测数据集，用于回放调试。评测数据同样属于生产数据副本，要有相同的留存期与访问控制。把这条写进合规清单。

再补一段权限工程的实际做法：把权限矩阵写成配置后，每次发布都跑一遍「反向查询」测试——给定工具列出可调用角色，给定角色列出可用工具，两张表与预期一致才允许上线。这样新增工具漏配 scope 会在 CI 里直接失败，而不是等线上出现跨租户读取。

## 一张可审计的权限矩阵

行是工具，列是：允许角色、scope、参数上限、是否写、是否需要审批、审计级别、数据留存期。例如 refund：supervisor / scope=refund:write / ≤5000 / 写 / 需审批 / P1 / 3 年；`query_order`：所有角色 / 只读 / 无上限 / 否 / P3 / 90 天。[第 030 讲](/mcp/authorization)的三层权限、[第 031 讲](/mcp/build-mcp-server)的 Server 四件套、[第 076 讲](/deep/skill-lifecycle)的技能版本记录，最终都要能在这张表里查到对应行。

审计日志本身也要受控：按租户隔离、字段级脱敏（starter/`trace.mjs` 的 redact）、带 `run_id` 与版本、留存到期可删除。能读 Trace 的人往往能看到比最终答案更多的信息，所以「日志权限」要单独列一类，不能沿用普通查看权限。

**权限矩阵的一行与运行时校验**

```js
const MATRIX = {
  refund: {
    roles: ['supervisor'],
    scope: 'refund:write',
    maxAmount: 5000,
    write: true,
    approval: true,
    audit: 'P1',
    retentionDays: 1095
  }
}
if (!MATRIX[call.name].roles.includes(ctx.identity.role)) return fail('FORBIDDEN')
if (call.args.amount > MATRIX[call.name].maxAmount) return fail('NEEDS_APPROVAL')
```

> 矩阵是单一数据源：工具注册、CI 断言、合规报告都从它生成，避免三处漂移。

## 合规检查落到三条可执行断言

① 删除请求：用户要求删除后，长期记忆、产物、审计里的对应字段都不可再被召回（tombstone 生效）。② 留存：超过 `retentionDays` 的记录确实不可查询，且删除动作本身有记录。③ 越权：用 viewer 身份遍历所有写工具，全部返回 `FORBIDDEN` 且每条都有审计记录。

三条都要自动化跑，不能只写在制度文档里。[第 099 讲](/production/trace-regression)的 CI 门禁、[第 103 讲](/production/reliability)的 SLO 告警，都会引用这三条的结果；人工签字只能证明「当时看过」，自动断言才能证明「半年后仍然成立」。

<Quiz no="S-101" q="审计日志最不该具备的性质是？" :options='["可查询","可被 Agent 修改","带 run_id","带身份与版本"]' answer="1" explain="审计是可信证据，必须与执行主体隔离，且不可被被审计对象写入。" />

<Callout type="warn" title="脱敏要在写入前" text="Trace、日志、评测样本、错误回传都会复制一份数据。脱敏必须放在统一写入层，而不是每个工具各自处理；否则最容易漏的往往是错误堆栈和评测快照。" />
