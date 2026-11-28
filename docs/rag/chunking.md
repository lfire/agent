---
title: 第 034 讲 · 文档解析、清洗与分块策略
description: 能为不同文档类型选分块策略，并解释分块如何同时影响召回与生成
---

<StageHeader stage="L4 · RAG 与知识工程" level="★★★" time="40 分钟" goal="能为不同文档类型选分块策略，并解释分块如何同时影响召回与生成" prereq="033" />

# 第 034 讲 · 文档解析、清洗与分块策略

> 分块是 RAG 里最被低估的一步：切得太碎丢上下文，切得太大召回不精准，还会把预算吃光。

## 同一份文档四种切法的结果

PDF 要处理栏位与表格，HTML 要去导航与脚本，Markdown 可以保留标题层级作为天然边界。清洗的目标不是「变干净」，而是「保留语义边界」。

常用策略：按标题层级递归切分、固定 Token 数带重叠、按语义相似度合并相邻段落。重叠通常取块大小的 10%–20%，用来兜住跨块的句子。

一份 20 页手册，固定 500 Token 切块会横切断表格与列表：召回到的第二半只剩一排数字，没有表头，模型无法判断单位。按标题层级递归切分能保留章节边界，但遇到标题层次混乱的导出 PDF 就会失效。

语义合并把相邻且主题相近的段落聚成一块，适合长叙述文本，代价是多一次向量计算。表格则应该单独成块并保留表头与行列语义，检索时把表头一起回注。

分块还要处理版本边界：同一份文档 v1 与 v2 的块可能大量重叠，若不做内容哈希去重，索引里会同时存在两份近似片段，召回时互相挤占 `TopK`。把 `chunk_id` 与 `content_hash` 一起存，导入时先比对哈希，只更新真正变化的块。这是增量更新的基础。

## 一份 30 页制度文档怎么切

先按标题层级递归切：章 → 节 → 段，得到 62 个语义块，每块带 `heading_path` 如「第三章 / 差旅 / 住宿标准」。再对超过 512 Token 的小节做二次滑动切分，重叠取块大小的 10%–20%，用来兜住跨块的句子；但重叠过大，同一段内容会在多个块里重复出现，`TopK` 被重复片段占满，反而降低多样性。表格单独处理：保留表头，不要把表头与数据行切到两个块里，否则「600 元」会脱离「一线城市」这个条件。

实际项目里不是选一种策略，而是组合使用。给分块函数写四条边界测试：空文档返回空数组；单个超长段落被切成多块且重叠文本一致；表格保留表头；每块都带非空 `heading_path`。四条跑过后再换语料，才能把「分块策略问题」和「数据本身脏」分开排查。

## 增量更新靠哈希，不靠全量重建

文档 v1 → v2 只改了第三章一句话，若全量重建，62 个块的向量与引用全部失效，历史答案里的 `chunk_id` 也跟着作废。正确做法是给每块算 `content_hash`，导入时先比对哈希，只更新真正变化的块；未变的块沿用原 `chunk_id`，历史引用仍然可点开。`examples/atlas/knowledge.mjs` 的 `chunk()` 用 `doc_id` + 文本长度 + 首字符做一个演示版稳定标识，生产里换成内容哈希即可。

分块还要处理删除：v2 删掉一整节时，对应块要标记 deprecated 而不是物理删除，否则老 Trace 里的引用会指向空内容。[第 035 讲](/rag/chunk-id-metadata)的 metadata 里 version、`source_uri`、acl、`heading_path` 四个字段，就是为了让「这块从哪来、属于哪个版本、谁能看、在文档什么位置」四件事都能被程序判定。

**稳定标识 + 内容哈希的最小版本控制**

```js
const chunk_id = `${doc.id}:${hash(text)}` // 内容不变 → id 不变
const existing = index.get(chunk_id)
if (existing && existing.content_hash === hash(text)) return // 跳过重建
index.upsert({
  chunk_id,
  doc_id: doc.id,
  version: doc.version,
  heading_path,
  source_uri: doc.uri,
  acl: doc.acl
})
```

> [第 039 讲](/rag/rerank-citation)的 `assertCitations()` 会用 `chunk_id` 集合校验答案里的每个引用是否真实存在。

**分块策略对照**

| 策略 | 适合 | 风险 |
| --- | --- | --- |
| 固定长度 + 重叠 | 结构不明的纯文本 | 切断表格与列表 |
| 按标题递归 | 规范文档 / 手册 | 标题层级混乱时失效 |
| 语义合并 | 长叙述文本 | 需要额外一次模型/向量计算 |
| 表格单独成块 | 财报 / 参数表 | 需保留表头与行列语义 |

**按标题递归切分（示意）**

```ts
function chunk(md: string, maxTokens = 480, overlap = 60) {
  const sections = splitByHeading(md) // 保留 heading path
  const out = []
  for (const s of sections) {
    let buf = ''
    for (const para of s.paragraphs) {
      if (tokenCount(buf + para) > maxTokens) {
        out.push({ text: buf, heading: s.path })
        buf = tailOverlap(buf, overlap)
      }
      buf += para + '\n'
    }
    if (buf.trim()) out.push({ text: buf, heading: s.path })
  }
  return out.map((c, i) => ({ ...c, chunk_id: stableId(c) }))
}
```

> heading 路径会写进 metadata，是[第 035 讲](/rag/chunk-id-metadata)做权限过滤与引用回溯的关键。

<Predict no="S-034" q="把一张跨页的报销标准表按固定 500 Token 切成两半，最可能发生什么？" :options='["检索更快，且表格语义无损","表头丢失，后半被当成零散数字","系统自动把两半合并回原表","向量维度随分块变小"]' answer="1" explain="表格需要按结构单独处理并保留表头，否则召回到的片段在语义上是残缺的。" />

**分块参数与可观察的后果**

| 参数 | 调大 | 调小 |
| --- | --- | --- |
| 块大小 | 上下文更完整但召回不精准、成本高 | 召回精准但容易丢语义 |
| 重叠 | 跨块句子不易丢，但重复片段多 | 省预算，但断句风险高 |
| `TopK` | 覆盖更多候选，噪声也更多 | 省预算，但容易漏 |
| 保留表头 | 表格片段可解释 | 表格变成无意义数字 |

<Callout type="warn" title="按固定长度切跨页表格会丢表头" text="按固定长度切跨页表格会丢表头；重叠设得过大，重复片段会占满 `TopK`，反而降低召回多样性。" />
