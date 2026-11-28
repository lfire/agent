// 第 035 讲 · Chunk ID、Metadata 与版本更新
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const chunk_id = hash([doc.id, doc.version, c.heading, c.text].join('|'))
await index.upsert({
  id: chunk_id,
  vector: await embed(c.text),
  metadata: {
    doc_id: doc.id,
    version: doc.version,
    acl: doc.acl,
    source: doc.uri,
    updated_at: Date.now()
  }
})
// 检索时权限过滤必须在向量检索条件里，而不是拿到结果后再丢弃
const hits = await index.query({
  vector: q,
  topK: 8,
  filter: `acl contains '${tenantId}'`
})
