---
title: 第 035 讲 · Chunk ID、Metadata 与版本更新
description: 能设计支持增量更新、权限过滤与引用的块元数据
---

<StageHeader stage="L4 · RAG 与知识工程" level="★★★" time="35 分钟" goal="能设计支持增量更新、权限过滤与引用的块元数据" prereq="034" />

# 第 035 讲 · Chunk ID、Metadata 与版本更新

> 知识库不是一次性导入的静态文件，它会改、会撤、会分部门可见。元数据决定这些操作能不能做。

## 文档插入为什么不能让引用失效

`chunk_id` 应由「文档 ID + 版本 + 结构路径 + 内容哈希」生成。用数组下标当 ID，会导致文档前面插一段后整库重建、引用全部失效。

metadata 至少包含：`doc_id`、version、`heading_path`、`source_uri`、acl（可见范围）、`updated_at`、`content_hash`。检索时先按 acl 过滤，再做向量相似度，避免把无权文档召回进上下文。

用数组下标当 `chunk_id`：文档开头插入一段新提示后，后面所有块的下标都 +1，向量库里的旧引用全部指向错误内容，历史回答里的引用也失效。用 `doc_id + version + heading_path + content_hash` 生成稳定 ID，则只有被改动的那一段换新 ID，其余保持不变。

acl 决定可见范围，必须在向量检索的条件里过滤，而不是拿到结果后再丢弃——后者会让无权文档先占满 `TopK`，合规指标悄悄下降。

文档下线同样不能简单删除：按 `doc_id` + version 批量失效并保留墓碑记录，否则下一次增量任务会把旧向量重新写回来。这三件事合起来，才叫「可更新的知识库」。

acl 过滤还要覆盖 resources 与 prompts：表结构 URI、月报模板同样可能带租户信息。很多团队只给 tools 做了权限，结果模型通过 resources/read 读到了别的表结构。把四类能力的权限检查写成同一个函数，避免每个 handler 各写一套。

## 一条块的元数据要能回答四个问题

最小集合：`doc_id` + version（从哪来、哪一版）、`heading_path` + `section_order`（在文档什么位置、相邻块是谁）、`source_uri`（点开引用的链接）、acl（哪些租户可见），再加 `content_hash` 与 `updated_at` 支撑增量更新与过期判断。缺 acl，权限过滤只能放到生成之后，那时无权内容已经进了上下文；缺 `heading_path`，召回「上限 600 元」时无法补上「仅适用于一线城市」这个限定。

元数据不是给模型看的装饰，是给程序做判定的依据。`retrieve()` 里 `c.acl.includes(tenant)` 就是一次判定；`assertCitations()` 里 `allowedIds.includes(id)` 又是一次。把这两处改成「让模型自己判断有没有权限」，等于把硬约束降级成请求——[第 030 讲](/mcp/authorization)已经说过为什么不行。

## 元数据写错时，症状长什么样

故障一：召回块正确但答案漏了限定条件。查 `heading_path` 发现分块时把标题丢了，块里只剩「600 元」四个字。故障二：用户 A 看到了用户 B 的文档。查 acl 发现导入时统一填了 ['*']，权限过滤形同虚设。故障三：政策更新后答案仍旧用旧数字。查 version 发现索引没更新，`chunk_id` 也没变，客户端缓存一直命中旧块。

三种症状分别对应元数据缺失、元数据错误、元数据没参与更新决策。排查顺序固定为：先打印命中块的完整元数据，再看生成结果。反过来先盯着模型输出调提示词，往往调几天也找不到根因，因为问题根本不在生成层。[第 040 讲](/rag/rag-evaluation)把检索与生成分开量化，就是为了让这类归因有数据可用。

**引用校验：答案里每个 id 都必须在允许集合内**

```js
export function assertCitations(answer, allowedIds) {
  const used = [...String(answer).matchAll(/chunk_id=([\w:]+)/g)].map(m => m[1])
  const invalid = used.filter(id => !allowedIds.includes(id))
  return { valid: invalid.length === 0, invalid, used }
}
```

> `chunk_id` 用 `ASCII` 字符（charCodeAt(0).toString(36)）才能让 \w 正则稳定匹配，中文 id 会漏检。

**稳定 ID 与权限过滤**

```ts
const chunk_id = hash([doc.id, doc.version, c.heading, c.text].join('|'))
await index.upsert({
  id: chunk_id,
  vector: await embed(c.text),
  metadata: {
    doc_id: doc.id,
    version: doc.version,
    acl: doc.acl,
    source: doc.uri,
    updated_at: Date.now()
  }
})
// 检索时权限过滤必须在向量检索条件里，而不是拿到结果后再丢弃
const hits = await index.query({
  vector: q,
  topK: 8,
  filter: `acl contains '${tenantId}'`
})
```

> 先过滤再检索，否则 `TopK` 会被无权文档占满，召回率悄悄下降。

<FillBlank tpl="chunk_id 应该由内容与结构生成而不是 ___；权限过滤要在 ___ 之前完成。" answers="数组下标|向量检索" hint="一个讲稳定性，一个讲顺序" explain="前者保证增量更新可控，后者保证召回质量与合规。" />

<Callout type="warn" title="删除比新增难" text="文档下线时要按 `doc_id` + version 批量失效，并保留一条墓碑记录，防止旧向量在增量任务里被重新写回来。" />

**metadata 每个字段支撑的操作**

| 字段 | 支撑什么 | 缺失的后果 |
| --- | --- | --- |
| `doc_id` / version | 增量更新与下线 | 无法按文档批量失效 |
| `heading_path` | 按章节过滤与引用定位 | 答案说不出出处 |
| acl | 租户隔离 | 跨租户召回 |
| `content_hash` | 去重与变更检测 | 重复片段占满候选 |
| `updated_at` | 时效判断 | 拿旧政策回答新问题 |

<ConceptDiagram type="flow3" title="稳定 chunk_id 怎么来" labels="doc_id + version|heading_path 结构路径|content_hash 内容哈希" caption="三者拼起来做哈希，文档改动时只有受影响的块会换 ID" />

<CheckList id="wrap-035" title="chunk_id 由内容 + 结构生成" items="chunk_id 由内容 + 结构生成|acl 过滤发生在向量检索之前|文档下线保留墓碑记录" />

<Callout type="warn" title="用数组下标当 `chunk_id`" text="用数组下标当 `chunk_id`，文档前面插一段就会全库重建、引用失效；把 acl 过滤放到检索之后，无权文档会先占满候选集。" />
