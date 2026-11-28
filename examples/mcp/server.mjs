#!/usr/bin/env node
// 第 026 / 028 / 030 / 031 / 032 讲的可运行版：stdio MCP 教学端点。
//
// 零依赖、免密钥、免网络。传输用「一行一个 JSON-RPC 消息」，便于手工验证：
//   echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' | node examples/mcp/server.mjs
//
// 与真实 MCP stdio 实现的差异：这里用换行分隔而不是 Content-Length 分帧，
// 目的是让零基础者能用 echo/管道直接看见报文。协议方法名、能力声明、
// 三层权限与结构化错误的形状与正文一致；生产请换成官方 SDK 的传输层。
//
// 硬规则：stdout 只承载协议消息，任何日志都必须走 stderr。
import readline from 'node:readline'

const PROTOCOL = '2025-06-18'
const LIMITS = { query_order: 5, refund: 2 }   // 教学用：每个工具的调用次数上限
const counts = new Map()
const audit = []

const TOOLS = [
  {
    name: 'query_order', scope: ['agent', 'supervisor'],
    description: '按订单号查询订单状态；只读，参数 id 必须是字符串。',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: '订单号' } },
      required: ['id'], additionalProperties: false
    }
  },
  {
    name: 'refund', scope: ['supervisor'],
    description: '发起退款；写操作，需 supervisor 角色并带幂等键。',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' }, amount: { type: 'number' } },
      required: ['id', 'amount'], additionalProperties: false
    }
  }
]

const ORDERS = [
  { id: '9527', tenant: 't1', status: 'shipped', amount: 299 },
  { id: '9528', tenant: 't1', status: 'delivered', amount: 89 },
  { id: '9530', tenant: 't2', status: 'delivered', amount: 120 }
]

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n')
}

function log(entry) {
  // 日志走 stderr，绝不污染 stdout 的协议流
  process.stderr.write(JSON.stringify({ at: 'audit', ...entry }) + '\n')
  audit.push(entry)
}

function fail(code, message, retryable = false) {
  return { ok: false, error: { code, message, retryable } }
}

function redact(args) {
  const out = { ...(args || {}) }
  for (const k of Object.keys(out)) {
    if (/key|token|secret|password/i.test(k)) out[k] = '***'
  }
  return out
}

function toolsFor(role) {
  return TOOLS.filter(t => t.scope.includes(role))
    .map(({ name, description, inputSchema }) => ({ name, description, inputSchema }))
}

function callTool(params, ctx) {
  const { name, arguments: args = {} } = params || {}
  const def = TOOLS.find(t => t.name === name)

  // 第一层：白名单
  if (!def) return fail('UNKNOWN_TOOL', `工具 ${name} 不在白名单内`)
  // 第二层：工具权限（清单过滤之后仍要在执行时复验）
  if (!def.scope.includes(ctx.role)) {
    log({ code: 'FORBIDDEN', tool: name, role: ctx.role })
    return fail('FORBIDDEN', '角色无权调用该工具')
  }
  // 第三层：参数校验 + 限流
  const n = (counts.get(name) || 0) + 1
  counts.set(name, n)
  if (n > (LIMITS[name] || 3)) {
    log({ code: 'RESOURCE_EXHAUSTED', tool: name, count: n })
    return fail('RESOURCE_EXHAUSTED', `工具 ${name} 超过演示限流 ${LIMITS[name]} 次`, true)
  }
  if (name === 'query_order') {
    if (typeof args.id !== 'string') return fail('INVALID_PARAM', 'id 必须是字符串', true)
    // 身份由服务端覆盖，不信任模型传来的 tenant
    const row = ORDERS.find(o => o.id === args.id && o.tenant === ctx.tenantId)
    if (!row) return fail('NOT_FOUND', '订单不存在或不属于当前租户')
    log({ code: 'OK', tool: name, args: redact(args), tenant: ctx.tenantId })
    return { ok: true, value: row }
  }
  if (name === 'refund') {
    if (typeof args.amount !== 'number' || args.amount <= 0)
      return fail('INVALID_PARAM', 'amount 必须是正数', true)
    log({ code: 'OK', tool: name, args: redact(args), idempotencyKey: ctx.idempotencyKey || null })
    return { ok: true, value: { refunded: args.amount, orderId: args.id } }
  }
  return fail('NOT_IMPLEMENTED', '未实现的工具')
}

function handle(req, ctx) {
  // 通知没有 id，因此不回响应
  if (!('id' in req)) {
    if (req.method === 'notifications/initialized') ctx.initialized = true
    return null
  }
  const base = { jsonrpc: '2.0', id: req.id }
  switch (req.method) {
    case 'initialize':
      // 连接层鉴权：教学版允许 Client 在此声明角色；tenantId 不接受声明，
      // 永远由服务端固定，用来演示第 030 讲的「身份由服务端覆盖」。
      if (req.params?.role) ctx.role = req.params.role
      return { ...base, result: {
        protocolVersion: PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'atlas-teaching-mcp', version: '1.0.0' }
      } }
    case 'tools/list':
      if (!ctx.initialized) return { ...base, error: { code: 'NOT_INITIALIZED', message: '请先发送 notifications/initialized' } }
      return { ...base, result: { tools: toolsFor(ctx.role) } }
    case 'tools/call':
      if (!ctx.initialized) return { ...base, error: { code: 'NOT_INITIALIZED', message: '请先发送 notifications/initialized' } }
      return { ...base, result: callTool(req.params, ctx) }
    default:
      return { ...base, error: { code: 'METHOD_NOT_FOUND', message: `未知方法 ${req.method}` } }
  }
}

const ctx = { initialized: false, role: 'agent', tenantId: 't1', idempotencyKey: null }
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
rl.on('line', line => {
  if (!line.trim()) return
  let req
  try { req = JSON.parse(line) }
  catch { log({ code: 'BAD_JSON', line: line.slice(0, 80) }); return }
  const res = handle(req, ctx)
  if (res) send(res)
})
