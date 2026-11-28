---
title: 第 093 讲 · 图表、依据与每个数字可追溯
description: 能让报告里的每个数字与图表都绑定到一次可复现的计算
---

<StageHeader stage="L11 · 多模态、数据与受控执行" level="★★★★" time="35 分钟" goal="能让报告里的每个数字与图表都绑定到一次可复现的计算" prereq="091 / 092" />

# 第 093 讲 · 图表、依据与每个数字可追溯

> 一张好看的图如果无法追溯到查询，就是一张装饰画。可信分析报告要有证据链。

## 一个数字从定义到图表留下哪些痕迹

每个指标记录：`metric_id`、自然语言定义、SQL 或代码、执行时间、数据版本、结果值、单位。图表由这份结构化结果渲染，而不是让模型直接画 SVG。

回答里的每个数字都引用 `metric_id`；用户点开就能看到「这个数是怎么算出来的」。这同时也是评测 Faithfulness 的依据。

metric 记录至少包含：id、自然语言定义、SQL 或计算代码、执行时间、数据版本、结果值、单位、证据来源、图表配置。缺任何一项，「这个数怎么算出来的」就只能靠人回忆。

回答里每个数字引用 `metric_id`，用户点开就能看到 SQL、执行时间与 orders@v12 这样的数据版本。图表由这份结构化结果渲染，而不是让模型生成整段绘图代码——配置可被校验、可被复现，也更容易做视觉回归。

评测 Faithfulness 时，断言「答案里的每个数字都有对应 metric 且值一致」比让裁判模型读答案流畅度可靠得多。可追溯性造假不了，这是把「看起来专业」变成「确实可信」的关键。

把可追溯性写成 CI 断言：报告生成后解析所有数字，逐条查 metric 表，断言 claims.every(c => c.metricId && metric.value === c.value)。再加一条「SQL 与数据版本必须同时存在」。这样「图表好看」无法通过门禁，只有证据链齐全才能发布。断言失败时输出缺失的 `metricId` 列表，修复成本很低。

metric 还要有「口径变更」记录：把「有效订单排除已取消」改成「包含已取消」是业务决策，若不留痕，同一 `metric_id` 前后数值不可比。给口径文本也做版本化，数值突变时能立刻查到是口径变了还是数据变了。

## 让报告里每个数字都能点回一次计算

产物契约：每个数值字段带 { value, unit, `source_ref`, `computed_by`, inputs[] }。例如 { value: 18.4, unit:'%', `source_ref`:'workspace://r-7/yoy@v2.json#q4', `computed_by`:'aggregate@1.2', inputs:`['sales@2026Q4.csv','baseline@2025Q4.csv']` }。图表绑定的不是手填的数字，而是这个引用；渲染时从产物读取值。

这样[第 069 讲](/workflow/redo-version)的局部重做才有意义：上游数据版本变了，按 inputs 反查哪些数字与图表受影响，只重算那些。若数字是模型在文本里随手写下的，任何版本变化都只能整篇重生成。

**数字与依据绑定的产物结构**

```json
{
  "metric": "yoy_growth",
  "value": 18.4,
  "unit": "%",
  "computed_by": "aggregate@1.2",
  "source_ref": "workspace://r-7/yoy@v2.json#q4",
  "inputs": [
    "sales@2026Q4.csv",
    "baseline@2025Q4.csv"
  ],
  "row_set": [
    12,
    13,
    14,
    15
  ]
}
```

> `row_set` 让「这个数字用了哪几行」可复算，是审计与复核的最小证据。

## 图表之前先过三条断言

① 所有展示数值都能在产物里找到 `source_ref`；② 用 inputs 现算一次，与 value 的误差在容差内；③ 单位、时间范围、口径（含税/不含税）与标题一致。三条任一不过就不出图，改为显示「数据校验未通过」。

最常见的静默错误不是算错，而是口径错：同比用了含税销售额作分子、不含税作分母，数字本身各自都能复算，合起来却毫无意义。所以 inputs 里要带版本与口径标记，[第 090 讲](/multimodal/tabular)的数据质量报告也要把口径列为必检项。

## 口径错了，两个数各自都能复算

故障复盘：报告写「同比增长 18.4%」，分子用含税销售额、分母用不含税基线。按 inputs 分别现算，分子和分母都能对上各自的数据源，误差为 0，所以[第 093 讲](/multimodal/evidence-chart)的前两条断言全部通过；直到人工复核才发现口径不一致。数字本身没错，比较不成立。

修法是给每个 input 带口径标记：`{ ref, tax_mode:'incl'|'excl', currency, period }`，并在出图前加第三条断言——参与同一计算的 inputs 口径必须一致，不一致直接拒答「口径冲突」。[第 090 讲](/multimodal/tabular)的数据质量报告也要把口径列为必检项，不能只查缺失率和类型。

**出图前的第三条断言：口径一致**

```js
const modes = new Set(metric.inputs.map(i => i.tax_mode))
if (modes.size > 1)
  return { ok: false, code: 'UNIT_OR_BASIS_CONFLICT', detail: [...modes].join(' vs ') }
// 通过后才允许渲染图表；否则显示「数据校验未通过」
```

> 把 code 写进 Trace：这类错误不会体现在分数上，只能靠结构断言拦。

**指标记录结构**

```ts
const metric = {
  id: 'm_refund_rate_2026Q2',
  definition: '退款订单数 / 有效订单数，按支付时间归期',
  sql: [
    "SELECT SUM(CASE WHEN status='refunded' THEN 1 ELSE 0 END)",
    '  * 1.0 / COUNT(*) AS refund_rate',
    "FROM orders WHERE paid_at >= '2026-04-01'",
    "  AND paid_at < '2026-07-01'"
  ].join(' '),
  executed_at: Date.now(),
  data_version: 'orders@v12',
  value: 0.0372,
  unit: 'ratio',
  evidence: ['chunk:policy#12', 'table:orders'],
  chart: { type: 'line', x: 'month', y: 'refund_rate' }
}
```

> 图表配置是数据，不是模型生成的一段绘图代码。

<Quiz no="S-093" q="报告里的一个数字找不到对应 `metric_id`，说明？" :options='["图表配色还不够美观","结论不可追溯，应拦截或标注","数据版本落后了一天","模型 temperature 设得过高"]' answer="1" explain="可追溯性是可验证交付的底线，不能用「看起来合理」替代。" />

<Callout type="idea" title="图表配置也是数据" text="让模型输出图表类型与字段映射，由前端渲染；不要让模型生成整段绘图代码。配置可被校验、可被复现，也更容易做视觉回归。" />

**metric 字段与它支撑的动作**

| 字段 | 支撑 | 缺失后果 |
| --- | --- | --- |
| definition / sql | 复核口径 | 口径争议无法裁决 |
| `data_version` | 解释数值变化 | 分不清系统还是数据变了 |
| `executed_at` / value / unit | 对账 | 单位混淆 |
| chart | 前端渲染 | 模型即兴画 SVG |

<ConceptDiagram type="flow3" title="一条结论的证据链" labels="metric 定义与口径|只读 SQL 真实计算|图表 + 引用编号" caption="从 metric 定义到图表与引用，每一步都可点开回看" />

<Callout type="tip" title="带走一句话" text="带走一句话：图表是数据的呈现，不是模型的即兴创作；每个数字都要有 `metric_id`。" />
