// 第 087 / 088 讲的可运行版：A2A 任务状态机 + AG-UI 结构化事件流（可重放）。
const STATES = ['submitted', 'working', 'input-required', 'completed', 'failed', 'canceled']

export function createTaskBus(runId) {
  const events = []
  let state = 'submitted'
  let seq = 0
  const emit = (type, data = {}) => {
    const e = { type, run_id: runId, step: seq++, timestamp: seq, ...data }
    events.push(e)
    return e
  }
  return {
    events,
    get state() { return state },
    submit(task) { emit('TASK_SUBMITTED', { task }); return this },
    transition(next, payload = {}) {
      if (!STATES.includes(next)) throw new Error(`UNKNOWN_STATE ${next}`)
      const prev = state
      state = next
      emit('STATE_DELTA', { from: prev, to: next, ...payload })
      return this
    },
    toolStart(name, id) { emit('TOOL_CALL_START', { toolCallId: id, toolCallName: name }); return this },
    toolEnd(name, id, ok) { emit('TOOL_CALL_END', { toolCallId: id, toolCallName: name, ok }); return this },
    finish(reason = 'completed') {
      if (STATES.includes(reason)) emit('STATE_DELTA', { from: state, to: reason })
      state = reason
      emit('RUN_FINISHED', { reason })
      return this
    },
    // 断线补偿：按 run_id + 游标补齐错过的事件
    replay(from = 0) { return events.filter(e => e.step >= from) },
    summary() { return { run_id: runId, state, eventCount: events.length, types: [...new Set(events.map(e => e.type))] } }
  }
}
