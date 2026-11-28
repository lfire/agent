// 第 042 / 099 讲 · 结构化执行轨迹
// 真实项目里事件要落盘、可查询、可回放；这里先在内存里演示最小形态。

export function createTrace(runId) {
  const events = []
  let totalTokens = 0
  return {
    events,
    model(step, reply) {
      totalTokens += reply.usage?.total_tokens || 0
      events.push({ run_id: runId, step, type: 'model.call',
        has_tool_calls: (reply.tool_calls || []).length,
        tokens: reply.usage?.total_tokens || 0, finish_reason: reply.finish_reason || 'stop' })
    },
    tool(step, call, result) {
      events.push({ run_id: runId, step, type: 'tool.call', tool: call.name,
        tool_call_id: call.id, args_redacted: redact(call.args),
        status: result.ok ? 'ok' : 'error', error_code: result.error?.code || null })
    },
    guard(step, reason) {
      events.push({ run_id: runId, step, type: 'guard.stop', reason })
    },
    print() {
      console.log('\n--- 执行轨迹（Trace）---')
      for (const e of events) {
        console.log(`  #${e.step} ${e.type.padEnd(11)} ${e.tool || e.reason || ''} ${e.status || ''} ${e.error_code || ''}`.trimEnd())
      }
      console.log(`  run_id=${runId} 事件=${events.length} 累计 tokens=${totalTokens}`)
    }
  }
}

function redact(args) {
  const copy = { ...(args || {}) }
  for (const k of Object.keys(copy)) {
    if (/key|token|secret|password/i.test(k)) copy[k] = '***'
  }
  return copy
}
