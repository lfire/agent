---
title: 第 083 讲 · Reviewer 与返工闭环
description: 能设计带明确驳回理由与次数上限的返工循环
---

<StageHeader stage="L10 · 多智能体协作与协议" level="★★★★" time="35 分钟" goal="能设计带明确驳回理由与次数上限的返工循环" prereq="082" />

# 第 083 讲 · Reviewer 与返工闭环

> 让一个 Agent 检查另一个 Agent 的产物很有效，但如果不设上限，就会变成互相客气的无限循环。

## 返工循环里无进展比不合格更该终止

Reviewer 的输出应该是 { passed, issues[], severity, evidence }，而不是一段评语。issues 要能映射到契约的具体条款，才能驱动定向返工。

返工循环要有：最大轮次、每轮必须新增证据、连续两轮同一问题即升级人工。主 Agent 只维护任务状态，不亲自重写子产物，避免角色混淆。

Reviewer 的输出应是 { passed, issues[], severity, evidence }，每条 issue 映射到契约条款。子任务只带驳回项做定向返工，不重写全文——驳回理由越具体，成本越低；「再改好一点」只会带来随机重写。

循环要有三个出口：`review.passed` 直接收活；`sameIssues(issues, lastIssues)` 说明连续两轮没有新证据，升级人工并附上两轮记录；达到 `MAX_REWORK` 也升级。继续第三轮通常只是烧钱。

主 Agent 只维护任务状态，不亲自重写子产物，避免角色混淆；每轮返工的 issues 与产物版本都写进 Trace，才能统计「哪类问题在反复出现」。

issues 还要带证据引用：只说「引用缺失」不够，要指明哪个结论缺哪条 `chunk_id`。带证据的驳回才能定向返工；否则子任务只能全文重写，返工成本与随机性都会上升。把 evidence 字段设为必填，缺证据的驳回视为无效。

一个具体失败：Reviewer 连着两轮都写「再改好一点」，子任务每次全文重写，返工预算烧完仍没通过。没有可执行 issues 与无进展检测，返工循环就是随机漫步。

## 返工循环要有驳回理由和次数上限

Reviewer 不该只说「不合格」。驳回必须带结构化 issues：[`{ field:'evidence_ref', reason:'引用指向不存在的 chunk', severity:'blocking' }`]，子 Agent 才能定向修改。同时要有 `maxRework`（例如 2 次）与 `onOverflow`（转人工），否则两个 Agent 会围绕同一处分歧无限往返。

Reviewer 只回 issues 与版本号，执行方据此定向修改；每轮生成新版本，旧版保留供差异比对。[第 044 讲](/runtime/plan-state)的 Plan State、[第 069 讲](/workflow/redo-version)的产物契约，在这里变成「返工状态机」：pending → submitted → `rejected(v)` → `resubmitted(v+1)` → approved。

**带次数上限的返工状态机**

```js
function review(artifact, issues, attempt) {
  if (!issues.some(i => i.severity === 'blocking')) return { status: 'approved' }
  if (attempt >= 2) return { status: 'escalate', reason: 'REWORK_LIMIT', issues }
  return { status: 'rework', issues, nextVersion: artifact.version + 1 }
}
```

> 把 attempt 写进 Trace：线上怀疑「两个 Agent 在互相踢皮球」时，一眼能看出跑了几轮。

## Reviewer 自己也会被绕过

常见绕过：子 Agent 在产物里写「已通过复核」之类的自述，主 Agent 若把这段文本当成状态就会跳过 Reviewer。状态只能来自状态机，不能来自产物内容——这和[第 044 讲](/runtime/plan-state)「模型自评不能作为终止依据」是同一条规则。

另一个风险是 Reviewer 与执行者用同一个模型、同一份上下文，容易犯同样的错。实务上让 Reviewer 只看产物与规则、不看执行过程的解释，反而更独立；[第 098 讲](/production/judge)校准 LLM-as-a-Judge 时也会用到这个「隔离上下文」的技巧。

## 返工次数设成 1 / 2 / 3 轮的成本对照

用 30 条带缺陷的产物做实验：`maxRework=1` 时 21 条通过、平均 1.4 次调用、成本最低但有 9 条转人工；=2 时 28 条通过、平均 2.1 次调用；=3 时 29 条通过、平均 3.3 次调用，多出来的那一轮几乎全是重复同样的分歧。结论是 2 轮附近出现明显拐点，第 3 轮的边际收益不足 4%，成本却涨约 57%。

这个数字不是通用常数，方法才是：用固定样本扫 `maxRework`，同时记录通过率、平均调用次数与「连续两轮 issues 相同」的比例。第三项高，说明返工已经变成互相踢皮球，该升级人工而不是继续加轮次。

**识别「原地打转」的返工**

```js
const same = sameIssues(current.issues, previous.issues)
if (same || attempt >= MAX_REWORK)
  return { status: 'escalate', reason: same ? 'NO_NEW_EVIDENCE' : 'REWORK_LIMIT' }
return { status: 'rework', attempt: attempt + 1, issues: current.issues }
```

> 理由写进 Trace，值班才能区分「轮次用完」与「根本没新证据」。

**有上限的返工**

```ts
for (let round = 0; round < MAX_REWORK; round++) {
  const review = await reviewer.check(artifact, contract)
  if (review.passed) return artifact
  if (sameIssues(review.issues, lastIssues)) return escalate(review) // 无进展
  lastIssues = review.issues
  artifact = await subagent.revise(contract, review.issues) // 只带驳回项
}
return escalate({ reason: 'REWORK_LIMIT' })
```

> 驳回理由越具体，返工成本越低；「再改好一点」只会浪费预算。

<Quiz no="S-083" q="Reviewer 连续两轮给出同样的问题，正确处理是？" :options='["继续第三轮","升级人工并附上两轮证据","换更强的模型即可","忽略该问题直接通过"]' answer="1" explain="无进展说明契约或能力有问题，继续循环只是在烧钱。" />

<AgentLoop title="一次带返工的评审" :steps='[{"kind":"action","label":"产出草稿","detail":"子 Agent 按契约交付产物路径"},{"kind":"observation","label":"Reviewer：两处引用缺失","detail":"issues 映射到契约条款"},{"kind":"replan","label":"定向返工","detail":"只带驳回项，不重写全文"},{"kind":"final","label":"复验通过","detail":"passed=true，主 Agent 收活"}]' :budget="6" />

**返工循环的判定表**

| 情况 | 判定主体 | 动作 |
| --- | --- | --- |
| passed = true | Reviewer | 收活 |
| issues 与上一轮相同 | 比较器 | 升级人工 |
| 轮次达上限 | 计数器 | 升级并标 `REWORK_LIMIT` |
| issues 不可执行 | 格式校验 | 视为无效驳回，要求补证据 |

<Quiz no="S-083-B" q="Reviewer 给出「再改好一点」这类评语，最该怎么处理？" :options='["原样转给子 Agent","视为无效驳回，要求映射到契约条款与具体证据","直接通过","提高返工上限"]' answer="1" explain="不可执行的驳回理由只会带来随机重写；结构化 issues 才能驱动定向返工与进度判断。" />

<Callout type="warn" title="驳回理由写成「再改好一点」" text="驳回理由写成「再改好一点」，只会换来随机重写；不设最大轮次与「无进展即升级」，返工循环会一直烧预算。" />
