// 第 058 讲 · LangChain 1.x 组件协议与 Runnable
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const chain = prompt.pipe(model).pipe(parser);
await chain.invoke({ question: '什么是 Agent？' });
await chain.batch([{ question: 'A' }, { question: 'B' }], { maxConcurrency: 2 });
for await (const chunk of await chain.stream({ question: '解释 MCP' })) {
  process.stdout.write(String(chunk));
}
