// 第 080 讲 · 中间件实战：安全围栏 + 耗时与 Token 统计
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

export const guard = createMiddleware({
  name: 'safety-meter',
  beforeModel: async (state, ctx) => {
    if (state.step >= ctx.cfg.maxSteps) throw new GuardError('STEP_LIMIT')
    return state
  },
  wrapToolCall: async (call, next, ctx) => {
    if (!ctx.policy.allowed(ctx.identity, call.name, call.args))
      throw new GuardError('FORBIDDEN')
    const t0 = performance.now()
    const res = await next(call)
    ctx.meter.add({
      tool: call.name,
      ms: performance.now() - t0,
      tokens: ctx.lastUsage?.total_tokens ?? 0
    })
    return res
  },
  afterModel: async (msg, ctx) => verifyClaims(msg, ctx.trace)
})
