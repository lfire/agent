---
title: 第 090 讲 · Excel / CSV 解析与数据质量检查
description: 能把结构化文件变成可计算的 DataFrame，并在分析前发现脏数据
---

<StageHeader stage="L11 · 多模态、数据与受控执行" level="★★★" time="35 分钟" goal="能把结构化文件变成可计算的 DataFrame，并在分析前发现脏数据" prereq="089" />

# 第 090 讲 · Excel / CSV 解析与数据质量检查

> 结构化数据不该进向量库，也不该整表贴进提示词。它应该被真实地读取、清洗、计算。

## 质量报告里每个数字都会改变结论

读取后先检查：列类型、缺失率、重复行、时间格式、异常值、枚举取值、单位一致性。把这些写成一份结构化质量报告，交给模型决定分析策略，而不是让模型自己「看着办」。

尤其注意「0 / 空 / NULL / 未填写」的语义差异，以及金额列的货币单位；这些细节会直接决定结论是否正确。

列类型决定能否求平均：金额列被读成 object（因为混了「—」），后续聚合会静默跳过整列。缺失率 12% 不是「删掉就行」——如果缺失集中在高客单价订单，直接算均值会把结论带偏。

重复行、时间格式、枚举取值、单位一致性，每一项都要进报告。尤其注意「0 / 空 / NULL / 未填写」的语义差异：0 是真实值，NULL 是未知，「未填写」可能是流程异常。把它们混为一类，是本季度销售额算错的常见原因。

报告交给模型的用途是「决定分析策略」，不是让它自己算。真实计算始终在 pandas / SQL 里完成，模型的输出只是一个策略选择。

一份质量报告的具体输出可以很朴素：{ rows: 12480, columns: { amount: `{ dtype: 'float64', missing: 0.12, unique: 934 }`, channel: `{ dtype: 'object', missing: 0, unique: 4 }` }, `duplicate_rows`: 37, `date_range`: ['2026-07-01','2026-09-30'] }。模型拿到这份结构后只需决定「缺失怎么处理、按哪个维度分组」，不需要也不应该自己数行数。

报告还要记录生成它的代码版本与时间：同一份 CSV 用不同解析选项（例如是否把「—」当缺失）会得到完全不同的 missing 率。把解析配置写进报告头，跨次比较才有意义。

## 分析之前先让脏数据现形

拿到一份 2 万行的销售 CSV，先跑六项检查：列名与编码、缺失率（每列 null 占比）、类型一致性（amount 列是否混了字符串）、重复行、异常值（负数金额、超出合理范围的日期）、以及主键唯一性。把结果写成一张数据质量报告，任一硬项不通过就先停下清洗，不要直接进分析。

一个真实事故：amount 列里有 37 行写成「1,299」带千分位逗号，解析成字符串后被求和函数静默跳过，报表少了约 4.8 万元，而图表看起来完全正常。修法是解析时显式声明类型并在转换失败时计入 rejects 计数，报告里必须出现「成功 19,963 行 / 拒绝 37 行」。

**带拒绝计数的结构化解析**

```js
const rows = [],
  rejects = []
for (const [i, r] of raw.entries()) {
  const amount = Number(String(r.amount).replace(/,/g, ''))
  if (!Number.isFinite(amount)) {
    rejects.push({ line: i + 2, reason: 'AMOUNT_NAN' })
    continue
  }
  rows.push({ ...r, amount })
}
if (rejects.length)
  report.warn({
    parsed: rows.length,
    rejects: rejects.length,
    sample: rejects.slice(0, 3)
  })
```

> 「静默跳过」是数据分析里最危险的行为；拒绝数必须进入产物契约。

## DataFrame 之后，计算必须由代码完成

模型不负责求和、分组、同比，它负责决定「要看哪个指标、按什么维度分组」。把 DataFrame 交给一个受控的 aggregate 工具，工具返回结构化结果 + 计算所用的行号集合；模型只组织语言。这样[第 093 讲](/multimodal/evidence-chart)才能把报告里的每个数字绑定到一次可复现计算。

验证方式：把同一份 CSV 的某 3 行改掉再跑一次，断言只有依赖这三行的数字发生变化、其余完全一致。做不到这一点，说明中间混进了模型估算值。

**最小质量检查**

```python
import pandas as pd

df = pd.read_excel(path)
report = {
    'rows': len(df),
    'columns': {
        c: {
            'dtype': str(df[c].dtype),
            'missing': round(df[c].isna().mean(), 3),
            'unique': int(df[c].nunique())
        } for c in df.columns
    },
    'duplicate_rows': int(df.duplicated().sum()),
    'date_range': [
        str(df['date'].min()),
        str(df['date'].max())
    ] if 'date' in df else None,
}
# 报告给模型；实际计算仍在 pandas / SQL 里完成
```

> 模型只负责决定算什么，不负责算。

<Quiz no="S-090" q="Agent 报告「本月销售额增长 20%」，最需要额外核对的是？" :options='["回答是否通顺","计算是否由真实代码执行，口径与单位是否一致","模型是否用了推理模式","是否配了图"]' answer="1" explain="数字必须可追溯到一次真实计算与明确的口径定义。" />

**质量报告最小字段**

| 字段 | 作用 |
| --- | --- |
| dtype / missing | 判断列类型与缺失率 |
| unique / `duplicate_rows` | 发现枚举异常与重复 |
| `date_range` | 确认统计口径的时间边界 |
| 单位一致性 | 防止金额列混用币种 |

**质量报告字段与它防住的错误**

| 字段 | 防住什么 | 发现异常后 |
| --- | --- | --- |
| dtype / missing | 类型误读、缺失偏差 | 先问用户口径 |
| unique / `duplicate_rows` | 枚举异常、重复计数 | 去重或标注 |
| `date_range` | 统计周期错位 | 确认时间边界 |
| 单位一致性 | 币种混用 | 统一换算 |

<Quiz no="S-090-B" q="CSV 里某金额列 12% 为空，第一步应该？" :options='["直接算平均并说明可能有误差","把缺失模式与口径写进质量报告，向用户确认处理策略","删除所有空行","让模型补一个合理值"]' answer="1" explain="缺失本身是业务信息；擅自填充或删除会把口径错误固化进结论。" />
