// 第 102 讲 · 成本与延迟：缓存、批处理、模型路由
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const bill = await meter.byRun(runId);
report({
  model: bill.modelTokens * price.model,
  tools: bill.toolCalls * price.toolAvg,
  retries: bill.retryCount,          // 重试是最容易被忽视的隐藏成本
  p95: bill.p95LatencyMs,
  breakdownByStep: bill.steps.map(s => ({ step: s.id, tokens: s.tokens, ms: s.ms }))
});
