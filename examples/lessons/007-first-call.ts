// 第 007 讲 · 第一次调用：手写一条最小 messages 请求
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const body = {
  model: process.env.MODEL_NAME,
  messages: [
    { role: 'system', content: '你是严谨的技术助手，只回答被问到的问题。' },
    { role: 'user', content: '用一句话解释什么是 Agent。' }
  ],
  temperature: 0.2
}
const res = await fetch(`${process.env.OPENAI_BASE_URL}/chat/completions`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
  },
  body: JSON.stringify(body)
})
const data = await res.json()
console.log(data.choices[0].message.content)
