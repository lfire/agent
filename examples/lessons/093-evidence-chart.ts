// 第 093 讲 · 图表、依据与每个数字可追溯
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const metric = {
  id: 'm_refund_rate_2026Q2',
  definition: '退款订单数 / 有效订单数，按支付时间归期',
  sql: [
    "SELECT SUM(CASE WHEN status='refunded' THEN 1 ELSE 0 END)",
    '  * 1.0 / COUNT(*) AS refund_rate',
    "FROM orders WHERE paid_at >= '2026-04-01'",
    "  AND paid_at < '2026-07-01'"
  ].join(' '),
  executed_at: Date.now(),
  data_version: 'orders@v12',
  value: 0.0372,
  unit: 'ratio',
  evidence: ['chunk:policy#12', 'table:orders'],
  chart: { type: 'line', x: 'month', y: 'refund_rate' }
}
