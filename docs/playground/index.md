---
title: 组件自检 · 站点骨架
description: 用占位数据逐个调用交互组件，验证样式、深浅主题与交互反馈是否正常。
---

# 组件自检

这一页只用于验证站点骨架：所有题干、代码、图示文字都是**与教程主题无关的占位内容**，不包含任何教程正文。每个组件都可以直接点开试一遍；切换右上角「外观」可检查深色主题。

::: tip 组件已全局注册
在任意 Markdown 里直接写 `<Quiz />`、`<Callout />`、`<ConceptDiagram />` 等标签即可，无需单独 import。自检页的用法可以直接复制到将来的教程页里。
:::

<StageHeader stage="骨架自检" level="★" time="10 分钟" goal="确认交互组件与样式全部可用" prereq="无" />

> `StageHeader` 的「标记学完」按钮只在页面列入 `utils.ts` 的 `LESSONS` 后出现，骨架阶段不显示，这是预期行为。

## 文本与提示

<Callout type="tip" title="提示容器" text="支持 **加粗**、`代码` 与 [站内链接](/about/)，用来放补充说明。" />

<Callout type="warn" title="注意容器" text="用于提醒容易出错的地方；四种类型分别是 tip / warn / idea / note。" />

行内术语：<Term word="交互组件" text="在 Markdown 中直接调用、带即时反馈的 Vue 组件。" />（悬停或聚焦可展开说明）。

富文本属性自检：上面两个提示容器已验证 `text` 属性里的 **加粗**、`代码` 与 [站内链接](/about/) 解析。`RichText` 是 Callout 的内部子组件，不单独注册，无需直接调用。

## 讲解类组件

<LineByLine
  title="逐行讲解 · 占位示例"
  code="第 1 行：准备数据\n第 2 行：依次处理\n第 3 行：输出结果"
  notes="这一行负责准备输入|这一行是主要处理过程|这一行把结果交出去"
/>

<CodeTabs
  title="代码标签切换"
  :tabs='[{"label":"写法 A","code":"const a = 1","note":"第一种占位写法"},{"label":"写法 B","code":"const b = 2","note":"第二种占位写法"}]'
/>

<Compare
  title="两栏对照"
  :panels='[{"label":"方案 A","code":"直接做","note":"简单但边界少"},{"label":"方案 B","code":"分步做","note":"显式且可验证"}]'
  note="差异通常不在结果，而在失败时的表现。"
/>

<OutputBox title="运行结果（可先猜后看）" output="第 1 项：就绪\n第 2 项：完成" note="点击揭晓后，还可以再藏起来重来一次。" guess="true" />

<StepBox
  title="分步演示"
  :steps='[{"title":"第一步 · 确认骨架","body":"目录与配置都已就位","tip":"先看首页"},{"title":"第二步 · 逐个自检","body":"把下面的组件都点一遍"},{"title":"第三步 · 开始写内容","body":"往数据文件里填真实数据"}]'
  startLabel="开始"
/>

<KnowledgeCard
  title="骨架速记"
  points="样式与交互已同步|教程内容尚未写入|进度数据留在本地浏览器"
  pitfalls="不要把参考工程的正文搬过来|不要改 .go-* / .hp-* 类名前缀"
  summary="先验证骨架，再写内容。"
/>

## 练习类组件

<Quiz
  no="S-1"
  q="下面哪一项属于站点的交互组件？"
  :options='["Quiz 组件", "GitHub Actions 工作流", "package-lock.json", "favicon.svg"]'
  answer="0"
  explain="Quiz 是全局注册的交互组件；其余三项属于构建与部署配置。"
/>

<Predict
  no="S-2"
  q="点击「揭晓答案」之后会发生什么？"
  :options='["页面跳转到首页", "显示答案与解析卡片", "清空所有进度", "没有任何变化"]'
  answer="1"
  output="显示答案与解析卡片"
  explain="Predict 与 Quiz 共用同一套结果卡片，只是多了一个「先猜后看」的步骤。"
/>

<FillBlank
  no="S-3"
  tpl="组件写在 ___ 里，全局注册后无需 ___。"
  answers="Markdown|import"
  hint="想想标签写在哪里"
  explain="在 Markdown 中直接写标签即可，组件已在 theme/index.ts 里全局注册。"
/>

<Exercise
  title="动手练习 · 占位"
  task="切换一次深色主题，再回到浅色主题，观察组件配色是否一致。"
  hints="入口在右上角外观开关|注意代码块工具条与表格"
  solution="点右上角「外观」，在浅色 / 深色之间切换即可。"
  explain="这一步不产生任何数据，只用于验证两套主题的样式覆盖是否完整。"
/>

<CheckList
  id="skeleton-check"
  title="自检清单（只保存在本地浏览器）"
  items="代码块工具条与折叠|宽表横向滚动|图示点击放大|深浅主题切换|本地搜索"
/>

## 图示类组件

<ConceptDiagram type="flow3" title="概念图 · 三段式流程" labels="输入|处理|输出" caption="点击可放大；滚轮缩放、拖拽平移、ESC 关闭" />

<ArchBlueprint
  title="分层蓝图 · 占位"
  :layers='[{"name":"展示层","note":"页面与组件","protocol":"调用","items":[{"label":"页面","sub":"Markdown","detail":"写内容的入口","tone":"blue"},{"label":"组件","sub":"交互","detail":"全局注册","tone":"purple"}]},{"name":"样式层","note":"设计系统","protocol":"变量","items":[{"label":"主题","sub":"浅色 / 深色","detail":"品牌变量","tone":"green"},{"label":"排版","sub":"表格与代码","detail":"统一规范","tone":"orange"}]},{"name":"构建层","note":"VitePress","items":[{"label":"构建","sub":"静态产物","detail":"输出到 dist","tone":"gray"}]}]'
  caption="点击任一模块可展开职责说明"
/>

<SequenceDiagram
  title="时序图 · 占位"
  actors="调用方|组件|数据源"
  :steps='[{"from":"调用方","to":"组件","label":"发起请求","kind":"call"},{"from":"组件","to":"数据源","label":"读取数据","kind":"call"},{"from":"数据源","to":"组件","label":"返回结果","kind":"return"},{"from":"组件","to":"调用方","label":"渲染反馈","kind":"return"}]'
  caption="点击放大查看完整时序"
/>

<FlowTimeline
  title="流程时间线 · 纵向"
  direction="vertical"
  :steps='[{"title":"搭骨架","desc":"同步样式与交互","tone":"blue"},{"title":"跑自检","desc":"逐个验证组件","tone":"purple"},{"title":"写内容","desc":"填充真实数据","tone":"green"}]'
/>

## 实验台与数据空态

<StepLab />

> `StepLab` 是「逐语句状态演示台」的别名，骨架里只保留一个中性占位场景；`SCENES` 换成真实数据即可演示任意过程。

## Agent 教程专用交互组件

<AgentLoop
  title="ReAct 循环 · 占位演示"
  :steps='[{"kind":"thought","label":"需要先查到订单状态","detail":"模型只提出调用意图，不执行任何动作"},{"kind":"action","label":"调用 query_order(order_id)","detail":"应用校验参数与用户身份后才会真正发起调用"},{"kind":"observation","label":"返回：已发货，物流在途","detail":"工具结果作为 ToolMessage 回注到消息链"},{"kind":"final","label":"回答用户可以查看物流","detail":"满足完成判据，终止循环并给出答案"}]'
  :budget="6"
/>

<ToolCallTimeline
  title="模型 → 应用 → 工具 · 职责边界"
  :steps='[{"actor":"model","label":"提出 query_order(order_id=...)","detail":"只输出结构化的调用意图"},{"actor":"app","label":"校验参数、注入 tenant_id、鉴权","detail":"真正的执行决策在这里，模型无法绕过"},{"actor":"tool","label":"只读查询并返回 JSON","detail":"在最小权限与超时预算内执行"},{"actor":"app","label":"把结果回注为 ToolMessage","detail":"模型下一轮才看得见这次结果"}]'
/>

<ContextBudget title="上下文预算 · 拖动滑块观察溢出" :limit="8192" />

<AgentTopology />

<EvalScorecard title="六层评测评分卡 · 拖动阈值看门禁结果" :threshold="75" />

<RedTeamLab />

<PathMap />

<ScenarioMatrix />

<ProgressTracker />

> 上面三个组件当前显示「尚未配置」属于预期行为：阶段路线、场景矩阵与课程清单在骨架阶段都保持为空。

## 代码块工具条与宽表增强

下面这段占位代码超过 8 行，用来检查语言标签、复制按钮、整块折叠与按结构逐行折叠：

```ts
// 代码块增强自检：这一段不是教程内容
const checks = [
  'language tag',
  'copy button',
  'collapse block',
  'inline fold',
  'table enhancement',
  'lightbox zoom',
  'local search',
  'dark mode',
]

function report(items: string[]): string {
  return items.map((item, index) => `${index + 1}. ${item}`).join('\n')
}

console.log(report(checks))
```

下面这张宽表用来检查横向滚动容器、首列固定与右侧渐隐提示：

| 分组 | 检查项 | 预期表现 | 触发条件 | 状态 |
| --- | --- | --- | --- | --- |
| 代码块 | 语言标签 | 显示 TS 等语言名 | 任意代码块 | 待验证 |
| 代码块 | 一键复制 | 复制完整源码 | 点复制按钮 | 待验证 |
| 代码块 | 整块折叠 | 保留前几行并提供展开 | 行数 ≥ 8 | 待验证 |
| 表格 | 横向滚动 | 宽表可左右滚动 | 列数 ≥ 3 且内容较宽 | 待验证 |
| 图示 | 点击放大 | 全屏缩放与拖拽 | 概念图 / 时序图 | 待验证 |
| 主题 | 深浅切换 | 变量整体覆盖 | 右上角外观 | 待验证 |

自检完成。若以上交互都正常，就可以开始写教程正文了；站点配置与扩展位置见[关于本站](/about/)。
