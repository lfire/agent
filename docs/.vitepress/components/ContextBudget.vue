<script setup lang="ts">
import { computed, ref } from 'vue'

/** 上下文预算计算器：把有限的上下文窗口当成需要分配的内存。 */
const props = withDefaults(defineProps<{
  limit?: number
  title?: string
}>(), { limit: 8192, title: '上下文预算实验台' })

const system = ref(800)
const history = ref(2400)
const tools = ref(1800)
const reserve = ref(1200)
const parts = computed(() => [
  { key: 'system', name: '系统提示与人格', value: system.value, color: 'var(--go-brand)' },
  { key: 'history', name: '会话历史 / 记忆', value: history.value, color: 'var(--go-blue)' },
  { key: 'tools', name: '工具定义与结果', value: tools.value, color: 'var(--go-purple)' },
  { key: 'reserve', name: '输出预留', value: reserve.value, color: 'var(--go-green)' },
])
const used = computed(() => parts.value.reduce((n, p) => n + p.value, 0))
const free = computed(() => props.limit - used.value)
const pct = computed(() => Math.min(100, Math.round(used.value / props.limit * 100)))
const level = computed(() => pct.value >= 95 ? 'danger' : pct.value >= 80 ? 'warn' : 'ok')
const advice = computed(() => {
  if (free.value < 0) return '已经溢出：必须先裁剪历史、压缩工具结果，或换更大窗口的模型。'
  if (pct.value >= 90) return '接近上限：优先对会话历史做摘要回写，并限制 TopK 与工具返回长度。'
  if (pct.value >= 75) return '偏紧：给长任务留出重规划与错误恢复的余量，建议预留 15% 以上。'
  return '余量健康：可以放心加入少量检索片段与工具结果。'
})
function reset() { system.value = 800; history.value = 2400; tools.value = 1800; reserve.value = 1200 }
</script>

<template>
  <div class="go-card cb-wrap">
    <div class="cb-head">
      <div>
        <div class="go-eyebrow" style="color:var(--go-blue)">上下文工程 · Context Budget</div>
        <div class="go-title">{{ title }}</div>
      </div>
      <b class="cb-total" :class="level">{{ used.toLocaleString() }} <small>/ {{ limit.toLocaleString() }} tokens</small></b>
    </div>

    <div class="cb-bar">
      <i v-for="p in parts" :key="p.key" :style="{ width: Math.min(100, p.value / limit * 100) + '%', background: p.color }"></i>
      <span v-if="used > limit" class="cb-overflow"></span>
    </div>
    <div class="cb-legend">
      <span v-for="p in parts" :key="p.key"><i :style="{ background: p.color }"></i>{{ p.name }} {{ p.value }}</span>
    </div>

    <div class="cb-sliders">
      <label><span>系统提示</span><input type="range" min="0" :max="limit / 2" step="100" v-model.number="system" /></label>
      <label><span>会话历史</span><input type="range" min="0" :max="limit / 2" step="100" v-model.number="history" /></label>
      <label><span>工具定义与结果</span><input type="range" min="0" :max="limit / 2" step="100" v-model.number="tools" /></label>
      <label><span>输出预留</span><input type="range" min="0" :max="limit / 2" step="100" v-model.number="reserve" /></label>
    </div>

    <div class="cb-result" :class="level">
      <b>{{ pct }}% 已占用 · 剩余 {{ free.toLocaleString() }} tokens</b>
      <p>{{ advice }}</p>
    </div>
    <div class="al-controls"><button class="go-btn ghost" type="button" @click="reset">恢复默认值</button></div>
  </div>
</template>
