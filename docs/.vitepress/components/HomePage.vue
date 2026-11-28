<script setup lang="ts">
import { withBase } from 'vitepress'
import { STATS, STAGES } from '../course/generated'
import PathMap from './PathMap.vue'
import ScenarioMatrix from './ScenarioMatrix.vue'
import ProgressTracker from './ProgressTracker.vue'
import ConceptDiagram from './ConceptDiagram.vue'
import FlowTimeline from './FlowTimeline.vue'
import Callout from './Callout.vue'
import Quiz from './Quiz.vue'

// 站点能力清单：描述的是学习交互本身，与具体讲次内容解耦。
const features = [
  { ico: '🔍', t: '逐行讲解', d: '示例代码可以一行行点开看，右侧同步给出这一行在做什么、为什么这么写。' },
  { ico: '🎯', t: '先猜后看', d: '运行结果默认收起，先在脑子里跑一遍再揭晓；答错会解释错在哪，而不是只判对错。' },
  { ico: '🧩', t: '随堂检测', d: '选择题、代码填空、结果预测、动手练习交替出现，把被动阅读变成主动回忆。' },
  { ico: '🖼️', t: '图文并重', d: '概念图、分层蓝图、时序图与架构拓扑都能点击放大、滚轮缩放、拖拽平移。' },
  { ico: '🔬', t: '交互实验台', d: 'Agent 循环、上下文预算、多智能体拓扑、工具调用时序与红队靶场，把抽象机制变成能操作的步骤。' },
  { ico: '📈', t: '进度与速记', d: '每讲可打卡，按 13 个阶段汇总；不少讲次结尾有一页纸速记，实验讲与项目讲则用自检清单或动手练习收束。' },
]
const stats = [
  { n: String(STATS.stages), t: '个递进阶段' },
  { n: String(STATS.lessons), t: '讲完整课程' },
  { n: String(STATS.scenarios), t: '个工程场景' },
  { n: String(STATS.components), t: '个交互组件' },
]
const loop = [
  { title: '建立直觉', desc: '类比 + 概念图，先知道它解决什么', tone: 'blue' },
  { title: '跑通示例', desc: '每段代码都能跑、带真实输出，还能逐行点开看解释', tone: 'green' },
  { title: '验证边界', desc: '猜输出 / 填空 / 边界用例，把猜测变成证据', tone: 'orange' },
  { title: '工程落地', desc: '动手练习、随堂检测与速记卡收束到真实场景', tone: 'purple' },
]
const stageCount = STAGES.length
</script>

<template>
  <div class="home">
    <section class="hp-hero">
      <span class="hp-kicker">从零基础到资深 · 交互式中文教程</span>
      <h1>把 <em>Agent</em> 从「会聊天」<br />做到「能上线」</h1>
      <p>不堆概念，也不只教调 API。这里把 Agent 从第一次模型调用，一路铺到工具循环、MCP、RAG、记忆、运行时、多智能体协作、评测与生产部署，做成一条不跳步的缓坡：13 个阶段、104 讲，每一讲都先说清它为什么出现在这里，再慢慢切入主题。主线之外还有 64 个工程场景、可运行的起步工程与逐讲代码片段，按需取用。</p>
      <div class="hp-actions">
        <a class="hp-btn main" :href="withBase('/guide/before-you-start')">🧭 先读「开始之前」</a>
        <a class="hp-btn alt" :href="withBase('/guide/opening')">🚀 直接从第 001 讲开始</a>
        <a class="hp-btn alt" :href="withBase('/guide/curriculum')">📖 完整课程目录</a>
      </div>
      <p style="margin:.7rem 0 0;color:rgba(255,255,255,.72);font-size:12px">第一次学建议先读「开始之前」；已清楚自己从哪切入，再直接进第 001 讲。</p>
      <div class="hp-stats">
        <div class="hp-stat" v-for="(s, i) in stats" :key="i"><b>{{ s.n }}</b><span>{{ s.t }}</span></div>
      </div>
    </section>

    <section class="hp-section" id="before-you-start">
      <div class="hp-section-head">
        <div class="eyebrow">Before you start</div>
        <h2>先花五分钟，把地图摊开</h2>
        <p>刚开始学 Agent，最容易消耗耐心的往往不是协议细节，而是不知道自己站在哪里、接下来往哪走。这一节把教程的定位、适合的人群、可选路线和站点的用法先说清楚；读完再开始，会顺很多。</p>
      </div>
      <div class="hp-grid">
        <div class="hp-feature"><div class="ico">🧭</div><h4>三条学习路线</h4><p>零基础顺序学、按短板切入、只查一个具体问题，都能找到自己的入口；不要求从头到尾一字不落。</p></div>
        <div class="hp-feature"><div class="ico">🪜</div><h4>逐级递进</h4><p>先能对，再能连；先会执行，再会编排；先能跑通，再能上线。前一阶段的产出，正好是下一阶段的前置。</p></div>
        <div class="hp-feature"><div class="ico">🧰</div><h4>需要准备什么</h4><p>一台能联网的电脑、Node 18+ 或 Python 3.11+、一个顺手的编辑器，以及一个可用的模型 API Key；本地模型方案也会在导学阶段给出。</p></div>
        <div class="hp-feature"><div class="ico">🎛️</div><h4>站点怎么用</h4><p>逐行讲解、先猜输出、随堂检测、可放大概念图、交互实验台与打卡怎么用，都在开篇页里逐项说明。</p></div>
      </div>
      <p style="margin-top:1.2rem;color:var(--go-muted);font-size:14px;line-height:1.9">
        主线之外还有几块补充：<a :href="withBase('/scenarios/')">工程场景矩阵</a>把 64 个场景按领域和难度铺开，
        <a :href="withBase('/examples/')">示例代码</a>把每讲的代码整理成仓库里可直接运行的文件；
        <a :href="withBase('/playground/')">组件自检页</a>则把全部交互组件逐个演示一遍。
      </p>
      <div style="margin-top:1.2rem">
        <Callout type="tip" title="不确定从哪开始？" text="就读「开始之前」。它不教你协议，只回答「这套教程是什么、写给谁、我该怎么用」——把这几件事弄清楚，后面每一讲都会好切入得多。" />
      </div>
      <div style="margin-top:1.2rem"><a class="hp-btn main" style="background:var(--go-brand)" :href="withBase('/guide/before-you-start')">读「开始之前」 →</a></div>
    </section>

    <section class="hp-section">
      <div class="hp-section-head">
        <div class="eyebrow">How you learn</div>
        <h2>不是把文档搬上来，而是重新设计学习过程</h2>
        <p>同样的知识点，读一遍和「先猜、再验证、再练一遍」的留存率完全不同。整套课程把交互做成稳定的学习闭环；但每一讲的章节切法由主题自己决定——原理讲、源码讲、实验讲、复盘讲、项目讲各不相同，不存在统一模具。难点另配可放大的图示和可操作的实验台。</p>
      </div>
      <FlowTimeline :steps="loop" title="一讲的学习闭环" direction="horizontal" />
      <div class="hp-grid" style="margin-top:1.6rem">
        <div class="hp-feature" v-for="(f, i) in features" :key="i">
          <div class="ico">{{ f.ico }}</div><h4>{{ f.t }}</h4><p>{{ f.d }}</p>
        </div>
      </div>
    </section>

    <section class="hp-section" id="components">
      <div class="hp-section-head">
        <div class="eyebrow">Component check</div>
        <h2>先试试交互：一道认知热身题</h2>
        <p>下面这道题用来确认全局组件注册与即时反馈都已生效，它同时也是全站交互形态的一个缩影。</p>
      </div>
      <Callout type="tip" title="组件已全局注册" text="在任意 Markdown 里直接写 Quiz、Callout、AgentLoop、ContextBudget 等标签即可，无需单独 import。" />
      <div style="margin-top:1rem">
        <Quiz no="D-1" q="模型输出了 tool_call，下一步真正决定「要不要执行」的是谁？" :options='["模型自己，它已经决定了", "应用层：校验参数、鉴权并发起调用", "工具服务端，它会自动执行", "用户，每一步都需要人工点击"]' answer="1" explain="模型只提出调用意图与参数；是否执行、以什么身份执行，必须由应用层校验并决定。这是 Agent 安全边界的第一条原则。" />
      </div>
    </section>

    <section class="hp-section" id="roadmap">
      <div class="hp-section-head">
        <div class="eyebrow">Learning path</div>
        <h2>{{ stageCount }} 个阶段，一条不跳步的路线</h2>
        <p>顺序按认知负担设计：先建直觉 → 再学模型与工具 → 再拆运行时 → 再做编排与协作 → 最后做评测与生产化。点任一张卡片可以直接进入对应阶段。</p>
      </div>
      <PathMap />
      <div style="margin-top:1.2rem">
        <ConceptDiagram type="flow4" title="一次学习的完整链路" labels="建立直觉|跑通示例|验证边界|工程落地" caption="四步学习闭环一致，章节结构各不相同" />
      </div>
      <Callout type="tip" title="已经有经验？" text="可以先做练习与速查里的能力自评，按短板切入对应阶段；每讲顶部都标了难度与前置，侧栏按阶段分组，随时能跳回来补。" />
    </section>

    <section class="hp-section" id="scenarios">
      <div class="hp-section-head">
        <div class="eyebrow">Engineering scenarios</div>
        <h2>16 类工程场景：分类 × 难度</h2>
        <p>研发、运维、数据、客服、销售、财会、招聘、内容生产、办公、电商、教育、医疗、安全、浏览器自动化、物联网与多智能体平台，每类内部从 ★ 走到 ★★★★★。点分类标签可以筛选。</p>
      </div>
      <ScenarioMatrix />
    </section>

    <section class="hp-section">
      <div class="hp-section-head">
        <div class="eyebrow">Your progress</div>
        <h2>学到哪了，一眼看得见</h2>
        <p>每讲顶部可以「标记学完」，这里会按 {{ stageCount }} 个阶段汇总。进度只保存在你自己的浏览器里，不会上传，也可以一键清空。</p>
      </div>
      <ProgressTracker />
    </section>

    <section class="hp-cta">
      <h2>准备好写第一条 Agent 循环了吗？</h2>
      <p style="color:var(--go-muted);font-size:14px;line-height:1.8;margin-bottom:1.3rem">先花十分钟认识 Agent 的边界与取舍，第 006 讲就会带你把环境一次装好。</p>
      <a class="hp-btn main" style="background:var(--go-brand)" :href="withBase('/guide/setup')">从环境准备开始 →</a>
    </section>

    <div style="text-align:center;color:var(--go-muted);font-size:12px;line-height:1.8;margin:2rem 0 .5rem">
      为一遍学明白而设计 · 例子均可运行，图示可放大，进度只在本地<br />
      <a :href="withBase('/about/')" style="text-decoration:none">关于本站与内容编排思路 →</a>
    </div>
  </div>
</template>
