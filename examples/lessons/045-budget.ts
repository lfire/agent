// 第 045 讲 · 执行预算、步数上限与死循环检测
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const seen = new Map<string, number>();
function guard(call: ToolCall) {
  const key = call.name + ':' + stableStringify(call.args);
  const n = (seen.get(key) || 0) + 1;
  seen.set(key, n);
  if (n >= 2) throw new BudgetError('REPEATED_ACTION', { key });
  if (usedTokens > BUDGET.tokens) throw new BudgetError('TOKEN_LIMIT');
  if (writeCount > BUDGET.writes) throw new BudgetError('WRITE_LIMIT');
}
