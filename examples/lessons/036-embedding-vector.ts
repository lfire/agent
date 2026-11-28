// 第 036 讲 · Embedding、相似度、TopK 与向量库
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function cosine(a: number[], b: number[]) {
  let dot = 0,
    na = 0,
    nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] ** 2
    nb += b[i] ** 2
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1)
}
const ranked = chunks
  .map(c => ({ c, score: cosine(qVec, c.vector) }))
  .filter(r => r.score >= 0.72)
  .sort((x, y) => y.score - x.score)
  .slice(0, 8)
