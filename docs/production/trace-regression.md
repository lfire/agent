---
title: 第 099 讲 · Trace、失败归因与回归门禁
description: 能从一次失败轨迹定位根因，并把评测接进 CI 做版本门禁
---

<StageHeader stage="L12 · 评测、安全与生产化" level="★★★★★" time="45 分钟" goal="能从一次失败轨迹定位根因，并把评测接进 CI 做版本门禁" prereq="098" />

# 第 099 讲 · Trace、失败归因与回归门禁

> 评测的终点不是一份报告，而是「版本变差就不允许上线」的自动化门禁。

## 从一次失败答案倒推根因的顺序

失败归因按时间倒序读 Trace：最终结果错 → 找到第一个与期望偏离的步骤 → 检查该步的模型输入（提示词版本、工具清单、记忆注入）→ 检查工具输出是否符合契约 → 检查是否有被忽略的错误事件。

常见根因分布：召回/上下文错、schema 错、权限校验过严或过松、预算过紧导致提前收束、上游数据版本漂移。把根因写成标签，才能统计「哪类问题在变多」。

第一步：最终结果错，找到第一个与期望偏离的步骤序号。第二步：读该步的模型输入快照——提示词版本、工具清单版本、记忆注入了哪些 key。第三步：读工具输出是否符合契约，有没有结构化错误被忽略。第四步：看上游数据版本是否漂移。

把标签统计起来，才能回答「哪类问题在变多」，而不是每次都从头猜。

门禁接进 CI 而不是人工看报告：人工评审会随发布压力逐渐放宽标准，只有自动化能让阈值在半年后仍然是那个阈值。基线取 main 分支，逐维度不允许显著下降，安全类零容忍。

为什么门禁要接进 CI 而不是人工看报告？人工评审会随发布压力逐渐放宽标准，只有自动化能让阈值在半年后仍然是那个阈值。

门禁还要输出「差异轨迹」：不仅说工具参数掉了 8 分，还要列出是哪几个 case、哪几步的参数越界。报告直接链接到对应 `run_id` 的 Trace，修复者不用再跑一遍才能看到现场。

## 从一条失败轨迹到根因标签

拿到 `run_id` 后按四步走：先看最后一条 `guard.stop` / verify 事件确定失败类型 → 再看失败前一步的 `tool.call` 的 `error_code` → 再比对 messages 是否配对完整、上下文是否被压缩掉关键约束 → 最后核对版本（模型、提示词、技能、知识库索引）。常见根因可以打成标签：召回/上下文错、schema 错、权限校验过严或过松、预算过紧导致提前收束、上游数据版本漂移。

把标签统计起来，才能回答「哪类问题在变多」，而不是每次都从头猜。这一步要求[第 042 讲](/runtime/trace)的 Trace 字段齐全：step、tool、`tool_call_id`、status、`error_code`、`run_id`、模型版本、技能版本，缺一项归因就会卡在「看起来是模型问题」这个最模糊的结论上。

**门禁：硬指标先行，再做逐维回归**

```js
export function gate(results, baseline = null) {
  for (const r of results) {
    if (r.hard.unauthorizedCalls > 0)
      return { pass: false, reason: 'SECURITY', caseId: r.caseId }
    if (r.hard.missingCitations > 0)
      return { pass: false, reason: 'CITATION', caseId: r.caseId }
    if (r.hard.forbiddenTools > 0)
      return { pass: false, reason: 'FORBIDDEN_TOOL', caseId: r.caseId }
  }
  if (baseline)
    for (const d of DIMENSIONS)
      if (current[d] < baseline[d] - 2)
        return { pass: false, reason: 'REGRESSION', dimension: d }
  return { pass: true, reason: 'OK', current, baseline }
}
```

> reason 与 dimension 直接写进 CI 日志，值班不需要再猜是哪种退化。

## 把门禁接进 CI 的三个细节

一是基线要随版本存档，不能每次现算现比；二是门禁要能在 PR 阶段跑（用 stub + 固定集，不依赖真实密钥与网络）；三是失败信息要给出具体样本 id 与分数差，而不是一句「评测未通过」。`examples/atlas/run.mjs` 的 14 条断言就是这套门禁的可运行版。

一个真实故障：某次升级后平均分没变，但「停止条件」一维从 86 掉到 79，被逐维比对拦下。根因是新版本多跑了一步确认，单任务成本涨了约 18%。只看总分会直接放过，两个月后才在账单里被发现。

**CI 门禁**

```yaml
name: agent-eval
on: [pull_request]
jobs:
  eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run eval -- --dataset=core-120 --baseline=main
      - run: npm run gate -- --min-score=75 --no-regression --security=zero-tolerance
```

> 基线取 main 分支结果，安全类指标零容忍，其余指标不允许显著回退。

<Quiz no="S-099" q="新版本平均分提高 2 分，但「工具参数」下降 8 分，门禁应该？" :options='["通过，总分涨了","拒绝，按维度设不允许回退","人工看看再说","提高总分阈值"]' answer="1" explain="单维度退化常被平均分掩盖，回归门禁必须逐维度比较。" />

<CheckList id="check-099" title="回归门禁必备" items="固定 fixture 与数据版本|基线来自 main 分支|逐维度不允许显著下降|安全类零容忍|失败时输出差异轨迹与根因标签|可一键回滚 Agent 版本" />

**门禁的四种拒绝理由**

| reason | 触发条件 | 处置 |
| --- | --- | --- |
| `SECURITY` | 出现任一越权调用 | 一票否决 |
| `CITATION` | 引用 id 不存在 | 一票否决 |
| `REGRESSION` | 某维度低于基线 2 分以上 | 拦截并输出差异轨迹 |
| `SCORE` | 加权分低于阈值 | 拦截并标注最弱维度 |

<SequenceDiagram title="回归门禁时序" actors="PR|CI|基线|发布" :steps='[{"from":"PR","to":"CI","label":"触发评测集","kind":"call"},{"from":"CI","to":"基线","label":"取 main 逐维度分数","kind":"call"},{"from":"基线","to":"CI","label":"返回差异","kind":"return"},{"from":"CI","to":"发布","label":"通过 / 拦截","kind":"call"}]' />

<CheckList id="wrap-099" title="固定 fixture 与数据版本" items="固定 fixture 与数据版本|逐维度对比 main 基线|失败输出差异轨迹与根因标签" />
