// 第 050 讲 · Thread 与 Checkpointer：会话恢复
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

interface Checkpointer {
  put(thread: string, ns: string, ckpt: string, state: State): Promise<void>;
  getTuple(thread: string, ns: string): Promise<{ ckpt: string; state: State } | null>;
  list(thread: string): Promise<CheckpointMeta[]>;   // 支持回溯到某个版本
}

async function resume(thread: string) {
  const snap = await store.getTuple(thread, 'main');
  return snap ? runtime.continueFrom(snap.state) : runtime.start();
}
