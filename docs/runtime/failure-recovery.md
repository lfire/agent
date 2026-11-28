---
title: 第 047 讲 · 失败恢复：重试、回退、替代工具与人工升级
description: 能为不同失败类型选择恢复策略，并保证恢复过程不破坏幂等与预算
---

<StageHeader stage="L5 · Agent Runtime 与执行控制" level="★★★★" time="40 分钟" goal="能为不同失败类型选择恢复策略，并保证恢复过程不破坏幂等与预算" prereq="046" />

# 第 047 讲 · 失败恢复：重试、回退、替代工具与人工升级

> 可靠的 Agent 不是不失败，而是失败之后有明确、可回放、不会越修越糟的路径。

## 恢复策略是一张表而不是散落的 catch

恢复策略要落在状态机里而不是散落在 catch 中：每个失败标注 kind，Runtime 按 kind 查表决定 retry / fallback / escalate / checkpoint；新增一种错误只需改表，不必改循环。

参数错误 → 结构化纠错后重试一次，且沿用同一幂等键；临时错误 → 指数退避重试，占用预算；工具不可用 → 切换到白名单内的替代工具或降级能力，绝不能静默跳过该步骤；证据不足 → 补检索或转人工，禁止模型自行补全事实；预算耗尽 → 保存现场并中断，不许偷偷提高上限继续跑。

实现上把 `classify(e)` 得到的 kind 作为查表键，Runtime 只负责按表分派；新增一种错误只需改表，不必改循环。每条恢复路径都要写进 Trace，否则事后无法判断系统到底是自愈了，还是蒙混过关。

最容易写错的是「结果未知」：退款接口超时，既不能当作失败重发，也不能当作成功告诉用户。正确动作是用同一幂等键查询状态，确认是否已生效后再决定下一步。

一次恢复的时间线：14:02 退款接口超时，应用记 `{ kind:'unknown', key:'r1:refund:9527' }`；14:02:05 用同一 key 查状态，返回「未提交」；14:02:07 沿用同一 key 重试；14:02:09 成功并写副作用记录。整段只有一次业务写入。把这四个时刻写成回归用例，任何一次改动破坏了「先查状态」都会被断言抓住。

策略表要覆盖全部错误码，并在启动时断言没有遗漏；新增错误码却没配策略时直接启动失败。这个约束听起来严格，但它把「线上出现一个没人处理的分支」提前到构建阶段，成本相差几个数量级。

## 按错误码选恢复策略，不靠模型自觉

一张可直接落地的表：`INVALID_PARAM` / 可恢复 → 回注错误让模型改参数，重试配额 1–2 次；`TIMEOUT` / 在途未知 → 先查任务状态再决定是否重发（[第 029 讲](/mcp/transports)），绝不盲目重试写操作；`NOT_FOUND` → 换查询条件或补检索；`FORBIDDEN` → 终止并记审计，不重试；`EVIDENCE_CONFLICT` → 转人工；`STEP_LIMIT` → 保留已完成产物并升级，让用户看到进度而不是一句失败。

恢复过程有三个不变量：不破坏幂等（重试带同一个 `idempotencyKey`）、不绕过预算（重试计入独立配额但不重置步数上限）、不丢已完成产物（局部重做只影响相关节点）。漏掉任何一条，恢复动作本身就会成为新故障源。

**恢复策略表驱动，而不是散落的 if**

```js
const POLICY = {
  INVALID_PARAM: { action: 'retry', quota: 2 },
  TIMEOUT: { action: 'query', then: 'resume' },
  NOT_FOUND: { action: 'rewrite_query' },
  FORBIDDEN: { action: 'abort', audit: true },
  EVIDENCE_CONFLICT: { action: 'human' },
  STEP_LIMIT: { action: 'checkpoint_and_escalate' }
}
const p = POLICY[result.error?.code] || { action: 'human' }
```

> 新增一种错误只改表，不必改循环——与[第 022 讲](/tools/tool-errors)的错误分类表是同一套设计。

## 人工升级不是「弹个对话框」

升级时要交给人的不是一句「任务失败」，而是四件东西：当前 Plan State（哪几步完成、卡在哪一步）、相关 Trace 片段（最近三步的事件）、已完成产物链接、以及可选的恢复动作（重试 / 跳过 / 驳回 / 换个参数）。[第 068 讲](/workflow/human-approval)的 `__interrupt__` 与[第 071 讲](/workflow/long-task)的通知，都是为了让这份上下文完整送达。

一个具体对照：只发「退款失败请处理」，值班要花十几分钟翻日志；带上 `run_id`、`step=3`、`error_code=FORBIDDEN`、`identity=viewer`、已完成的 `query_order` 结果，一分钟内就能判断是权限配置问题还是攻击。可观测性投入的回报，几乎都在这一刻兑现。

**恢复策略矩阵**

| 失败类型 | 首选策略 | 禁止 |
| --- | --- | --- |
| 参数错误 | 结构化纠错后重试一次 | 无限重试 |
| 临时错误 | 指数退避 + 同一幂等键 | 换新键导致重复 |
| 工具不可用 | 切换替代工具或降级能力 | 静默跳过该步骤 |
| 证据不足 | 补检索或转人工 | 让模型自行补全事实 |
| 预算耗尽 | 保存状态并中断 | 偷偷提高上限继续跑 |

**带状态的恢复**

```ts
catch (e) {
  const kind = classify(e);
  trace.failure(kind, e);
  if (kind === 'retryable' && budget.canRetry()) return retry(sameIdempotencyKey);
  if (kind === 'tool_down') return fallbackTool(task, budget);
  if (kind === 'evidence_missing') return escalateToHuman(state);
  return checkpoint(state);        // 保存现场，等待人工或下次续做
}
```

> 每条恢复路径都要写进 Trace，否则无法判断系统到底是自愈了还是蒙混过关。

<Quiz no="S-047" q="工具超时且结果未知，最稳妥的第一步是？" :options='["立刻换个参数重试","用同一幂等键查询状态，确认是否已生效","直接告诉用户成功了","清空历史重新开始"]' answer="1" explain="结果未知时先查状态，避免重复副作用；这正是幂等键存在的意义。" />

**恢复路径的验收断言**

| 路径 | 断言 | 违反后的事故 |
| --- | --- | --- |
| 重试 | 幂等键未变、次数未超限 | 重复退款 |
| 替代工具 | 新工具在白名单、契约等价 | 越权调用 |
| 人工升级 | 状态已保存、无自动写操作 | 半截状态 |
| 保存现场 | checkpoint 可加载 | 重启后重复副作用 |

**恢复路径与验收**

| 路径 | 断言什么 |
| --- | --- |
| 重试 | 幂等键未变、次数未超限 |
| 替代工具 | 新工具在白名单内、契约等价 |
| 人工升级 | 状态已保存、无自动写操作 |
| 保存现场 | checkpoint 可加载、副作用未重复 |

<CheckList id="wrap-047" title="每个失败标注 kind" items="每个失败标注 kind|重试沿用同一幂等键|每条恢复路径都进 Trace" />
