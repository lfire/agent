// 第 030 讲 · 授权、作用域与工具白名单
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

server.setRequestHandler(CallToolRequestSchema, async (req, ctx) => {
  const ability = await policy.allowed(ctx.identity, req.params.name);
  if (!ability) throw new McpError('FORBIDDEN');      // 不能只靠 list 过滤
  const args = schemaOf(req.params.name).parse(req.params.arguments);
  assertScope(ability.scope, args);                   // 路径/租户/域名
  return run(req.params.name, args, ctx.identity);
});
