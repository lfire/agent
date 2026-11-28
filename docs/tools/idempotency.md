---
title: 第 021 讲 · 副作用、幂等键与重试安全
description: 能为写操作设计幂等键，并区分重试、重复调用与补偿
---

<StageHeader stage="L2 · 工具调用与 Function Calling" level="★★★" time="35 分钟" goal="能为写操作设计幂等键，并区分重试、重复调用与补偿" prereq="020" />

# 第 021 讲 · 副作用、幂等键与重试安全

> 模型可能因为网络抖动、结果不清晰或提示词诱导，把同一动作再提一次。系统必须保证「重复提出」不等于「重复执行」。

## 幂等键由业务语义生成

只读工具天然幂等；写工具需要一个由业务语义生成的 `idempotency_key`（例如 用户ID + 动作 + 业务主键 + 任务ID），服务端在事务里用唯一索引去重。

注意重试与重复请求不同：前者是同一意图因失败再次发起，应命中同一个 key；后者是用户真的想再来一次，需要新的 key。把两者混在一起，会导致退款退两次或漏退。

退款这个动作，合适的 key 是 `userId + action + orderId + taskId`：同一个任务里重复提出「给 9527 退 299」会命中同一个 key，服务端直接返回首次结果；用户真的发起第二次独立退款，则因为 `taskId` 不同而生成新 key。

如果每次重试都生成新 UUID，等于把同一意图变成两次独立请求，退款会退两次。反过来如果 key 只由 `orderId` 组成，用户后来对同一订单发起一笔合法的新退款会被误判为重复。

实现上应用层判重挡不住并发：两个请求同时查不到 key 就会同时执行。最后一道防线是数据库唯一索引，在事务里把「副作用记录 + 业务写入」一起提交。结果未知时先查状态再决定是否重试，不要盲目重发。

幂等表的最小结构：key `VARCHAR` `PRIMARY` KEY、`result_json` TEXT、`created_at`、`owner_run_id`。写入与业务更新必须在同一事务；查询命中时直接返回 `result_json`，不再执行业务分支。定期清理只删 `created_at` 早于留存期的记录，且不能删仍有关联任务引用的 key，否则一次延迟到达的重试会被当成新请求。

为什么要幂等键，而不是在提示词里让模型别重复？重复提出同一动作是模型的正常行为，无法靠约束消除；只能让「重复执行」在服务端无害。

幂等表还要考虑清理：留存期太短，一次延迟到达的重试会被当成新请求；留存期太长，表会无限膨胀。通常按业务单据的生命周期设定，例如订单完成后再保留 30 天。把清理任务做成 dry-run 可预览的模式，并在审计里记录每次删了多少 key，避免清理本身变成事故。

## 一次退款被重复提出时会发生什么

`examples/atlas/tools.mjs` 里有一个模块级的 `const effects = new Map()`，`execute()` 对写操作先算 key = `call.idempotencyKey` || `${ctx.runId}:${call.name}:${JSON.stringify(safe)}`，若 effects 里已有这个 key 就直接返回 `{ ok:true, value:seen, deduped:true }`，不再执行 `def.run`。所以模型第 3 步和第 5 步都提出 `refund({id:'9527',amount:299})` 时，账上只会发生一次退款，第二次返回值多一个 deduped 标记。

key 的构造值得细看：包含 `runId`，意味着同一次运行内相同参数才被去重；不同运行（用户重新点了「再试一次」）会生成新 key，因此**跨运行**仍要靠业务侧的真实幂等键（例如订单号+业务流水号）。混淆这两层是常见事故：只在内存 Map 里做了去重，服务重启后同一个请求重放，退款又执行了一遍。

**执行前的幂等短路**

```js
const key = call.idempotencyKey || `${ctx.runId}:${call.name}:${JSON.stringify(safe)}`
const seen = effects.get(key)
if (seen) return { ok: true, value: seen, deduped: true }
const value = await def.run(safe, ctx)
effects.set(key, value)
return { ok: true, value }
```

> 生产里 effects 要换成带唯一约束的数据库表；[第 070 讲](/workflow/idempotent-compensation)的补偿事务、[第 103 讲](/production/reliability)的幂等都会回到这里。

## 重试、重复调用、补偿是三件不同的事

重试：上一次**没成功**（超时或 5xx），重新发起同一个意图，靠幂等键保证不多做。重复调用：上一次**已成功**但模型没看见结果，又提了一次，同样靠幂等键兜住，但根因是结果回注或 Trace 丢了，要去修消息链。补偿：动作已经生效且不可撤销（例如已发邮件），只能做一个反向动作（发更正邮件），这是新的业务动作，不是重试。

把三者混在一起的典型症状是「用户收到两封确认邮件」：开发把它当重试问题加了重试上限，其实第二次调用是模型在结果成功回注前的重复提出，需要的是 deduped 短路与更明确的完成判据。[第 046 讲](/runtime/result-verification)的「结果校验」区分的正是「结果不好」和「结果根本没发生」，[第 047 讲](/runtime/failure-recovery)再按类型选恢复策略。

**服务端幂等落地**

```ts
async function writeWithIdempotency(key: string, payload: object) {
  return db.transaction(async tx => {
    const existing = await tx.idempotency.find(key)
    if (existing) return existing.result // 直接返回首次结果
    const result = await tx.orders.apply(payload)
    await tx.idempotency.insert(key, result) // 唯一索引兜底并发
    return result
  })
}
```

> 唯一索引是最后一道防线：应用层判重挡不住并发请求。

**失败后的三种处理**

| 情况 | 处理 | 示例 |
| --- | --- | --- |
| 明确失败且无副作用 | 用同一 key 重试 | 网络超时前未提交 |
| 结果未知 | 先查状态再决定 | 退款接口超时 |
| 已生效且需要撤销 | 执行补偿而非重试 | 重复下单后取消 |

<Callout type="warn" title="别把幂等交给模型" text="模型负责提出「要退多少钱」，幂等键、事务与去重全部在服务端。任何「让模型记得别重复调用」的方案都不成立。" />

**四种失败与幂等键的处理**

| 情况 | key 怎么办 | 为什么 |
| --- | --- | --- |
| 网络超时、结果未知 | 沿用同一 key 先查状态 | 同一意图不能变成两笔 |
| 明确失败、未提交 | 同一 key 重试 | 重试是同一动作的延续 |
| 用户主动再来一次 | 生成新 key | 这是新意图 |
| 已生效需撤销 | 不重试，走补偿 | 补偿是独立动作，也要自己的 key |

<Quiz no="S-021" q="退款接口超时且结果未知，重试时最应该做的是？" :options='["换一个新的幂等键","沿用同一幂等键，先查状态再决定是否重发","把参数改一改再试","直接告诉用户退款成功"]' answer="1" explain="结果未知时先查状态；换键会让同一意图变成两次独立请求，可能造成重复退款。" />
