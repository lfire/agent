// 第 040 讲 · RAG 评估：Recall@K / MRR / Faithfulness + 权限隔离
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

for (const case_ of dataset) {
  const hits = await retrieve(case_.question, case_.tenant);
  metrics.recall.push(containsGold(hits, case_.goldIds));
  metrics.acl.push(hits.every(h => h.acl.includes(case_.tenant)));
  const answer = await generate(case_.question, hits);
  metrics.faithful.push(await judge(answer, hits));   // 规则 + LLM-as-a-Judge
}
assert(metrics.acl.every(Boolean), '权限隔离未通过，禁止上线');
