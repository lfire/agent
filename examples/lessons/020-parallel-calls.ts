// 第 020 讲 · 并行工具调用与依赖排序
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const layers = groupByDependency(calls);   // 拓扑分层
for (const layer of layers) {
  const settled = await Promise.allSettled(layer.map(safeExecute));
  for (const r of settled) record(r);        // 成功与失败都进 Trace
  if (settled.some(r => r.status === 'rejected' && isFatal(r.reason))) break;
}
