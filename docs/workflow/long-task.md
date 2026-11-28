---
title: 第 071 讲 · 长任务编排：队列、超时、心跳与通知
description: 能把长任务放进可靠队列，并让用户始终知道进展
---

<StageHeader stage="L8 · 工作流、HITL 与持久化" level="★★★★" time="35 分钟" goal="能把长任务放进可靠队列，并让用户始终知道进展" prereq="070" />

# 第 071 讲 · 长任务编排：队列、超时、心跳与通知

> 长任务不能挂在 HTTP 请求上。队列、心跳、超时与通知，是它从 Demo 走向可用的四块基础设施。

## 长任务挂在 HTTP 请求上会怎样

长任务的时序图里，重点不是箭头多，而是「API 什么时候把 `run_id` 还给用户」。抓住这一点，队列与心跳的必要性就清楚了。

把时间参数分层写清楚：Worker 租约 30 秒，每 10 秒续约一次；队列在租约超时 15 秒后重派，也就是约 45 秒；单次工具超时 20 秒，网关超时 60 秒。这样工具先失败、网关后断、队列最后重派，三者的顺序不会颠倒。

进度事件用递增 seq 编号：`{ seq: 12, type: 'NODE_START', node: 'generate', at: ... }`。断线重连时客户端带上最后收到的 seq，服务端按游标补发，而不是重放全部历史。把最后心跳时间写进任务状态，超过 30 秒未更新就触发值班告警。

任务状态机可以有七个状态：queued、leased、running、`waiting_human`、succeeded、failed、canceled。每个状态都要有进入条件与退出动作：leased 必须带租约到期时间，`waiting_human` 必须带审批人 id，canceled 必须释放资源并留审计。把状态枚举定下来，前端就知道该渲染进度条、审批弹窗还是失败重试入口，而不是靠猜字符串。

队列里最常见的时间参数错误，是把「租约超时」和「任务超时」混成一个值。租约超时只说明 Worker 可能挂了，任务本身可能还要跑 20 分钟；两者分开，重派时才不会把一个正常长任务重复执行。配置里至少要有 `lease_ttl`、`heartbeat_interval`、`task_timeout`、`gateway_timeout` 四个独立数字。

进度事件要区分「节点开始」与「节点完成」：只有完成事件会让用户以为任务推进了，而开始事件配合心跳才能区分「真的在跑」和「卡住了」。把最后心跳时间写进任务状态，超时未更新就触发告警。

队列还要防重复入队：同一个 `run_id` 重复提交必须命中同一幂等键。给入队接口加一条断言，模拟用户连点两次提交，断言队列里只有一条任务。这条测试成本很低，却能挡住一类非常常见的事故。

再补一段可观测设计：任务看板至少要显示 queued / leased / running / `waiting_human` 四种状态的时长分布。长时间停在 leased 说明 Worker 续约有问题，停在 `waiting_human` 说明审批流程卡住了；两类问题对应完全不同的值班动作。

## 队列、租约、心跳、超时各防哪类故障

队列防「瞬时高峰把 Worker 打垮」；租约防「一个任务被两个 Worker 同时执行」；心跳防「Worker 假死但任务永远占着不释放」；超时防「某个下游挂住导致任务永久卡在 working」。四者缺一，长任务都会以不同方式变成僵尸任务。

状态与事件要同时更新：Worker 领取时 emit `STATE_DELTA`(submitted→working) 并写租约过期时间；每 30s 续约并 emit 一次心跳；租约到期而其他 Worker 接手时，先按[第 067 讲](/workflow/durable-execution)查 effects 再决定续做。[第 103 讲](/production/reliability)的 SRE 部分会把这些机制映射到具体 SLO。

## 让用户始终知道进展

通知策略按状态枚举设计：submitted 显示排队位次；working 每完成一个节点推一次进度（不是每个 token 都推，否则用户被刷屏）；input-required 推待办并带超时提醒；failed 推失败原因与可执行的重试入口；completed 推产物链接。每条通知都带 `run_id`，点进去能看到完整事件流。

断线补偿用 `events.mjs` 的 `replay(from)`：前端记住最后收到的 step，重连后只拉增量，避免整条事件重放导致界面闪烁。`replay(from = 0) { return events.filter(e => e.step >= from) }` 这行代码就是全部实现，但要求 step 全局递增且持久存储，不能每次重连重置。

**按游标补事件，而不是全量重放**

```js
const bus = createTaskBus('r-7')
bus.submit({ task: '季度汇报' }).transition('working').toolStart('fetch_sales', 'c1')
const missed = bus.replay(3) // 客户端只收 step >= 3 的增量
bus.summary() // { state, eventCount, types } 用于核对状态与事件是否一致
```

> `summary()` 里的 state 与最后一条 `STATE_DELTA.to` 必须相等，这是[第 088 讲](/multi/ag-ui-trust)的重放断言。

<SequenceDiagram title="一次长任务的状态流转" actors="前端|API|队列|Worker|通知" :steps='[{"from":"前端","to":"API","label":"提交任务，立即返回 run_id","kind":"call"},{"from":"API","to":"队列","label":"入队（带幂等键）","kind":"call"},{"from":"队列","to":"Worker","label":"领取并续约租约","kind":"call"},{"from":"Worker","to":"前端","label":"心跳与进度事件","kind":"return"},{"from":"Worker","to":"通知","label":"完成 / 需审批 / 失败","kind":"call"}]' caption="前端订阅的是状态事件，而不是等一个长连接响应" />

<CheckList id="check-071" title="长任务必备" items="任务入队带幂等键|Worker 有租约与心跳，超时可重派|每个节点有独立超时|进度事件可查询且可回放|失败有明确终态与通知|用户可取消，取消要能中断图" />

<StepBox title="API 立即返回 run_id" :steps='[{"title":"API 立即返回 run_id","body":"任务入队带幂等键","tip":"不要挂在请求里"},{"title":"Worker 领取并续约租约","body":"心跳写进状态","tip":"租约 30s、心跳 10s"},{"title":"断线按 seq 补事件","body":"失败给终态与通知","tip":"取消写成领域状态"}]' />

<Quiz no="S-071" q="Worker 崩溃但任务没完成，靠什么恢复？" :options='["让用户重新提交","租约超时后队列重派，配合检查点续做","提高模型温度","重启整个服务"]' answer="1" explain="租约 + 检查点是长任务可靠性的标准组合。" />

**取消与失败都要有明确终态**

| 事件 | 错误做法 | 正确做法 |
| --- | --- | --- |
| 用户取消 | kill 进程 | 写领域状态，Worker 下个检查点退出并释放租约 |
| Worker 崩溃 | 让用户重新提交 | 租约超时重派 + 检查点续做 |
| 工具超时 | 无限重试 | 独立超时 + 熔断 + 队列隔离 |
| 任务失败 | 静默结束 | 终态 + 通知 + 恢复入口 |

<Callout type="warn" title="取消也要幂等" text="用户点取消时，可能已有 Worker 领取了任务。取消要写成领域状态并让 Worker 在下一个检查点主动退出，同时释放租约；直接 kill 进程只会留下半截状态。" />

<CheckList id="accept-071" title="入队带幂等键" items="入队带幂等键、Worker 有租约与心跳|取消写成领域状态而非 kill 进程|失败有明确终态与通知" />
