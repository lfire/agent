// 第 084 讲 · 共享状态、消息总线与冲突合并
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function mergeState(base: State, patches: Patch[]) {
  const byKey = new Map<string, Patch>();
  for (const p of patches.sort((a, b) => a.version - b.version)) {
    const prev = byKey.get(p.key);
    if (prev && !compatible(prev, p)) throw new ConflictError(prev, p);  // 不静默覆盖
    byKey.set(p.key, p);
  }
  return apply(base, [...byKey.values()]);
}
