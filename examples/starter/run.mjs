#!/usr/bin/env node
// 第 017 / 024 / 045 / 046 / 048 讲 · 最小可运行 Agent
// 零依赖，Node 18+ 直接运行；无需密钥与网络：
//   node examples/starter/run.mjs --stub
//   node examples/starter/run.mjs --stub --case=param-error
//   node examples/starter/run.mjs --stub --case=loop
// 有密钥时：cp .env.example .env 后填写，再运行 node examples/starter/run.mjs

import { getConfig } from './config.mjs'
import { makeRealLlm } from './llm.mjs'
import { makeStubLlm, SCRIPTS } from './stub.mjs'
import { TOOLS, execute } from './tools.mjs'
import { createTrace } from './trace.mjs'

const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const hit = args.find(a => a.startsWith(`--${name}=`))
  return hit ? hit.slice(name.length + 3) : fallback
}
const stub = args.includes('--stub')
const caseName = opt('case', 'normal')
const question = opt('question', '查一下订单 9527 的状态，并说明依据')

// 零基础者最容易把场景名敲错；静默回退到 normal 会让人以为在跑另一个场景
if (stub && !SCRIPTS[caseName]) {
  console.error(`未知场景 --case=${caseName}；可用：${Object.keys(SCRIPTS).join(' / ')}`)
  process.exit(2)
}

const cfg = getConfig()
const trace = createTrace(`demo-${Date.now()}`)
const llm = stub
  ? makeStubLlm(SCRIPTS[caseName])
  : makeRealLlm(cfg)

// 统一把规范化后的 reply 转成可回注的 assistant 消息
function assistantMessage(reply) {
  const m = { role: 'assistant', content: reply.content ?? null }
  if (reply.tool_calls?.length) {
    m.tool_calls = reply.tool_calls.map(c => ({
      id: c.id, type: 'function',
      function: { name: c.name, arguments: JSON.stringify(c.args || {}) }
    }))
  }
  return m
}

const messages = [
  { role: 'system', content: cfg.systemPrompt },
  { role: 'user', content: question }
]
const seen = new Map()
let stopped = null
let answer = null
let steps = 0

console.log(`模式: ${stub ? 'stub（免密钥、固定脚本）' : '真实模型'} | 场景: ${caseName}`)
console.log(`问题: ${question}\n`)

for (let step = 0; step < cfg.MAX_STEPS; step++) {
  steps = step + 1
  // guard：任何推理之前先检查硬预算（预算由代码强制，不靠模型自觉）
  if (step >= cfg.MAX_STEPS) { stopped = 'STEP_LIMIT'; break }

  const reply = await llm(messages, { tools: TOOLS, temperature: 0 })
  trace.model(step, reply)
  messages.push(assistantMessage(reply))

  if (!reply.tool_calls?.length) {
    // verify：答案里声称的动作，必须有成功的工具事件支撑（这里做最小版）
    const okTools = trace.events.filter(e => e.type === 'tool.call' && e.status === 'ok').length
    console.log(`[步骤 ${step + 1}] 模型收束；事实校验：本次成功工具调用 ${okTools} 次`)
    answer = reply.content
    break
  }

  for (const call of reply.tool_calls) {
    const key = `${call.name}:${JSON.stringify(call.args || {})}`
    const count = (seen.get(key) || 0) + 1
    seen.set(key, count)
    if (count >= 2) {
      stopped = 'REPEATED_ACTION'
      trace.guard(step, stopped)
      console.log(`[步骤 ${step + 1}] 检测到重复动作 ${key}，Runtime 强制中断`)
      break
    }

    // execute：白名单、参数校验、身份注入都发生在应用层
    const result = await execute(call, { tenantId: 't1' })
    trace.tool(step, call, result)
    console.log(`[步骤 ${step + 1}] ${call.name}(${JSON.stringify(call.args)}) -> ${result.ok ? 'ok' : 'error:' + result.error.code}`)

    if (!result.ok && !result.error.retryable) {
      stopped = 'FATAL_TOOL_ERROR'
      trace.guard(step, result.error.code)
      console.log(`         不可恢复错误：${result.error.message}，终止并升级人工`)
    }
    // 结果（包括错误）一律以 tool 消息回注，模型下一轮才「看得见」
    messages.push({
      role: 'tool',
      tool_call_id: call.id,
      content: JSON.stringify(result)
    })
  }
  if (stopped) break
}

if (!stopped && !answer) stopped = 'STEP_LIMIT'
console.log('\n--- 结果 ---')
if (answer) console.log('最终答案:', answer)
if (stopped) console.log('终止原因:', stopped, '(由程序判定，不是模型自评)')
trace.print()
console.log(`\n提示：换 --case=param-error 看参数错误后的恢复；换 --case=loop 看重复动作被拦截。`)
