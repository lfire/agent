// 第 075 讲 · Command 与提示词融合、技能自动选用
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

class SkillRegistry {
  constructor(private dir: string) {}
  index() {
    return readManifests(this.dir)
  } // 只读 name + description
  match(task: string, topK = 1) {
    return rankByRelevance(task, this.index()).slice(0, topK)
  }
  compose(task: string) {
    const skill = this.match(task)[0]
    if (!skill) return systemPrompt(task)
    return (
      systemPrompt(task) + `\n\n## 已加载技能：${skill.name}\n` + readBody(skill.path)
    )
  }
}
