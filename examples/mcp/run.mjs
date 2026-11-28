#!/usr/bin/env node
// 第 028 / 030 / 031 / 032 讲的可运行验收：一条命令跑完 MCP 端点自检。
//   node examples/mcp/run.mjs
// 零依赖、免密钥、免网络；每条断言都对应正文里的一个结论。
import { fileURLToPath } from 'node:url'
import { createClient } from './client.mjs'

const SERVER = fileURLToPath(new URL('./server.mjs', import.meta.url))
const results = []

async function check(name, fn) {
  try {
    const detail = await fn()
    results.push({ name, pass: true })
    console.log(`  PASS  ${name}${detail ? ' · ' + detail : ''}`)
  } catch (e) {
    results.push({ name, pass: false })
    console.log(`  FAIL  ${name} · ${e.message}`)
  }
}
function ok(cond, msg) { if (!cond) throw new Error(msg) }
// stdout / stderr 是两条独立管道，等一小会儿让审计日志落地
const settle = () => new Promise(r => setTimeout(r, 40))

const client = createClient(SERVER, { role: 'agent', tenantId: 't1' })
console.log('MCP stdio 端点自检（对应 L3 九条结论）\n')

const init = await client.request('initialize', { protocolVersion: '2025-06-18' })
await check('initialize 返回协议版本与能力声明', () => {
  ok(init.result?.protocolVersion === '2025-06-18', '缺少 protocolVersion')
  ok('tools' in (init.result?.capabilities || {}), 'capabilities 未声明 tools')
  return `${init.result.serverInfo.name}@${init.result.serverInfo.version}`
})

const early = await client.request('tools/list')
await check('握手顺序：未 initialized 时 tools/list 被拒', () => {
  ok(early.error?.code === 'NOT_INITIALIZED', '应返回 NOT_INITIALIZED')
  return early.error.code
})

client.notify('notifications/initialized')
const list = await client.request('tools/list')
await check('工具清单按身份过滤，agent 看不到 refund', () => {
  const names = list.result.tools.map(t => t.name)
  ok(names.includes('query_order'), '缺少 query_order')
  ok(!names.includes('refund'), '普通角色不应看到 refund')
  ok(list.result.tools.every(t => t.inputSchema?.required), '工具缺少 inputSchema')
  return names.join('/')
})

const normal = await client.request('tools/call', { name: 'query_order', arguments: { id: '9527' } })
await check('tools/call 正常返回结构化结果', () => {
  ok(normal.result?.ok === true, '调用未成功')
  ok(normal.result.value?.status === 'shipped', '订单状态不符')
  return `9527 → ${normal.result.value.status}`
})

const forged = await client.request('tools/call', {
  name: 'query_order', arguments: { id: '9530', tenantId: 't2' }
})
await check('身份由服务端覆盖，跨租户查询被拒', () => {
  ok(forged.result?.ok === false, '跨租户参数竟然生效了')
  ok(forged.result.error?.code === 'NOT_FOUND', '错误码应为 NOT_FOUND')
  return forged.result.error.code
})

const forbidden = await client.request('tools/call', {
  name: 'refund', arguments: { id: '9527', amount: 299 }
})
await check('清单之外仍可提出的越权调用，在执行时复验被拦', async () => {
  await settle()
  ok(forbidden.result?.error?.code === 'FORBIDDEN', '执行层没有复验')
  ok(client.stderr.some(l => JSON.parse(l).code === 'FORBIDDEN'), '审计没有记录拦截')
  return forbidden.result.error.code
})

const secret = await client.request('tools/call', {
  name: 'query_order', arguments: { id: '9527', api_key: 'sk-should-not-leak' }
})
await check('审计日志对密钥字段脱敏', async () => {
  await settle()
  ok(!client.stderr.some(l => l.includes('sk-should-not-leak')), '密钥明文出现在日志里')
  ok(client.stderr.some(l => JSON.parse(l).args?.api_key === '***'), '未见脱敏记录')
  return 'api_key → ***'
})

// 前面已成功调用 query_order 三次（normal / forged / secret）
let limited = null
for (let i = 0; i < 5; i++) {
  const r = await client.request('tools/call', { name: 'query_order', arguments: { id: '9527' } })
  if (r.result?.error?.code === 'RESOURCE_EXHAUSTED') { limited = r.result.error; break }
}
await check('超过上限后返回可恢复的结构化错误', () => {
  ok(limited, '限流未触发')
  ok(limited.retryable === true, '限流错误应标为可恢复')
  return `${limited.code} retryable=${limited.retryable}`
})

await check('stdout 始终是纯协议流（日志只走 stderr）', () => {
  ok(client.stderr.every(l => { try { JSON.parse(l); return true } catch { return false } }), 'stderr 出现非结构化内容')
  return 'stdout 未混入日志，Client 全程解析成功'
})

client.close()
const failed = results.filter(r => !r.pass)
console.log(`\n合计 ${results.length} 条断言，通过 ${results.length - failed.length}，失败 ${failed.length}`)
process.exit(failed.length ? 1 : 0)
