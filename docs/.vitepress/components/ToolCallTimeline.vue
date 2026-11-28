<script setup lang="ts">
import { computed, ref } from 'vue'

/** 工具调用时间线：把「模型 → 应用 → 工具」三段职责摊开，点击任一步看细节。 */
interface Step { actor: string; label: string; detail?: string }
const props = withDefaults(defineProps<{
  title?: string
  steps: string | Step[]
}>(), { title: '一次工具调用到底经过谁' })
function parse(v: any): Step[] {
  if (Array.isArray(v)) return v
  if (typeof v === 'string') {
    try { const p = JSON.parse(v); if (Array.isArray(p)) return p } catch { /* 当作 | 分隔 */ }
    return v.split('|').map(s => ({ actor: 'app', label: s.trim() }))
  }
  return []
}
const list = computed<Step[]>(() => parse(props.steps))
const open = ref<number>(0)
const ACTORS: Record<string, { text: string; hint: string }> = {
  model: { text: '模型', hint: '只提出调用意图与参数，不执行任何动作' },
  app: { text: '应用', hint: '校验参数、鉴权、真正发起调用并回注结果' },
  tool: { text: '工具', hint: '在受控环境里执行，返回结构化结果或错误' },
  human: { text: '人工', hint: '敏感动作前确认，可拒绝或改写参数' },
}
function meta(a: string) { return ACTORS[a] || ACTORS.app }
function pick(i: number) { open.value = open.value === i ? -1 : i }
</script>

<template>
  <div class="go-card tl-wrap">
    <div class="go-eyebrow" style="color:var(--go-blue)">工具调用时间线 · Tool Call Trace</div>
    <div class="go-title">{{ title }}</div>
    <div v-if="list.length" class="tl-track">
      <div v-for="(s, i) in list" :key="i" class="tl-row" :class="['tl-' + s.actor, { open: open === i }]">
        <button type="button" class="tl-btn" @click="pick(i)" :aria-expanded="open === i">
          <span class="tl-no">{{ i + 1 }}</span>
          <span class="tl-actor">{{ meta(s.actor).text }}</span>
          <span class="tl-label">{{ s.label }}</span>
          <span class="tl-arrow">{{ open === i ? '▾' : '▸' }}</span>
        </button>
        <div v-if="open === i" class="tl-detail">
          <b>{{ meta(s.actor).hint }}</b>
          <p>{{ s.detail || '这一步的职责边界由调用契约决定，越界就要在代码里拦住，而不是指望模型自觉。' }}</p>
        </div>
      </div>
    </div>
    <div v-else class="go-sub">未配置调用步骤。</div>
    <div class="tl-note">记住一句话：<b>模型提出调用，应用决定是否执行</b>。任何工具结果都必须回注到消息链，模型才「看得见」。</div>
  </div>
</template>
