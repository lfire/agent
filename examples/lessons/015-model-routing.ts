// 第 015 讲 · 模型选型：普通 / 推理 / 多模态与小模型路由
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

type Task = { kind: 'classify' | 'extract' | 'plan' | 'vision'; tokens: number };

function route(t: Task) {
  if (t.kind === 'vision') return { model: 'vl-max', maxTokens: 2048 };
  if (t.kind === 'plan' || t.tokens > 12000) return { model: 'reasoner', maxTokens: 4096 };
  if (t.kind === 'classify') return { model: 'mini', maxTokens: 256 };
  return { model: 'general', maxTokens: 1024 };
}

// 关键：路由决策本身要进 Trace，否则线上退化无从归因
