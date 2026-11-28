// 第 082 讲 · 任务委派与产物契约
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const contract = {
  task_id: 't3',
  goal: '生成第 3 章正文',
  inputs: [{ uri: 'ws://runs/r1/out/outline.md', version: 2 }],
  output: {
    type: 'markdown',
    schema: { required: ['title', 'body', 'citations'] },
    maxChars: 4000
  },
  constraints: ['不得修改其它章节', '不得访问外部网络', '每个结论带引用'],
  done_when: 'schema 校验通过且 citations.length >= 3',
  budget: { maxSteps: 6, maxTokens: 12000 }
}
