// 第 022 讲 · 工具错误：可恢复错误 vs 终止错误
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const err = {
  code: 'INVALID_PARAM',
  field: 'order_id',
  message: '需要 4–12 位数字',
  retryable: true
}
messages.push({
  role: 'tool',
  tool_call_id: call.id,
  content: JSON.stringify({ error: err })
})
if (!err.retryable) stop(reason(err))
