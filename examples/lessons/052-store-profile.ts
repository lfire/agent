// 第 052 讲 · Store、用户画像与跨会话信息
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

await store.put(['tenant', tenantId, 'user', userId], 'profile.timezone', {
  value: 'Asia/Shanghai',
  source: { run_id, step: 3, kind: 'user_stated' },
  confidence: 0.95,
  created_at: Date.now(),
  expires_at: null,
  acl: ['assistant.read']
})
