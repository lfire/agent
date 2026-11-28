// 第 054 讲 · 去重、冲突修正、过期与遗忘
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const old = await store.get(ns, 'profile.channel')
if (old && old.value !== candidate.value) {
  await store.markSuperseded(old.id, candidate.id)
  await audit.append({
    type: 'memory.conflict',
    old: old.id,
    next: candidate.id,
    reason: 'user_stated_later'
  })
}
await store.put(ns, 'profile.channel', candidate)
