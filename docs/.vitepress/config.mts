import { defineConfig } from 'vitepress'
// 导航 / 侧栏由 content/ 下的课程数据生成，见 tools/course/gen_course.py
import { NAV, SIDEBAR } from './course/generated'

// GitHub 项目页部署在子路径下，base 与仓库名一致（本仓库为 lfire/agent）。
// 改用自定义域名 / 用户主页仓库时，构建时传 VP_BASE=/ 即可，无需改代码。
const BASE = process.env.VP_BASE || '/agent/'

// 站点品牌信息：与教程内容无关，改这两处即可换标题与描述。
const SITE_TITLE = 'Agent 教程'
const SITE_DESC = '一套关于 Agent 的交互式中文教程 · 站点骨架，教程内容待补充。'

export default defineConfig({
  lang: 'zh-CN',
  title: SITE_TITLE,
  description: SITE_DESC,
  base: BASE,
  outDir: '.vitepress/dist',
  cacheDir: '.vitepress/cache',
  lastUpdated: true,
  cleanUrls: true,
  ignoreDeadLinks: true,
  metaChunk: true,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${BASE}favicon.svg` }],
    ['meta', { name: 'theme-color', content: '#4c47b5' }],
    ['meta', { name: 'og:title', content: `${SITE_TITLE} · 交互式中文教程` }],
    ['meta', { name: 'og:description', content: SITE_DESC }],
  ],
  vite: {
    build: {
      // 本地全文搜索索引只在打开搜索框时懒加载；提高阈值避免构建时输出无害的体积提示。
      chunkSizeWarningLimit: 5000,
    },
  },
  markdown: {
    lineNumbers: true,
    container: {
      tipLabel: '小贴士',
      warningLabel: '注意',
      dangerLabel: '当心',
      infoLabel: '说明',
      detailsLabel: '展开查看详情',
    },
    // 允许组件属性里的 < 与 > 原样输出（组件用法讲解会用到）
    html: true,
  },
  themeConfig: {
    logo: '/favicon.svg',
    siteTitle: SITE_TITLE,
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一节', next: '下一节' },
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    sidebarMenuLabel: '课程目录',
    returnToTopLabel: '回到顶部',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索本站', buttonAriaLabel: '搜索本站' },
          modal: {
            noResultsText: '没有找到相关内容',
            resetButtonTitle: '清除搜索',
            backButtonTitle: '返回',
            displayDetails: '展开详情',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },
    // 导航与侧栏来自 content/ 的单一数据源；改课程只需改数据后重跑生成脚本。
    nav: NAV,
    sidebar: SIDEBAR,
    socialLinks: [{ icon: 'github', link: 'https://github.com/lfire/agent' }],
    footer: {
      message: '交互式教程站点骨架 · 教程内容待补充',
      copyright: '© 2026 Agent 教程',
    },
  },
})
