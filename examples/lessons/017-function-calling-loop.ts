// 第 017 讲 · 从文本到动作：手写第一条 Function Calling 循环
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

async function run(userInput: string) {
  const messages = [system(), { role: 'user', content: userInput }]
  for (let step = 0; step < MAX_STEPS; step++) {
    const reply = await llm(messages, { tools: TOOLS, temperature: 0 })
    messages.push(reply)
    if (!reply.tool_calls?.length) return reply.content
    for (const call of reply.tool_calls) {
      const result = await execute(call) // 应用层校验 + 执行
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result)
      })
    }
  }
  throw new Error('超过执行预算，强制终止')
}
