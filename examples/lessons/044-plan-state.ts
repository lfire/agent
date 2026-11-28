// 第 044 讲 · Plan State、完成判据与 Replanning
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function isDone(state: PlanState) {
  return (
    state.tasks.every(t => t.status === 'done') &&
    state.artifacts.length >= 3 &&
    state.artifacts.every(a => a.citations.length > 0) &&
    state.budget.remainingSteps > 0
  )
}
// 重规划只标记受影响节点，已完成产物不重置
function replan(state, failedTask) {
  const affected = descendants(failedTask, state.tasks)
  return {
    ...state,
    version: state.version + 1,
    tasks: state.tasks.map(t => (affected.has(t.id) ? { ...t, status: 'pending' } : t))
  }
}
