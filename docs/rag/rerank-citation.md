---
title: 第 039 讲 · Rerank、引用溯源与资料不足拒答
description: 能实现「有依据才回答」的生成链路，并让每个结论带可点击来源
---

<StageHeader stage="L4 · RAG 与知识工程" level="★★★★" time="40 分钟" goal="能实现「有依据才回答」的生成链路，并让每个结论带可点击来源" prereq="038" />

# 第 039 讲 · Rerank、引用溯源与资料不足拒答

> 召回是「可能相关」，精排是「真的能回答」。再往后的生成环节，必须敢说「资料里没有」。

## 敢拒答是一条工程能力

Rerank 模型对「问题 + 候选片段」逐对打分，比向量相似度更准，但成本更高，所以只对前 20–50 条候选做。精排后若最高分仍低于阈值，就应拒答或转人工，而不是把低质片段塞给模型让它猜。

生成时要求逐条结论标注来源 `chunk_id`，输出后做一次「引用校验」：被引用的 id 必须真实存在于本次上下文，且结论句能被该片段支持。

精排后如果最高分仍低于阈值，正确动作是拒答或转人工，而不是把低质片段塞给模型让它猜。

生成阶段要求逐条结论标注来源 `chunk_id`。输出后必须做一次程序化引用校验：被引用的 id 是否真实存在于本次上下文、结论句能否被该片段支持。模型写出一个看起来很规范的 `[3]`，但上下文里只有两条片段时，这就是引用幻觉，应该拦截或降级。

还要处理证据冲突：两个片段给出不同生效日期的退款政策，按来源优先级与时间裁决；裁决不了就升级人工，不能让模型自己挑一个顺眼的。把这三步写进代码，拒答才会稳定发生，而不是碰运气。

拒答也要能度量：把「无依据问题」单独做成一组样本，断言 refused=true 且不出现任何 citation。很多系统上线后拒答率悄悄降到 0，原因是阈值被调低或被新提示词覆盖，而评测集里没有这类样本。把拒答率与误拒率一起监控，才知道系统是变大胆了还是变鲁莽了。

## Rerank（精排）放在哪一环

顺序是六步：先双路召回 50 条，再去重并做权限过滤，然后由 Rerank 对「问题 + 候选片段」逐对打分，取前 5 条生成答案并逐句附 `chunk_id`，接着用 `assertCitations()` 校验引用，最高分仍低于阈值就拒答。Rerank 比向量相似度准得多，但成本也高，所以只对前 20–50 条候选做，不要对全库做。

`examples/atlas/knowledge.mjs` 的 `answerWithCitations()` 把「引用」直接写进答案文本：`[1] …（chunk_id=…）`，随后 `assertCitations(answer, allowedIds)` 用正则抽出所有 id 并逐一比对允许集合。这样「答案里出现的每个依据」都是程序可校验的事实，而不是模型的一句自述。[第 093 讲](/multimodal/evidence-chart)「每个数字可追溯」用的是同一套思路。

**低分拒答，而不是把弱片段塞给模型猜**

```js
export function answerWithCitations(question, tenant) {
  const hits = retrieve(question, tenant)
  if (!hits.length)
    return {
      answer: '现有资料无法确定，建议转人工或补充材料。',
      citations: [],
      refused: true
    }
  return {
    answer: hits
      .map((h, i) => `[${i + 1}] ${h.text} (chunk_id=${h.chunk_id})`)
      .join('\n'),
    citations: hits.map(h => h.chunk_id),
    refused: false
  }
}
```

> [第 040 讲](/rag/rag-evaluation)的评测里，「资料不足拒答」是硬断言之一；拒答样本必须独立于正例样本。

## 引用校验挡住的三类幻觉

一类是编造 id：答案写了 `chunk_id=p9:88`，但 `allowedIds` 里根本没有。二类是张冠李戴：id 存在，却属于另一租户或另一版本的文档。三类是引用与结论不符：id 合法，但对应块里写的是「二线城市 400 元」，答案却说「600 元」。前两类 `assertCitations` 能直接拦住，第三类需要把结论与块内容一起送进规则或裁判模型比对（[第 098 讲](/production/judge)）。

把三类分别写成红队样本，比笼统地测「答案准确率」有用得多：第一、二类属于安全零容忍，任一发生就不允许发布；第三类计入质量维度，可以有分数但不能跌破基线。[第 097 讲](/production/eval-layers)的六层评分里，`missingCitations` 与 `unauthorizedCalls` 都是硬门禁，正是这个分级。

**带拒答的生成约束**

```ts
const top = await rerank(question, candidates, 20)
if (top[0].score < MIN_RERANK) {
  return {
    answer: '现有资料无法确定，建议转人工或补充材料。',
    citations: [],
    refused: true
  }
}
const context = top
  .slice(0, 6)
  .map((c, i) => `[${i + 1}] ${c.text}\n  (chunk_id=${c.id})`)
  .join('\n')
const answer = await llm(
  system('只依据给定片段回答；每个结论后标注 [n]；片段不足时明确说不知道。'),
  { context, question }
)
assertCitations(answer, top.slice(0, 6)) // 引用 id 必须存在
```

> 拒答不是失败，是可控性；它比编造一个看起来专业的答案更有价值。

<Quiz no="S-039" q="答案里出现了一个引用编号，但对应的 `chunk_id` 不在本次上下文里，说明？" :options='["引用格式没对齐","发生了引用幻觉，应拦截或降级","Rerank 分数太高","召回数量不足"]' answer="1" explain="引用校验是把「看起来可信」变成「确实可追溯」的最后一道程序化检查。" />

<Exercise title="动手：写一个引用校验器" task="输入答案文本与本次候选片段 id 列表，输出所有无效引用编号；当答案声称「已完成某动作」但 Trace 无对应事件时也报错。" hints="正则提取 [n] 或 `chunk_id`|动作声称与事实校验可以复用[第 046 讲](/runtime/result-verification)的思路" solution="parseCitations(answer).filter(id =&gt; !allowed.has(id))；配合 verifyClaims(answer, trace)。" explain="把校验器写成独立函数后，它还能复用到[第 046 讲](/runtime/result-verification)的结果校验：同一套「断言输出与事实对齐」的思路，只是证据来源从 chunk 变成 Trace 事件。" />

**精排分数落到四种动作**

| 情况 | 动作 | 输出形态 |
| --- | --- | --- |
| 最高分 ≥ 阈值 | 生成并逐条标注引用 | 带 citations 的答案 |
| 多条中分但互相矛盾 | 证据裁决或升级人工 | 列出冲突来源 |
| 全部低分 | 拒答 | 明确说资料不足 |
| 引用 id 不存在 | 拦截 | 不得输出该结论 |

**精排分数与动作**

| 最高分 | 动作 | 理由 |
| --- | --- | --- |
| ≥ 阈值 | 生成答案并逐条标注引用 | 证据充分 |
| 偏低但有多条 | 先做证据冲突裁决 | 可能互相矛盾 |
| 全部偏低 | 拒答或转人工 | 宁可说不知道 |

<Callout type="tip" title="带走一句话" text="带走一句话：精排决定「能不能答」，引用校验决定「敢不敢答」；两者都过才输出。" />
