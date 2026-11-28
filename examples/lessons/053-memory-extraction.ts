// 第 053 讲 · 记忆提取：写什么、何时写、谁审核
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

async function proposeMemory(candidate, ctx) {
  if (!ALLOWED_KINDS.has(candidate.kind)) return reject('kind');
  if (await store.similarExists(candidate)) return dedupe(candidate);
  if (candidate.confidence < 0.8) return queueForReview(candidate);
  return store.put(ctx.namespace, candidate.key, withSource(candidate, ctx.run_id));
}
