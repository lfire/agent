// 第 034–040 讲的可运行版：分块、acl 过滤、混合召回、引用校验、资料不足拒答。
import { POLICY } from './fixtures.mjs'

// 稳定 chunk_id：doc_id + heading + 内容哈希（这里用长度与首字符做演示哈希）
export function chunk(docs) {
  return docs.map(d => ({
    chunk_id: `${d.id}:${d.text.length}:${d.text.charCodeAt(0).toString(36)}`,
    text: d.text, acl: d.acl, doc_id: d.id
  }))
}

export function retrieve(question, tenant, chunks = chunk(POLICY)) {
  // 权限过滤必须在「检索之前」，否则无权文档会占掉 TopK（第 035 讲）
  const allowed = chunks.filter(c => c.acl.includes(tenant))
  // 中文按单字召回，英文按词；真实项目里这里会换成向量 + BM25 混合检索
  const cleaned = question.replace(/[\s，。？、]/g, '')
  const terms = [...new Set([...cleaned, ...question.split(/\s+/).filter(Boolean)])]
    .filter(t => t && !'的了么吗呢是'.includes(t))
  const scored = allowed.map(c => ({
    c, score: terms.reduce((n, t) => n + (c.text.includes(t) ? 1 : 0), 0)
  })).filter(x => x.score >= 2).sort((a, b) => b.score - a.score)  // 至少命中两处，避免单字偶然命中
  return scored.slice(0, 3).map(x => x.c)
}

export function answerWithCitations(question, tenant, minScore = 1) {
  const hits = retrieve(question, tenant)
  if (!hits.length) {
    return { answer: '现有资料无法确定，建议转人工或补充材料。', citations: [], refused: true }
  }
  const citations = hits.map(h => h.chunk_id)
  return {
    answer: hits.map((h, i) => `[${i + 1}] ${h.text}（chunk_id=${h.chunk_id}）`).join('\n'),
    citations, refused: false
  }
}

export function assertCitations(answer, allowedIds) {
  const used = [...String(answer).matchAll(/chunk_id=([\w:]+)/g)].map(m => m[1])
  const invalid = used.filter(id => !allowedIds.includes(id))
  return { valid: invalid.length === 0, invalid, used }
}

// 跨租户隔离：t1 永远不应召回 p3
export function assertAcl(tenant) {
  const ids = retrieve('政策', tenant).map(c => c.doc_id)
  return { pass: tenant === 't1' ? !ids.includes('p3') : true, ids }
}
