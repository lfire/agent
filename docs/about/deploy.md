---
title: 本地运行与 GitHub Pages 部署
description: 教程站点的目录结构、本地命令、Pages 工作流与内容生成链路。
---

# 本地运行与 Pages 部署

这个站点是 VitePress 静态站，仓库 `lfire/agent`，部署在项目页路径 `https://lfire.github.io/agent/`。

## 目录结构

```text
agent/
├── .github/workflows/deploy.yml     # 推送 main 自动构建并发布
├── content/                         # 单一数据源（改课程改这里）
│   ├── stages.json                  # 13 个阶段
│   ├── scenarios.json               # 64 个工程场景
│   ├── lessons/L00..L12.json        # 104 讲完整内容（sections 自定义结构）
│   └── appendices/**/*.md           # 附录页原文
├── tools/course/gen_course.py       # 内容生成器
├── docs/
│   ├── .vitepress/
│   │   ├── config.mts               # 站点配置，导航/侧栏来自 generated.ts
│   │   ├── utils.ts                 # 进度（localStorage）与课程清单
│   │   ├── course/generated.ts      # 由生成器产出的单一数据源
│   │   ├── components/              # 29 个全局交互组件
│   │   └── theme/                   # 组件注册、代码块/表格增强、设计系统
│   ├── <stage>/<slug>.md            # 104 篇正文（生成）
│   ├── <stage>/index.md             # 13 篇阶段导览（生成）
│   ├── guide/curriculum.md          # 总目录（生成）
│   ├── index.md / playground/       # 首页与组件自检（手写）
│   └── public/favicon.svg
├── examples/starter/                # 可运行起步工程（手写，零依赖，--stub 免密钥）
├── examples/lessons/                # 讲内代码片段（生成，含代码块的讲次）
├── research/                        # 参考站点概览/目录与课程蓝图（本地素材）
└── package.json
```

## 本地命令

```bash
npm ci                       # 安装依赖
npm run dev                  # 本地开发
npm run build                # 产物输出到 docs/.vitepress/dist
npm run preview              # 预览构建产物

python3 tools/course/gen_course.py --check   # 重新生成全部页面并校验 sections 数量
node examples/starter/run.mjs --stub          # 零密钥跑通完整 Agent 循环
```

**改内容的正确顺序**：编辑 `content/` 下的数据或附录原文 → 跑生成脚本 → `npm run build` 验证 → 提交。`docs/` 下由生成器产出的文件不要手改。

## GitHub Pages

- 推送到 `main` 触发 `.github/workflows/deploy.yml`：`npm ci` → `python3 tools/course/gen_course.py --check`（从数据源重新生成并校验）→ `npm run build` → 上传 `docs/.vitepress/dist` → 部署到 `github-pages` 环境；也可在 Actions 页面手动触发。生成器只用 Python 标准库，GitHub runner 自带 Python 3。
- 仓库需开启 **Settings → Pages → Source: GitHub Actions**；工作流已声明 `pages: write` 与 `id-token: write` 权限。
- `fetch-depth: 0` 是必需的：页面「最后更新」依赖完整 Git 历史。
- `base` 默认 `/agent/`，与仓库名一致；改用自定义域名或用户主页仓库时，构建时传 `VP_BASE=/`：

```bash
VP_BASE=/ npm run build
```

## 数据链路

```
content/lessons/*.json（每讲自定义 sections）
        ↓ gen_course.py
docs/**/*.md + examples/lessons/*（片段）+ docs/.vitepress/course/generated.ts
        ↓ VitePress
docs/.vitepress/dist → GitHub Pages
```

`generated.ts` 同时驱动导航、侧栏、学习进度、阶段路线与场景矩阵，因此**新增讲次不需要改五处配置**：只要在数据里加一条，重跑生成器即可。`examples/starter/` 是手写的可运行工程，不参与生成、不会被覆盖。

## 不进站点仓库的内容

| 目录 | 用途 | 处理 |
| --- | --- | --- |
| `research/` | 参考站点概览/目录、课程蓝图 | 本地素材，可按需提交或忽略 |
| `.workbuddy/` | 项目工作日志 | 已在 `.gitignore` 中忽略 |
| `drafts/` | 草稿 | 已在 `.gitignore` 中忽略 |
| `docs/.vitepress/dist` / `cache` | 构建产物 | 已忽略 |
