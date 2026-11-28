---
title: 第 028 讲 · stdio 传输：手写本地 Server 与 Client
description: 能实现一对通过标准输入输出通信的 MCP 端点，并知道它的适用边界
---

<StageHeader stage="L3 · MCP 协议与能力连接" level="★★★" time="45 分钟" goal="能实现一对通过标准输入输出通信的 MCP 端点，并知道它的适用边界" prereq="026 / 027" />

# 第 028 讲 · stdio 传输：手写本地 Server 与 Client

> 本地工具最简单的形态：Host 把 Server 作为子进程拉起，双方用换行分隔的 JSON-RPC 消息在 stdin/stdout 上对话。

## stdio 的 stdout 为什么不能写日志

无需端口、无需鉴权网络层、生命周期随父进程，天然适合文件系统、Git、本地数据库这类「只该访问本机」的能力。

代价是只能单机、无法水平扩展，且 stdout 被协议占用——任何日志都必须写到 stderr，否则会污染 JSON-RPC 流，这也是本地 Server 最常见的诡异报错来源。

Inspector 连上 Server 后，先看它发出的 initialize 帧与 Server 回的能力声明是否都有 tools 字段；再单独发一次 `tools/list`，确认返回里 `read_file` 的 `inputSchema` 有 path 且 required 包含它。这两步都不接模型，输出干净才继续。

如果这一步就报 JSON 解析错，九成是 Server 启动脚本把日志打到了 stdout：临时把启动命令改成 `node server.js 2>server.log`，再跑一遍即可验证。接上 Client 后还要检查 `listTools()` 的长度与 Inspector 一致，最后用 `callTool` 传一个不存在的路径，看是否返回结构化的 `PATH_FORBIDDEN` 而不是抛堆栈。

再补一个进程细节：Client 关闭时要等子进程真正退出，否则端口与文件句柄会残留；在容器里跑时还要处理 `SIGTERM`，让 Server 有机会 flush 缓冲区。把「启动 → 握手 → 调用 → 关闭 → 确认进程退出」写成一条集成测试，能挡住大多数只在生产环境出现的僵尸进程问题。

## stdio 端点最容易踩的三个坑

stdio 传输用标准输入输出传 JSON-RPC 消息，一条消息一行、以换行分隔。坑一：把日志写到 stdout。任何 `console.log` 都会被 Client 当成协议消息解析，会话立即崩掉；日志必须走 stderr。坑二：用了带换行的 pretty JSON，一条消息被拆成两行，Client 解析失败。坑三：Server 里做了阻塞式同步 I/O，stdin 长时间不消费，看起来像「连不上」。

适用边界也清楚：stdio 适合本机、单用户、由 Host 直接拉起子进程的场景（本地文件、本地 Git、本地数据库），不需要网络与鉴权；一旦要被多个应用共享、跨机器、或需要独立扩缩容，就该换成 029 讲的 HTTP 传输。别为了「简单」把生产环境的远程服务硬塞进 stdio。

**一个能跑的最小 stdio Server 骨架**

```js
import readline from 'node:readline'
const rl = readline.createInterface({ input: process.stdin })
function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n')
}
rl.on('line', line => {
  const req = JSON.parse(line)
  if (req.method === 'initialize')
    send({
      jsonrpc: '2.0',
      id: req.id,
      result: {
        protocolVersion: '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'local-demo', version: '1.0' }
      }
    })
  if (req.method === 'tools/list')
    send({ jsonrpc: '2.0', id: req.id, result: { tools: TOOLS } })
})
// 调试信息只能写 stderr：process.stderr.write(...)
```

> notifications/initialized 没有 id，处理时要跳过 send，否则会多发一条无主响应。

## 用一条真实消息验证端点

验证方式不是「启动没报错」，而是手工喂一行并比对输出：向 stdin 写入 `{"jsonrpc":"2.0","id":1,"method":"initialize","params":{...}}`，检查 stdout 是否恰好一行合法的 initialize 结果，且 stderr 里只有日志。再喂 `tools/list`，检查返回的每个工具都有 name、description、`inputSchema` 三个字段——缺 `inputSchema` 时 Client 侧无法生成参数，模型会开始编造字段。

把这两条请求写成一个 shell 测试脚本，每改一次 Server 就跑一次。[第 031 讲](/mcp/build-mcp-server)做完整 Server 时，这份脚本会扩成含权限、限流、错误码的四组断言。可运行、可重复，是这一阶段所有示例的共同标准。

**Server 侧（示意，可直接改造成真实工具）**

```ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'

const server = new Server(
  { name: 'local-files', version: '1.0.0' },
  { capabilities: { tools: {} } }
)

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'read_file',
      description: '读取工作区内文本文件',
      inputSchema: {
        type: 'object',
        properties: { path: { type: 'string' } },
        required: ['path']
      }
    }
  ]
}))

server.setRequestHandler(CallToolRequestSchema, async req => {
  if (req.params.name !== 'read_file') throw new Error('unknown tool')
  return { content: [{ type: 'text', text: safeRead(req.params.arguments.path) }] }
})

await server.connect(new StdioServerTransport()) // 日志一律走 stderr
```

> `safeRead` 必须校验路径在允许的工作区根目录内。

**Client 侧：拉起、发现、调用**

```ts
const transport = new StdioClientTransport({ command: 'node', args: ['./server.js'] })
const client = new Client({ name: 'mini-agent', version: '1.0.0' })
await client.connect(transport)
const { tools } = await client.listTools()
const result = await client.callTool({
  name: 'read_file',
  arguments: { path: 'README.md' }
})
await client.close() // 关掉子进程，避免僵尸进程
```

> Client 关闭时要确保子进程一起退出。

<Callout type="warn" title="调试顺序" text="先用 MCP Inspector 单独跑通 Server，再接 Client，最后才接模型。三个一起调，报错几乎无法定位。" />

**stdio 调试三步每步的预期输出**

| 步骤 | 命令/动作 | 预期 | 不通过说明 |
| --- | --- | --- | --- |
| 1 | Inspector 连 Server | 列出 `read_file` 及其 schema | stdout 被日志污染或 handler 未注册 |
| 2 | `Client.listTools()` | 返回带 `inputSchema` 的清单 | 协议版本或能力声明不一致 |
| 3 | `Client.callTool()` | 返回结构化 text | 路径校验或参数 schema 有问题 |

<CheckList id="check-028" title="stdio 联调自检" items="Server 的日志全部走 stderr|Inspector 能单独列出工具|Client 能拉到 tools/list|tools/call 返回结构化结果|关闭 Client 时子进程一起退出" />

**stdio 调试三步**

| 顺序 | 做什么 | 为什么 |
| --- | --- | --- |
| 1 | 单独跑 Server + Inspector | 先确认协议流干净，日志没写进 stdout |
| 2 | 接 Client 拉 `tools/list` | 确认能力清单与 schema 正确 |
| 3 | 再接模型跑 `tools/call` | 此时报错只可能来自参数或权限 |

<CheckList id="wrap-028" title="日志全部走 stderr" items="日志全部走 stderr|先用 Inspector 单独验证 Server|关闭 Client 时子进程一起退出" />
