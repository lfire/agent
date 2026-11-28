// 第 083 讲 · Reviewer 与返工闭环
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

for (let round = 0; round < MAX_REWORK; round++) {
  const review = await reviewer.check(artifact, contract);
  if (review.passed) return artifact;
  if (sameIssues(review.issues, lastIssues)) return escalate(review);   // 无进展
  lastIssues = review.issues;
  artifact = await subagent.revise(contract, review.issues);            // 只带驳回项
}
return escalate({ reason: 'REWORK_LIMIT' });
