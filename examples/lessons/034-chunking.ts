// 第 034 讲 · 文档解析、清洗与分块策略
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function chunk(md: string, maxTokens = 480, overlap = 60) {
  const sections = splitByHeading(md);           // 保留 heading path
  const out = [];
  for (const s of sections) {
    let buf = '';
    for (const para of s.paragraphs) {
      if (tokenCount(buf + para) > maxTokens) {
        out.push({ text: buf, heading: s.path });
        buf = tailOverlap(buf, overlap);
      }
      buf += para + '\n';
    }
    if (buf.trim()) out.push({ text: buf, heading: s.path });
  }
  return out.map((c, i) => ({ ...c, chunk_id: stableId(c) }));
}
