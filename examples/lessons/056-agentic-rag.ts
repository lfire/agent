// 第 056 讲 · Agentic RAG：按需检索、多轮补查与证据判断
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const tools = [
  {
    name: 'retrieve',
    schema: {
      query: string,
      scope: enum(['policy', 'manual', 'ticket']),
      topK: number
    },
    exec: searchIndex
  },
  {
    name: 'evidence_check',
    schema: { claim: string, chunk_ids: string[] },
    exec: verifySupport
  }
]
// 完成判据：每个结论都有支持片段，且没有未解决的冲突
const done = state => state.claims.every(c => c.supported) && !state.conflicts.length
