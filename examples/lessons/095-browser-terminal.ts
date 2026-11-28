// 第 095 讲 · 浏览器 / 终端 / 文件系统工具与 HTML 瘦身
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

function slim(html: string) {
  const $ = load(html)
  $('script, style, nav, footer, svg, [aria-hidden=true]').remove()
  $('*').each((_, el) => {
    const node = $(el)
    if (node.css('display') === 'none') node.remove()
    for (const a of Object.keys(el.attribs || {})) {
      if (!['href', 'src', 'alt', 'title', 'colspan', 'rowspan'].includes(a))
        $(el).removeAttr(a)
    }
  })
  return $.html()
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n{3,}/g, '\n\n')
}
