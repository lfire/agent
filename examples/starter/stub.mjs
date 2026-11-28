// 第 017 / 024 / 098 讲 · 固定脚本模型（stub）
// 零基础学习的关键：不接 API、不花 Token，也能稳定复现成功 / 参数错误 / 重复动作三条轨迹。

const call = (id, name, args) => ({ id, name, args })

export const SCRIPTS = {
  // 正常：一次工具调用，看到结果后收束
  normal: [
    { role: 'assistant', content: null,
      tool_calls: [call('c1', 'echo', { text: '订单 9527 状态：已发货' })],
      usage: { total_tokens: 120 }, finish_reason: 'tool_calls' },
    { role: 'assistant', content: '订单 9527 已发货（依据工具返回的记录）。',
      tool_calls: [], usage: { total_tokens: 80 }, finish_reason: 'stop' }
  ],

  // 参数错误：第一次 text 不是字符串，应用回注结构化错误，模型改对后重试
  'param-error': [
    { role: 'assistant', content: null,
      tool_calls: [call('c1', 'echo', { text: 123 })],
      usage: { total_tokens: 110 }, finish_reason: 'tool_calls' },
    { role: 'assistant', content: null,
      tool_calls: [call('c2', 'echo', { text: '修正后的文本' })],
      usage: { total_tokens: 130 }, finish_reason: 'tool_calls' },
    { role: 'assistant', content: '已用正确的参数取回文本。',
      tool_calls: [], usage: { total_tokens: 75 }, finish_reason: 'stop' }
  ],

  // 死循环：反复提出完全相同的动作，应由 Runtime 的重复检测强制中断
  loop: Array.from({ length: 5 }, () => ({
    role: 'assistant', content: null,
    tool_calls: [call('c1', 'echo', { text: '同一个动作' })],
    usage: { total_tokens: 100 }, finish_reason: 'tool_calls'
  }))
}

export function makeStubLlm(script) {
  let i = 0
  return async function llm(_messages, _opts) {
    // 永远返回脚本里的下一条；走到末尾就重复最后一条，方便观察预算终止
    const reply = script[Math.min(i, script.length - 1)]
    i += 1
    return { ...reply, tool_calls: (reply.tool_calls || []).map(c => ({ ...c, id: `${c.id}-${i}` })) }
  }
}
