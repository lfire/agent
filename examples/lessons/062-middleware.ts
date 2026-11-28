// 第 062 讲 · Middleware：日志、限额、重试、围栏的插入点
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const budgetGuard = createMiddleware({
  name: 'budget-guard',
  beforeModel: async (state, ctx) => {
    if (state.stepCount >= ctx.config.MAX_STEPS) throw new BudgetError('STEP_LIMIT');
    if (state.totalTokens > ctx.config.MAX_TOKENS) throw new BudgetError('TOKEN_LIMIT');
    return state;
  },
  wrapToolCall: async (call, next, ctx) => {
    const t0 = Date.now();
    const res = await next(call);
    ctx.trace.tool({ name: call.name, ms: Date.now() - t0, ok: res.ok });
    return res;
  }
});
