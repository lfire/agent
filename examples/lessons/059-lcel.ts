// 第 059 讲 · LCEL 与可组合运行时
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const chain = RunnableSequence.from([
  {
    policy: retriever.pipe(promptA).pipe(model),
    orders: RunnableLambda.from(lookupOrders),
    question: input => input.question
  },
  promptB.withFallbacks([simplePrompt]),
  model.withRetry({ stopAfterAttempt: 2 }),
  new JsonOutputParser()
])
const result = await chain.invoke(
  { question },
  { callbacks: [tracer], tags: ['lesson-059'] }
)
