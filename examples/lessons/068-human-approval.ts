// 第 068 讲 · 人工审批：中断、__interrupt__ 与恢复
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const app = graph.compile({ checkpointer, interruptBefore: ['approve'] });
const first = await app.invoke({ ...input }, { configurable: { thread_id } });
if (first.__interrupt__) return renderApprovalUI(first.__interrupt__.value);

// 审批通过后，用同一个 thread_id 继续，而不是新开一次运行
const resumed = await app.invoke(
  new Command({ resume: { approved: true, comment } }),
  { configurable: { thread_id } }
);
