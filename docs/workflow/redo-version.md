---
title: 第 069 讲 · 局部重做、版本控制与产物契约
description: 能设计带版本的产物结构，使局部修改不牵动全局
---

<StageHeader stage="L8 · 工作流、HITL 与持久化" level="★★★★" time="35 分钟" goal="能设计带版本的产物结构，使局部修改不牵动全局" prereq="068" />

# 第 069 讲 · 局部重做、版本控制与产物契约

> 长任务的价值来自中间产物可复用。产物如果没有稳定契约，就只能整份重来。

## 产物契约让只改第 7 页成为可能

每个产物带 id、type、version、`depends_on`、status、`review_state` 与 `storage_uri`。节点之间通过契约引用，而不是把全文塞进消息。

局部重做时按依赖图找出受影响的下游产物，只把这些标记为 stale 并重跑；未受影响的产物保留原版本，审批状态也要按规则决定是否失效。

一次 stale 传播的具体计算：大纲 v2 的第 2 节改动，依赖图上挂了 slide-04、slide-05、summary-v1 三个下游；其中 summary 只依赖全局指标，不受该节影响，于是只把两个 slide 标为 stale 并重跑，summary 保留。产物表变成 slide-04 v4 / slide-05 v4 / summary v1。

局部重做发起时生成新的 `idempotencyKey`：`run-1:slide-04:v4`。若服务在重做中途重启，恢复时读副作用记录发现该 key 已有结果，就直接复用，不会把同一页生成两遍。这份依赖图必须和产物一起版本化，否则换一版大纲后 stale 标记会算错。

依赖图要防环：新增 `depends_on` 时跑一次环检测，环会让 stale 标记无限传播。把依赖图当作代码一样做校验，并在导入时断言每个 `depends_on` 指向的产物真实存在。图脏了，局部重做会比全量重跑更危险。

一个具体失败：依赖图漏了一条边，改大纲第 2 节时没把 summary 标 stale，导出的是「新大纲 + 旧摘要」的混合报告，而且所有断言都通过了。

## 改第 7 页，不要重新生成 20 页

`examples/atlas/workflow.mjs` 的 `redo(slideId, instruction)` 做了三件事：把 version 加 1、记下 redo:`[slideId]` 与 instruction、返回一个带新版本的 `idempotencyKey=${runId}:${slideId}:${version}`。于是下游只重做第 7 页，其他 19 页沿用原产物，既省 95% 的生成成本，也保住了已审批内容不被悄悄改动。

产物契约要写清：每个产物有 id、version、`produced_by_node`、`input_refs`（用了哪些上游产物版本）、schema。缺 `input_refs`，就无法判断「上游第 3 页改了之后，第 7 页要不要跟着重做」；缺 version，前端缓存会一直展示旧版。

**带版本的产物契约**

```json
{
  "artifact_id": "slide-07",
  "version": 4,
  "produced_by_node": "generate",
  "input_refs": [
    "workspace://r-7/outline@v3.md",
    "dataset://sales@2026Q4"
  ],
  "status": "approved",
  "schema": "slide/v1"
}
```

> `input_refs` 让「哪些下游受影响」变成可计算的依赖查询，而不是靠人记。

## 局部重做的边界判定

三类改动对应三种范围：只改文案 → 重做该页；改了大纲结构 → 重做受影响的页组（按 `input_refs` 反查）；改了数据源 → 所有引用该数据集的页与图表都要重算。把这三种写成 enumerated action，别让模型自由决定「要不要全量重来」。

一个真实故障：用户只要求把标题改两个字，系统却全量重新生成，原因是产物没有版本与依赖信息，代码无法判断影响范围，只好保守重来。[第 093 讲](/multimodal/evidence-chart)「每个数字可追溯」也依赖 `input_refs`：图表里的数值必须能追到某次计算，而不是模型随手写的。

**产物契约**

```ts
type Artifact = {
  id: string
  type: 'outline' | 'slide' | 'report'
  version: number
  depends_on: string[]
  status: 'draft' | 'approved' | 'stale'
  uri: string
  review: { by: string; at: number; decision: string }[]
}
function markStale(rootId: string, all: Artifact[]) {
  const affected = descendants(rootId, all)
  return all.map(a => (affected.has(a.id) ? { ...a, status: 'stale' } : a))
}
```

> 审批状态与产物版本一起管理，才能回答「这版是谁批准的」。

<Quiz no="S-069" q="改动大纲第 2 节后，最合理的处理是？" :options='["把全部页面重新生成一遍","标记受影响页面为 stale 并重跑","只调整提示词里的配色要求","删除所有历史版本重来"]' answer="1" explain="依赖图让重做范围可控；保留历史版本才能回溯与比较。" />

<Callout type="idea" title="版本不是日志" text="产物版本要能回答「这版是谁批准的、依赖了哪些输入、和上一版差在哪」。只保存最新内容、把历史写进聊天记录，会在第一次返工追问时彻底失效。" />

<StepBox title="查依赖图找受影响下游" :steps='[{"title":"查依赖图找受影响下游","body":"标 stale 而非删记录","tip":"产物保留旧版本"},{"title":"生成新的 idempotencyKey","body":"runId + slideId + version","tip":"恢复时复用结果"},{"title":"断言只重跑了受影响节点","body":"比对 Trace 的 artifact.created","tip":"历史版本可回溯"}]' />

**Artifact 字段与它支撑的操作**

| 字段 | 支撑 | 缺失后果 |
| --- | --- | --- |
| id / version | 回溯与比较 | 无法回答「这版谁批的」 |
| `depends_on` | 标记受影响子图 | 漏标 stale，交付旧结果 |
| status | 审批与返工 | 无法判断能否导出 |
| uri | 产物外置 | 全文进消息撑爆预算 |
| review[] | 合规取证 | 审批链断裂 |

**Artifact 的最小字段**

| 字段 | 示例 | 为什么需要 |
| --- | --- | --- |
| id / version | slide-07 / v3 | 局部重做与回溯 |
| `depends_on` | outline-v2 | 标记受影响子图 |
| status | draft / approved / stale | 审批与返工状态 |
| uri | ws://runs/r1/out/s7.md | 产物外置，消息只放引用 |

<Callout type="warn" title="只保存最新内容" text="只保存最新内容，返工时无法回答「这版是谁批准的」；依赖图缺一条边，就会漏标 stale、把旧结果当新结果交付。" />

<KnowledgeCard title="产物是一等公民" points="产物带 id / version / depends_on|局部重做按依赖图标记 stale|审批状态随版本一起管理" pitfalls="只保存最新内容" summary="产物是一等公民，不是聊天记录的附件。" />
