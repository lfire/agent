// 第 037 讲 · BM25 与混合检索
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function rrf(lists: string[][], k = 60) {
  const score = new Map<string, number>();
  for (const list of lists) {
    list.forEach((id, rank) => score.set(id, (score.get(id) || 0) + 1 / (k + rank + 1)));
  }
  return [...score].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
const candidates = rrf([vectorHits.map(h => h.id), bm25Hits.map(h => h.id)]);
