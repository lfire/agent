// 第 060 讲 · createAgent：状态构建与图编译
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const State = Annotation.Root({
  messages: Annotation<Msg[]>({ reducer: appendOrReplace, default: () => [] }),
  tenantId: Annotation<string>({ reducer: keepFromServer, default: () => '' }),
  remainingSteps: Annotation<number>({ reducer: (a, b) => b, default: () => 8 })
});
// tenantId 只能由应用注入，reducer 不接受模型写入
