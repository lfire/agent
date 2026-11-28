---
title: 第 066 讲 · DDD：Agent State / Workflow State / Domain State
description: 能用领域建模划分三层状态，避免把业务规则塞进提示词
---

<StageHeader stage="L8 · 工作流、HITL 与持久化" level="★★★★" time="40 分钟" goal="能用领域建模划分三层状态，避免把业务规则塞进提示词" prereq="065" />

# 第 066 讲 · DDD：Agent State / Workflow State / Domain State

> 很多 Agent 项目后期失控，是因为把「订单」「审批」「大纲」这些业务概念全塞进了 messages。

<ArchBlueprint title="三层状态各归谁管" :layers='[{"name":"Domain State","note":"业务事实","protocol":"数据库事务","items":[{"label":"订单 / 审批单","sub":"强一致","detail":"由业务服务按规则写入，模型不能直接改","tone":"green"},{"label":"产物版本","sub":"可回溯","detail":"每页、每份报告都是独立实体","tone":"blue"}]},{"name":"Workflow State","note":"流程进度","protocol":"StateGraph","items":[{"label":"节点状态","sub":"pending/done","detail":"谁在跑、卡在哪、能否重做","tone":"purple"},{"label":"人工审核","sub":"interrupt","detail":"等待、批准、驳回的理由","tone":"orange"}]},{"name":"Agent State","note":"推理上下文","items":[{"label":"messages / 计划","sub":"临时","detail":"只服务于当前推理，不承载业务事实","tone":"gray"}]}]' caption="点击模块查看职责；越靠下越临时，越靠上越不能由模型自由改写" />

## 三层状态里谁有权改谁

「退款金额不能超过订单实付」「大纲必须经主管批准」这类确定性规则应该写成领域服务，Agent 只能调用它、不能协商它。

把规则写进提示词，等于把强一致性交给概率系统；一旦上下文变长或模型升级，规则就可能悄悄失效。

Domain State 是业务事实：订单金额、审批单、产物版本。它由业务服务按规则写入，模型不能直接改——「退款金额不能超过实付」这种不变量必须由领域服务强校验。

Workflow State 是流程进度：哪个节点在跑、卡在哪、能否重做、等待谁批准。它由图与 Checkpointer 管理。Agent State 是推理上下文：messages、临时计划、当前预算，用完即弃。

把「大纲必须经主管批准」写进提示词，等于把强一致性交给概率系统：上下文一长或模型一升级，规则就可能悄悄失效。分层的意义不是术语整洁，而是让每类规则有一个唯一的、可测试的落点。

一个判断规则归属的实用问法：如果这条规则错了，会不会造成资金损失或合规问题？会 → 领域层强校验；只是流程先后 → 工作流状态机；只是表达习惯 → Agent 层。用这一句把几十条规则分完层，再逐层写测试，比在提示词里堆约束可靠得多。

为什么业务规则不能写进提示词？强一致性交给概率系统，上下文一长或模型一升级，规则就可能悄悄失效；金额与权限必须由领域服务强制。

分层还要落到数据库：Domain State 用带约束的事务表，Workflow State 用状态机表，Agent State 只留在内存或短期缓存。三者混在一张表里，最容易出现「模型一次更新把审批状态覆盖掉」这类事故。把存储边界写进架构图。

一个具体失败：把「单笔退款上限 500」写进 system 提示词，上线三个月后提示词扩到两页，模型开始对 800 元退款照批不误。领域层的强校验缺位时，规则再怎么写也挡不住。

再补一段落地顺序：先把金额与权限类不变量挪进领域服务并补测试，再把流程约束写进状态机，最后才清理提示词里残留的规则描述。顺序反过来，中间态会同时存在两套规则，反而更难排查。

## DDD（领域建模）把状态拆成三层

Agent State：这一轮模型上下文，包含 messages、当前工具结果、步数预算——生命周期是「一次执行」，随时可重建。Workflow State：任务进度，包含节点游标、审批状态、版本号、重试次数——生命周期是「一个任务」，必须持久化。Domain State：业务事实，包含订单、金额、客户、产物文件——生命周期是「业务对象本身」，由业务系统持有，不能因为 Agent 重跑就被改写。

把业务规则塞进提示词的典型症状：提示词里写「超过 5000 元必须走审批」，模型某次没遵守就直接发布了。正确位置是 Domain State 上的规则 + Workflow State 上的节点：金额 > 5000 → 图必定走到 approve 节点，与模型怎么说无关。[第 073 讲](/deep/harness)的 Harness，就是把这类「靠提示词」逐条搬成「靠结构」。

## 三层之间的接口只传 id，不传大对象

Agent State 需要产物时，传 `artifact_path` 而不是整份 20 页内容；Workflow State 需要业务数据时，传 `order_id` 让领域服务自己查，不要在快照里存一份金额副本。副本会带来两个问题：数据漂移（业务侧改了金额，快照里还是旧的）与权限穿透（能读快照的人顺带看到了不该看的字段）。

这条约束和[第 077 讲](/deep/workspace) Workspace、[第 049 讲](/memory/four-states)四层状态是同一件事：让每层只持有**引用与状态**，事实留在各自的权威来源。检查一下 `examples/atlas/workflow.mjs` 的 snapshots——里面只有 done、cursor、version，没有任何业务数据，正是这个原则的极简示范。

**快照里只放状态，不放业务副本**

```js
snapshots.set(runId, {
  done: ['intake', 'outline'],
  cursor: 2,
  version: 3,
  artifact_refs: ['workspace://r-7/outline@v3.md'], // 引用，不是内容
  approval: 'pending'
})
// 金额、客户名等由领域服务按 order_id 现查，不进快照
```

> `artifact_refs` 带版本，[第 069 讲](/workflow/redo-version)的局部重做才知道下游该用哪一版。

<Quiz no="S-066" q="「单笔退款上限 500 元」应该实现在哪一层？" :options='["system 提示词","工具描述","领域服务的强校验","模型输出的 JSON Schema"]' answer="2" explain="金额与权限是业务不变量，必须由领域层强制校验，模型只能提出请求。" />

**规则放哪一层**

| 规则示例 | 归属层 | 理由 |
| --- | --- | --- |
| 退款额 ≤ 实付 | Domain | 金额不变量 |
| 大纲需主管批准 | Workflow | 流程约束 |
| 回答用中文 | Agent | 表达偏好 |
| 每步记录 usage | 横切 | 可观测策略 |

<StepBox title="把规则逐条写成一句话" :steps='[{"title":"把规则逐条写成一句话","body":"例如退款额 ≤ 实付","tip":"能写进断言才算清晰"},{"title":"判断它是不是业务不变量","body":"是 → Domain；流程约束 → Workflow","tip":"表达偏好才留 Agent"},{"title":"给每层配唯一实现与测试","body":"领域服务强校验","tip":"不写进提示词"}]' />

**规则归属与违反后的表现**

| 规则 | 归属层 | 放错后的现象 |
| --- | --- | --- |
| 退款额 ≤ 实付 | Domain | 提示词变长后规则失效 |
| 大纲需主管批准 | Workflow | 模型自行宣布完成 |
| 回答用中文 | Agent | 纯表达偏好，不进领域层 |
| 每步记录 usage | 横切 | 账单缺步，无法归因 |

<CheckList id="wrap-066" title="金额类规则落在领域服务" items="金额类规则落在领域服务|审批类规则落在工作流状态|表达偏好才留在 Agent 层" />

<Callout type="warn" title="把金额上限写进提示词" text="把金额上限写进提示词，上下文变长或模型升级后规则会悄悄失效；让模型直接改领域对象，等于绕过所有强校验。" />
