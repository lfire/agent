// 第 010 讲 · Message 与角色：system / user / assistant / tool
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

;[
  { role: 'system', content: '只使用提供的工具回答，不得编造订单状态。' },
  { role: 'user', content: '订单 9527 发货了吗？' },
  {
    role: 'assistant',
    content: null,
    tool_calls: [{ id: 'c1', name: 'query_order', args: { id: '9527' } }]
  },
  { role: 'tool', tool_call_id: 'c1', content: '{"status":"shipped"}' },
  { role: 'assistant', content: '已发货。' }
]
