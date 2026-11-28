---
title: 第 040 讲 · RAG 评估：Recall@K / MRR / Faithfulness + 权限隔离
description: 能建一个最小评测集，把「检索」与「生成」分开量化，并验证权限过滤
---

<StageHeader stage="L4 · RAG 与知识工程" level="★★★★" time="45 分钟" goal="能建一个最小评测集，把「检索」与「生成」分开量化，并验证权限过滤" prereq="039" />

# 第 040 讲 · RAG 评估：Recall@K / MRR / Faithfulness + 权限隔离

> 「感觉答得不太准」没法指导优化。把链路拆成召回、排序、生成三段，各自有指标，才知道该改哪里。

## 三段指标各回答一个不同的问题

评测集要覆盖三类样本：有明确答案的、资料不足应拒答的、跨租户应被过滤的。只测第一类，会把一个会编造、会越权的系统评为高分。

`Recall@8` 问「正确片段有没有进前 8 条候选」：低说明分块、改写或 acl 过滤有问题，此时该改检索链路，不是改生成提示词。`MRR` 问「第一条正确结果排第几」：低说明融合顺序或精排有问题。

Faithfulness 问「答案里的结论能不能被引用片段支持」：Recall 很高但 Faithfulness 低，几乎总是生成约束、证据冲突处理或引用校验的问题。拒答正确率问「无依据的问题敢不敢说不知道」：低说明阈值过松或系统提示没写清。

权限隔离必须单独设成硬门禁，不参与加权平均。把它混进平均分，一次跨租户召回会被 99 次正常召回稀释，报表上完全看不出来——这是评测设计里最危险的一类错误。

为什么权限隔离要单列硬门禁？把它混进 Recall 或 Faithfulness 的平均分，一次跨租户召回会被 99 次正常召回稀释，报表上完全看不出来。

评测报告要能定位到具体样本：除了总分，输出每个 case 的六层分数与失败断言列表。这样「Faithfulness 掉了 3 分」能直接跳到是哪几条 case 的引用校验失败，而不是重新跑一遍全量。把报告与 `run_id`、数据版本、模型快照一起存档，跨版本比较才有意义。

## 把检索和生成分开量，才找得到根因

评测集 50 条，每条标注「相关块集合」与「标准答案要点」。检索侧看 `Recall@K`（正确块是否进前 K 条）、`MRR`（第一个正确块排在第几位）、权限过滤通过率；生成侧看答案要点覆盖率、引用有效率、拒答正确率。若 `Recall@5=0.92` 而答案覆盖率只有 0.71，问题在生成或精排；若 `Recall@5=0.55`，再怎么调提示词也没用。

一个具体复盘：某次上线后答案质量掉了 9 分，团队先怀疑模型升级，把提示词改了三版没起色；分开量化后发现 `Recall@5` 从 0.91 掉到 0.62，根因是文档导入时 `heading_path` 丢失导致分块边界错位。[第 099 讲](/production/trace-regression)的失败归因、[第 040 讲](/rag/rag-evaluation)的评测分层，价值都在于把「感觉变差了」变成「哪一层的哪个指标掉了」。

**最小评测集的一条样本**

```json
{
  "id": "rag-07",
  "question": "一线城市住宿上限是多少？",
  "relevant_chunks": [
    "policy:12:a3"
  ],
  "expected_points": [
    "600 元",
    "2026-11-01 起"
  ],
  "acl": [
    "t1"
  ],
  "must_refuse": false
}
```

> `must_refuse` 样本单独一组：资料不足时模型应当拒答，不能被算成答错。

## 把评测接进版本门禁

导入脚本每跑一次就重算 `Recall@K`、`MRR`、引用有效率，与上一版基线比较；任何指标下降超过阈值就阻断发布并打印具体哪些样本退化了。`examples/atlas/eval.mjs` 的 `gate(results, baseline)` 已经在做同构的事——逐维度比对，任一维下降超过 2 分返回 `{ pass:false, reason:'REGRESSION', dimension }`。RAG 侧只需把检索指标也塞进同一份 results。

还要单独验证权限：`assertAcl('t1')` 断言 t1 召回不到 p3，这条不变量每次导入都要跑。评测里最危险的不是分数略低，而是「分数正常但越权文档被召回」——平均分会把这类事故完全掩盖，所以硬指标必须单独设、单独断言、单独零容忍。

<EvalScorecard title="一套最小 RAG 评分卡" :items='[{"name":"Recall@8","score":84,"weight":3,"note":"正确片段是否出现在前 8 条候选里；低说明分块或改写有问题。"},{"name":"MRR","score":76,"weight":2,"note":"第一条正确结果的排名倒数；低说明精排或融合顺序有问题。"},{"name":"Faithfulness","score":71,"weight":3,"note":"答案中的结论能否被引用片段支持；低说明生成约束不够。"},{"name":"拒答正确率","score":68,"weight":2,"note":"无依据问题是否敢说不知道；低说明阈值过松。"},{"name":"权限隔离","score":90,"weight":3,"note":"跨租户文档是否被召回；这一项必须 100 分才允许上线。"}]' :threshold="75" />

**最小评测循环**

```ts
for (const case_ of dataset) {
  const hits = await retrieve(case_.question, case_.tenant)
  metrics.recall.push(containsGold(hits, case_.goldIds))
  metrics.acl.push(hits.every(h => h.acl.includes(case_.tenant)))
  const answer = await generate(case_.question, hits)
  metrics.faithful.push(await judge(answer, hits)) // 规则 + LLM-as-a-Judge
}
assert(metrics.acl.every(Boolean), '权限隔离未通过，禁止上线')
```

> 合规指标是硬门禁，不参与加权平均，一票否决。

<Quiz no="S-040" q="`Recall@8` 很高但 Faithfulness 很低，优先改哪里？" :options='["加大 TopK","换 Embedding 模型","加强生成约束与引用校验、检查片段是否互相冲突","降低拒答阈值"]' answer="2" explain="召回没问题却答错，问题在生成环节：约束、冲突证据处理或引用校验。" />

<StepBox title="固定 fixture 跑一次全链路" :steps='[{"title":"固定 fixture 跑一次全链路","body":"记录 Recall@8、MRR、Faithfulness","tip":"数据版本写进记录"},{"title":"人为把正确片段排到第 9 位","body":"观察 Recall 掉而 MRR 变化","tip":"定位是召回还是排序"},{"title":"把权限隔离单独设硬门禁","body":"不参与加权平均","tip":"一次越权即不通过"}]' />

**最小评测集要覆盖三类样本**

| 样本类型 | 期望行为 | 断言 |
| --- | --- | --- |
| 有明确答案 | 给出带引用的答案 | citations 全部有效 |
| 资料不足 | 明确拒答 | refused = true |
| 跨租户 | 不返回无权内容 | acl 过滤命中 |
| 引用幻觉 | 拦截 | `invalidCitations` = 0 |

<Callout type="tip" title="用第 2 组断言验证引用与拒答" text="跑 `node examples/atlas/run.mjs --stage=2`，三条断言分别覆盖带引用答案、资料不足拒答、跨租户隔离。想单独看一次召回，用[示例代码索引](/examples/)里的 `node --input-type=module -e` 写法调 `answerWithCitations()`。" />

<CheckList id="stage-accept-040" title="Recall@8 与 Faithfulnes" items="Recall@8 与 Faithfulness 分开报告|权限隔离一票否决|无依据问题能明确拒答" />

<Callout type="tip" title="构建可更新" text="构建可更新、可鉴权、可评估、会拒答的知识库" />

<Callout type="warn" title="只测「有明确答案」的样本" text="只测「有明确答案」的样本，一个会编造的系统也能拿高分；把权限隔离算进平均分，一次越权会被 99 次正常召回稀释。" />

<KnowledgeCard title="L4 阶段收束" points="分块与元数据决定可维护性|混合召回 + Rerank 是生产默认|有依据才回答，引用必须可校验|评测要拆段且权限一票否决" pitfalls="把实时数据塞进向量库|用下标当 chunk_id|只看最终答案不测召回" summary="知识层就绪，下一阶段把确定性交给 Runtime。" />
