---
title: 第 009 讲 · Token、分词与计费：一次请求成本怎么算
description: 能估算一次调用的 Token 与费用，并说出三个最有效的降本位置
---

<StageHeader stage="L1 · 大模型与上下文工程" level="★★" time="35 分钟" goal="能估算一次调用的 Token 与费用，并说出三个最有效的降本位置" prereq="007" />

# 第 009 讲 · Token、分词与计费：一次请求成本怎么算

> 上下文窗口不是「字数」，而是 Token 预算。所有 Agent 的成本、延迟与截断问题，最后都会回到这个单位上。

## Token 怎么数，成本怎么按步累积

L0 已经能判断该不该做 Agent，并跑通第一次调用。接下来把这次调用拆开：它花了多少 Token、哪些字段决定稳定性。

模型看到的是 tokenizer 切出的整数 ID。英文常见词往往一个 Token，中文一字通常 1–2 个 Token，标点、空格、代码缩进都会占位置。这也是为什么「看起来不长」的一段 JSON Schema 会悄悄吃掉几千 Token。

计费按输入 Token 与输出 Token 分别计价，输出通常更贵。Agent 的成本特殊之处在于：每一轮循环都会把**之前所有消息再发一遍**，所以第 N 步的成本近似是前 N 步历史之和，而不是常数。

英文里 `agent` 这类常见词通常是一个 Token，`extraordinary` 可能被切成 `extra` + `ordinary` 两个；中文一字常占 1–2 个 Token，标点、空格、换行也都算。所以「看起来不长」的一段 JSON Schema，实际可能吃掉几千 Token——每个字段名、每层括号、每个逗号都要计数。

更反直觉的是代码：`const x = 1;` 会被切成多个 Token，缩进空格也占位置。把一份 30 个工具的 schema 全部塞进请求，光工具定义就可能是 2000–4000 Token，比用户问题本身大一个数量级。

精确值一律以响应里的 usage 为准；工程上只需要一个粗估做告警，例如中文按字符数 × 1.3–1.5 估算，再用真实 usage 持续校准系数。

再补一条实测方法：拿同一段中文、同一段代码、同一段 JSON Schema 分别过 tokenizer，记录各自 Token 数与字符数之比。你会发现三者差别很大，于是「按字符数粗估」的系数必须按内容类型分别标定，而不是全站用一个 1.35。把这三个系数写进配置并随模型版本存档，换 tokenizer 时重跑一次即可。

## 把一次调用的钱算到小数点后六位

假设 system 提示词约 180 Token、用户问题 26 Token、工具声明 3 个共 210 Token、历史 4 条共 340 Token，输入合计 756 Token；模型输出 120 Token。按 `examples/atlas/fixtures.mjs` 里 `PRICE.in` 的口径，单次模型费用 = 756 × 单价 / 1e6，`eval.mjs` 的 `costBill(steps)` 就是用这个式子逐步骤累加，返回 `modelCostYuan`、`modelTokens`、`toolCalls`、retries、`p95Ms` 五个可直接对账的数。

但它只是**一次调用**。Agent 一轮任务通常有 3–6 次模型调用，且每次都要把之前所有 messages 重发一遍：第 n 次的输入包含前 n-1 次的全部输出与工具结果。所以 6 步任务的总输入不是 756×6，而是随步数近似平方增长。009 讲那条公式讲的就是这件事：`baseInput` × rounds + `perStepOutput` × `rounds(rounds-1)`/2。把 rounds 从 6 降到 4，输入 Token 大约能少四成——这是最有效的降本位置。

**用 `costBill` 做一次逐步骤归因**

```js
const steps = [
  { id: 1, tokens: 756, ms: 820, toolCalls: 1, retries: 0 },
  { id: 2, tokens: 1104, ms: 910, toolCalls: 1, retries: 1 },
  { id: 3, tokens: 1480, ms: 1240, toolCalls: 0, retries: 0 }
]
const bill = costBill(steps)
console.log(bill.modelTokens, bill.modelCostYuan, bill.p95Ms)
// breakdownByStep 能指出钱花在第几步，而不是只看总数
```

> `examples/atlas/eval.mjs` · [第 102 讲](/production/cost-latency)会用同一份账单定位「重试次数异常」这类隐性成本。

## 三个降本位置，按收益排序

第一位是减少轮次：合并能并行的工具调用（020 讲）、给循环设完成判据（044 讲）。第二位是缩短每轮输入：把常驻工具声明换成按需暴露、把长工具结果改成路径引用（077 讲 Workspace）、对历史做摘要（051 讲）。第三位才是换便宜模型或调小 `max_tokens`，收益通常不到前两项的三分之一，却最容易先被想到。

一个具体对照：某任务原样 6 步 18,400 输入 Token；把 3 个可并行的查询合并成 1 步后降到 4 步，再对 3 条长工具结果改成只回注摘要，总输入降到 7,900 Token，降幅 57%，答案质量在评测集上不变。注意验证方式：必须跑同一份回放集比对六个维度（097 讲），只凭「看起来差不多」降价，很容易把召回变差藏起来。

<ContextBudget title="先拖一拖滑块，感受预算怎么被吃掉" :limit="8192" />

**一个够用的成本估算函数**

```ts
type Price = { in: number; out: number } // 元 / 1M tokens

function estimate(
  baseInput: number,
  perStepOutput: number,
  price: Price,
  rounds: number
) {
  // 初始上下文每一轮都要重发：baseInput * rounds
  // 之前各轮的输出会在后续轮次里逐次累加：perStepOutput * (0 + 1 + ... + rounds-1)
  const cumulativeInput =
    baseInput * rounds + (perStepOutput * (rounds * (rounds - 1))) / 2
  const outputTokens = perStepOutput * rounds
  return {
    cumulativeInput,
    cost: (cumulativeInput * price.in + outputTokens * price.out) / 1e6
  }
}
```

> 初始上下文重发 N 次，历史输出按三角数累积；粗估用于选型与告警，精确值一律以响应里的 usage 为准。

**一次 8 步任务成本怎么长起来的**

| 步骤 | 本轮输入 Token | 累计输入 Token | 说明 |
| --- | --- | --- | --- |
| 1 | 1200 | 1200 | 系统提示 + 工具定义 + 用户问题 |
| 2 | 1320 | 2520 | 多了第 1 轮回复与工具结果 |
| 4 | 1560 | 5640 | 历史每轮都要重发 |
| 8 | 2040 | 12960 | 接近线性增长的输入总和 |

**三个最有效的降本位置**

| 位置 | 做法 | 副作用 |
| --- | --- | --- |
| 工具定义 | 只暴露当前任务需要的工具 | 能力变窄，需动态注册 |
| 历史消息 | 裁剪 + 摘要回写 | 可能丢失早期约束 |
| 检索片段 | 限制 `TopK` 与单块长度 | 召回不足时答案变差 |
| 输出 | 结构化、限制最大长度 | 复杂任务可能被截断 |

<Quiz no="S-009" q="一个 10 步的 Agent 循环，为什么成本远高于同样长度的 10 次独立问答？" :options='["输出 Token 单价比输入更贵","每步重发全部历史，输入近似按平方累积","工具调用按次数单独计费","长上下文会让模型自动降速"]' answer="1" explain="历史累积让输入变成「初始上下文重发 N 次 + 历史输出逐轮累加」，而不是 N 次彼此独立的请求。这也是长任务必须做消息裁剪、摘要与缓存的根本原因。" />

<Callout type="idea" title="为什么降本要按位置想" text="工具定义是每轮都重发的固定成本，裁剪一次，8 步就省 8 份；历史消息是随步数累积的增长成本，摘要回写能把它从线性压成近似常数；输出 Token 只按实际生成计费，限制最大长度只影响单次。先分清楚哪一类，再动手优化，否则很容易把力气花在只占 3% 的地方。" />
