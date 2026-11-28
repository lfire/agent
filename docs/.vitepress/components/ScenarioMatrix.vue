<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { SCENARIOS, SCENARIO_CATS } from '../course/generated'

/** 场景矩阵数据来自 content/scenarios.json，链接由生成脚本按讲次自动补齐。 */
const rows = SCENARIOS
const cats = SCENARIO_CATS
const active = ref('全部')
const shown = computed(() => active.value === '全部' ? rows : rows.filter(r => r.cat === active.value))
function badge(l: number) { return 'l' + Math.min(5, Math.max(1, l)) }
function stars(l: number) { return '★'.repeat(l) + '☆'.repeat(5 - l) }
</script>

<template>
  <div v-if="rows.length">
    <div style="display:flex;gap:.35rem;flex-wrap:wrap;margin-bottom:1rem">
      <button v-for="c in cats" :key="c" class="go-btn ghost"
        :style="{fontSize:'12px',padding:'5px 11px',borderColor: active===c ? 'var(--go-brand)':'var(--go-line)', color: active===c ? 'var(--go-brand)':'var(--go-ink)', background: active===c ? 'var(--go-brand-soft)':'transparent'}"
        @click="active = c">{{ c }}</button>
    </div>
    <div style="overflow:hidden;border:1px solid var(--go-line);border-radius:12px;box-shadow:var(--go-shadow)">
      <table class="go-matrix" style="margin:0;width:100%">
        <colgroup>
          <col style="width:14%" /><col style="width:22%" /><col style="width:36%" />
          <col style="width:10%" /><col style="width:18%" />
        </colgroup>
        <thead><tr><th>场景分类</th><th>项目 / 能力</th><th>你会练到什么</th><th>难度</th><th>建议前置</th></tr></thead>
        <tbody>
          <tr v-for="(r, i) in shown" :key="i">
            <td><span class="go-badge" :class="badge(r.level)">{{ r.cat }}</span></td>
            <td><a :href="withBase(r.link)" style="font-weight:700;text-decoration:none">{{ r.name }}</a></td>
            <td style="color:var(--go-muted);line-height:1.65">{{ r.desc }}</td>
            <td class="go-stars">{{ stars(r.level) }}</td>
            <td style="color:var(--go-muted);font-size:12px">{{ r.prereq }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="go-sub" style="margin-top:.6rem">
      共 <b>{{ rows.length }} 个场景</b>覆盖 <b>{{ cats.length - 1 }} 类工程领域</b>，类内按 ★ 到 ★★★★★ 递进；点击分类标签可筛选。
    </div>
  </div>
  <div v-else class="go-card go-sub">
    场景矩阵尚未配置。在 <code>docs/.vitepress/components/ScenarioMatrix.vue</code> 的 <code>rows</code> 与 <code>cats</code> 里补上数据后，这里会自动渲染可筛选的场景表。
  </div>
</template>
