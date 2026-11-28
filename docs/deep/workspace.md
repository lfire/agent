---
title: 第 077 讲 · Workspace：中间产物为什么不进 Messages
description: 能设计文件系统级的产物层，并让 Agent 通过路径引用工作
---

<StageHeader stage="L9 · Skills、Workspace 与深度智能体" level="★★★★" time="35 分钟" goal="能设计文件系统级的产物层，并让 Agent 通过路径引用工作" prereq="076" />

# 第 077 讲 · Workspace：中间产物为什么不进 Messages

> 复杂任务会产生大量代码、图表、草稿与日志。它们需要一个可被寻址、可被 diff、可被重做的家。

## Workspace 目录约定与 path resolve

Workspace 以目录树组织产物，每个文件带版本与状态。Agent 通过 `read_file` / `write_file` / `list_dir` 这类工具操作它，消息里只出现路径与摘要。

好处有三：上下文成本恒定、局部重做可以精确到文件、每次改动都能 diff 与回滚。代价是需要额外的路径权限控制与清理策略。

看一次路径穿越的具体判定：root 是 `/runs/r1`，调用方传 `../../.env`。`safeWrite` 先 `path.resolve(root, p)` 得到 `/runs/.env`，再检查 `resolved.startsWith(root + path.sep)` 为 false，于是返回 `PATH_FORBIDDEN`。若只做字符串拼接而不 resolve，`/runs/r1/../../.env` 会被文件系统直接解析到宿主目录。

同理还要限制返回长度与扩展名：一次读取 3MB 日志会挤掉输出空间，二进制文件则会把乱码写进上下文。把这两项与路径检查放在同一个 `safeWrite` 里，新增工具时才不会有人漏抄。

Workspace 可以借用版本管理的思路：每次写入生成一条 `{ path, version, prev, diff_hash }` 记录，局部重做按 prev 找回上一版；产物状态变化都留一条事件。这样「第 7 页为什么变成这样」不需要翻聊天记录，直接读版本链。清理时按状态保留 approved，删 draft 前先确认没有待审引用。

清理策略要与产物状态挂钩：draft 可定期回收，approved 按业务留存期保留，stale 在重做成功后才删除。按时间一刀切清理，会把正在等待审批的产物一起删掉。

目录还要有配额：单个 run 的 Workspace 大小上限、文件数上限，防止一个死循环把磁盘写满。把配额检查放在 `safeWrite` 里，超限返回 `QUOTA_EXCEEDED` 而不是让进程被系统杀掉。配额与路径、长度、扩展名检查放在一起，构成完整的文件边界。

一个具体失败：`safeWrite` 只做了字符串前缀判断，`/runs/r1/../../.env` 被文件系统解析到宿主目录并读出了密钥。先 resolve 再判前缀是硬要求。

## 把 200 行工具结果从 messages 里搬出去

一次 SQL 查询返回 200 行、约 18KB。若原样回注，[第 009 讲](/llm/token-cost)的公式会让它在此后每一轮模型调用里被重发：6 步任务合计约 90KB 输入，按常见单价已是显著成本，而且关键约束被挤到上下文边缘。Workspace 的做法是：工具把结果写成 workspace://r-7/sales@v2.csv，messages 里只留一行「已写入 sales@v2.csv，共 200 行，列名 / 时间范围 / 校验和」，约 120 字节。

需要细节时再通过路径读取指定范围（前 10 行、某一列、某个聚合值），而不是整份重灌。这既省钱也让「每个数字可追溯」成为可能：答案里的 600 元能指到 `sales@v2.csv` 的某次计算，而不是模型从一大段文本里模糊记住的。

**回注路径引用，而不是原始大对象**

```js
const ref = await workspace.write(runId, 'sales', rows, { version: 2 })
messages.push({
  role: 'tool',
  tool_call_id: call.id,
  content: JSON.stringify({
    ok: true,
    ref,
    rowCount: rows.length,
    columns: ['date', 'region', 'amount'],
    checksum: ref.checksum,
    preview: rows.slice(0, 3)
  })
})
```

> preview 只留 3 行；checksum 让下游能确认读到的确实是这一版。

## Workspace 不是「随便存文件」

四条约束：路径按 `run_id` 隔离（跨任务不可见）、产物带版本（局部重做不覆盖已审批版本）、读写走工具白名单（模型不能给任意绝对路径）、大文件有大小与格式上限（[第 031 讲](/mcp/build-mcp-server)的 `TOO_LARGE` 同样适用）。缺第一条，一个任务可能读到另一个租户的中间数据。

和[第 049 讲](/memory/four-states)四层状态对照：Workspace 属于「产物层」，键是 `artifact_path`，写入者是工具而不是模型直接写磁盘，生命周期按产物版本管理。[第 079 讲](/deep/persona-filesystem)的 FilesystemBackend 就是把这套约束做成统一后端。

**工作区约定**

```ts
const workspace = {
  root: `/runs/${runId}`,
  layout: {
    'AGENT.md': '人格与边界',
    'todos.md': '任务清单（write_todos 产物）',
    'src/': '代码产物',
    'assets/': '图片与数据',
    'out/': '最终交付物',
    'trace/': '本轮事件快照'
  },
  write: (p, content) => safeWrite(root, p, content) // 路径必须落在 root 内
}
```

> 路径穿越是 Workspace 最常见的漏洞，`safeWrite` 必须先 resolve 再判前缀。

<ContextBudget title="对比：把产物塞进上下文 vs 只放引用" :limit="4096" />

<Quiz no="S-077" q="把一份 3000 行生成的源码放进 tool 结果回注，最直接的后果是？" :options='["模型可以逐行读得更仔细","上下文被吃满，后续无法重规划","文件会自动落到 Workspace","整轮生成速度会明显提升"]' answer="1" explain="大块产物应写进 Workspace，回注只留路径、摘要与校验结果。" />

**三类工具的路径与大小控制**

| 操作 | 必须校验 | 违反后的事故 |
| --- | --- | --- |
| `read_file` | resolve 前缀 + 长度上限 | 读到 .env / 撑爆上下文 |
| `write_file` | 目录白名单 + 幂等键 | 写工作区外 / 重复写 |
| `list_dir` | 只暴露 run 目录 | 泄露其它任务文件 |

<CheckList id="accept-077" title="大块产物只以 URI 出现在消息里" items="大块产物只以 URI 出现在消息里|safeWrite 先 resolve 再判前缀|局部重做能精确到文件" />

<Callout type="warn" title="`safeWrite` 不先 resolve 再" text="`safeWrite` 不先 resolve 再判前缀，路径穿越能读到 .env；按时间一刀切清理，会把正在等待审批的产物一起删掉。" />
