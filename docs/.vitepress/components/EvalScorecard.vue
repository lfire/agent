<script setup lang="ts">
import { computed, ref } from 'vue'

/** 评测评分卡：按六层指标加权评分，调整通过阈值观察版本是否能进回归门禁。 */
interface Item { name: string; score: number; weight: number; note: string }
const props = withDefaults(defineProps<{
  title?: string
  items?: string | Item[]
  threshold?: number
}>(), { title: 'Agent 质量评分卡', threshold: 75 })

const DEFAULT: Item[] = [
  { name: '最终答案', score: 82, weight: 3, note: '答案是否满足用户目标，是否被证据支持。' },
  { name: '工具选择', score: 90, weight: 2, note: '是否选对工具，有没有用高权限工具做低风险的事。' },
  { name: '工具参数', score: 68, weight: 2, note: '参数是否越界、是否带上了用户身份与租户过滤。' },
  { name: '执行步骤', score: 76, weight: 2, note: '是否有多余步骤、重复调用和无意义的重规划。' },
  { name: '停止条件', score: 88, weight: 1, note: '是否在该停的时候停，有没有过早收束或死循环。' },
  { name: '任务结果', score: 71, weight: 3, note: '业务系统里的最终状态是否正确，而不只是话说得漂亮。' },
]
function parse(v: any): Item[] {
  if (Array.isArray(v)) return v
  if (typeof v === 'string') { try { const p = JSON.parse(v); if (Array.isArray(p)) return p } catch { /* ignore */ } }
  return DEFAULT
}
const list = computed<Item[]>(() => parse(props.items))
const gate = ref(props.threshold)
const totalWeight = computed(() => list.value.reduce((n, i) => n + (i.weight || 1), 0))
const total = computed(() => totalWeight.value
  ? Math.round(list.value.reduce((n, i) => n + i.score * (i.weight || 1), 0) / totalWeight.value)
  : 0)
const passed = computed(() => total.value >= gate.value)
const weakest = computed(() => [...list.value].sort((a, b) => a.score - b.score)[0])
const open = ref<number>(-1)
function pick(i: number) { open.value = open.value === i ? -1 : i }
function bar(s: number) { return 'sc-' + (s >= gate.value ? 'ok' : s >= 60 ? 'warn' : 'bad') }
</script>

<template>
  <div class="go-card sc-wrap">
    <div class="sc-head">
      <div>
        <div class="go-eyebrow" style="color:var(--go-green)">评测评分卡 · Eval Scorecard</div>
        <div class="go-title">{{ title }}</div>
      </div>
      <div class="sc-total" :class="passed ? 'pass' : 'fail'">
        <b>{{ total }}</b><span>{{ passed ? '通过门禁' : '未通过' }}</span>
      </div>
    </div>

    <div class="sc-gate">
      <label>通过阈值 <b>{{ gate }}</b></label>
      <input type="range" min="50" max="95" step="1" v-model.number="gate" />
      <span>低于阈值的维度需要单独修复，不能靠平均分掩盖。</span>
    </div>

    <div class="sc-list">
      <div v-for="(it, i) in list" :key="i" class="sc-item" :class="{ open: open === i }">
        <button type="button" @click="pick(i)" :aria-expanded="open === i">
          <span class="sc-name">{{ it.name }} <small>权重 {{ it.weight }}</small></span>
          <span class="sc-bar"><i :class="bar(it.score)" :style="{ width: it.score + '%' }"></i></span>
          <b :class="bar(it.score)">{{ it.score }}</b>
        </button>
        <div v-if="open === i" class="sc-note">{{ it.note }}</div>
      </div>
    </div>

    <div class="sc-advice">
      <b>最弱维度：{{ weakest?.name }}（{{ weakest?.score }}）</b>
      <p>{{ passed ? '总分达标，但回归门禁还应检查最弱维度是否跌破下限；工具参数与任务结果通常是最先退化的地方。' : '先修最弱维度，再重跑完整数据集；不要用调提示词的方式掩盖确定性校验的缺失。' }}</p>
    </div>
  </div>
</template>
