---
title: 第 056 讲 · Agentic RAG：按需检索、多轮补查与证据判断
description: 能把 RAG 从一次性前缀升级成由 Agent 决策的检索循环
---

<StageHeader stage="L6 · 上下文、记忆与会话" level="★★★★" time="45 分钟" goal="能把 RAG 从一次性前缀升级成由 Agent 决策的检索循环" prereq="055 / 040" />

# 第 056 讲 · Agentic RAG：按需检索、多轮补查与证据判断

> 固定「检索 5 条 → 生成」在复杂问题上会失败。让 Agent 自己决定要不要再查、查哪里、什么时候够，是知识层与运行时的合流。

<AgentLoop title="一次多轮补查" :steps='[{"kind":"thought","label":"问题涉及两个季度的政策差异","detail":"判断一次检索不够"},{"kind":"action","label":"retrieve(policy, Q2)","detail":"先查一个子问题"},{"kind":"observation","label":"找到 Q2 条款，未覆盖 Q3","detail":"证据不完整，继续补查"},{"kind":"action","label":"retrieve(policy, Q3)","detail":"定向补查，而不是重复全库搜索"},{"kind":"thought","label":"两条证据冲突，需按生效日期裁决","detail":"证据判断而非生成判断"},{"kind":"final","label":"带两条引用回答差异","detail":"完成判据满足"}]' :budget="8" />

**让检索成为工具**

```ts
const tools = [
  {
    name: 'retrieve',
    schema: {
      query: string,
      scope: enum(['policy', 'manual', 'ticket']),
      topK: number
    },
    exec: searchIndex
  },
  {
    name: 'evidence_check',
    schema: { claim: string, chunk_ids: string[] },
    exec: verifySupport
  }
]
// 完成判据：每个结论都有支持片段，且没有未解决的冲突
const done = state => state.claims.every(c => c.supported) && !state.conflicts.length
```

> 把「够不够」写成程序判据，检索循环才不会变成无限补查。

## 检索从一次性前缀变成工具

固定「检索 5 条 → 生成」在复杂问题上会失败：问题跨两个季度、涉及两份互相矛盾的政策，一次召回根本不够。把 retrieve 和 `evidence_check` 注册成工具，让 Runtime 自己决定要不要补查、查哪里、什么时候够。

但「够不够」必须写成程序判据：`state.claims` 每条 supported、`state.conflicts` 为空、且补查轮次小于上限。让模型自己觉得「还差一点」，几乎必然导致无限补查。给每轮记录「本轮新增证据数」，连续两轮为 0 就停止并输出已找到的材料。

这样知识层与运行时就合流了：[第 040 讲](/rag/rag-evaluation)的引用校验、[第 045 讲](/runtime/budget)的预算守卫、[第 046 讲](/runtime/result-verification)的证据冲突处理，都在这个循环里被复用，而不是重新发明一套。

Agentic RAG 最容易踩的坑，是把「检索次数」当成「证据充分度」。补查三轮、每轮都换了个说法问同一件事，证据数没有增加，成本却翻了倍。所以判据里必须有「本轮新增证据数」这一项，而不只是轮次上限。把它和 `claims.supported`、conflicts 一起写进状态，循环什么时候停就完全由数据决定。

补查工具也要有超时与返回上限，否则一次 retrieve 返回 50 条片段会把预算吃满，后续所有判据都失效。把 retrieve 注册成工具时，schema 里就要限制 `topK` 上限与单片段长度，并在 Trace 里记录本轮实际返回条数。

## 从一次性前缀到按需检索循环

传统 RAG 在任务开始前检索一次、把结果固定拼进上下文；Agentic RAG（由 Agent 决策的按需检索）把「检索」变成一个可调用的工具，模型可以在第 3 步发现证据不足时再查一次、换个问法查、或对冲突来源补查。`examples/atlas/tools.mjs` 里注册的 retrieve 工具就是它的入口。

具体轨迹：用户问「为什么这笔报销被拒」——第 1 步 `retrieve('报销被拒原因')` 召回政策条款；第 2 步发现条款里提到「需附审批记录」，模型主动 `retrieve('9527 审批记录')`；第 3 步证据齐了才生成答案并附引用。三次检索由模型基于观测决定，而不是预先写死。

**把检索注册成可循环调用的工具**

```js
register('retrieve', {
  schema: {
    type: 'object',
    properties: { query: { type: 'string' } },
    required: ['query']
  },
  run: async a => ({ query: a.query })
})
// Runtime 循环里：证据不足 → 再提一次 retrieve → 回注 → 再判断
```

> [第 038 讲](/rag/query-rewrite)的 Query Rewrite、[第 039 讲](/rag/rerank-citation)的拒答，都可以在这个循环里按需触发。

## 按需检索的三个新风险

一是无止境补查：模型每轮都觉得「还差一点」，需要给检索工具单独配额（例如最多 3 次）并计入[第 045 讲](/runtime/budget)的预算。二是证据判断：多轮召回的结果可能互相矛盾，要在收束前做一次来源一致性校验（[第 046 讲](/runtime/result-verification)）。三是成本：每多一轮检索就多一次模型调用 + 一轮上下文重发，[第 102 讲](/production/cost-latency)的账单里要能按「检索次数」拆出来。

把这三个风险和收益一起量：在评测集上比较「固定一次检索」与「最多三次按需检索」的答案覆盖率、平均检索次数、单次成本。多数业务里收益出现在长尾复杂问题上，因此同样建议挂触发条件——首轮召回分数足够高时不进入补查循环。

<Callout type="warn" title="补查也会死循环" text="给补查设一个显式计数器：每轮 retrieve 前检查 rounds &lt; `MAX_ROUNDS`，并把「本轮新增证据数」作为继续条件；连续两轮没有新证据就停止并输出已找到的材料，而不是继续问模型「够不够」。" />

<Quiz no="S-056" q="Agentic RAG 里，什么最能防止「无限补查」？" :options='["提高 TopK","把「证据充分」写成程序判据并限制补查轮次","换更大窗口的模型","关掉引用校验"]' answer="1" explain="完成条件必须是代码可判定的；让模型自己觉得「还差一点」几乎必然导致循环。" />

<StepBox title="先检索一次" :steps='[{"title":"先检索一次，列出未支持的结论","body":"把每条结论标 supported 或 conflict","tip":"原始查询保留一路"},{"title":"定向补查缺失证据","body":"记录本轮新增证据数","tip":"连续两轮为 0 就停"},{"title":"校验完成判据后生成","body":"引用校验 + 冲突为空","tip":"程序判定而非模型自评"}]' />

**补查循环的四条终止条件**

| 条件 | 判定主体 | 触发后 |
| --- | --- | --- |
| 所有结论都有支持片段 | 校验器 | 生成答案 |
| 无未解决冲突 | 证据裁决器 | 升级人工 |
| 轮次达上限 | 计数器 | 停止并输出已找到材料 |
| 连续两轮无新证据 | 计数器 | 停止，避免空转 |

<Callout type="tip" title="用第 2、3 组断言对照记忆与运行时" text="跑 `node examples/atlas/run.mjs --stage=2` 与 `--stage=3`：前者验证引用与拒答，后者验证运行时轨迹。记忆层要落到 Store 与 Workspace，读 `examples/atlas/knowledge.mjs` 看块元数据与版本怎么参与召回。" />

<CheckList id="stage-accept-056" title="补查轮次有上限" items="补查轮次有上限|证据充分由程序判定|连续两轮无新证据即停止" />

<Callout type="tip" title="实现跨会话恢复与按需记忆召回" text="本阶段的落点是把状态分到四层：messages 只留本轮必要上下文，检查点按 `thread_id` 持久化，长期记忆写入必须过审，Workspace 放中间产物。下一阶段 L7 会用框架重写同一套控制流。" />

<KnowledgeCard title="L6 阶段收束" points="四层状态按生命周期划分|Checkpointer 让任务可暂停可恢复|写入保守、召回精准、冲突留痕|Agentic RAG 用检索工具 + 程序化完成判据" pitfalls="把产物塞进 Messages|让模型自评「记住了」|权限事实由对话推断" summary="Agent 现在有了时间维度，下一阶段看懂框架到底接管了什么。" />
