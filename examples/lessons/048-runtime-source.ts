// 第 048 讲 · 阶段综合：手写 Runtime 主干与控制流
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

export class Runtime {
  constructor(private cfg: Config, private tools: ToolRegistry, private trace: Trace) {}

  async run(task: Task, ctx: Context) {
    const state = await this.store.load(task.id) ?? initState(task);
    while (!isDone(state)) {
      this.guard(state);                       // 步数/Token/写次数/重复动作
      const reply = await this.model(state.messages, this.tools.visible(ctx));
      this.trace.model(reply);
      if (reply.final) { verify(reply, this.trace); await this.store.save(state); return reply; }
      for (const call of reply.calls) {
        const res = await this.execute(call, ctx);   // 校验/鉴权/幂等/超时
        state.messages.push(toolMessage(call.id, res));
        this.trace.tool(call, res);
      }
      state = replanIfNeeded(state);           // 只重置受影响子图
      await this.store.checkpoint(state);      // 可断点恢复
    }
    return this.finish(state);
  }
}
