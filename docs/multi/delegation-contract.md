---
title: 第 082 讲 · 任务委派与产物契约
description: 能写出让子 Agent 无法「自由发挥」的委派契约
---

<StageHeader stage="L10 · 多智能体协作与协议" level="★★★★" time="40 分钟" goal="能写出让子 Agent 无法「自由发挥」的委派契约" prereq="081" />

# 第 082 讲 · 任务委派与产物契约

> 委派失败大多不是能力问题，而是「要什么」没说清：没有输入边界、输出 schema，也没有禁止事项。

## 委派单为什么必须写全五项

这一讲先给一份委派单。把它当合同读：输入、输出、约束、完成判据、预算，缺一项就收不了活。

goal 只说「生成第 3 章正文」还不够：inputs 要给出大纲的 URI 与版本（不放全文，否则主 Agent 的上下文在分发那一刻就被复制 N 份）；output 要写类型、必填字段与最大长度；constraints 要写「不得修改其它章节」「不得访问外部网络」「每个结论带引用」。

`done_when` 是最容易被漏、却决定能否验收的一项：「schema 校验通过且 `citations.length` >= 3」是程序可判定的；「写得通顺」不是。budget 给 `maxSteps` 与 `maxTokens`，防止子任务把整轮预算吃光。

回传的是产物路径 + 契约校验结果，主 Agent 再送 Reviewer 复验，不直接采信。这套结构和[第 069 讲](/workflow/redo-version)的 Artifact 契约是同一套思想，只是从「文件」推广到「跨 Agent 交付」。

契约还要定义「超时与部分产物」：子任务超时后是丢弃已生成的部分，还是标记为 draft 交回主 Agent？不写清楚，主 Agent 可能把半截产物当完整结果继续用。把超时策略写进 output 契约，并在 Trace 里记录是否存在部分产物。

## 委派契约里必须有「不做什么」

一条可执行的委派至少六项：goal（一句话目标）、inputs（允许的产物引用）、`allowed_tools`、`output_schema`、`done_when`（可判定的完成判据）、forbidden（禁止动作与禁止访问的数据）。只写 goal 的委派，等于让子 Agent 自由发挥——它会自己去查别的资料、用未授权工具、返回一段散文而不是结构化产物。

委派方只持有任务状态与版本号，不碰子产物内容；每轮返工的 issues 和版本变化都作为独立事件落进 Trace。若主 Agent 顺手把子 Agent 的输出「润色」一遍，产物的 `produced_by` 就失真了，[第 069 讲](/workflow/redo-version)的 `input_refs` 与[第 093 讲](/multimodal/evidence-chart)的数字追溯也跟着失效。

**一份带禁止项的委派契约**

```json
{
  "delegation_id": "d-3",
  "assignee": "analyst",
  "goal": "核对 2026Q4 销售同比并给出异动归因",
  "inputs": [
    "workspace://r-7/sales@v2.csv",
    "dataset://baseline@2025Q4"
  ],
  "allowed_tools": [
    "aggregate",
    "chart"
  ],
  "output_schema": "analysis/v1",
  "done_when": "三项归因各带一次可复现计算",
  "forbidden": [
    "refund",
    "读其他租户数据",
    "写长期记忆"
  ]
}
```

> forbidden 要在子 Agent 的 `toolsList` 与 execute 两层同时生效，见[第 030 讲](/mcp/authorization)。

## 产物契约让子 Agent 无法含糊交差

`output_schema` 要具体到字段与类型：{ findings:[`{claim, evidence_ref, computed_value}`], confidence, missing[] }。收件时先做 schema 校验，不合格直接返回 `STRUCTURED_ERROR` 并附上是哪个字段不合规，而不是把一段自由文本交给主 Agent 去「理解」。

一个真实故障：子 Agent 返回了「同比大概增长了两成」，主 Agent 把它当成 20% 继续写进报告，最后数字对不上。加上 `computed_value` 为必填 number 之后，这类含糊输出在收件时就被拒了。[第 012 讲](/llm/structured-output)的 schema 校验在这里从模型输出扩展到了 Agent 间通信。

## 一次委派被 schema 拒收的完整轨迹

子 Agent 第一次返回：「我查了订单，看起来已经发货了，金额大概三百多。」收件方按 `output_schema` 校验，发现缺 findings 数组、缺 `evidence_ref`、`computed_value` 不是 number，返回 `STRUCTURED_ERROR` 并附上三个具体字段名。子 Agent 第二次定向补齐，返回结构化对象并通过校验。

这个过程里主 Agent 一次都没有「理解」那段散文，也没有替它润色。两类收益同时出现：产物 `produced_by` 保持真实，[第 093 讲](/multimodal/evidence-chart)的数字追溯才有意义；错误回注是结构化的，[第 047 讲](/runtime/failure-recovery)能按 code 选恢复动作。若主 Agent 好心把散文改写成结论，这两条都会失效，而且错误会被带进最终报告。

**收件校验只回字段名，不回主观评价**

```js
const r = schemaValidate(reply, contract.output_schema)
if (!r.ok)
  return fail('STRUCTURED_ERROR', `缺失或类型不符：${r.missing.join(', ')}`, true)
// 回注给子 Agent，配额 1 次；第 2 次仍不合格则转人工
```

> message 里列字段名而不是「写得不清楚」，模型才能定向修复。

**一份可校验的委派单**

```ts
const contract = {
  task_id: 't3',
  goal: '生成第 3 章正文',
  inputs: [{ uri: 'ws://runs/r1/out/outline.md', version: 2 }],
  output: {
    type: 'markdown',
    schema: { required: ['title', 'body', 'citations'] },
    maxChars: 4000
  },
  constraints: ['不得修改其它章节', '不得访问外部网络', '每个结论带引用'],
  done_when: 'schema 校验通过且 citations.length >= 3',
  budget: { maxSteps: 6, maxTokens: 12000 }
}
```

> 输入、输出、约束、完成判据、预算五项缺一不可。

<SequenceDiagram title="委派与回收" actors="Supervisor|子 Agent|Workspace|Reviewer" :steps='[{"from":"Supervisor","to":"子 Agent","label":"下发契约（不含大文件全文）","kind":"call"},{"from":"子 Agent","to":"Workspace","label":"按 URI 读取输入","kind":"call"},{"from":"子 Agent","to":"Supervisor","label":"返回产物路径 + 契约校验结果","kind":"return"},{"from":"Supervisor","to":"Reviewer","label":"送审，不直接采信","kind":"call"}]' caption="回传的是引用与状态，不是把全文塞回主 Agent 上下文" />

<Quiz no="S-082" q="委派契约里最容易被漏掉、却决定能否验收的是？" :options='["任务名称与描述措辞","完成判据与输出契约","模型名称与采样温度","角色人设与回答语气"]' answer="1" explain="没有可判定的完成条件，主 Agent 只能凭感觉收活，返工也无法自动化。" />

**委派单五项与漏项后果**

| 项 | 漏了会怎样 |
| --- | --- |
| inputs（URI + 版本） | 子任务用了旧版大纲 |
| output（schema） | 主 Agent 无法解析产物 |
| constraints | 越权访问或改坏别的文件 |
| `done_when` | 凭感觉收活、返工无法自动化 |
| budget | 一个子任务拖垮整轮 |

<Callout type="warn" title="别把大文件塞进委派单" text="委派单里放 URI 与版本，不放全文。子 Agent 自己按权限读 Workspace；否则主 Agent 的上下文在分发那一刻就被复制了 N 份。" />
