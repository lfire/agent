// 第 012 讲 · 结构化输出：JSON Schema、解析器与修复重试
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

async function askJson(prompt: string, schema: object, maxRetry = 1) {
  let messages = [
    { role: 'system', content: '只输出符合 schema 的 JSON。' },
    { role: 'user', content: prompt }
  ]
  for (let i = 0; i <= maxRetry; i++) {
    const raw = await llm(messages, {
      response_format: { type: 'json_object' },
      temperature: 0
    })
    const parsed = safeParse(raw)
    if (parsed && validate(parsed, schema)) return { value: parsed, retries: i }
    if (i === maxRetry) throw new Error('结构化输出修复失败')
    messages = [
      ...messages,
      { role: 'assistant', content: raw },
      {
        role: 'user',
        content: `解析失败，请只输出符合 schema 的 JSON：${JSON.stringify(schema)}`
      }
    ]
  }
}
