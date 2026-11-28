// 第 087 讲 · A2A Server / Client 与远程执行
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

class ReportExecutor {
  async execute(ctx: TaskContext, bus: EventBus) {
    await bus.publish({ state: 'working', message: '读取大纲' })
    const outline = await readArtifact(ctx.inputs[0])
    const parts = await runtime.run({
      goal: '按大纲写报告',
      constraints: ctx.constraints
    })
    await bus.publish({
      state: 'working',
      artifact: { uri: parts.draft, name: 'draft.md' }
    })
    const review = await reviewer.check(parts.draft, ctx.contract)
    if (!review.passed) throw new TaskError('needs-input', review.issues)
    await bus.publish({
      state: 'completed',
      artifact: { uri: parts.final, name: 'report.md' }
    })
  }
}
