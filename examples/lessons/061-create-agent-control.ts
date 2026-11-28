// 第 061 讲 · createAgent 控制流：模型节点、工具节点、消息回注
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

for await (const [mode, chunk] of await graph.stream(input, { streamMode: ['updates',
  'messages'] })) {
  if (mode === 'messages') renderToken(chunk);        // 逐 Token 输出
  if (mode === 'updates') console.log('节点状态更新:', Object.keys(chunk));
}
