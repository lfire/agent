// 第 028 讲 · stdio 传输：手写本地 Server 与 Client
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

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
