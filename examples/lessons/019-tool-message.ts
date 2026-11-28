// 第 019 讲 · 工具结果回注：ToolMessage 与消息链
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const results = await Promise.all(
  calls.map(async c => ({
    id: c.id,
    value: await execute(c)
  }))
)
// 必须按调用顺序回注，否则模型可能把 A 的结果当成 B 的
for (const r of results) {
  messages.push({ role: 'tool', tool_call_id: r.id, content: JSON.stringify(r.value) })
}
