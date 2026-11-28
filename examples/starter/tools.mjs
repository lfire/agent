// 第 018 / 021 / 022 / 031 讲 · 工具注册表与受控执行
// 重点：模型只提出 { name, args }，校验、白名单、身份注入都发生在这一层。

const echo = {
  type: 'function',
  function: {
    name: 'echo',
    description: '原样返回一段文本，用于演示工具结果回注；只读、无副作用。',
    parameters: {
      type: 'object',
      properties: { text: { type: 'string', description: '要返回的文本' } },
      required: ['text'], additionalProperties: false
    }
  }
}

const add = {
  type: 'function',
  function: {
    name: 'add',
    description: '把两个数字相加，用于演示「结构化数据必须由真实代码计算」。',
    parameters: {
      type: 'object',
      properties: { a: { type: 'number' }, b: { type: 'number' } },
      required: ['a', 'b'], additionalProperties: false
    }
  }
}

export const TOOLS = [echo, add]
const ALLOWED = new Set(['echo', 'add'])

// 结构化错误：retryable 由应用判定，不让模型自己决定要不要重试
function fail(code, message, retryable = false) {
  return { ok: false, error: { code, message, retryable } }
}

export async function execute(call, ctx = {}) {
  if (!ALLOWED.has(call.name)) return fail('UNKNOWN_TOOL', `工具 ${call.name} 不在白名单内`)
  const args = call.args || {}

  if (call.name === 'echo') {
    if (typeof args.text !== 'string') {
      return fail('INVALID_PARAM', 'text 必须是字符串（这里演示参数错误后的可恢复分支）', true)
    }
    if (args.text.length > 200) return fail('TOO_LARGE', '文本过长，请截断后重试')
    return { ok: true, value: { text: args.text }, tenantId: ctx.tenantId || 't1' }
  }

  if (call.name === 'add') {
    if (typeof args.a !== 'number' || typeof args.b !== 'number') {
      return fail('INVALID_PARAM', 'a / b 必须是数字', true)
    }
    return { ok: true, value: { result: args.a + args.b } }
  }

  return fail('NOT_IMPLEMENTED', '未实现的工具')
}
