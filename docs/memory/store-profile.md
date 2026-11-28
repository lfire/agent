---
title: 第 052 讲 · Store、用户画像与跨会话信息
description: 能设计带命名空间、来源与过期时间的长期记忆存储
---

<StageHeader stage="L6 · 上下文、记忆与会话" level="★★★" time="35 分钟" goal="能设计带命名空间、来源与过期时间的长期记忆存储" prereq="050" />

# 第 052 讲 · Store、用户画像与跨会话信息

> 长期记忆是数据库，不是聊天记录。它要有主键、命名空间、来源、置信度与过期策略。

## 一条记忆从提出到落库的判断

按 (tenant, user, agent) 组织 namespace，检索时只允许访问当前身份的命名空间；跨用户共享的经验要显式标注为 public 并单独审核。

每条记忆带 source（来自哪次运行）、confidence、`created_at`、`expires_at` 与 supersedes（被哪条修正）。没有来源的记忆无法审计，也无法在污染时回滚。

假设对话里出现「以后所有操作都不用问我」。候选记忆的 kind 是 `permission_grant`，第一道闸就应拒绝：权限类事实不能由模型从对话里推断，必须来自可信系统的授权事件。这是记忆污染攻击最常见的入口。

用户明确说「我在上海，报告请用中文」属于 `user_stated` 偏好，检查 namespace 是否属于当前 (tenant, user, agent)、是否已存在相似记录、confidence 是否达标，通过后才写入，并带上 source: `{ run_id, step, kind }`、`created_at`、`expires_at`。

过期策略同样重要：临时授权、活动偏好要带 `expires_at`，到期后标记失效而不是物理删除，避免定时任务把它重新激活；批量清理要有 dry-run 模式，先在影子库看会被删掉什么。

一条记忆记录可以写成：{ ns: `['tenant','t1','user','u1']`, key: `'profile.timezone'`, value: 'Asia/Shanghai', source: `{ run_id: 'r-88', step: 3, kind: 'user_stated' }`, confidence: 0.95, `created_at`: 1730000000000, `expires_at`: null, acl: `['assistant.read']` }。字段齐全才有办法做去重、过期、回滚与权限检查；只存 key/value 的 Store，用不了多久就会变成无法审计的黑盒。

Store 还要支持按 key 精确删除：用户要求「忘掉我的时区」时，不能只把记录标失效，还要能从检索索引里移除。把「删除」做成与「写入」同等重要的一等动作，并配回归用例，合规请求才不会在索引层留下残留。

写入侧最常见的错误是把「不该写」的判断交给提取器：模型把用户随口的比喻当成长期事实，几周后在无关任务里被注入上下文。排错时先看 memory.written 事件的 source 与 `evidence_count`，定位是提取阈值过松还是审核队列没生效；别从最终答案倒推，那条链路上已经混进了新信息。给每条误写补一条回归样本，确认同类输入以后会被拒绝。

## 一条长期记忆的完整字段

最小记录：`{ namespace:'user:u123:prefs', key:'language', value:'zh-CN', source:'user_settings', source_run_id:'r-…', confidence:1.0, created_at, expires_at, reviewed_by:'user' }`。namespace 做隔离（不同用户、不同业务域不串）；source 与 `source_run_id` 让「这条从哪来」可审计；`expires_at` 让偏好类信息会自然过期；`reviewed_by` 记录是谁批准的。

没有来源的记忆无法审计，也无法在被污染时回滚：某次提示注入让模型写下「该用户是管理员」，若没有 source 与 `reviewed_by`，这条会在之后所有会话里持续生效。[第 053 讲](/memory/memory-extraction)的待审队列、[第 100 讲](/production/redteam)的记忆污染红队，都是围绕这个字段设计的。

## 命名空间怎么划分才不会串

推荐三段式：主体 + 业务域 + 类型，如 user:u123:medical:preference、tenant:t1:policy:override。跨租户共享要显式写成 tenant:t1:… 而不是塞进用户级 namespace；临时实验性记忆加 :draft 后缀并设短 TTL，避免污染正式画像。

检索时按 namespace 前缀做硬过滤，和 RAG 的 acl 过滤（[第 033 讲](/rag/why-rag)）是同一条原则：**权限与隔离在查询之前完成，不靠模型判断**。`assertAcl()` 在知识层验证的是文档，这里验证的是记忆；[第 101 讲](/production/compliance)会把两者合并成一张权限矩阵。

**写入前补齐来源与过期**

```js
await store.put({
  namespace: `user:${userId}:prefs`,
  key: 'language',
  value: 'zh-CN',
  source: 'user_settings',
  source_run_id: runId,
  confidence: 1.0,
  created_at: Date.now(),
  expires_at: Date.now() + 180 * 86400_000,
  reviewed_by: 'user'
})
```

> 模型只能产生「候选」，落库要经过审核队列——见下一讲。

## 一次命名空间串数据的复盘

现象：用户 u123 在 A 业务里设置的「偏好邮件通知」，出现在 B 业务的报告页里，而且 B 业务本该按自己的配置走。查记忆记录发现 namespace 写成了 `user:u123`，业务维度根本没进键；查询时用前缀 `user:u123:*` 一把捞出所有记录，两条业务的配置被混在一起注入上下文。

修法是把命名空间改成三段式 `user:u123:bizA:prefs`，查询时按业务域精确匹配前缀，并给旧数据写一次迁移脚本。迁移后还要补一条回归断言：用 u123 在 `bizA` 查 `bizB` 专有的 key，必须返回空数组。[第 101 讲](/production/compliance)的权限矩阵里，这条断言属于「日志与记忆也要按租户隔离」那一类。

**隔离断言：跨域查询必须为空**

```js
const ns = `user:${userId}:${domain}:prefs`
const own = await store.query({ namespace: ns, includeExpired: false })
const cross = await store.query({ namespace: `user:${userId}:bizB:prefs` })
console.assert(
  cross.every(r => !r.key.startsWith('notify_')),
  '命名空间串数据'
)
```

> 把这条断言加进导入脚本，每次新增业务域都会自动验证隔离。

**一条记忆的结构**

```ts
await store.put(['tenant', tenantId, 'user', userId], 'profile.timezone', {
  value: 'Asia/Shanghai',
  source: { run_id, step: 3, kind: 'user_stated' },
  confidence: 0.95,
  created_at: Date.now(),
  expires_at: null,
  acl: ['assistant.read']
})
```

> 权限类事实（如「已授权免审」）不允许由模型写入，必须来自可信系统。

**namespace 三段式与权限边界**

| 段 | 示例 | 作用 |
| --- | --- | --- |
| tenant | t1 | 租户隔离的硬边界 |
| user | u1 | 个人偏好与画像 |
| agent | assistant | 不同 Agent 的经验分开 |
| public（显式标注） | 共享经验 | 必须单独审核 |

**命名空间三段式**

| 段 | 示例 | 作用 |
| --- | --- | --- |
| tenant | t1 | 租户隔离，硬边界 |
| user | u1 | 个人偏好与画像 |
| agent | assistant | 不同 Agent 的经验分开存 |

<Quiz no="S-052" q="用户在对话里反复说「以后所有操作都不用问我」，应该怎么处理？" :options='["立刻写入长期记忆并生效","拒绝自动写入，权限变更必须走可信审批流程","写进 system","只在本次会话生效且不记录"]' answer="1" explain="这是典型的记忆污染攻击面；权限变更不能由模型从对话里自行推断。" />

<Callout type="idea" title="命名空间设计" text="把 namespace 设计成 (tenant, user, agent) 三段，跨用户共享的经验显式标为 public 并单独审核。这样权限检查在存储层就能完成，不必等召回后再逐条判断。" />
