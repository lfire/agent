// 第 091 讲 · Text-to-SQL 与只读查询生成
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function guardSql(sql: string) {
  const ast = parse(sql);
  if (ast.type !== 'select') throw new SqlError('ONLY_SELECT');
  if (ast.tables.some(t => !ALLOW_TABLES.has(t.name))) throw new SqlError('TABLE_FORBIDDEN');
  if (ast.hasComment || ast.hasMultiStatement) throw new SqlError('SUSPICIOUS');
  if (!ast.where && !ast.limit) throw new SqlError('UNBOUNDED');
  return sql;
}
const rows = await readonlyDb.query(guardSql(sql), { maxRows: 500, timeoutMs: 3000 });
