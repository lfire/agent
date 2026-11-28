<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  COURSE_LESSONS, STAGES, STAGE_LABEL, STAGE_COLOR, PROGRESS_KEY,
  readDone, type Stage,
} from '../utils'

const done = ref<string[]>([])
// 只统计列入课程清单的 104 讲；导览页、附录页与旧版本遗留数据不计入
function sync() {
  const known = new Set(COURSE_LESSONS.map(l => l.path.replace(/\/$/, '')))
  done.value = readDone().filter(p => known.has(p.replace(/\/$/, '')))
}
onMounted(() => { sync(); window.addEventListener('go-progress-change', sync) })
onUnmounted(() => { if (typeof window !== 'undefined') window.removeEventListener('go-progress-change', sync) })

const stages: Stage[] = STAGES
const pct = computed(() => COURSE_LESSONS.length
  ? Math.min(100, Math.round(done.value.length / COURSE_LESSONS.length * 100))
  : 0)
function stat(s: Stage) {
  const all = COURSE_LESSONS.filter(l => l.stage === s)
  const n = all.filter(l => done.value.includes(l.path)).length
  // 课程清单为空时不能除以 0（骨架阶段会走到这里）
  return { n, total: all.length, pct: all.length ? Math.round(n / all.length * 100) : 0 }
}
function resetAll() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(PROGRESS_KEY)
  window.dispatchEvent(new CustomEvent('go-progress-change'))
}
</script>

<template>
  <div class="hp-progress">
    <template v-if="COURSE_LESSONS.length">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:1rem;flex-wrap:wrap">
      <div>
        <div class="go-eyebrow">我的学习进度</div>
        <div class="go-title" style="margin-top:.2rem">已完成 {{ done.length }} / {{ COURSE_LESSONS.length }} 节</div>
      </div>
      <b style="font-size:1.6rem;color:var(--go-brand);letter-spacing:-.03em">{{ pct }}%</b>
    </div>
    <div class="hp-bar"><i :style="{ width: pct + '%' }"></i></div>
    <div class="pt-grid">
      <div v-for="s in stages" :key="s" class="pt-item">
        <div class="pt-head">
          <span class="pt-name" :title="STAGE_LABEL[s]">{{ STAGE_LABEL[s] }}</span>
          <span class="pt-count">{{ stat(s).n }}/{{ stat(s).total }}</span>
        </div>
        <div class="pt-track">
          <i :style="{ width: stat(s).pct + '%', background: STAGE_COLOR[s] }"></i>
        </div>
      </div>
    </div>
    <div style="margin-top:1rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem">
      <span class="go-sub">进度只保存在你自己的浏览器里，不会上传。</span>
      <button class="go-btn ghost" style="font-size:12px;padding:4px 10px" @click="resetAll">清空进度</button>
    </div>
    </template>
    <div v-else class="go-sub">
      课程目录尚未配置。在 <code>docs/.vitepress/utils.ts</code> 的 <code>LESSONS</code> 里补上页面后，这里会自动汇总各阶段完成度。
    </div>
  </div>
</template>
