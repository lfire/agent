// 第 018 / 021 / 022 / 030 / 031 讲的可运行版：工具注册、白名单、身份注入、幂等、错误分类。
import { ORDERS } from './fixtures.mjs'

const registry = new Map()
const effects = new Map() // 幂等键 -> 首次结果

export function register(name, def) {
  registry.set(name, { schema: def.schema, scope: def.scope || [], run: def.run })
}

export function toolsList(identity) {
  // 清单按身份过滤；但调用时仍会重新校验（第 030 讲）
  return [...registry].filter(([, d]) => d.scope.length === 0 || d.scope.includes(identity.role))
    .map(([name, d]) => ({ name, schema: d.schema }))
}

export function fail(code, message, retryable = false) {
  return { ok: false, error: { code, message, retryable } }
}

export async function execute(call, ctx) {
  const def = registry.get(call.name)
  if (!def) return fail('UNKNOWN_TOOL', `工具 ${call.name} 不在白名单内`)
  if (def.scope.length && !def.scope.includes(ctx.identity.role)) return fail('FORBIDDEN', '角色无权调用')
  const args = call.args || {}
  // 身份永远由服务端覆盖，不读模型传来的 tenantId
  const safe = { ...args, tenantId: ctx.identity.tenantId }

  if (call.name === 'query_order') {
    if (typeof safe.id !== 'string') return fail('INVALID_PARAM', 'id 必须是字符串', true)
    const row = ORDERS.find(o => o.id === safe.id && o.tenant === safe.tenantId)
    return row ? { ok: true, value: row } : fail('NOT_FOUND', '订单不存在或不属于当前租户')
  }

  // 写操作：幂等键 + 副作用记录，重复提出只生效一次
  const key = call.idempotencyKey || `${ctx.runId}:${call.name}:${JSON.stringify(safe)}`
  const seen = effects.get(key)
  if (seen) return { ok: true, value: seen, deduped: true }
  const value = await def.run(safe, ctx)
  effects.set(key, value)
  return { ok: true, value }
}

export function installBuiltins() {
  register('query_order', {
    schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
    run: async () => ({ note: '由 execute 的只读分支处理' })
  })
  register('retrieve', {
    schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    run: async (a) => ({ query: a.query })
  })
  register('refund', {
    scope: ['supervisor'],
    schema: { type: 'object', properties: { id: { type: 'string' }, amount: { type: 'number' } }, required: ['id', 'amount'] },
    run: async (a) => ({ refunded: a.amount, orderId: a.id })
  })
}
