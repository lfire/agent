// 第 007 / 012 / 017 讲 · 模型调用层
// 真实模式：把 OpenAI 兼容响应规范化成统一的 { role, content, tool_calls, usage, finish_reason }
// 没有密钥时不必用这个模块，run.mjs --stub 会用固定脚本代替。

export function makeRealLlm(cfg) {
  if (!cfg.apiKey || !cfg.baseUrl) {
    throw new Error('缺少 OPENAI_API_KEY / OPENAI_BASE_URL。请复制 .env.example 为 .env 后填写，或改用 --stub 免密钥运行。')
  }
  return async function llm(messages, { tools = [], temperature = 0 } = {}) {
    const body = { model: cfg.model, messages, temperature }
    if (tools.length) body.tools = tools
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify(body)
    })
    if (!res.ok) throw new Error(`模型接口返回 ${res.status}: ${(await res.text()).slice(0, 300)}`)
    const data = await res.json()
    const choice = data.choices[0]
    const msg = choice.message || {}
    const tool_calls = (msg.tool_calls || []).map(c => {
      const fn = c.function || {}
      let args = {}
      try { args = JSON.parse(fn.arguments || '{}') } catch { args = {} }
      return { id: c.id, name: fn.name, args }
    })
    return {
      role: 'assistant',
      content: msg.content ?? null,
      tool_calls,
      usage: data.usage || { total_tokens: 0 },
      finish_reason: choice.finish_reason || 'stop'
    }
  }
}

// 第 012 讲：结构化输出 + 有上限的解析修复重试
export async function chatJson(llm, messages, { maxRetry = 1, parse = JSON.parse } = {}) {
  const convo = [...messages]
  for (let i = 0; i <= maxRetry; i++) {
    const reply = await llm(convo, { temperature: 0 })
    try {
      return { value: parse(reply.content), retries: i }
    } catch {
      if (i === maxRetry) throw new Error('结构化输出修复失败（已达重试上限）')
      convo.push({ role: 'assistant', content: reply.content })
      convo.push({ role: 'user', content: '刚才不是合法 JSON，请只输出 JSON，不要解释。' })
    }
  }
}
