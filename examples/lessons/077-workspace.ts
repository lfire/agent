// 第 077 讲 · Workspace：中间产物为什么不进 Messages
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const workspace = {
  root: `/runs/${runId}`,
  layout: {
    'AGENT.md': '人格与边界',
    'todos.md': '任务清单（write_todos 产物）',
    'src/': '代码产物',
    'assets/': '图片与数据',
    'out/': '最终交付物',
    'trace/': '本轮事件快照'
  },
  write: (p, content) => safeWrite(root, p, content) // 路径必须落在 root 内
}
