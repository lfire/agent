---
title: 第 073 讲 · Harness Engineering：结构化约束如何驯服模型
description: 能解释 Harness 的约束层次，并把「靠提示词」改成「靠结构」
---

<StageHeader stage="L9 · Skills、Workspace 与深度智能体" level="★★★★" time="40 分钟" goal="能解释 Harness 的约束层次，并把「靠提示词」改成「靠结构」" prereq="072" />

# 第 073 讲 · Harness Engineering：结构化约束如何驯服模型

> 同一个模型，套上不同的外壳，表现可以差一个量级。这个外壳就是 Harness：模型之外所有决定它怎么工作的结构。

## 把一条约束从提示词层往下移

L8 的长任务可靠了，复杂任务却把上下文撑满。L9 用 Skills 与 Workspace 把方法和产物外置。

约束强度阶梯可以反过来用：遇到线上问题时，先问「这条要求目前落在哪一层」。如果还停留在提示词层，就把它往下移到 schema、校验器或服务端代码，而不是继续加长提示词。

「不要重复调用工具」写在提示词里，长上下文下会被稀释，而且无法验证是否遵守。把它实现为 guard 的重复动作检测（相同 name + args 第二次出现即中断），约束就从概率层移到代码层。

「输出必须是 JSON」从提示词移到 `response_format` + schema + 解析重试；「金额不能超上限」从提示词移到领域服务的强校验；「完成」从模型自评移到 `isDone(state)`；「记录每一步」从让模型复述移到 Trace 事件。每往下移一层，可验证性就强一分。

一个直接的检验：随便挑一条系统里的约束，问三个工程师「它由哪段代码强制保证」。如果三个人给出不同答案，或者答案都是「提示词里写了」，说明 Harness 还没建起来。把每条约束映射到具体函数名并写进一张表，表里空缺的位置就是下一步该补的结构。这张表也可以直接当作上线评审的清单。

阶梯还能反过来做演练：随机挑一条硬约束，临时把它从代码层拿掉，看评测集里哪条断言先变红。这个「移除实验」能验证约束是否真的被测试覆盖，也能找出那些写了却没人依赖的伪护栏。

## 把一条规则从提示词逐层搬到结构里

规则：「金额超过 5000 元的退款必须人工审批」。第 0 层写在 system 里，实测 50 次回放有 6 次被绕过（长上下文、注入、抽样抖动）。第 1 层改成工具参数约束：refund 的 schema 里 amount 上限 5000，超了返回 `INVALID_PARAM`，绕过降到 1 次。第 2 层在 `execute()` 里检查 identity 与审批记录，绕过 0 次。第 3 层把审批做成图上的独立节点，连「模型不提这个工具」也拦得住。

Harness Engineering 的核心不是「多写几层约束」，而是**每层的强制力不同**：提示词是请求、schema 是格式拒绝、运行时是执行拒绝、流程是结构保证。判断一条规则该放哪层，问「它被违反时，系统有没有能力拒绝执行」。答案是没有，就说明放错层了。

**同一条规则的四种实现强度**

```js
// 四层强度对照；fail 的错误形状见 examples/atlas/tools.mjs
function executeRefund(a, ctx) {
  // L2 执行层：程序硬拒，不依赖模型自觉
  if (a.amount > 5000 && !ctx.approvalId)
    return { ok: false, error: { code: 'NEEDS_APPROVAL' } }
  return ledger.refund(ctx.idempotencyKey, a.id, a.amount) // ledger 由业务系统提供
}
// L0 软：system 里写一句「超过 5000 需审批」
// L1 格式：schema.amount.maximum = 5000
// L3 结构：图上的 approve 节点，未通过不可能到达 publish
```

> 示意代码：ledger 与 ctx 由业务系统提供，完整可运行版见 `examples/atlas/tools.mjs` 与 `run.mjs`。

## 约束层次的清单怎么审自己的系统

列一张表：规则 / 当前所在层 / 违反时能否被程序拒绝 / 有无对应 Trace 事件 / 有无回归样本。逐行看，凡是「不能拒绝」或「没有样本」的，都是待搬迁移项。一个健康的系统里，安全与资金类规则应当全部在 L2 以上，提示词里只剩风格与表达要求。

[第 100 讲](/production/redteam)的红队样本集、[第 099 讲](/production/trace-regression)的门禁，本质上是给这张表提供自动化验证：每次改动约束层，都要跑一遍注入与越权样本，确认拦截数没有下降。没有回归样本的约束，半年后会被无意中改松。

<ArchBlueprint title="Harness 的五层约束" :layers='[{"name":"身份与边界","note":"最稳定","protocol":"AGENT.md","items":[{"label":"人格与边界","sub":"常驻","detail":"定义不做什么，比定义做什么更重要","tone":"blue"}]},{"name":"完成判据","note":"可执行","protocol":"校验器","items":[{"label":"完成判据","sub":"可执行","detail":"写成校验器而不是形容词","tone":"purple"}]},{"name":"能力加载","note":"渐进披露","protocol":"Skills / MCP","items":[{"label":"Skills","sub":"渐进披露","detail":"用到才加载，避免上下文常驻膨胀","tone":"green"}]},{"name":"Workspace","note":"产物外置","protocol":"URI 引用","items":[{"label":"Workspace","sub":"产物外置","detail":"大块中间结果按 URI 引用","tone":"orange"}]},{"name":"执行护栏","note":"程序强制","items":[{"label":"Middleware","sub":"预算/围栏","detail":"越权、重复、超限一律在这里拦","tone":"gray"}]}]' caption="越靠下的约束越该由代码实现，越靠上才交给文本" />

<Compare title="同一目标，两种做法" :panels='[{"label":"靠提示词","code":"请在回答前仔细规划，不要重复调用工具，注意控制成本，别忘了引用来源。","note":"长上下文下会被稀释，且无法验证是否遵守"},{"label":"靠 Harness","code":"write_todos 产物 + guard(步数/Token) + verify(引用) + Workspace","note":"每条约束都有可检查的结构与失败路径"}]' note="能被程序检查的约束，就不要写进提示词。" />

<StepBox title="列出一条线上约束" :steps='[{"title":"列出一条线上约束","body":"例如「不要重复调用工具」","tip":"先看它现在在哪一层"},{"title":"把它移到更硬的一层","body":"提示词 → 校验器 → 服务端代码","tip":"每移一层可验证性增强"},{"title":"补一条回归断言","body":"重复动作第二次即中断","tip":"不靠模型自觉"}]' />

**约束强度阶梯与替换动作**

| 层 | 实现方式 | 可否绕过 | 升级方向 |
| --- | --- | --- | --- |
| 语气偏好 | 提示词 | 容易 | 可接受 |
| 输出格式 | schema + 解析 | 较难 | 加修复重试上限 |
| 完成判据 | 校验器 | 难 | 写进循环条件 |
| 权限与预算 | 服务端代码 | 不可 | 加审计与告警 |
| 审计留存 | 独立存储 | 不可 | 与执行主体隔离 |

<Quiz no="S-073" q="下面哪一项最符合 Harness Engineering 的思路？" :options='["换更强的模型","把「不要重复调用」实现为重复动作检测并强制中断","把提示词写得更长","增加 few-shot 数量"]' answer="1" explain="Harness 关心的是模型之外的确定性结构，而不是模型本身的能力或措辞。" />

**约束强度阶梯**

| 约束 | 实现位置 | 可否绕过 |
| --- | --- | --- |
| 语气偏好 | 提示词 | 容易 |
| 输出格式 | schema + 解析 | 较难 |
| 完成判据 | 校验器 | 难 |
| 权限与预算 | 服务端代码 | 不可 |
| 审计留存 | 独立存储 | 不可 |

<CheckList id="wrap-073" title="硬约束由代码实现" items="硬约束由代码实现|完成判据写成校验器|产物外置到 Workspace" />
