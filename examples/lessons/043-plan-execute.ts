// 第 043 讲 · Plan-and-Execute 与依赖调度
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const plan = {
  goal: '生成本季度售后分析',
  done_when: '报告含三类指标且每个数字可追溯到查询',
  tasks: [
    { id: 't1', name: '查退款率', needs: [], tool: 'sql_query' },
    { id: 't2', name: '查物流时效', needs: [], tool: 'sql_query' },
    { id: 't3', name: '合并分析', needs: ['t1', 't2'], tool: 'compose' }
  ]
};
assertAcyclic(plan.tasks);        // 环会让执行永远不结束
