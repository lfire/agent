// 第 065–072 讲的可运行版：状态机、人工审批中断、恢复、副作用幂等、局部重做。
const NODES = ['intake', 'outline', 'approve', 'generate', 'export']

export function createWorkflow(runId) {
  const snapshots = new Map()
  const effects = new Map()
  let interrupted = null

  return {
    get state() { return { runId, interrupted } },
    async run(from = 0, approved = true) {
      const state = snapshots.get(runId) || { done: [], cursor: from, version: 1 }
      for (let i = state.cursor; i < NODES.length; i++) {
        const node = NODES[i]
        if (node === 'approve' && !approved) {
          interrupted = { node, payload: { outline: '待审大纲 v1' } }
          snapshots.set(runId, { ...state, cursor: i })
          return { status: 'interrupted', interrupt: interrupted }
        }
        // 副作用记录与状态同属一次提交；重复恢复不会重复执行
        const key = `${runId}:${node}:${state.version}`
        if (!effects.has(key)) effects.set(key, { node, at: Date.now() })
        state.done.push(node)
        state.cursor = i + 1
        snapshots.set(runId, { ...state })
      }
      return { status: 'completed', done: state.done, effects: [...effects.keys()] }
    },
    resume({ approved = true, comment = '' } = {}) {
      const snap = snapshots.get(runId)
      if (!snap || !interrupted) throw new Error('NOTHING_TO_RESUME')
      interrupted = null
      return { thread_id: runId, approved, comment, from: snap.cursor }
    },
    redo(slideId, instruction) {
      const snap = snapshots.get(runId) || { done: [], cursor: 0, version: 1 }
      const next = { ...snap, version: snap.version + 1, instruction, redo: [slideId] }
      snapshots.set(runId, next)
      return { version: next.version, affected: 1, idempotencyKey: `${runId}:${slideId}:${next.version}` }
    },
    get snapshots() { return [...snapshots.values()] }
  }
}
