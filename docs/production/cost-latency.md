---
title: 第 102 讲 · 成本与延迟：缓存、批处理、模型路由
description: 能定位一次 Agent 任务的成本与延迟构成，并给出可验证的优化
---

<StageHeader stage="L12 · 评测、安全与生产化" level="★★★★" time="40 分钟" goal="能定位一次 Agent 任务的成本与延迟构成，并给出可验证的优化" prereq="101" />

# 第 102 讲 · 成本与延迟：缓存、批处理、模型路由

> 优化前先测量。Agent 的开销由模型、工具、重试与上下文重复发送共同决定。

## 成本突然翻倍按这个顺序查

缓存命中率值得单独监控：稳定的 system 前缀与工具清单放在最前面，命中 KV cache 后同样的任务可能省下大半输入成本。把时间戳写进 system 这类前缀频繁变动的做法，会让缓存全部失效。

一次成本翻倍排查的数字表：周一平均每任务 8 步、input 累计 9400 Token；周三变成 14 步、19600 Token。按步拆开后发现第 6 步起每轮多了约 900 Token，来源是新增的检索工具返回整段 HTML；同时 `retryCount` 从 0.2 升到 1.8，说明外部接口抖动又放大了一次。

修复动作对应两个位置：给检索结果加 DOM 瘦身与长度上限（[第 095 讲](/multimodal/browser-terminal)），给外部接口加退避与熔断（[第 103 讲](/production/reliability)）。修复后再跑同一份评测集，断言平均步数、cumulative tokens 与 `retryCount` 三项都回到基线附近，才算真的降本，而不是只把账单口径改了。

成本告警建议分三档：单任务超过基线 1.5 倍记 warning 并采样 Trace；超过 2 倍触发自动降级（裁剪检索、切小模型）；连续 10 个任务都超 2 倍则暂停该租户的高自主度任务并通知值班。三档都绑定动作，才不会出现「告警天天响、没人处理」；每档还要能一键关掉，避免降级策略本身变成新的故障源。

成本归因可以直接落在一条查询上：按 `run_id`、tenant、`task_type`、model、`cache_hit` 分组，算 `sum(prompt_tokens)`、`sum(completion_tokens)`、`avg(retry_count)`。再加一条「本组成本 / 基线成本」比值。报表每周跑一次，长尾任务自然浮出来；没有这些维度，只能看到总数涨了，却不知道该找谁。

按租户做成本归因，能发现「少数高频任务吃掉大半预算」这类长尾问题。账单维度至少要有 `run_id`、tenant、`task_type`、model 与 `cache_hit`；缺任何一项，优化就只能靠猜。

账单还要能按「步」下钻：点击第 6 步看到该步的完整请求摘要与工具返回长度，才能判断是历史累积还是单次超长。只给汇总数字的看板，优化时仍然只能靠猜。把 `breakdownByStep` 做成可展开的表格。

## 把一次任务的钱和秒数拆开看

拿到账单先做三问：哪一步的上下文最重（通常是被反复重发的长工具结果）、retries 是否异常（说明参数校验或恢复策略有问题）、`P95` 落在等待模型还是等待工具。三个答案分别对应不同的优化动作，不必背字段名。

一个具体优化：某任务 6 步、18,400 输入 Token、`P95` 8.2s。账单显示第 3 步一条 SQL 结果占 6,200 Token 且被后续每一步重发；改成 Workspace 路径引用后降到 7,900 Token，`P95` 降到 5.4s，质量分数不变。这类优化只有在**按步骤拆分**的账单上才看得见；只看总数会误以为是模型太贵。

**优化前后都要过同一份门禁**

```js
const before = costBill(beforeSteps),
  after = costBill(afterSteps)
console.log({
  tokenSaving: 1 - after.modelTokens / before.modelTokens,
  p95Before: before.p95Ms,
  p95After: after.p95Ms
})
const verdict = gate(afterResults, baseline) // 六维不得退化
if (!verdict.pass) rollbackOptimization()
```

> 没有 `gate()` 兜底的降本优化，就是把质量事故延后到账单结算那天。

## 缓存、批处理、路由各自的适用条件

提示词缓存适合长而稳定的 system 前缀（工具声明、政策全文），命中后输入成本大幅下降，但要求前缀逐字节稳定——把动态时间戳插进 system 会让缓存全部失效。批处理适合离线任务，用吞吐换延迟，不能用在交互路径。模型路由（[第 015 讲](/llm/model-routing)）适合任务复杂度差异明显的场景。

三者都会改变延迟分布，因此要同时看 P50 / `P95` / P99 而不是只看平均值。[第 103 讲](/production/reliability)的 SLO 会把延迟拆成队列等待、模型、工具三段，才能判断优化到底该做在哪一段。

<ContextBudget title="先看预算构成" :limit="16384" />

**成本归因维度**

| 维度 | 用途 |
| --- | --- |
| `run_id` | 定位单次任务 |
| tenant | 发现长尾租户 |
| model / `cache_hit` | 判断缓存是否失效 |

**常见优化手段**

| 手段 | 作用 | 验证指标 |
| --- | --- | --- |
| 稳定前缀 + 缓存 | 降低重复输入成本 | `cache_hit_rate`、`prompt_tokens` |
| 模型路由 | 简单任务用小模型 | 单次成本、答案质量不回退 |
| 并行工具 / 批处理 | 压缩墙钟时间 | `P95` 延迟 |
| 减少重试与冗余步骤 | 同时降本降延迟 | 平均步数、重复动作数 |
| 裁剪与摘要 | 控制长任务输入增长 | 每步 cumulative tokens |

**按 `run_id` 聚合成本**

```ts
const bill = await meter.byRun(runId)
report({
  model: bill.modelTokens * price.model,
  tools: bill.toolCalls * price.toolAvg,
  retries: bill.retryCount, // 重试是最容易被忽视的隐藏成本
  p95: bill.p95LatencyMs,
  breakdownByStep: bill.steps.map(s => ({ step: s.id, tokens: s.tokens, ms: s.ms }))
})
```

> 没有按步骤拆分，就只能看到「变贵了」，看不到「哪一步变贵了」。

**常见优化手段的验证指标**

| 手段 | 作用 | 验证指标 |
| --- | --- | --- |
| 稳定前缀 + 缓存 | 降低重复输入 | `cache_hit_rate`、`prompt_tokens` |
| 模型路由 | 简单任务用小模型 | 单次成本 + 质量不回退 |
| 并行 / 批处理 | 压缩墙钟时间 | `P95` |
| 减少重试与冗余 | 同时降本降延迟 | 平均步数、重复动作数 |

<Quiz no="S-102" q="长任务成本突然翻倍，最先该查的是？" :options='["模型供应商上调了单价","平均步数、重复动作与分步 Token","前端样式做了一次改版","并发用户数突然上升"]' answer="1" explain="历史重复发送与重试放大，通常比单价变化影响大得多。" />
