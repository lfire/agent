// 第 092 讲 · 受限执行：沙箱、白名单与资源配额
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const sandbox = await create({
  image: 'agent-runner:latest',
  network: 'none',
  cpuMs: 2000,
  memoryMb: 256,
  timeoutMs: 5000,
  writable: ['/workspace/out'],
  envWhitelist: ['LANG']
})
const result = await sandbox.run(code, { maxOutputBytes: 64 * 1024 })
await sandbox.destroy() // 每次执行后销毁，不复用被污染的容器
