// 第 018 讲 · 工具契约：JSON Schema 设计与参数校验
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

{
  name: 'query_order',
  description: '按订单号查询订单状态。只返回调用者有权限查看的订单。',
  parameters: {
    type: 'object',
    properties: {
      order_id: { type: 'string', pattern: '^[0-9]{4,12}$', description: '订单号，纯数字' },
      fields: { type: 'array', items: { type: 'string', enum: ['status', 'shipped_at',
        'carrier'] } }
    },
    required: ['order_id'],
    additionalProperties: false
  }
}
