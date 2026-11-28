// 第 089 讲 · 图片理解：截图、表格与版面结构
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

const messages = [
  {
    role: 'user',
    content: [
      { type: 'text', text: '指出这张截图里的报错区域，并说明可能的含义。' },
      {
        type: 'image_url',
        image_url: { url: `data:image/png;base64,${b64}`, detail: 'high' }
      }
    ]
  }
]
// 精确字段交给 OCR + 规则，不让视觉模型直接给金额/单号
