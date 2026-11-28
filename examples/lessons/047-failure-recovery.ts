// 第 047 讲 · 失败恢复：重试、回退、替代工具与人工升级
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

catch (e) {
  const kind = classify(e);
  trace.failure(kind, e);
  if (kind === 'retryable' && budget.canRetry()) return retry(sameIdempotencyKey);
  if (kind === 'tool_down') return fallbackTool(task, budget);
  if (kind === 'evidence_missing') return escalateToHuman(state);
  return checkpoint(state);        // 保存现场，等待人工或下次续做
}
