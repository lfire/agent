---
title: 第 078 讲 · DeepAgents：write_todos 规划与子任务委派
description: 能用显式任务清单驱动深度任务，并解释它与「隐式计划」的差别
---

<StageHeader stage="L9 · Skills、Workspace 与深度智能体" level="★★★★★" time="45 分钟" goal="能用显式任务清单驱动深度任务，并解释它与「隐式计划」的差别" prereq="077" />

# 第 078 讲 · DeepAgents：write_todos 规划与子任务委派

> 把计划写成一个可被工具读写的文件，模型就不必在上下文里「记住」自己要做什么。

<AgentLoop title="write_todos 驱动的轨迹" :steps='[{"kind":"thought","label":"任务超过 5 步，需要显式计划","detail":"判断隐式计划不可靠"},{"kind":"action","label":"write_todos(5 项)","detail":"把计划落到 Workspace 文件"},{"kind":"action","label":"delegate(研究子任务)","detail":"主 Agent 只管进度，不写子产物"},{"kind":"observation","label":"子任务返回产物路径","detail":"结果按契约回注，而不是全文"},{"kind":"replan","label":"勾选完成、补两项新任务","detail":"计划是活的状态，不是一次性文本"},{"kind":"final","label":"全部完成且校验通过","detail":"完成判据来自 todos + 校验器"}]' :budget="10" />

**隐式计划 vs 显式清单**

| 维度 | 隐式 | `write_todos` |
| --- | --- | --- |
| 可见性 | 藏在推理里 | 文件可查、可 diff |
| 跨重启 | 丢失 | 随 Workspace 恢复 |
| 子任务委派 | 靠上下文传递 | 按 todo id 对齐产物 |
| 评测 | 难 | 可断言完成率与返工次数 |

## todos 的粒度决定委派成本

`todos.md` 可以是一份极简清单：`- [x] t1 查政策 | owner: research | artifact: policy.md v2`、`- [ ] t2 写第 3 章 | needs: t1 | budget: 6 steps`。主 Agent 每轮读它、勾选完成项、按 needs 决定下一个可委派的 todo。

评测时断言三件事：completed / total 的完成率、返工次数是否超过上限、以及每个 todo 是否都有对应产物 URI。计划写成文件后，这些断言不需要解析模型的内部推理，直接读文件即可。

把完成率断言写具体：`todos.md` 里 8 项，结束时 completed ≥ 7、每项都有 artifact URI、返工次数 ≤ 2、没有 status=running 的残留项。四条都能从文件与 Trace 直接算出。计划写成文件最大的收益就在这里：验收不需要解析模型的内心推理。

todos 文件还有一个隐藏好处：它让「重规划」变得可 diff。计划留在模型推理里时，改了什么只能靠复述；写进文件后，version 从 2 到 3 的差异能直接看出来是哪两项被标回 pending、哪些产物被保留。把这份额 diff 附在 Trace 的重规划事件里，复盘时不用再猜模型当时为什么改主意。

todos 的粒度决定委派成本：拆得太细会产生大量小任务与消息往返，拆得太粗又失去并行收益。经验上每个 todo 对应一个可独立验收的产物，且能被一个子任务在有限步数内完成。

todos 还要有「阻塞原因」字段：某项停在 running 超过 N 步就要写明是等工具、等审批还是等人工。没有这个字段，进度看板只会显示一个不动的百分比，值班时无法判断该不该介入。把阻塞原因纳入完成率报表。

## 显式任务清单与隐式计划差在哪

隐式计划：模型在 Thought 里写「我先查 A，再查 B」，但这串文字只是生成内容，没有任何程序会检查 B 到底做没做。显式清单：`write_todos` 产出一个结构化数组 [`{ id:1, task:'查订单', status:'done' }`, `{ id:2, task:'核对政策', status:'in_progress' }`, `{ id:3, task:'给出结论', status:'pending' }`]，每完成一步由代码更新 status，收束前断言所有项为 done。

差别在长任务里才明显：20 步任务跑到第 14 步时，隐式计划早已被上下文稀释，模型开始漏项；显式清单每一步都会被重新注入，且进度可被前端展示。[第 043 讲](/runtime/plan-execute)的 Plan State、[第 065 讲](/workflow/why-workflow)的工作流状态，本质上都是这个结构的不同粒度。

**收束前的清单断言**

```js
const todos = await workspace.read(`todos@${runId}`)
const unfinished = todos.filter(
  t => t.status !== 'done' && t.status !== 'skipped-with-reason'
)
if (unfinished.length) return { ok: false, code: 'TODOS_INCOMPLETE', unfinished }
// skipped-with-reason 必须带理由，避免模型用「跳过」掩盖漏做
```

> 把这条断言接到[第 044 讲](/runtime/plan-state)的完成判据上，长任务漏项就能被程序拦住。

## 清单也要能重规划

任务中途发现需要补一步「查审批记录」，应当显式插入新 todo 并重排依赖，而不是悄悄在文本里补一句。每次清单变更都记一条事件（added / completed / skipped / replanned），Trace 里就能看出「为什么第 14 步忽然多了一件事」。

DeepAgents 这类深度智能体的价值不在模型更强，而在把规划、子任务、产物、清单都变成**可检查的结构**。[第 073 讲](/deep/harness)的 Harness 分层在这里再次出现：能检查的结构比写得漂亮的提示词可靠。

<Quiz no="S-078" q="把 todos 存成文件而不是留在上下文，主要收益是？" :options='["文件结构比消息列表更清晰","计划可查可恢复，且省上下文","模型推理速度会随之提升","完成判据可以完全省掉"]' answer="1" explain="显式状态让深度任务具备可观测性与可恢复性。" />

<StepBox title="把计划写成 todos.md" :steps='[{"title":"把计划写成 todos.md","body":"每项含 owner / needs / budget","tip":"文件可 diff"},{"title":"主 Agent 每轮读并勾选","body":"只接收产物路径与校验结果","tip":"不亲自写长文"},{"title":"评测完成率与返工次数","body":"直接读文件算","tip":"不需要解析推理"}]' />

<Callout type="idea" title="主 Agent 只管进度" text="深度任务里最有效的分工，是让主 Agent 维护 todos 与验收，把具体内容交给子任务并只接收产物路径。主 Agent 一旦开始亲自写长文，上下文很快被产物占满，规划能力随之下降。" />

**隐式计划与显式清单的四项对比**

| 维度 | 隐式 | `write_todos` |
| --- | --- | --- |
| 可见性 | 藏在推理里 | 文件可查、可 diff |
| 跨重启 | 丢失 | 随 Workspace 恢复 |
| 子任务委派 | 靠上下文传递 | 按 todo id 对齐产物 |
| 评测 | 难 | 可断言完成率与返工次数 |

<CheckList id="concept-check-078" title="能对比隐式计划与显式清单" items="能对比隐式计划与显式清单|能说出 todos 存文件带来的两个好处|能判断一个 todo 的粒度是否合适" />
