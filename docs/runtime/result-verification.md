---
title: 第 046 讲 · 结果校验：空结果、证据冲突、幻觉动作
description: 能在执行层加入校验器，区分「结果不好」和「结果根本没发生」
---

<StageHeader stage="L5 · Agent Runtime 与执行控制" level="★★★★" time="35 分钟" goal="能在执行层加入校验器，区分「结果不好」和「结果根本没发生」" prereq="045" />

# 第 046 讲 · 结果校验：空结果、证据冲突、幻觉动作

> 模型说「已为您退款」不等于退款发生了。校验器要把语言声称和真实状态对齐。

**四类需要拦截的情况**

| 情况 | 表现 | 校验方式 |
| --- | --- | --- |
| 空结果 | 工具返回 [] 却给出肯定回答 | 要求结论绑定到具体记录 |
| 证据冲突 | 两个来源给出不同状态 | 按来源优先级与时间裁决，或升级 |
| 幻觉动作 | 回答声称已执行但无对应 Trace | 比对 `tool.call` 事件与最终答案 |
| 部分成功 | 3 个写操作只成功 2 个 | 状态机 + 补偿，不能整体宣称成功 |

**答案与轨迹对齐**

```ts
function verify(answer: string, trace: TraceEvent[]) {
  const claimed = extractActions(answer) // 「已退款」「已发送」
  for (const c of claimed) {
    const ev = trace.find(
      e => e.type === 'tool.call' && e.tool === c.tool && e.status === 'ok'
    )
    if (!ev) throw new VerificationError('CLAIM_WITHOUT_EVIDENCE', c)
  }
  return true
}
```

> 校验器读的是应用侧事实，不是模型自评。

**校验失败时的输出策略**

| 失败类型 | 能否输出原答案 | 替代输出 |
| --- | --- | --- |
| 空结果 | 否 | 说明未查到记录 |
| 证据冲突 | 否 | 列出冲突来源并转人工 |
| 幻觉动作 | 否 | 改为「操作未执行」并触发恢复 |
| 部分成功 | 否 | 逐项列出成功与失败 |

## 四种结果不对要分开处理

空结果：工具返回 []，模型却说「查到了三条记录」——要求每条结论绑定到具体记录 id。证据冲突：两个来源给出不同订单状态——按来源优先级与时间戳裁决，裁决不了就升级。

幻觉动作：答案写「已为您退款」，Trace 里根本没有 refund 的成功事件——用 `extractActions` 从答案里抽取动作声称，逐条比对 `tool.call` 事件。部分成功：三个写操作成功两个——这是最危险的一类，因为模型往往给出整体成功的话术。

把最终答案的模板交给程序按「全部成功 / 部分成功 / 失败」三种情况生成，比让模型自由措辞可靠得多。校验器读的是应用侧事实，不是模型自评；放在输出前的统一收口处，新增工具时才不会漏掉。

校验器要在漏报与误报之间找平衡：把「已退款」这类声称一律拦下很安全，但「已查询」这种中性描述可能也被误判成动作。做法是维护一张动作动词表与白名单短语，并对每条拦截写一条结构化的 `VERIFICATION_SKIPPED` 事件；每月抽样回看被拦答案，把误报短语加进白名单，漏报样本则补进动词表。有反馈回路，校验器才不会越用越松或越用越紧。

`extractActions` 不要只写正则：先维护动作动词表（退款、发送、删除、导出、提交），再排除否定与将来时（「不建议退款」「将要发送」），最后把命中项与 `tool.call` 事件比对。每月抽样回看误报，把「已查询」这类中性词加入白名单。

校验器要放在输出前的统一收口处，而不是每个工具里各写一份。这样新增工具时不会漏掉校验，也方便把「拦截了什么、放行了什么」记进 Trace，作为[第 099 讲](/production/trace-regression)失败归因的输入。

校验器还要防「过度拦截」：把每次 `CLAIM_WITHOUT_EVIDENCE` 的答案与其实现在的业务状态一起抽样回看，确认不是动词表漏了同义写法。校验器一旦误报率高，团队就会把它关掉，安全边界随之消失。误报率本身也该是指标。

## 空结果、证据冲突、幻觉动作要分开处理

空结果：工具返回 { ok:true, value:[] }，容易被误当成「查过了、没问题」。要区分「没查到」与「查到了但为空」——[第 033 讲](/rag/why-rag)的拒答逻辑就是靠这个区分。证据冲突：两个工具对同一订单给出不同状态，不能让模型挑一个顺眼的，应带上时间戳与来源让规则按「最新且可信」选，或明确转人工。幻觉动作：答案声称已退款但 Trace 里没有成功事件，atlas/`runtime.mjs` 的 `CLAIM_WITHOUT_EVIDENCE` 直接抛错。

三类失败的共同点是：**答案文本本身看起来都很正常**。所以校验必须发生在文本之外——查 Trace、查产物文件、查状态机。这也是为什么[第 042 讲](/runtime/trace)要求 Trace 字段齐全：校验器没有证据可用，就只能退化成「再问一次模型」，那就又回到概率系统里了。

## 校验器自己也要有反馈回路

[第 098 讲](/production/judge)用 LLM-as-a-Judge 做主观维度评分时，也要做同样的校准：先抽 50 条人工标注，量出裁判与人的一致率，再决定哪些维度能用裁判、哪些必须用规则。规则和裁判的分工，是[第 097 讲](/production/eval-layers)六层评分里最实操的一环。

**把三类校验写成可返回的枚举**

```js
function verify(reply, trace, artifacts) {
  if (/已退款|已发送/.test(reply.content || '') && !trace.hasOk('refund'))
    return { ok: false, code: 'CLAIM_WITHOUT_EVIDENCE' }
  if (trace.emptyResults && !reply.refused)
    return { ok: false, code: 'EMPTY_AS_SUCCESS' }
  if (conflicting(trace.sources)) return { ok: false, code: 'EVIDENCE_CONFLICT' }
  if (!artifacts.every(a => a.exists && a.schemaOk))
    return { ok: false, code: 'ARTIFACT_INVALID' }
  return { ok: true }
}
```

> 返回 code 而不是布尔值，[第 047 讲](/runtime/failure-recovery)才能按 code 选恢复策略。

<Quiz no="S-046" q="答案说「已发送邮件」，但 Trace 里只有一次失败的 `SMTP` 调用，正确处理是？" :options='["让模型重写更委婉的措辞","拦截答案并改为「发送失败」，触发失败恢复","忽略，用户不会发现","把 temperature 调低重试"]' answer="1" explain="声称与事实不符属于幻觉动作，必须在输出前拦住。" />

<Callout type="warn" title="部分成功最危险" text="三个写操作成功两个时，模型往往给出整体成功的话术。把每步状态写成结构化事件，最终答案由程序按「全部成功 / 部分成功 / 失败」三种模板生成，不让模型自由措辞。" />
