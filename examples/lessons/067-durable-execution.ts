// 第 067 讲 · 持久化执行与断点恢复
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

async function durableNode(task, state) {
  const key = `${state.run_id}:${task.id}:${state.version}`;
  const done = await effects.get(key);
  if (done) return { ...state, skipped: task.id };     // 已生效，直接复用结果
  const result = await runWithTimeout(task);
  await db.transaction(async tx => {
    await effects.put(key, result, tx);                 // 副作用记录
    await checkpointer.save(task.id, state, tx);       // 状态与副作用同事务
  });
  return state;
}
