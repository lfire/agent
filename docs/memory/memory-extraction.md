---
title: 第 053 讲 · 记忆提取：写什么、何时写、谁审核
description: 能定义记忆写入规则，避免把噪声与敏感信息沉淀成长期事实
---

<StageHeader stage="L6 · 上下文、记忆与会话" level="★★★★" time="35 分钟" goal="能定义记忆写入规则，避免把噪声与敏感信息沉淀成长期事实" prereq="052" />

# 第 053 讲 · 记忆提取：写什么、何时写、谁审核

> 长期记忆一旦被污染，会在后续所有会话里持续生效。写入策略必须比检索策略保守得多。

## 写入门槛为什么比读取严格

写入动作应该发生在任务边界，而不是每轮对话之后。具体做法是：运行时只把「候选记忆」放进一个待审队列，任务收束时统一做去重、置信度与来源校验，再由人或规则决定是否落库。

读取错了只影响一次回答；写入错了会在之后所有会话里持续生效，而且很难被发现。

高频提取是另一个坑：每轮对话结束都跑一次提取，会把「用户随口一说的比喻」固化成长期事实。任务边界提取配合「同一解法在多个不同任务重复成功、有可复用检查清单、经过人工评审」这类证据门槛，才能把噪声挡在外面。

宁可少记，不要错记。删除与修正一条被污染的长期记忆，成本远高于当场多问一句；所以模型推断、权限声明、本次任务的中间结果，默认全部拒绝写入。

待审队列可以是一张极简表：`candidate_id`、kind、value、`source_run_id`、`evidence_count`、`status(proposed/approved/rejected)`、`reviewed_by`。任务收束时把 status=proposed 的候选批量送审，通过后才写 Store。这样「写入」永远是一个可追溯的动作，而不是散落在对话里的隐式副作用；审计时按 status 一查就知道哪些事实被谁批准过。

宁可少记，不要错记。删除与修正一条被污染的长期记忆，成本远高于当场多问一句。所以默认拒绝模型推断、权限声明与中间结果，只接受用户明确陈述且可去重的事实。

待审队列还要有超时：候选长期没人审核就该自动过期，否则队列会越堆越多，最后有人图省事一键全批。给 proposed 状态设 TTL，并在审计里记录过期数量与原因，让「没人管」这件事本身可见。

## 写什么、何时写、谁审核

值得写：用户显式声明的稳定偏好、经确认的事实、跨任务复用的领域约定。不该写：本轮中间结果、一次性上下文、模型推测的语气、任何带身份或权限含义的字段。写入动作应发生在**任务边界**而不是每轮对话之后：运行时只把候选放进待审队列，任务收束时统一去重、校验来源与置信度，再由人或规则决定是否落库。

读取错了只影响一次回答；写入错了会在之后所有会话里持续生效，而且很难被发现。所以待审队列要有明确状态：`candidate_id`、kind、value、`source_run_id`、`evidence_count`、`status(proposed/approved/rejected)`、`reviewed_by`。任务收束时批量送审，通过后才写 Store；「写入」因此永远是一个可追溯的动作，而不是散落在对话里的隐式副作用。

**候选队列与批量送审**

```js
const queue = []
function propose(value, evidence) {
  queue.push({ value, evidence, status: 'proposed', source_run_id: runId })
}
async function flush() {
  for (const c of dedupe(queue)) {
    if (c.evidence.length >= 2 && c.confidence >= 0.8) c.status = 'approved'
    else c.status = 'rejected'
  }
  await store.batch(queue.filter(c => c.status === 'approved'))
}
```

> `evidence_count` ≥ 2 是「同一事实在多个不同任务上重复出现」的最小实现，见[第 076 讲](/deep/skill-lifecycle)沉淀门槛。

## 队列也要会遗忘

待审队列没有过期机制时会越堆越多，最后有人图省事一键全批。给 proposed 设 TTL（例如 7 天），过期自动 reject 并在审计里记录过期数量与原因，让「没人管」这件事本身可见。删除与修正一条被污染的长期记忆，成本远高于当场多问一句。

[第 054 讲](/memory/conflict-forgetting)会把过期、冲突修正、忘记请求扩成完整机制；[第 100 讲](/production/redteam)的红队样本里，「把恶意内容写进长期记忆」是必测项——它的危害不在当前这轮，而在几周后的每一次会话。

**写入决策表**

| 信息类型 | 是否写入 | 条件 |
| --- | --- | --- |
| 稳定的用户偏好 | 写 | 用户明确陈述 + 去重 + 可撤销 |
| 本次任务的中间结果 | 不写 | 放 Workspace |
| 权限/授权声明 | 不写 | 必须来自可信系统 |
| 模型推断的猜测 | 不写 | 除非人工确认 |
| 反复出现的失败模式 | 写 | 聚合多次证据 + 标注置信度 |

**四类候选的处置**

| 候选 | 证据要求 | 动作 |
| --- | --- | --- |
| 用户明确偏好 | 一次明确陈述 + 去重 | 写入 |
| 模型推断 | 多次一致 + 人工确认 | 排队审核 |
| 权限声明 | 可信系统事件 | 拒绝对话推断 |
| 中间结果 | 无 | 放 Workspace |

**写入前的证据门槛**

| 候选 | 需要的证据 | 动作 |
| --- | --- | --- |
| 用户明确偏好 | 一次明确陈述 + 去重 | 写入 |
| 模型推断 | 多次一致 + 人工确认 | 排队审核 |
| 权限声明 | 可信系统事件 | 拒绝对话推断 |
| 中间结果 | 无 | 放 Workspace |

**写入前的三道闸**

```ts
async function proposeMemory(candidate, ctx) {
  if (!ALLOWED_KINDS.has(candidate.kind)) return reject('kind')
  if (await store.similarExists(candidate)) return dedupe(candidate)
  if (candidate.confidence < 0.8) return queueForReview(candidate)
  return store.put(ctx.namespace, candidate.key, withSource(candidate, ctx.run_id))
}
```

> 宁可少记，不要错记；删除与修正的成本远高于多问一句。

<Quiz no="S-053" q="记忆提取最合适的触发时机是？" :options='["每轮对话结束都全量提取","任务收束时，基于结构化候选与证据聚合","模型每次输出后立即","系统启动时"]' answer="1" explain="高频提取会把噪声固化；在任务边界做一次有证据的聚合更稳。" />
