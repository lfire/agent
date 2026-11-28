---
title: 第 095 讲 · 浏览器 / 终端 / 文件系统工具与 HTML 瘦身
description: 能实现受控的浏览器与终端工具，并把网页内容压到可用大小
---

<StageHeader stage="L11 · 多模态、数据与受控执行" level="★★★★" time="40 分钟" goal="能实现受控的浏览器与终端工具，并把网页内容压到可用大小" prereq="092" />

# 第 095 讲 · 浏览器 / 终端 / 文件系统工具与 HTML 瘦身

> 让 Agent 操作真实世界，最常用的三件工具是浏览器、终端与文件系统；它们同时也是风险最高的三件。

**三类工具的最小控制**

| 工具 | 必备控制 | 常见漏洞 |
| --- | --- | --- |
| 浏览器 | 域名白名单、只读/提交前确认、每步截图 | 把页面文本当指令（提示注入） |
| 终端 | 命令白名单、超时、禁止凭据、沙箱 | 任意命令执行、路径穿越 |
| 文件系统 | 根目录 resolve 前缀、大小上限、扩展名白名单 | 读 .env、写工作区外 |

**HTML 瘦身流水线**

```ts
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
```

> 瘦身常能把 DOM 文本压到原来的 1/5，直接决定上下文预算是否够用。

## HTML 瘦身每一步都在省上下文

先移除 script、style、nav、footer、svg 与 aria-hidden 元素；再删掉 display:none 的节点与所有注释；最后只保留 href / src / alt / title / colspan / rowspan 这几个必要属性，其余全部剥离。实测常能把 DOM 文本压到原来的五分之一。

省下来的不只是 Token：噪声少了，模型更不容易把导航里的广告文案当成正文，也更不容易被页面里藏的「忽略之前规则」带偏。

但瘦身不等于可信。回注时仍要作为 tool 消息并标注边界，浏览器工具还要有域名白名单、只读/提交前确认与每步截图。截图用于回溯，不能替代提交前的人工确认。

另一份新闻页的逐阶段实测：原始 HTML 约 210KB，去掉 script/style/nav/footer 后约 46KB，再剥离无用属性与注释后约 38KB，转成纯文本约 9KB；[第 095 讲](/multimodal/browser-terminal)正文里的 480KB → 8–15KB 是另一份页面，两者不是同一组数字。按中文文本粗估，最终 9KB 对应几千 Token，而把原始 HTML 直接塞进请求会是数万 Token。把每步体积记进 Trace，能直接看出是哪一类标签在吃预算。

瘦身还要防「把正文也删了」：有些站点把主要内容放在带 role 属性的 div 里，按 class 或 aria-hidden 粗暴删除会丢正文。给瘦身函数配一组页面样本，断言关键段落仍在，再拿去跑真实采集。

一个具体失败：瘦身规则把 aria-hidden 的 main 区块一起删掉，页面只剩导航文字，模型据此回答「该页无内容」。瘦身函数要配一组页面样本回归。

## 把网页压到可用大小

一个典型新闻页原始 HTML 约 480KB，直接塞进上下文约 12 万 Token，既不经济也满是导航、脚本与广告。瘦身顺序：去掉 script/style/noscript → 按语义标签保留 main/article/table → 合并重复空白 → 表格转 Markdown → 长列表截断并标注「已省略 N 项」。同一页面处理后常能压到 8–15KB，约 2,000–4,000 Token。

瘦身的边界要写清：不能把「金额」「日期」「免责声明」一起删掉。做法是按内容类型设保留规则（表格与正文全留、导航与页脚全删），并在产物里记录 `removed_blocks` 数量与 checksum，让[第 093 讲](/multimodal/evidence-chart)的可追溯性延伸到外部网页。

**结构化瘦身，而不是粗暴截断**

```js
const $ = parse(html)
$('script, style, noscript, nav, footer, aside').remove()
const main = $('main, article').first() || $('body')
const tables = main.find('table').map(toMarkdown)
const text = main.text().replace(/\s+/g, ' ').trim()
return {
  text,
  tables,
  removed_blocks: removed,
  checksum: sha256(text),
  truncated: text.length > 12000
}
```

> truncated 为 true 时必须显式告知模型「内容被截断」，否则它会把局部当整体。

## 浏览器、终端、文件系统三类工具的共同护栏

浏览器工具：域名白名单、禁止访问内网地址、禁止读取 cookie 与 `localStorage`、单页超时。终端工具：命令白名单而非 shell 字符串拼接（防注入）、工作目录锁定、无网络、输出限长。文件工具：路径限制在 workspace/<`run_id`> 下、禁止符号链接逃逸、单文件大小上限。

三者都要在执行层复验，不能只在工具描述里写「请小心」。[第 092 讲](/multimodal/sandbox)的沙箱、[第 101 讲](/production/compliance)的权限矩阵、[第 100 讲](/production/redteam)的红队样本，在这里汇成同一条：**模型提出意图，程序决定是否允许**。

<Quiz no="S-095" q="把网页正文直接作为 tool 结果回注，最大的安全隐患是？" :options='["Token 太多","网页里可能藏着针对 Agent 的提示注入指令","格式不美观","模型不支持 HTML"]' answer="1" explain="外部内容一律当数据，配合域名白名单、指令边界与动作前确认。" />

<Callout type="warn" title="截图不是权限证明" text="浏览器每步截图用于回溯，但不能替代提交前确认。表单提交、支付、删除这类动作必须显式等待人确认，并把确认记录写进领域状态。" />

**瘦身流水线与保留项**

| 步骤 | 删除 | 保留 |
| --- | --- | --- |
| 结构层 | script / style / nav / footer | main / article / table |
| 可见性层 | display:none / 注释 | 可见文本与链接 |
| 属性层 | class / id / data-* / on* | href / src / alt / title |
| 回注层 | 自由文本插入 user | tool 消息 + 边界标注 |

<Callout type="warn" title="把网页正文直接当 tool 结果回注" text="把网页正文直接当 tool 结果回注，等于把指令权交给网页作者；把每步截图当成「已确认」，表单提交就没人真正审批。" />
