// 第 021 讲 · 副作用、幂等键与重试安全
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

async function writeWithIdempotency(key: string, payload: object) {
  return db.transaction(async tx => {
    const existing = await tx.idempotency.find(key);
    if (existing) return existing.result;          // 直接返回首次结果
    const result = await tx.orders.apply(payload);
    await tx.idempotency.insert(key, result);      // 唯一索引兜底并发
    return result;
  });
}
