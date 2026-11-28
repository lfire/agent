// 第 028 讲 · 最小 MCP Client：spawn 子进程、按 id 配对、收集审计日志。
// 零依赖；教学重点是「请求与响应怎么配对」以及「stdout / stderr 的分工」。
import { spawn } from 'node:child_process'

export function createClient(serverPath, { role = 'agent', tenantId = 't1' } = {}) {
  const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] })
  const pending = new Map()
  const stderr = []
  let buf = ''
  let seq = 0

  child.stdout.on('data', chunk => {
    buf += chunk.toString()
    let i
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim()
      buf = buf.slice(i + 1)
      if (!line) continue
      let msg
      try { msg = JSON.parse(line) }
      catch { throw new Error(`stdout 出现非协议内容：${line.slice(0, 80)}`) }
      const resolve = pending.get(msg.id)
      if (resolve) { pending.delete(msg.id); resolve(msg) }
    }
  })
  child.stderr.on('data', chunk => stderr.push(...chunk.toString().split('\n').filter(Boolean)))
  child.on('error', err => { for (const [, rej] of pending) rej(err) })

  function write(msg) {
    child.stdin.write(JSON.stringify(msg) + '\n')
  }

  return {
    request(method, params = {}) {
      const id = ++seq
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (pending.has(id)) { pending.delete(id); reject(new Error(`超时: ${method}`)) }
        }, 3000)
        pending.set(id, m => { clearTimeout(timer); resolve(m) })
        write({ jsonrpc: '2.0', id, method, params: { role, tenantId, ...params } })
      })
    },
    notify(method, params = {}) { write({ jsonrpc: '2.0', method, params }) },
    get stderr() { return stderr },
    close() { child.stdin.end(); child.kill() }
  }
}
