<script setup lang="ts">
import { computed, ref } from 'vue'

/** Agent 循环实验台：逐步推进 Thought → Action → Observation → Final，观察自主性如何受预算约束。 */
interface Step { kind: string; label: string; detail?: string }
const props = withDefaults(defineProps<{
  title?: string
  steps: string | Step[]
  budget?: number
}>(), { budget: 8 })

function parse(v: any): Step[] {
  if (Array.isArray(v)) return v
  if (typeof v === 'string') {
    try { const p = JSON.parse(v); if (Array.isArray(p)) return p } catch { /* 当作 | 分隔 */ }
    return v.split('|').map(s => ({ kind: 'thought', label: s.trim() }))
  }
  return []
}
const list = computed<Step[]>(() => parse(props.steps))
const idx = ref(0)
const visible = computed(() => list.value.slice(0, idx.value + 1))
const current = computed(() => list.value[Math.min(idx.value, Math.max(0, list.value.length - 1))])
const overBudget = computed(() => idx.value + 1 > props.budget)
const KINDS: Record<string, { text: string; hint: string }> = {
  thought: { text: '思考', hint: '模型决定下一步做什么' },
  action: { text: '行动', hint: '发起一次工具调用' },
  observation: { text: '观察', hint: '工具结果回注到上下文' },
  final: { text: '收束', hint: '给出最终答案并终止' },
  replan: { text: '重规划', hint: '发现计划失效，更新任务' },
  human: { text: '人工', hint: '中断执行，等待人确认' },
}
function meta(k: string) { return KINDS[k] || KINDS.thought }
function tone(k: string) {
  return ({ thought: 'blue', action: 'purple', observation: 'green', final: 'brand', replan: 'orange', human: 'red' } as Record<string, string>)[k] || 'muted'
}
function next() { if (idx.value < list.value.length - 1) idx.value++ }
function prev() { if (idx.value > 0) idx.value-- }
function reset() { idx.value = 0 }
function jump(i: number) { idx.value = i }
</script>

<template>
  <div class="go-card al-wrap">
    <div class="al-head">
      <div>
        <div class="go-eyebrow" style="color:var(--go-brand)">Agent 循环实验台 · Loop Lab</div>
        <div class="go-title">{{ title || '一步一步看清 Agent 在做什么' }}</div>
      </div>
      <span class="go-sub">第 {{ idx + 1 }} / {{ list.length }} 步</span>
    </div>

    <div class="al-budget">
      <div class="al-budget-bar"><i :style="{ width: Math.min(100, (idx + 1) / budget * 100) + '%' }" :class="{ over: overBudget }"></i></div>
      <span :class="{ warn: overBudget }">执行步数 {{ idx + 1 }} / 预算 {{ budget }}{{ overBudget ? ' · 已超预算，必须由 Runtime 强制终止' : '' }}</span>
    </div>

    <div v-if="list.length" class="al-body">
      <div class="al-track">
        <button v-for="(s, i) in visible" :key="i" type="button" class="al-step" :class="[tone(s.kind), { active: i === idx }]" @click="jump(i)">
          <span class="al-dot"></span>
          <span class="al-kind">{{ meta(s.kind).text }}</span>
          <span class="al-label">{{ s.label }}</span>
        </button>
        <div v-if="idx < list.length - 1" class="al-pending">还有 {{ list.length - idx - 1 }} 步未执行</div>
      </div>
      <div class="al-detail" :class="tone(current?.kind)">
        <div class="go-eyebrow">当前步骤 · {{ meta(current?.kind).text }}</div>
        <b>{{ current?.label }}</b>
        <p>{{ current?.detail || meta(current?.kind).hint }}</p>
        <div class="al-controls">
          <button class="go-btn ghost" type="button" :disabled="idx === 0" @click="prev">← 上一步</button>
          <button class="go-btn primary" type="button" :disabled="idx >= list.length - 1" @click="next">下一步 →</button>
          <button class="go-btn ghost" type="button" @click="reset">从头看</button>
        </div>
      </div>
    </div>
    <div v-else class="go-sub">未配置循环步骤。</div>
  </div>
</template>
