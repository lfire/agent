// 第 072 讲 · 阶段综合：AI 演示文稿流水线
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

async function redo(runId: string, slideId: string, instruction: string) {
  const state = await checkpointer.load(runId)
  const affected = markStale(slideId, state.artifacts)
  const next = {
    ...state,
    version: state.version + 1,
    instruction,
    artifacts: affected
  }
  await queue.enqueue({
    runId,
    from: slideId,
    idempotencyKey: `${runId}:${slideId}:${next.version}`
  })
  return {
    runId,
    version: next.version,
    affected: affected.filter(a => a.status === 'stale').length
  }
}
