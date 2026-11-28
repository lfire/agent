// 第 046 讲 · 结果校验：空结果、证据冲突、幻觉动作
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function verify(answer: string, trace: TraceEvent[]) {
  const claimed = extractActions(answer);              // 「已退款」「已发送」
  for (const c of claimed) {
    const ev = trace.find(e => e.type === 'tool.call' && e.tool === c.tool && e.status === 'ok');
    if (!ev) throw new VerificationError('CLAIM_WITHOUT_EVIDENCE', c);
  }
  return true;
}
