// 第 024 讲 · 阶段综合：MiniAgent v1（能查能算能答）
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

import { config } from './config'
import { TOOLS, execute } from './tools'
import { trace } from './trace'

export async function agent(input: string, ctx: { userId: string; tenantId: string }) {
  const messages = [system(config.systemPrompt), { role: 'user', content: input }]
  for (let step = 0; step < config.MAX_STEPS; step++) {
    const reply = await llm(messages, { tools: TOOLS, temperature: 0 })
    trace.model(step, reply)
    messages.push(reply)
    if (!reply.tool_calls?.length) return { answer: reply.content, steps: step + 1 }
    for (const call of reply.tool_calls) {
      const result = await execute(call, ctx) // 校验 + 权限 + 幂等
      trace.tool(step, call, result)
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result)
      })
    }
  }
  throw new Error('budget_exceeded')
}
