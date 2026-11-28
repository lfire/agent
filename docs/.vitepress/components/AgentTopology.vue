<script setup lang="ts">
import { computed, ref } from 'vue'

/** 多智能体拓扑实验台：切换四种协作结构，点击节点看职责与代价。 */
interface Node { id: string; label: string; x: number; y: number; tone?: string; detail: string }
interface Topo { name: string; desc: string; pros: string; cons: string; nodes: Node[]; edges: [string, string][] }
const TOPOS: Record<string, Topo> = {
  router: {
    name: 'Router 路由', desc: '一个入口按意图把任务转给固定专家，专家之间不通信。',
    pros: '链路短、成本低、易评测', cons: '跨领域任务需要多次路由，上下文易丢失',
    nodes: [
      { id: 'u', label: '用户', x: 40, y: 100, detail: '提出任务，只与路由层交互。' },
      { id: 'r', label: 'Router', x: 190, y: 100, tone: 'brand', detail: '判断意图并分发；不执行具体任务，错误路由会直接传导到结果。' },
      { id: 'a', label: '专家 A', x: 360, y: 40, detail: '只处理自己领域内的子任务。' },
      { id: 'b', label: '专家 B', x: 360, y: 100, detail: '与 A 平行，互不感知。' },
      { id: 'c', label: '专家 C', x: 360, y: 160, detail: '能力边界必须写进路由提示词。' },
    ], edges: [['u', 'r'], ['r', 'a'], ['r', 'b'], ['r', 'c']],
  },
  supervisor: {
    name: 'Supervisor 监督', desc: '主 Agent 只管进度与验收，把子任务委派给 Subagent 并回收产物。',
    pros: '复杂任务可拆分、可返工、产物可控', cons: '主 Agent 成为瓶颈，上下文与成本较高',
    nodes: [
      { id: 's', label: 'Supervisor', x: 40, y: 100, tone: 'brand', detail: '维护任务清单、委派顺序与完成判据，不直接写产物。' },
      { id: 'a', label: 'Subagent A', x: 230, y: 40, detail: '按契约交付产物，不自行扩大任务范围。' },
      { id: 'b', label: 'Subagent B', x: 230, y: 160, detail: '可并行执行，但共享状态要显式传递。' },
      { id: 'v', label: 'Reviewer', x: 400, y: 100, tone: 'green', detail: '校验产物契约，不合格则打回返工并说明原因。' },
    ], edges: [['s', 'a'], ['s', 'b'], ['a', 'v'], ['b', 'v'], ['v', 's']],
  },
  handoff: {
    name: 'Handoff 交接', desc: '当前 Agent 判断自己不该继续，把完整上下文交给下一个 Agent。',
    pros: '接近真实团队分工，责任清晰', cons: '交接协议不严会丢状态，需版本化上下文',
    nodes: [
      { id: 'a', label: '接待', x: 40, y: 100, detail: '收集意图与必要字段，判断是否需要交接。' },
      { id: 'b', label: '专家', x: 200, y: 100, tone: 'brand', detail: '接收带结构的交接单，而不是一整段聊天记录。' },
      { id: 'c', label: '审批', x: 360, y: 100, detail: '敏感动作前介入，可退回上一环节。' },
      { id: 'd', label: '归档', x: 500, y: 100, detail: '写入业务系统并留下审计记录。' },
    ], edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['c', 'b']],
  },
  swarm: {
    name: 'Swarm 蜂群', desc: '去中心化协作，任意成员都能把任务转给最合适的同伴。',
    pros: '鲁棒、无单点瓶颈', cons: '难评测、易循环委派，必须设全局步数预算',
    nodes: [
      { id: 'a', label: '成员 1', x: 90, y: 40, detail: '可自主移交，不经过中心节点。' },
      { id: 'b', label: '成员 2', x: 280, y: 30, tone: 'brand', detail: '移交时携带任务状态，避免重复执行。' },
      { id: 'c', label: '成员 3', x: 280, y: 170, detail: '需要共享终止条件，否则会无限转手。' },
      { id: 'd', label: '成员 4', x: 90, y: 170, detail: '所有移交都要进 Trace，便于事后归因。' },
    ], edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a'], ['a', 'c']],
  },
}
const current = ref<keyof typeof TOPOS>('supervisor')
const topo = computed(() => TOPOS[current.value])
const selected = ref<string>('')
const detail = computed(() => topo.value.nodes.find(n => n.id === selected.value))
function pick(id: string) { selected.value = selected.value === id ? '' : id }
function toneClass(t?: string) { return 'tp-' + (t || 'plain') }
</script>

<template>
  <div class="go-card tp-wrap">
    <div class="go-eyebrow" style="color:var(--go-purple)">多智能体拓扑 · Topology Lab</div>
    <div class="go-title">同一任务，四种协作结构</div>
    <div class="tp-tabs">
      <button v-for="(t, k) in TOPOS" :key="k" type="button" class="go-btn ghost" :class="{ active: current === k }" @click="current = k; selected = ''">{{ t.name }}</button>
    </div>
    <div class="tp-desc">{{ topo.desc }}</div>
    <svg class="tp-canvas" viewBox="0 0 560 220" role="img" :aria-label="topo.name + ' 拓扑图'">
      <line v-for="(e, i) in topo.edges" :key="'e' + i" :x1="(topo.nodes.find(n => n.id === e[0])?.x || 0) + 48" :y1="(topo.nodes.find(n => n.id === e[0])?.y || 0) + 20" :x2="(topo.nodes.find(n => n.id === e[1])?.x || 0) + 48" :y2="(topo.nodes.find(n => n.id === e[1])?.y || 0) + 20" class="tp-edge" />
      <g v-for="n in topo.nodes" :key="n.id" :class="[toneClass(n.tone), { selected: selected === n.id }]" @click="pick(n.id)">
        <rect :x="n.x" :y="n.y" width="96" height="40" rx="10" class="tp-node" />
        <text :x="n.x + 48" :y="n.y + 25" text-anchor="middle" class="tp-label">{{ n.label }}</text>
      </g>
    </svg>
    <div class="tp-foot">
      <div><b class="tp-ok">✓ 优势</b> {{ topo.pros }}</div>
      <div><b class="tp-bad">⚠ 代价</b> {{ topo.cons }}</div>
    </div>
    <div v-if="detail" class="tp-detail"><b>{{ detail.label }}</b> · {{ detail.detail }}</div>
    <div v-else class="go-sub" style="margin-top:.6rem">点击任一节点查看它在协作中的职责。</div>
  </div>
</template>
