// 第 031 讲 · 自研 MCP Server：文件 + SQL + HTTP 三合一
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function assertReadOnly(sql: string) {
  const ast = parse(sql);
  if (ast.type !== 'select') throw new McpError('ONLY_SELECT');
  if (ast.tables.some(t => !ALLOWED_TABLES.has(t.name))) throw new McpError('TABLE_FORBIDDEN');
  if (!ast.where) throw new McpError('WHERE_REQUIRED');       // 防全表扫描
  return sql;
}
const rows = await db.query(assertReadOnly(args.sql), { maxRows: 200, timeoutMs: 3000 });
