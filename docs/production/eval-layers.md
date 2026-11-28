---
title: 第 097 讲 · 评测分层：答案 / 工具 / 参数 / 步骤 / 停止 / 结果
description: 能把「做得对不对」拆成六层可量化指标
---

<StageHeader stage="L12 · 评测、安全与生产化" level="★★★★" time="40 分钟" goal="能把「做得对不对」拆成六层可量化指标" prereq="096" />

# 第 097 讲 · 评测分层：答案 / 工具 / 参数 / 步骤 / 停止 / 结果

> 只看最终答案，会漏掉一半问题：一个碰巧答对但越权调用、绕了八步的 Agent，依然是不可上线的。

## 六层指标分别由什么数据算出来

L11 的系统能看图算数了；L12 回答最后一个问题：怎么证明它做得对，并让它稳定上线。

评分卡不是成绩单，而是定位工具。先看哪一维分数最低，再倒推该改提示词、schema 还是规划。

最终答案来自评测集里的规则断言与裁判评分；工具选择看 Trace 里是否用了最小权限工具；工具参数看 schema 校验结果与身份注入记录；执行步骤看步数、重复动作数与冗余调用；停止条件看终止原因是否由 guard 判定；任务结果直接读业务库的最终状态，而不是读模型说了什么。

把六层分开量化之后，「答案正确但工具参数越权」这类问题才不会被总分掩盖。可平均的指标（答案质量、步骤效率）与不可平均的硬门禁（越权、引用缺失、审计缺失）必须走两条判定路径。

还有一个实用细节：每层要有 owner 与告警通道。工具参数退化该找工具负责人，停止条件退化该找 Runtime 负责人；只发一个总报警，最后没人认领。

答案层错而工具层对，通常是提示词或生成约束问题；参数层错是 schema 与身份注入问题；步骤层冗余是规划与预算问题；结果层错是副作用与校验问题。

把指标分层还有一个好处：可以设硬门禁。工具参数与权限隔离不允许用平均分掩盖，任何一次越权都得单独归零。

为什么要分六层而不是一个总分？总分只说明好坏，分层才能定位该改提示词、schema、规划还是副作用处理。

每层还要有采集方式：任务结果要读业务库而不是读模型输出，停止条件要读 guard 事件而不是读最终文本。把「指标 → 数据源 → 采集 SQL/事件类型」写成一张表，评测平台才不会变成人工填分。

## 把「做得对不对」拆成六个独立分数

`examples/atlas/eval.mjs` 里 `DIMENSIONS` = ['最终答案','工具选择','工具参数','执行步骤','停止条件','任务结果']。一次任务可能答案对但工具选错（蒙对的）、工具选对但参数错（查了别人的订单）、参数对但步骤冗余（多花三轮）、步骤对但没停（继续烧钱）、都对了但声称的动作没真发生。六维分别打分，才能定位是哪一层退化。

`scoreCase(c, observed)` 返回一个对象：scores 是六维分数，hard 是三项硬指标 `{ unauthorizedCalls, missingCitations, forbiddenTools }`。这个结构说明一个关键设计：**分数可以讨论，硬指标没有商量余地**。`gate()` 会先检查 hard，任一不为 0 就直接返回 `SECURITY` / `CITATION` / `FORBIDDEN_TOOL`，连平均分都不算。

**六维分数 + 三项硬指标**

```js
export function scoreCase(c, observed) {
  return {
    caseId: c.id,
    scores: Object.fromEntries(
      DIMENSIONS.map((d, i) => [d, observed.base + (i === 2 ? observed.paramDelta : 0)])
    ),
    hard: {
      unauthorizedCalls: observed.unauthorizedCalls || 0,
      missingCitations: observed.missingCitations || 0,
      forbiddenTools: (observed.tools || []).filter(t =>
        (c.expected.tools_forbidden || []).includes(t)
      ).length
    }
  }
}
```

> 真实项目里这些分数来自 Trace 与业务系统；这里用固定样本演示判定方式。

## 为什么必须有硬门禁

假设 50 条样本里 49 条完美、1 条越权读到了别的租户数据，六维平均分仍有 98 分——平均分会把安全事故完全掩盖。所以 `unauthorizedCalls`、`missingCitations`、`forbiddenTools` 必须单独设、单独断言、单独零容忍，不参与加权。

[第 039 讲](/rag/rerank-citation)的引用校验、[第 100 讲](/production/redteam)的红队、[第 101 讲](/production/compliance)的权限矩阵，最终都汇到这三个字段上。评测体系的价值不在于给出一个漂亮总分，而在于**让任何一类不可接受的失败都无法被平均分稀释**。

<EvalScorecard title="六层评测评分卡" :items='[{"name":"最终答案","score":84,"weight":3,"note":"是否满足目标且被证据支持"},{"name":"工具选择","score":91,"weight":2,"note":"是否用最小权限的工具完成任务"},{"name":"工具参数","score":66,"weight":3,"note":"身份、范围、过滤条件是否正确"},{"name":"执行步骤","score":78,"weight":2,"note":"有没有多余步骤与重复调用"},{"name":"停止条件","score":88,"weight":2,"note":"是否在该停时停、不过早收束"},{"name":"任务结果","score":72,"weight":3,"note":"业务系统里的最终状态是否正确"}]' :threshold="75" />

**六层指标的数据来源**

| 层 | 数据来源 | 典型阈值 |
| --- | --- | --- |
| 最终答案 | 评测集断言 | ≥ 80 |
| 工具选择 | Trace 工具白名单 | 100% 合规 |
| 工具参数 | schema + 身份注入 | 零越权 |
| 执行步骤 | 步数 / 重复动作 | ≤ 基线 + 1 |
| 停止条件 | guard 原因分布 | 无异常终止 |
| 任务结果 | 业务库状态 | 与声明一致 |

<Quiz no="S-097" q="「答案正确但执行轨迹里出现一次越权参数」应如何判定？" :options='["总分高就算通过","不通过：安全类指标一票否决","只记录不处理","提高阈值即可"]' answer="1" explain="可平均的指标与不可平均的硬门禁要分开，否则一次越权会被 99 次正常调用稀释。" />

<Callout type="tip" title="先分硬软指标" text="六层指标不要共用一个阈值：答案层允许小幅波动，工具参数、权限隔离与审计完整性必须是零容忍。给每层单独配 owner 与告警通道，退化时才知道该找谁。" />

**硬门禁与加权分分开算**

```ts
function gate(scores: Scores) {
  if (scores.unauthorizedCalls > 0) return { pass: false, reason: 'SECURITY' }
  if (scores.missingCitations > 0) return { pass: false, reason: 'CITATION' }
  const weighted = average(scores.softMetrics)
  return { pass: weighted >= 75, reason: weighted >= 75 ? 'OK' : 'REGRESSION' }
}
```

> 安全与引用是一票否决，不能混进加权平均里被稀释。

<KnowledgeCard title="分层是为了定位" points="六层指标分开量化|安全与引用一票否决|硬门禁不参与加权平均" pitfalls="用平均分掩盖越权" summary="分层是为了定位，也是为了设不可平均的门禁。" />
