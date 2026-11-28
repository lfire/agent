---
title: 第 085 讲 · AutoGen / CrewAI / MetaGPT 横评
description: 能按协作范式而非功能清单选择多 Agent 框架
---

<StageHeader stage="L10 · 多智能体协作与协议" level="★★★★" time="35 分钟" goal="能按协作范式而非功能清单选择多 Agent 框架" prereq="084" />

# 第 085 讲 · AutoGen / CrewAI / MetaGPT 横评

> 三个框架代表三种思路：对话驱动、角色任务驱动、SOP 驱动。选错范式比选错库更麻烦。

**三种范式**

| 框架 | 核心抽象 | 协作方式 | 适合 |
| --- | --- | --- | --- |
| AutoGen | 可对话 Agent / GroupChat | 消息与发言者选择 | 探索、人机协作、代码执行 |
| CrewAI | Role + Task + Crew | 顺序/层级任务编排 | 角色分工明确的流水线 |
| MetaGPT | Action / Role / Team + SOP | 标准化产物驱动的流水线 | 软件公司式多角色交付 |

<Compare title="同一个「写研究报告」需求" :panels='[{"label":"对话驱动","code":"研究员 ↔ 审稿员 ↔ 用户 自由发言，Selector 决定下一个说话者","note":"灵活但轨迹难复现，成本波动大"},{"label":"SOP 驱动","code":"需求分析 → 架构设计 → 写作 → 审核，每步有固定产物模板","note":"可复现、易评测，灵活度较低"}]' note="需要审计与回归的业务，优先产物驱动而不是自由群聊。" />

## 横评先问谁决定下一个发言者

AutoGen 用可对话 Agent 与 GroupChat，Selector 让模型决定下一个发言者，灵活但轨迹难复现、成本波动大，适合探索与人机协作。CrewAI 用 Role + Task + Crew，顺序或层级由任务编排决定，适合角色分工明确的流水线。

MetaGPT 用 Action / Role / Team + SOP，每一步有固定产物模板，轨迹可复现、易评测，适合「软件公司式」多角色交付，灵活度较低。

这个差异决定三件事：能不能回归测试、出问题时能不能定位到具体角色、以及成本是否可预测。按功能清单比框架，很容易选出 Demo 最快、上线最难的那个。

同一个「写研究报告」任务，三种框架的输出形态差别很大：AutoGen 留下的是一段多角色对话记录，Reviewer 要从发言里找结论；CrewAI 留下的是按任务顺序排列的产物列表；MetaGPT 留下的是需求文档、设计文档、代码、测试四份固定模板。若交付要求「每份产物都能单独验收」，第三种天然适配，前两种要额外补产物契约。

三种框架在「谁付 Token」上也不一样：群聊模式里每次发言都是一次模型调用，角色越多越贵；任务编排模式里调用次数由任务数决定，比较可预测；SOP 模式每步产物固定，最容易做成本上限。把「每完成一份交付物需要多少次模型调用」列进横评表，比列功能数更能支撑生产选型。

横评时留意「谁决定下一个发言者」。AutoGen 用 Selector 让模型选，CrewAI 用任务顺序，MetaGPT 用 SOP 产物。这个差异决定轨迹能否复现，也决定出问题时能不能定位到具体角色。

还要比「失败后能不能定位到具体角色」：自由群聊里一次答错，往往要重放全部发言才能找到是哪一步引入的；产物驱动的模式里，直接看是哪份产物不符合模板即可。把排错耗时也列进横评。

## 按协作范式选框架，而不是比功能表

AutoGen 一类偏「对话式协商」：Agent 通过消息互相讨论，适合探索性任务，代价是跳数与成本难控。CrewAI 一类偏「角色与任务编排」：先定义角色、再分配任务，适合流程相对明确的团队式作业。MetaGPT 一类偏「SOP 与产物流水线」：把标准作业流程固化成产物交接，适合交付物格式固定的场景。

同一任务「写一份季度分析」在三种范式下的形状完全不同：协商式会产生多轮互相质疑；角色式会分成研究员 / 写手 / 审校三条任务；SOP 式会依次产出 brief → outline → draft → review 四个带 schema 的产物。选哪种，取决于你要的是**探索质量**还是**交付确定性**。

## 选型前先做一张能力对照表

列五项：能否限制跳数、能否持久化中间状态、产物是否有显式 schema、失败能否局部重做、Trace 能否按 `agent_id` 拆分。前三项决定可审计性，后两项决定可运维性。用同一份 20 题回放集分别跑一遍，记录平均跳数、`P95`、Token、以及「同一输入两次运行结果是否一致」。

别忽略[第 064 讲](/frameworks/checkpoint-stream)那个问题：换框架时，幂等、预算、Trace、评测、完成判据这六件业务资产是否还在自己手里。多 Agent 框架越往上接管，越容易把这六件一起吞进去，等要接[第 103 讲](/production/reliability)的灰度与 SLO 时才发现拿不到底层数据。

**统一评测口径的对照脚本**

```js
for (const impl of [autoGenRunner, crewRunner, sopRunner]) {
  const r = await runEvalSuite(impl, FIXTURES_20)
  console.log({
    impl: impl.name,
    hops: r.avgHops,
    p95: r.p95Ms,
    tokens: r.totalTokens,
    deterministic: r.sameOnRerun,
    gate: gate(r.results, baseline)
  })
}
```

> deterministic 为 false 时，[第 099 讲](/production/trace-regression)的回归门禁就失去意义——这是硬淘汰项。

<Quiz no="S-085" q="要求每次交付都能复现相同步骤与产物格式，最合适的是？" :options='["自由群聊","SOP / 产物驱动的角色流水线","随机 Swarm","单轮提示词"]' answer="1" explain="显式 SOP 与产物模板让流程可测、可回归；自由协作更适合探索。" />

<Callout type="idea" title="范式比功能更重要" text="对比框架时先问「协作靠对话、靠任务还是靠 SOP 产物」，再比 API。范式选错，后面每个功能都要绕路；范式选对，换框架只是换一层适配。" />

**三种范式的可复现性对比**

| 框架 | 发言者由谁定 | 轨迹 | 适合 |
| --- | --- | --- | --- |
| AutoGen | 模型 Selector | 难复现 | 探索、人机协作 |
| CrewAI | 任务顺序 | 较稳定 | 角色流水线 |
| MetaGPT | SOP 产物 | 最稳定 | 可审计交付 |

<CheckList id="accept-085" title="能指出每个框架谁决定下一个发言者" items="能指出每个框架谁决定下一个发言者|按产物可复现性而非功能数量评估|自由群聊没有被用于可审计业务" />
