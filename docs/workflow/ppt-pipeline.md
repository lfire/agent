---
title: 第 072 讲 · 阶段综合：AI 演示文稿流水线
description: 交付一条可暂停、可审核、可局部重做、可失败续做的完整流水线
---

<StageHeader stage="L8 · 工作流、HITL 与持久化" level="★★★★★" time="55 分钟" goal="交付一条可暂停、可审核、可局部重做、可失败续做的完整流水线" prereq="065–071" />

# 第 072 讲 · 阶段综合：AI 演示文稿流水线

> 把 DDD、持久化、HITL、产物版本、补偿与队列装进一个真实项目：从一句话需求到可导出的演示文稿。

## 八步流水线里 `run_id` 串起什么

验收时盯住一条主线索：`run_id` 贯穿立项、审核、局部重做与导出，任何一步都能回答「现在卡在哪个状态、上一版是谁批准的」。这条线断了，流水线就退化成一串各自为政的脚本。

八步流水线每一步都该留一条可查询的事件：立项 `project.created`、大纲 `artifact.created(v1)`、审核 `interrupt.requested` / `resume.approved`、样板页 `artifact.created(v1)`、并行生成 `node.start` ×N、一致性检查 `review.failed` / `artifact.stale`、导出 `artifact.exported`、归档 `run.finished`。

用这份事件清单做回归：断言「只改第 7 页」时没有出现 `artifact.created` 的其它页面版本，也没有出现第二次 `interrupt.requested`。事件齐了，流水线是否真的「局部」重做，就可以用程序判定，而不是靠看输出猜。

并行生成那一层还要限制失败扩散：单页失败只把该页标 stale，不阻断其它页；但若样板页失败，整批都应暂停等待新样板。把这两种失败策略写成显式规则，而不是统一 catch 后重试全部。

## 把五个节点串成一条可交付流水线

intake：校验输入、生成 `runId`、写初始快照。outline：拉数据并生成大纲，产物写 Workspace 并登记 version。approve：中断等待人工，payload 带大纲链接。generate：按大纲逐页生成，每页产物带 `input_refs`。export：导出、跑数字可追溯校验、emit `RUN_FINISHED`。五步都能在 `workflow.mjs` 里找到对应位置。

贯穿检验的四条能力：可暂停（approve 中断）、可审核（payload 与审批记录）、可局部重做（redo + version）、可失败续做（cursor + effects）。把第 065–071 讲分别对应到其中一个，就能确认这一阶段不是七篇独立文章，而是同一条流水线的七个视角。

## 端到端验收的六条检查

① `run(0,false)` 返回 interrupted 且 cursor 停在 approve；② resume 后从 cursor 续做，前两步 effects 不增加；③ redo 只标记一页并让 version+1；④ 人为在第 4 步失败两次，续做后无重复副作用；⑤ `replay(3)` 只返回增量事件且最后一个 `STATE_DELTA` 与 summary().state 一致；⑥ 导出文件里每个数字都能追到一次计算（[第 093 讲](/multimodal/evidence-chart)）。

六条都过，再把同样的输入喂给 `examples/atlas/eval.mjs` 的 `gate()` 做质量与成本门禁。到这里 Atlas 已经具备「能跑、能停、能改、能续、能审计」五个性质，[第 104 讲](/production/atlas-capstone)的结课验收只是把 L9–L12 的能力再叠加上去。

**一条命令复跑本阶段断言**

```bash
node examples/atlas/run.mjs
# 与 L8 直接相关：任务状态机与断线重放 / 人工审批中断与恢复 / 局部重做版本 / 副作用幂等
```

> 完整 14 条断言清单见 `examples/atlas/README.md`；全部无需密钥与网络。

<StepBox title="八步流水线" :steps='[{"title":"1 · 立项","body":"创建 Project 领域对象，写入 run_id 与预算","tip":"业务对象先于任何模型调用"},{"title":"2 · 大纲","body":"生成结构化大纲，产物 version=1","tip":"大纲是独立产物，不是一段聊天记录"},{"title":"3 · 人工审核","body":"interruptBefore 等待批准或修改意见","tip":"审批结果写回领域状态"},{"title":"4 · 样板页","body":"先做一页确定视觉锚点","tip":"样板通过后再并行，避免整批返工"},{"title":"5 · 并行生成","body":"其余页面按产物契约并行产出","tip":"每页独立版本，失败只影响自己"},{"title":"6 · 一致性检查","body":"Reviewer 校验术语、页数、引用","tip":"不合格页标记 stale 并局部重做"},{"title":"7 · 导出","body":"生成文件并写回产物存储","tip":"导出是幂等写操作"},{"title":"8 · 归档与通知","body":"状态置终态，发送完成事件","tip":"失败也要有明确终态与恢复入口"}]' />

**局部重做的入口**

```ts
async function redo(runId: string, slideId: string, instruction: string) {
  const state = await checkpointer.load(runId)
  const affected = markStale(slideId, state.artifacts)
  const next = {
    ...state,
    version: state.version + 1,
    instruction,
    artifacts: affected
  }
  await queue.enqueue({
    runId,
    from: slideId,
    idempotencyKey: `${runId}:${slideId}:${next.version}`
  })
  return {
    runId,
    version: next.version,
    affected: affected.filter(a => a.status === 'stale').length
  }
}
```

> 局部重做是新版本的一次新执行，不是修改历史结果。

<Exercise title="动手：写三个回归场景" task="用 stub 模型复现：① 大纲被驳回后局部修改；② 第 5 页生成超时后失败续做；③ 服务重启后审批状态不丢失。断言各自的重跑节点数与最终产物版本。" hints="固定 stub 输出才能稳定断言|检查幂等键是否被复用" solution="三个场景分别断言 affected≈2、只重跑 1 个节点、thread_id 恢复后 review 记录仍在。" explain="工作流的可测性来自显式的状态与产物，而不是模型表现。" />

**三个回归场景的断言**

| 场景 | 断言 | 为什么 |
| --- | --- | --- |
| 大纲被驳回 | affected ≈ 2 且只重跑受影响章节 | 验证局部重做 |
| 第 5 页超时 | 只重跑 1 个节点 | 验证失败续做 |
| 服务重启 | review 记录仍在、副作用不重复 | 验证持久化 |

<Callout type="tip" title="用第 4 组断言验证中断与局部重做" text="跑 `node examples/atlas/run.mjs --stage=4`，看「人工审批中断与恢复不重复副作用」。再读 `examples/atlas/workflow.mjs` 的 `redo(slideId, instruction)`，确认它只把 version 加 1、只标记一页，其余产物沿用原版本。" />

<Callout type="tip" title="交付可暂停" text="交付可暂停、可续做、可局部重做的流水线" />

<KnowledgeCard title="L8 阶段收束" points="长任务是业务对象而非请求|三层状态各司其职|HITL 用图中断而非提示词|产物版本让局部重做可行" pitfalls="把业务规则写进提示词|恢复时从头重跑|副作用与检查点不同事务" summary="任务已经能跨天可靠执行，下一阶段把专业方法沉淀成可复用能力。" />
