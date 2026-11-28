// 第 039 讲 · Rerank、引用溯源与资料不足拒答
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const top = await rerank(question, candidates, 20)
if (top[0].score < MIN_RERANK) {
  return {
    answer: '现有资料无法确定，建议转人工或补充材料。',
    citations: [],
    refused: true
  }
}
const context = top
  .slice(0, 6)
  .map((c, i) => `[${i + 1}] ${c.text}\n  (chunk_id=${c.id})`)
  .join('\n')
const answer = await llm(
  system('只依据给定片段回答；每个结论后标注 [n]；片段不足时明确说不知道。'),
  { context, question }
)
assertCitations(answer, top.slice(0, 6)) // 引用 id 必须存在
