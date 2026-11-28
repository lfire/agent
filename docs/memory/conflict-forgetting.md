---
title: 第 054 讲 · 去重、冲突修正、过期与遗忘
description: 能处理互相矛盾的记忆，并设计可审计的遗忘机制
---

<StageHeader stage="L6 · 上下文、记忆与会话" level="★★★★" time="35 分钟" goal="能处理互相矛盾的记忆，并设计可审计的遗忘机制" prereq="053" />

# 第 054 讲 · 去重、冲突修正、过期与遗忘

> 用户半年前说偏好邮件，今天说改用企业微信。系统不能把两条都塞进上下文让模型自己判断。

## 冲突不是覆盖，是版本链

新事实到来时，用 supersedes 指向旧记录并把旧记录标记为失效，而不是物理删除；这样在出现争议时可以回放「当时系统依据什么」。

过期分两类：时间过期（活动、临时授权）与证据过期（被新事实推翻）。遗忘则要有可撤销的墓碑记录，防止增量任务把已删除记忆重新写回。

用户半年前说偏好邮件，今天说改用企业微信。物理删除旧记录会丢掉「当时系统为什么那样做」的证据；把两条都注入上下文让模型自己挑，则等于把判断交给概率系统。

正确做法是新记录带 supersedes 指向旧 id，旧记录标记失效但保留，同时写一条 `memory.conflict` 审计（含 old、next、reason、时间）。这样合规追问时能回放完整链条。

遗忘也要留墓碑：到期或删除后保留一条标记，防止增量任务把已删除的向量重新写回。批量清理前先 dry-run，确认影响范围再执行——这一步在合规场景里最常被追问。

冲突裁决要有明确的优先级规则：可信系统事件 > 用户明确陈述 > 模型推断；同优先级时取 `updated_at` 更新的那条；若两条都来自用户但语义相反，不自动合并，标 `needs_review` 并同时保留。把规则写成配置而不是 prompt，才能对「半年前说邮件、今天说企业微信」这类案例给出稳定结果，并且每次裁决都能回放依据。

把裁决规则写成一个纯函数：输入两条候选，先按 source 可信度排序，再比 `updated_at`，同优先级且语义相反就返回 `needs_review` 而不合并。函数不读模型、不读网络，配 6 组固定用例即可回归。冲突处理最怕「看情况」，写成纯函数后，「看情况」就变成可测试的分支。

版本链还要能回答「当前生效的是哪条」：维护一个 head 指针指向最新记录，其余只作历史。检索时只取 head，审计时按 supersedes 回溯。没有 head，每次召回都要遍历整条链判断谁有效，既慢又容易错。把 head 更新与冲突审计放进同一事务。

一个典型失败：把旧记忆物理删除后，增量任务又把同一条内容写回索引，用户会看到一条早已作废的偏好重新生效。墓碑记录与版本链正是为这类失败准备的。

## 两条互相矛盾的记忆怎么处理

同一 namespace + key 下出现「偏好邮件通知」与「偏好站内通知」，不要简单取最新：先比 source 的可信度（用户设置 > 人工审核 > 模型提议），再比 `created_at`，最后看 `evidence_count`。仍无法判定时把两条都标记为 conflicted 并**在下次会话中向用户确认**，而不是悄悄选一条。把冲突暴露出来，比制造一个看似确定的错误答案安全。

每次修正都要留审计记录：`old_value`、`new_value`、reason、operator、timestamp。这样「为什么这个用户忽然开始收到邮件」能在几秒内查清。遗忘请求（用户要求删除）则必须真删除或标记 tombstone 并停止检索命中，只在界面上隐藏是不够的——[第 101 讲](/production/compliance)的合规要求会检查这一点。

**带来源优先级的冲突合并**

```js
const RANK = { user_settings: 3, human_review: 2, model_proposed: 1 }
function merge(rows) {
  const s = [...rows].sort(
    (a, b) => RANK[b.source] - RANK[a.source] || b.created_at - a.created_at
  )
  if (RANK[s[0].source] === RANK[s[1]?.source] && s[0].value !== s[1]?.value)
    return { status: 'conflicted', askUser: true }
  return {
    status: 'resolved',
    value: s[0].value,
    supersedes: s.slice(1).map(r => r.id)
  }
}
```

> supersedes 保留旧值 id，是为了让历史答案仍可解释当时依据的是哪条记忆。

## TTL 不是唯一一种遗忘

四类遗忘要分开：自然过期（偏好类设固定 TTL）、显式删除（用户请求，需 tombstone 与审计）、置信度衰减（长期未被任何任务命中的记忆降权，不再注入上下文）、版本淘汰（新政策发布后旧条目标记 deprecated）。它们的触发条件与审计级别完全不同，混成一个 `delete` 接口迟早出问题。

验证方法：造三条记忆（已过期、已删除、被新版本取代），跑一次召回，断言三条都不出现在注入上下文里，且 deleted 那条在审计里有 tombstone。[第 101 讲](/production/compliance)的留存方案、[第 103 讲](/production/reliability)的多租户隔离，都依赖这组断言。

**冲突合并**

```ts
const old = await store.get(ns, 'profile.channel')
if (old && old.value !== candidate.value) {
  await store.markSuperseded(old.id, candidate.id)
  await audit.append({
    type: 'memory.conflict',
    old: old.id,
    next: candidate.id,
    reason: 'user_stated_later'
  })
}
await store.put(ns, 'profile.channel', candidate)
```

> 冲突要留痕，这是合规场景里最常被追问的一条。

<FillBlank tpl="修正旧记忆时应标记为 ___ 而不是物理删除；遗忘要保留 ___ 防止回写。" answers="superseded（失效）|墓碑记录" hint="一个讲版本，一个讲删除" explain="两者都是为了让记忆系统可审计、可回滚。" />

<FlowTimeline title="一条记忆被修正的过程" :steps='[{"title":"旧事实","desc":"记录来源、时间与置信度","tone":"blue"},{"title":"新事实到达","desc":"检测冲突，不直接覆盖","tone":"purple"},{"title":"标记 superseded","desc":"旧记录失效但保留，写审计","tone":"green"},{"title":"到期归档","desc":"墓碑记录防止增量任务回写","tone":"orange"}]' direction="horizontal" />

**两类过期与两类删除**

| 类型 | 触发 | 处理 |
| --- | --- | --- |
| 时间过期 | `expires_at` 到达 | 标记失效，保留记录 |
| 证据过期 | 新事实推翻旧事实 | supersedes + 审计 |
| 用户要求删除 | 合规请求 | 墓碑记录 + 索引清理 |
| 批量清理 | 定时任务 | dry-run 后执行 |

<Quiz no="S-054" q="两条记忆冲突且新的更可信，正确处理是？" :options='["物理删除旧记录","标记旧记录 superseded 并写审计","两条都注入上下文让模型选","提高检索 TopK"]' answer="1" explain="保留版本链才能回答「当时系统依据什么」，这也是合规场景的基本要求。" />
