// 第 017 / 041–048 讲的可运行版：guard → 模型 → 执行 → 回注 → verify → checkpoint。
// 使用固定脚本模型（stub），无需密钥、无需网络，结果每次一致。
import { execute } from './tools.mjs'

export function createTrace(runId) {
  const events = []
  return {
    events,
    emit(e) { events.push({ run_id: runId, ...e }) },
    print() { return events.map(e => `${e.step} ${e.type} ${e.tool || e.reason || ''}`).join('\n') }
  }
}

export function createRuntime({ tools, maxSteps = 8, script, runId = 'r-1', identity }) {
  const trace = createTrace(runId)
  const checkpoints = []
  let cursor = 0
  const seen = new Map()

  return {
    trace, checkpoints,
    async run(messages) {
      for (let step = 0; step < maxSteps; step++) {
        // guard：硬约束先于任何推理
        const reply = script[Math.min(cursor++, script.length - 1)]
        trace.emit({ step, type: 'model.call', tokens: reply.usage?.total_tokens || 0 })
        messages.push({ role: 'assistant', content: reply.content ?? null,
          ...(reply.tool_calls?.length ? { tool_calls: reply.tool_calls } : {}) })

        if (!reply.tool_calls?.length) {
          const okTools = trace.events.filter(e => e.type === 'tool.call' && e.status === 'ok').length
          // verify：声称的动作必须有成功的工具事件
          const claims = /已退款|已发送/.test(String(reply.content || ''))
          if (claims && okTools === 0) throw new Error('CLAIM_WITHOUT_EVIDENCE')
          trace.emit({ step, type: 'verify.ok', reason: 'answer' })
          checkpoints.push({ step, state: { done: true, messages: messages.length } })
          return { answer: reply.content, steps: step + 1, trace }
        }

        for (const call of reply.tool_calls) {
          const key = `${call.name}:${JSON.stringify(call.args || {})}`
          const n = (seen.get(key) || 0) + 1
          seen.set(key, n)
          if (n >= 2) {
            trace.emit({ step, type: 'guard.stop', reason: 'REPEATED_ACTION' })
            return { stopped: 'REPEATED_ACTION', steps: step + 1, trace }
          }
          const result = await execute(call, { identity, runId })
          trace.emit({ step, type: 'tool.call', tool: call.name,
            tool_call_id: call.id, status: result.ok ? 'ok' : 'error', error_code: result.error?.code || null })
          messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) })
        }
        checkpoints.push({ step, state: { done: false, messages: messages.length } })
      }
      trace.emit({ step: maxSteps, type: 'guard.stop', reason: 'STEP_LIMIT' })
      return { stopped: 'STEP_LIMIT', steps: maxSteps, trace }
    }
  }
}
