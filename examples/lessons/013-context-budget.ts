// 第 013 讲 · 上下文窗口与预算：把有限上下文当内存用
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

type Budget = {
  limit: number
  system: number
  history: number
  tools: number
  reserve: number
}

function check(b: Budget) {
  const used = b.system + b.history + b.tools + b.reserve
  const free = b.limit - used
  if (free < 0) throw new Error('CONTEXT_OVERFLOW')
  if (free / b.limit < 0.15) return { action: 'trim_or_summarize', free }
  return { action: 'ok', free }
}
