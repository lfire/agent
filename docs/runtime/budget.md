---
title: 第 045 讲 · 执行预算、步数上限与死循环检测
description: 能设计多维度预算，并识别重复 Action 与振荡
---

<StageHeader stage="L5 · Agent Runtime 与执行控制" level="★★★★" time="35 分钟" goal="能设计多维度预算，并识别重复 Action 与振荡" prereq="044" />

# 第 045 讲 · 执行预算、步数上限与死循环检测

> 预算不是只数步数。Token、耗时、写操作次数、外部调用费用都应该有上限，且由 Runtime 强制执行。

<AgentLoop title="一个触发预算终止的轨迹" :steps='[{"kind":"action","label":"search(key=A)","detail":"第一次搜索"},{"kind":"observation","label":"结果为空","detail":"模型决定再搜"},{"kind":"action","label":"search(key=A)","detail":"完全相同动作，重复检测在这一步立即命中"},{"kind":"replan","label":"Runtime 立即中断并升级","detail":"guard 抛 REPEATED_ACTION，不等待模型自觉，也不再发下一次请求"}]' :budget="5" />

**重复动作检测**

```ts
const seen = new Map<string, number>()
function guard(call: ToolCall) {
  const key = call.name + ':' + stableStringify(call.args)
  const n = (seen.get(key) || 0) + 1
  seen.set(key, n)
  if (n >= 2) throw new BudgetError('REPEATED_ACTION', { key })
  if (usedTokens > BUDGET.tokens) throw new BudgetError('TOKEN_LIMIT')
  if (writeCount > BUDGET.writes) throw new BudgetError('WRITE_LIMIT')
}
```

> 同一动作第二次出现就该中断或强制换策略，这是最便宜的死循环防护。

**四类预算的典型阈值与触发动作**

| 预算 | 典型量级 | 触发后 |
| --- | --- | --- |
| 步数 | 6–12 步 | 保存状态并中断 |
| Token | 按任务类型设定 | 裁剪历史或换小模型 |
| 写操作 | 1–3 次 | 强制人工确认 |
| 外部费用 | 单次上限 | 降级或转人工 |

## 预算分四类且由代码强制

步数预算防止模型绕圈；Token 预算防止历史累积把账单拉爆；写次数预算防止重复副作用；费用预算覆盖按次计费的外部 API。四类的失败原因不同，混成一个 `MAX_STEPS` 会让你在复盘时分不清系统是因为「想不出来」还是「没钱了」被终止。

重复动作检测最便宜：把 `tool.name + stableStringify(args)` 作为 key，第二次出现就抛 `REPEATED_ACTION`。注意不要只比工具名——查不同订单是合法行为，只有参数也完全相同才是死循环信号。

抛出的错误要带类型与当前用量并写进 Trace，例如 `{ reason: 'TOKEN_LIMIT', used: 15200, limit: 16000 }`。有了这些数字，预算才能被调优，而不是永远是一个拍脑袋写的魔法数字。

预算错误不该只抛字符串，而要带当前用量：`{ reason: 'TOKEN_LIMIT', used: 15240, limit: 16000, step: 7, run_id: 'r-1024' }`。有了这些数字，值班时能立刻区分「任务确实复杂」和「某步工具返回超长」。把错误对象直接写进 Trace 与告警卡片，复盘时不用再翻三张表拼信息。

预算触发终止时，抛出的错误必须带类型（`STEP_LIMIT` / `TOKEN_LIMIT` / `WRITE_LIMIT` / `REPEATED_ACTION`）与当前用量，并写进 Trace。只有这样才能区分「任务太难」和「策略写错」，也才能把预算配置做成可调优的参数而不是魔法数字。

预算配置要按任务类型分开：客服问答 6 步、数据分析 12 步、长任务 30 步，用一套全局 `MAX_STEPS` 会让复杂任务过早收束。把预算表随 `task_type` 存档并在 guard 事件里带上本次采用的配置版本，效果退化时能判断是策略变了还是任务变难了。

## 重复动作检测的三行代码

atlas/`runtime.mjs` 里有一个 `const seen = new Map()`，对每个 `tool_call` 算 key = `${call.name}:${JSON.stringify(call.args || {})}`，计数达到 2 就 emit `guard.stop` `REPEATED_ACTION` 并 return。注意 key 包含**规范化后的参数**：只比工具名会把「查 9527」和「查 9528」误判成重复；只比参数又会漏掉不同工具的相同入参。

跑 node `examples/starter/run.mjs` --stub --case=loop 能看到程序在第 2 步就中断，而不是跑满 `MAX_STEPS=8`。这条保证的价值在账单上：一个死循环若跑到 8 步、每步 1,500 Token，单次任务多花约 12,000 输入 Token；若并发二十个任务，一小时内就能烧掉可观的费用。

**重复检测与硬预算的顺序**

```js
const key = `${call.name}:${JSON.stringify(call.args || {})}`
const n = (seen.get(key) || 0) + 1
seen.set(key, n)
if (n >= 2) {
  trace.emit({ step, type: 'guard.stop', reason: 'REPEATED_ACTION' })
  return { stopped: 'REPEATED_ACTION', steps: step + 1, trace }
}
```

> 检测在 `execute()` 之前：先拦再执行，避免第二次调用已经产生副作用才被叫停。

## 预算不能只有步数一维

三维预算各有职责：步数（防死循环）、Token / 金额（防长上下文把成本吃穿）、墙钟时间（防某个工具挂住整个任务）。三者都要在**每步开头**检查，而不是结束时统计；atlas/`runtime.mjs` 的 guard 注释写着「硬约束先于任何推理」，就是这个位置。

一个隐性冲突：[第 024 讲](/tools/mini-agent-v1)把 `MAX_STEPS` 从 8 改成 2，param-error 场景需要 3 步就会被截断，看似「预算生效」其实是预算与可恢复重试互相挤占。工程做法是把重试计入独立配额、把 Token 预算按步骤动态分配，并在 `guard.stop` 的 reason 里区分 `STEP_LIMIT` / `TOKEN_LIMIT` / `TIMEOUT` / `REPEATED_ACTION`——四种终止对应四种完全不同的修复动作。

## 三维预算同时生效时的一次冲突

给定配置：`maxSteps=8`、`tokenBudget=12000`、`wallClockMs=30000`，重试配额 2 次。一次任务在第 3 步遇到 `INVALID_PARAM`，重试两次后已用掉 5 步与 9,800 Token；第 6 步刚要收束，工具返回一条 4,000 Token 的结果，`tokenBudget` 被击穿，`guard.stop` 打出 `TOKEN_LIMIT`。表面看是「预算太紧」，实际是重试与长结果共同挤占了同一个池子。

修法不是简单调大预算，而是把三件事拆开：重试走独立配额并单独计费，长工具结果改成 Workspace 路径引用（[第 077 讲](/deep/workspace)），剩余额度在每步开头按「已用 + 预估下一步」动态判断。改完后同一任务 5 步、6,100 Token 收束，答案不变。

**每步开头的动态预算检查**

```js
const projected = used.tokens + estimateNext(messages)
if (projected > budget.tokens) return stop('TOKEN_LIMIT', { projected })
if (Date.now() - started > budget.wallClockMs) return stop('TIMEOUT')
if (retries.used >= retries.quota) return stop('RETRY_QUOTA')
// reason 区分四种终止，排障时才知道该调哪一项
```

> [第 024 讲](/tools/mini-agent-v1)把 `MAX_STEPS` 改成 2 导致参数错误场景被截断，是同一类冲突的最小复现。

<Quiz no="S-045" q="「让模型在提示词里写清楚别重复调用」为什么不够？" :options='["模型看不懂中文","提示词约束不是强制保证，长上下文下会被稀释","会多花 Token","工具不支持"]' answer="1" explain="所有硬约束都要有代码级实现，提示词只是辅助。" />
