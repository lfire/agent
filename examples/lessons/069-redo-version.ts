// 第 069 讲 · 局部重做、版本控制与产物契约
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

type Artifact = {
  id: string
  type: 'outline' | 'slide' | 'report'
  version: number
  depends_on: string[]
  status: 'draft' | 'approved' | 'stale'
  uri: string
  review: { by: string; at: number; decision: string }[]
}
function markStale(rootId: string, all: Artifact[]) {
  const affected = descendants(rootId, all)
  return all.map(a => (affected.has(a.id) ? { ...a, status: 'stale' } : a))
}
