---
title: 第 012 讲 · 结构化输出：JSON Schema、解析器与修复重试
description: 能让模型稳定返回可解析的结构，并写出有上限的修复重试
---

<StageHeader stage="L1 · 大模型与上下文工程" level="★★" time="35 分钟" goal="能让模型稳定返回可解析的结构，并写出有上限的修复重试" prereq="011" />

# 第 012 讲 · 结构化输出：JSON Schema、解析器与修复重试

> Agent 的每一步都依赖结构化数据：工具参数、计划项、评测结果。只要有一处自由文本没解析住，整条链路就会以奇怪的方式崩掉。

## 解析失败如何变成可计数、可终止的分支

第一层是 schema：用 JSON Schema / zod 描述字段、类型、枚举与必填项，让模型在生成时就有约束。第二层是解析：把解析失败当成正常分支，而不是异常崩溃。

第三层是修复重试：把解析错误与原始输出一起回传给模型，让它重出一次；但必须设上限，否则「修复」本身会变成新的死循环。

任务：让模型返回 `{ order_id: string, refundable: boolean }`。第一层 schema 用 `response_format` 或 JSON Schema 把字段、类型、枚举、必填项声明清楚，模型生成时就受约束；但即使这样，它仍可能返回 ```json ... ``` 这样的代码块包裹，或者在字段里塞一段解释。

第二层解析把 `JSON.parse` 放在 try 里，失败当成正常分支而不是崩溃。第三层修复把原始输出和解析错误一起回传：「刚才不是合法 JSON，请只输出 JSON」。这里必须设 `maxRetry`：如果模型连续两次都返回带解释的文本，说明提示词或 schema 有问题，继续重试只是把同一个错误重复付费。

还有一条容易漏的规则：降级不等于「假装有结果」。解析失败后返回的默认值必须被标记成不可信，任何依赖该字段的写操作都要停；否则一次解析错误会变成一笔业务事故。

再补一个防御点：validate 要在解析之后、使用之前跑，且要检查字段类型而不只是存在性。模型很爱返回 amount 写成字符串 299 这种类型不符，若下游直接参与计算，规则校验就会静默通过。把 schema 校验失败也计入同一套重试计数，并在 Trace 里区分 `PARSE_FAILED` 与 `SCHEMA_INVALID`，两类失败对应完全不同的修复动作。

## 一次非法 JSON 的完整修复轨迹

模型第一次返回「好的，结果是：`{amount: 299}`」（键没加引号、还带了前缀），`JSON.parse` 直接抛错。`examples/starter/llm.mjs` 的 `chatJson()` 不重试模型重新生成整段，而是把这段原样作为 assistant 消息追加，再补一条 user 消息「刚才不是合法 JSON，请只输出 JSON，不要解释。」，然后带着**完整上下文**再调一次。第二次返回 `{"amount":299}`，parse 成功，函数返回 `{ value, retries: 1 }`。

关键是 `maxRetry` = 1 这个上限。没有上限时，模型可能连续五次输出同样格式的错误，每次都计费且上下文越来越长；有上限时第三次仍失败就抛「结构化输出修复失败（已达重试上限）」，交给上层走降级路径（转人工或返回明确的失败）。重试是有限资源，必须和步数预算、成本预算一样由代码约束。

**带上限且不丢上下文的解析修复**

```js
for (let i = 0; i <= maxRetry; i++) {
  const reply = await llm(convo, { temperature: 0 })
  try {
    return { value: parse(reply.content), retries: i }
  } catch {
    if (i === maxRetry) throw new Error('结构化输出修复失败（已达重试上限）')
    convo.push({ role: 'assistant', content: reply.content })
    convo.push({
      role: 'user',
      content: '刚才不是合法 JSON，请只输出 JSON，不要解释。'
    })
  }
}
```

> 能解析 ≠ 符合业务：还要做 schema 校验（amount 必须是 number 且 > 0），这一步不能省。

## 解析成功之后还有三道校验

第一道形状：字段是否存在、类型是否正确。上面那句 amount 写成字符串 299 就是典型类型不符，`JSON.parse` 通过但下游计算会静默出错。第二道取值域：金额 > 0、枚举值在允许集合内、日期格式可解析。第三道一致性：结果里的 id 必须等于本轮请求发出去的 id，防止模型把别的订单拼进来。

三道都失败时不要「让模型再试一次」，而应回一个结构化错误（022 讲的 `INVALID_PARAM` + retryable:true），让工具层或 Runtime 决定重试。把校验放在解析函数里而不是提示词里，是因为提示词只能请求模型配合，校验能**拒绝**不合规结果。[第 018 讲](/tools/tool-schema)会把这套校验写成工具契约的一部分。

**带上限的解析与修复**

```ts
async function askJson(prompt: string, schema: object, maxRetry = 1) {
  let messages = [
    { role: 'system', content: '只输出符合 schema 的 JSON。' },
    { role: 'user', content: prompt }
  ]
  for (let i = 0; i <= maxRetry; i++) {
    const raw = await llm(messages, {
      response_format: { type: 'json_object' },
      temperature: 0
    })
    const parsed = safeParse(raw)
    if (parsed && validate(parsed, schema)) return { value: parsed, retries: i }
    if (i === maxRetry) throw new Error('结构化输出修复失败')
    messages = [
      ...messages,
      { role: 'assistant', content: raw },
      {
        role: 'user',
        content: `解析失败，请只输出符合 schema 的 JSON：${JSON.stringify(schema)}`
      }
    ]
  }
}
```

> 关键不是让模型一次答对，而是把失败变成可计数、可终止的分支。

<Exercise title="动手：让它不再无限重试" task="给上面的函数加一个「连续两次解析失败就降级为默认值并向 Trace 上报」的分支，说明降级后哪些下游行为必须停止。" hints="降级不是假装有结果|Trace 要能区分重试与降级" solution="onGiveUp(defaultValue, { reason: &#x27;parse_failed&#x27;, attempts: i + 1 }); haltToolsDependingOn(value);" explain="降级意味着数据不可信，任何依赖该字段的写操作都必须停，避免把解析错误变成业务事故。" />

<Callout type="tip" title="一个常见取舍" text="字段少、要求严格时用 `response_format` + schema；字段多且需要解释时，宁可让模型输出文本再单独抽取，也不要塞一个巨大 schema 把上下文吃满。" />

<StepBox title="先只发 schema" :steps='[{"title":"先只发 schema，看一次答对率","body":"记录 response_format 是否生效","tip":"失败样本留档"},{"title":"故意让模型返回带代码块的 JSON","body":"观察 safeParse 能否剥掉围栏","tip":"解析失败要当正常分支"},{"title":"设 maxRetry=1 再跑","body":"确认第二次仍失败就安全降级","tip":"降级后停止依赖该字段的写操作"}]' />

**把失败变成可计数、可终止的分支**

```ts
function safeParse(raw: string) {
  const cleaned = raw.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    return null
  }
}

async function askOnce(messages: Msg[], maxRetry = 1) {
  for (let i = 0; i <= maxRetry; i++) {
    const raw = await llm(messages, { temperature: 0 })
    const value = safeParse(raw)
    if (value && validate(value, SCHEMA)) return { value, retries: i }
    if (i === maxRetry) return { value: null, retries: i, reason: 'PARSE_GAVE_UP' }
    messages.push({ role: 'assistant', content: raw })
    messages.push({ role: 'user', content: '只输出符合 schema 的 JSON，不要解释。' })
  }
}
```

> 关键不是一次答对，而是失败次数可数、有上限、且下游知道结果不可信。

<ConceptDiagram type="flow3" title="结构化输出的三层防御" labels="schema 约束生成|解析失败当正常分支|带上限的修复重试" caption="层层收窄，最后仍失败就安全降级而不是无限重试" />

<CheckList id="wrap-012" title="schema 与解析分开维护" items="schema 与解析分开维护|修复重试有上限且失败可降级|降级后停止依赖该字段的写操作" />
