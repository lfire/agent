// 第 063 讲 · LangGraph：State / Node / Edge / 条件边
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const graph = new StateGraph(OrderState)
  .addNode('triage', triage)
  .addNode('expert', answerWithRag)
  .addNode('approve', humanApproval)
  .addNode('commit', writeBack)
  .addEdge(START, 'triage')
  .addConditionalEdges('triage', r => r.risky ? 'approve' : 'expert')
  .addEdge('approve', 'commit')
  .addEdge('expert', END);

const app = graph.compile({ checkpointer, interruptBefore: ['approve'] });
