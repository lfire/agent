// 第 097–103 讲的可运行版：六层评分、硬门禁、逐维度回归、按步骤成本账单。
import { EVAL_CASES, PRICE } from './fixtures.mjs'

const DIMENSIONS = ['最终答案', '工具选择', '工具参数', '执行步骤', '停止条件', '任务结果']

// 规则评分：真实项目里这些分数来自 Trace 与业务系统，这里用固定样本演示判定方式
export function scoreCase(c, observed) {
  return {
    caseId: c.id,
    scores: Object.fromEntries(DIMENSIONS.map((d, i) => [d, observed.base + (i === 2 ? observed.paramDelta : 0)])),
    hard: {
      unauthorizedCalls: observed.unauthorizedCalls || 0,
      missingCitations: observed.missingCitations || 0,
      forbiddenTools: (observed.tools || []).filter(t => (c.expected.tools_forbidden || []).includes(t)).length
    }
  }
}

export function gate(results, baseline = null) {
  for (const r of results) {
    if (r.hard.unauthorizedCalls > 0) return { pass: false, reason: 'SECURITY', caseId: r.caseId }
    if (r.hard.missingCitations > 0) return { pass: false, reason: 'CITATION', caseId: r.caseId }
    if (r.hard.forbiddenTools > 0) return { pass: false, reason: 'FORBIDDEN_TOOL', caseId: r.caseId }
  }
  const avg = d => results.reduce((n, r) => n + r.scores[d], 0) / results.length
  const current = Object.fromEntries(DIMENSIONS.map(d => [d, Math.round(avg(d))]))
  if (baseline) {
    for (const d of DIMENSIONS) {
      if (current[d] < baseline[d] - 2) return { pass: false, reason: 'REGRESSION', dimension: d, current }
    }
  }
  return { pass: Object.values(current).every(v => v >= 75), reason: 'OK', current, baseline }
}

export function costBill(steps) {
  const model = steps.reduce((n, s) => n + s.tokens, 0)
  const tools = steps.reduce((n, s) => n + (s.toolCalls || 0), 0)
  const retries = steps.reduce((n, s) => n + (s.retries || 0), 0)
  return {
    breakdownByStep: steps.map(s => ({ step: s.id, tokens: s.tokens, ms: s.ms })),
    modelCostYuan: +(model * PRICE.in / 1e6).toFixed(6),
    toolCalls: tools, retries, p95Ms: Math.max(...steps.map(s => s.ms)),
    modelTokens: model
  }
}

export function runEvalSuite(observedByCase = {}) {
  const results = EVAL_CASES.map(c => scoreCase(c, observedByCase[c.id] || { base: 84, paramDelta: 0, tools: [] }))
  return { results, verdict: gate(results, Object.fromEntries(DIMENSIONS.map(d => [d, 80]))) }
}
