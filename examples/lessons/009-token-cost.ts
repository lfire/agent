// 第 009 讲 · Token、分词与计费：一次请求成本怎么算
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

type Price = { in: number; out: number } // 元 / 1M tokens

function estimate(
  baseInput: number,
  perStepOutput: number,
  price: Price,
  rounds: number
) {
  // 初始上下文每一轮都要重发：baseInput * rounds
  // 之前各轮的输出会在后续轮次里逐次累加：perStepOutput * (0 + 1 + ... + rounds-1)
  const cumulativeInput =
    baseInput * rounds + (perStepOutput * (rounds * (rounds - 1))) / 2
  const outputTokens = perStepOutput * rounds
  return {
    cumulativeInput,
    cost: (cumulativeInput * price.in + outputTokens * price.out) / 1e6
  }
}
