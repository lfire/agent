// 第 006 讲 · 环境准备：Node、Python、uv、API Key 与本地模型
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

cp examples/starter/.env.example examples/starter/.env
# examples/starter/.env（纯 KEY=VALUE，不要写 export）
OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://api.example.com/v1
MODEL_NAME=qwen-plus
# .gitignore（仓库根）
.env
**/.env
node_modules/
dist/

# 立刻验证：不需要密钥、不需要网络
node examples/starter/run.mjs --stub
