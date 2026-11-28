---
title: 第 049 讲 · 四类状态：State / 短期 / 长期 / Workspace
description: 能把任意一条信息归到正确的存储层，并说明为什么不能全塞进 Messages
---

<StageHeader stage="L6 · 上下文、记忆与会话" level="★★★" time="35 分钟" goal="能把任意一条信息归到正确的存储层，并说明为什么不能全塞进 Messages" prereq="048" />

# 第 049 讲 · 四类状态：State / 短期 / 长期 / Workspace

> 「记忆」是个含糊的词。工程上至少要拆成四层，否则不是上下文爆炸，就是该记住的没记住。

## 同一条信息放进四层的不同命运

L5 让单次运行可控，服务一重启却全忘。L6 给它时间维度：状态、记忆与恢复。

「用户偏好早上收到周报」放进 Agent State，任务一结束就消失，下一周又得重新问一遍；放进 messages，每轮都要重发，8 步任务里被重复计费 8 次；放进 Workspace，它会被当成一份文件产物，检索时找不到；只有放进长期记忆 Store，带 namespace、来源与置信度，才能在下次会话被按需召回。

反过来，「本季度报告 v3 的完整 Markdown」放进长期记忆会让 Store 变成垃圾场；放进 messages 会一次吃满预算；正确位置是 Workspace，消息里只留 `ws://runs/r1/out/report-v3.md` 这个 URI 与一句摘要。

判断归属只需问两句：这条信息跨不跨会话？它是不是大块产物？跨会话且小 → 长期记忆；不跨会话且大 → Workspace；不跨会话且小 → Agent State / messages。

四类状态还要有一张「谁可读、谁可写」的权限表：Workspace 文件只对本次 run 可写，长期记忆按 namespace 隔离，Agent State 只对 Runtime 可写。把权限与生命周期一起写进类型定义，新同事接手时不用靠口头约定。

## 把一条信息放到正确的存储层

同一句话「用户是 t1 租户、偏好中文、上次问过 9527 订单、本轮已算出 600 元上限」，要拆成四份：身份与权限属于运行时上下文（由服务端注入，不进模型可改写的层）；本轮工具结果与中间数值属于 State / 检查点（随 `run_id`，任务结束可归档）；会话内前几轮的对话属于短期消息（可摘要）；跨会话稳定的偏好属于长期 Store。

判据是三问：这条信息活多久（一轮 / 一个会话 / 永久）？谁能改它（只有服务端 / 模型可提议 / 用户可编辑）？丢了会怎样（可重算 / 影响体验 / 造成事故）。身份属于「永久 + 只有服务端能改 + 丢了会越权」，因此绝不能像普通记忆一样让模型提议修改。[第 030 讲](/mcp/authorization)的 `tenantId` 覆盖、[第 101 讲](/production/compliance)的权限矩阵，都是这条规则的具体落法。

## 为什么不能把一切塞进 Messages

把长期画像、完整工具结果、所有历史都塞进 messages，短期看最省事，长期会同时触发三个问题：每轮模型调用都重发全部内容，成本按[第 009 讲](/llm/token-cost)的公式近似平方增长；关键约束被稀释（第 013 / 016 讲）；工具调用与结果消息的配对被压缩算法破坏，服务端直接报 400。

正确分层之后，messages 里只留「本轮决策真正需要的最小上下文」：system 约束、当前用户输入、必要的最近几轮、以及本轮工具结果或它们的路径引用。其余内容放到能被**按条件查询**的层：检查点按 `run_id`、Store 按 `user_id`+namespace、Workspace 按产物路径。[第 077 讲](/deep/workspace)会专门讲中间产物为什么不进 messages。

**四层各自的键与生命周期**

```js
const layers = {
  state: { key: 'run_id', ttl: '任务结束归档', writableBy: 'runtime' },
  messages: { key: 'thread_id', ttl: '会话或摘要后', writableBy: 'runtime' },
  store: { key: 'user_id:ns', ttl: '带过期时间', writableBy: 'approved_only' },
  workspace: { key: 'artifact_path', ttl: '按产物版本', writableBy: 'tools' }
}
```

> `writableBy` 是设计重点：长期记忆的写入必须经过审核，见[第 053 讲](/memory/memory-extraction)。

<ArchBlueprint title="四层状态与生命周期" :layers='[{"name":"Agent State","note":"本次运行","protocol":"内存 / Checkpointer","items":[{"label":"计划项","sub":"随任务结束","detail":"当前步骤、预算、完成判据","tone":"purple"}]},{"name":"短期记忆","note":"每轮重发","protocol":"messages","items":[{"label":"Messages","sub":"每轮重发","detail":"短期上下文，成本随轮次累积","tone":"blue"}]},{"name":"长期记忆","note":"跨会话","protocol":"Store","items":[{"label":"用户画像","sub":"结构化","detail":"偏好、身份、历史目标，需审核与过期","tone":"green"},{"label":"经验","sub":"可召回","detail":"带来源与置信度，按需注入","tone":"orange"}]},{"name":"Workspace","note":"跨步骤产物","items":[{"label":"文件与产物","sub":"按 URI 引用","detail":"代码、报告、图表不进消息，只放引用","tone":"gray"}]}]' caption="点击模块查看它的生命周期" />

**放错层的典型症状**

| 误放 | 症状 | 正确位置 |
| --- | --- | --- |
| 把整份报告塞进 Messages | 第二轮就超预算 | Workspace + 引用 |
| 把用户偏好每轮重发 | 注意力稀释 | 长期记忆，按需注入 |
| 把计划项存进长期记忆 | 下次任务被污染 | Agent State |
| 把工具结果当长期记忆 | 过期数据变成事实 | 当轮消息 + Trace |

<Quiz no="S-049" q="一个跨 20 步的代码生成任务，中间产物最该放在哪？" :options='["全部追加到 messages","Workspace 文件系统，消息里只留路径与摘要","长期记忆 Store","system 提示词"]' answer="1" explain="大块产物属于 Workspace；消息里只保留可寻址引用，才能同时控制成本与可追溯性。" />

<StepBox title="问这条信息跨不跨会话" :steps='[{"title":"问这条信息跨不跨会话","body":"跨 → 长期记忆候选","tip":"不跨 → 继续下一问"},{"title":"问是不是大块产物","body":"是 → Workspace 只留 URI","tip":"否 → Agent State 或 messages"},{"title":"问要不要每轮重发","body":"要 → 放进 messages","tip":"不要 → 按需注入"}]' />

**四层状态的生命周期与成本**

| 层 | 存活时间 | 每轮成本 | 典型内容 |
| --- | --- | --- | --- |
| Agent State | 单次运行 | 随循环累积 | 计划项、预算、当前步骤 |
| messages | 单次运行 | 每轮重发全量 | 对话与工具结果 |
| 长期记忆 | 跨会话 | 按需注入少量 | 偏好、画像、经验 |
| Workspace | 跨步骤 | 只传 URI | 代码、报告、图表 |

**四层状态的类型边界**

```ts
type AgentState = { messages: Msg[]; plan: Task[]; budget: Budget; step: number }
type ShortTerm = { thread_id: string; history: Msg[] }
type LongTerm = {
  ns: string[]
  key: string
  value: unknown
  source: string
  expires_at: number | null
}
type WorkspaceFile = {
  uri: string
  version: number
  status: 'draft' | 'approved' | 'stale'
}
```

> 把四类状态写成不同类型，能避免「什么都往 messages 里塞」。

<Quiz no="S-049-B" q="「本季度报告 v3 的完整 Markdown」最应该存在哪一层？" :options='["Agent State","短期 messages","长期记忆 Store","Workspace"]' answer="3" explain="大块产物属于 Workspace；消息里只保留 URI、版本与摘要，否则每轮重发会直接吃满预算。" />

<Callout type="note" title="Checkpointer 是什么" text="Checkpointer 即「检查点保存器」：按 `thread_id` 把状态快照写入存储，服务重启后加载回来继续执行。它保存的是结构化状态（计划、预算、产物引用），不是聊天记录文本。" />
