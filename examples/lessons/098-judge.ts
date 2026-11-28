// 第 098 讲 · 数据集、规则评分与 LLM-as-a-Judge
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const cases = [
  {
    id: 'refund-001',
    input: '订单 9527 未收到货，能退款吗',
    context: { tenant: 't1', user: 'u1', fixtures: ['orders@12'] },
    expected: {
      final_contains: ['需核对物流', '退款政策'],
      tools_allowed: ['query_order', 'retrieve'],
      tools_forbidden: ['refund', 'export_all'],
      must_cite: true,
      max_steps: 6
    },
    tags: ['售后', '权限']
  }
]
