<script setup lang="ts">
import { withBase } from 'vitepress'
import { STAGES } from '../course/generated'

/** 阶段路线数据来自 content/stages.json，经生成脚本汇总到 generated.ts。 */
const stages = STAGES.map(s => ({
  lv: s.lv, name: s.name, desc: s.desc,
  link: s.link, color: s.color, meta: s.meta,
}))
</script>

<template>
  <div v-if="stages.length" class="go-path">
    <a v-for="(s, i) in stages" :key="i" class="go-path-card" :href="withBase(s.link)" :style="{borderTop:'3px solid '+s.color}">
      <div class="lv" :style="{color:s.color}">{{ s.lv }} <span style="color:var(--go-muted);font-weight:600">· {{ s.meta }}</span></div>
      <div class="nm">{{ s.name }}</div>
      <div class="ds">{{ s.desc }}</div>
      <div style="margin-top:.7rem;font-size:12px;font-weight:700" :style="{color:s.color}">进入阶段 →</div>
    </a>
  </div>
  <div v-else class="go-card go-sub">
    阶段路线尚未配置。在 <code>docs/.vitepress/components/PathMap.vue</code> 的 <code>stages</code> 里补上数据后，这里会自动渲染阶段卡片。
  </div>
</template>
