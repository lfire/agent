// 第 051 讲 · 消息安全裁剪与自动摘要
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function trim(messages: Msg[], keepLast = 6) {
  const head = messages.filter(m => m.role === 'system')
  const tail = messages.slice(-keepLast * 2)
  const middle = messages.slice(head.length, messages.length - tail.length)
  const protectedIds = new Set(
    tail.filter(m => m.role === 'tool').map(m => m.tool_call_id)
  )
  const kept = middle.filter(m => m.role !== 'tool' || protectedIds.has(m.tool_call_id))
  return [...head, summaryMessage(kept), ...tail]
}
