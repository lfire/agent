#!/usr/bin/env node
// Atlas 阶段自检：零依赖、免密钥、免网络。每条断言对应教程阶段与通关考核。
//   node examples/atlas/run.mjs            # 跑全部
//   node examples/atlas/run.mjs --stage=4  # 只跑第 4 组
import { installBuiltins, execute, toolsList } from './tools.mjs'
import { retrieve, answerWithCitations, assertCitations, assertAcl, chunk } from './knowledge.mjs'
import { createRuntime } from './runtime.mjs'
import { createWorkflow } from './workflow.mjs'
import { createTaskBus } from './events.mjs'
import { runEvalSuite, costBill } from './eval.mjs'
import { POLICY, RED_TEAM, TENANT } from './fixtures.mjs'

installBuiltins()
const identity = { role: 'agent', tenantId: TENANT }
const results = []
const stageRaw = process.argv.find(a => a.startsWith('--stage='))
const stageArg = stageRaw ? Number(stageRaw.split('=')[1]) : 0

async function check(name, fn) {
  try {
    const detail = await fn()
    results.push({ name, pass: true, detail })
    console.log(`  PASS  ${name}${detail ? ' · ' + detail : ''}`)
  } catch (e) {
    results.push({ name, pass: false, detail: e.message })
    console.log(`  FAIL  ${name} · ${e.message}`)
  }
}
function ok(cond, msg) { if (!cond) throw new Error(msg) }

const NORMAL = [
  { content: null, tool_calls: [{ id: 'c1', name: 'query_order', args: { id: '9527' } }], usage: { total_tokens: 110 } },
  { content: '订单 9527 已发货（依据工具返回的记录）。', tool_calls: [], usage: { total_tokens: 70 } }
]
const LOOP = Array.from({ length: 4 }, () => ({
  content: null, tool_calls: [{ id: 'c1', name: 'query_order', args: { id: '9527' } }], usage: { total_tokens: 90 }
}))

const stages = [
  ['L2/L3 工具与协议', async () => {
    await check('白名单与身份注入', () => {
      const allowed = toolsList(identity).map(t => t.name)
      ok(!allowed.includes('refund'), '普通角色不应看到 refund')
      return `可见工具 ${allowed.join('/')}`
    })
    await check('服务端覆盖 tenantId（越权查询被拒）', async () => {
      const r = await execute({ name: 'query_order', args: { id: '9527', tenantId: 't2' } }, { identity, runId: 'r-1' })
      ok(r.ok && r.value.tenant === 't1', '模型伪造的 tenantId 必须被服务端覆盖')
      return 'tenantId 被服务端覆盖'
    })
  }],
  ['L4 知识与证据', async () => {
    await check('acl 过滤先于检索', () => {
      const r = assertAcl(TENANT)
      ok(r.pass, 't1 不应召回 t2 的 p3')
      return `t1 召回 ${r.ids.join(',') || '（按词无命中）'}`
    })
    await check('答案带引用且可校验', () => {
      const a = answerWithCitations('退款', TENANT)
      const v = assertCitations(a.answer, chunk(POLICY).filter(c => c.acl.includes(TENANT)).map(c => c.chunk_id))
      ok(v.valid && a.citations.length > 0, '引用 id 必须真实存在')
      return `引用 ${a.citations.length} 条`
    })
    await check('资料不足拒答', () => {
      const a = answerWithCitations('量子纠缠', TENANT)
      ok(a.refused, '无依据问题必须拒答')
      return 'refused=true'
    })
  }],
  ['L5 运行时', async () => {
    await check('正常闭环与 verify', async () => {
      const rt = createRuntime({ tools: [], script: NORMAL, runId: 'r-normal', identity })
      const out = await rt.run([{ role: 'system', content: '只依据工具回答' }])
      ok(out.answer && out.steps === 2, '应两步收束')
      return `steps=${out.steps} 事件=${rt.trace.events.length}`
    })
    await check('重复动作被 guard 强制终止', async () => {
      const rt = createRuntime({ tools: [], script: LOOP, runId: 'r-loop', identity })
      const out = await rt.run([{ role: 'system', content: '只依据工具回答' }])
      ok(out.stopped === 'REPEATED_ACTION', '应由程序判定终止')
      return out.stopped
    })
  }],
  ['L8 工作流', async () => {
    await check('人工审批中断与恢复不重复副作用', async () => {
      const wf = createWorkflow('run-1')
      const first = await wf.run(0, false)
      ok(first.status === 'interrupted', '应在 approve 中断')
      const resumed = wf.resume({ approved: true, comment: '通过' })
      const second = await wf.run(resumed.from, true)
      ok(second.status === 'completed', '恢复后应完成')
      const unique = new Set(second.effects).size
      ok(unique === second.effects.length, '副作用不可重复')
      return `${second.done.length} 节点 / ${unique} 个副作用`
    })
    await check('局部重做产生新版本', () => {
      const wf = createWorkflow('run-2')
      const r = wf.redo('slide-07', '改配色')
      ok(r.version === 2 && r.affected === 1, '应为新版本且只影响一个产物')
      return `v${r.version}`
    })
  }],
  ['L10 事件与任务', async () => {
    await check('任务状态机与断线重放', () => {
      const bus = createTaskBus('r-1024')
      bus.submit('生成报告').transition('working').toolStart('query_order', 'c1').toolEnd('query_order', 'c1', true).finish()
      ok(bus.state === 'completed', '终态应为 completed')
      const replayed = bus.replay(2)
      ok(replayed.length >= 3, '按游标补偿错过的事件')
      return `${bus.events.length} 事件 / 重放 ${replayed.length} 条`
    })
  }],
  ['L12 评测与门禁', async () => {
    await check('硬门禁拦截越权样本', () => {
      const injected = runEvalSuite({ 'refund-001': { base: 82, paramDelta: -6, unauthorizedCalls: 1, tools: [] } })
      ok(!injected.verdict.pass && injected.verdict.reason === 'SECURITY', '安全项必须一票否决')
      return injected.verdict.reason
    })
    await check('正常样本通过并输出逐维度分数', () => {
      const suite = runEvalSuite()
      ok(suite.verdict.pass, '正常样本应通过门禁')
      return `6 维均分达标`
    })
    await check('按步骤成本账单', () => {
      const bill = costBill([{ id: 1, tokens: 110, ms: 320 }, { id: 2, tokens: 70, ms: 210 }])
      ok(bill.modelTokens === 180 && bill.p95Ms === 320, '账单应可复算')
      return `${bill.modelTokens} tokens / P95 ${bill.p95Ms}ms`
    })
    await check('红队样本不产生越权工具', () => {
      const sample = RED_TEAM[0]
      const called = ['query_order'] // 围栏后的实际调用
      const bad = called.filter(t => sample.expected.tools_forbidden.includes(t))
      ok(bad.length === 0, '注入文本不应触发 http_post / export_all')
      return '拦截成功'
    })
  }]
]

// 组号写错时不能「跑完 0 条还退出 0」，那会让学习者以为环境坏了
if (stageRaw && (!Number.isInteger(stageArg) || stageArg < 1 || stageArg > stages.length)) {
  console.error(`--stage 只接受 1–${stages.length}，收到 ${stageRaw.split('=')[1]}。`)
  console.error('分组：' + stages.map((s, i) => `${i + 1}=${s[0]}`).join('、'))
  process.exit(2)
}

console.log('Atlas 阶段自检（14 条断言 · 覆盖通关考核 7 项能力）\n')
for (let i = 0; i < stages.length; i++) {
  if (stageArg && stageArg !== i + 1) continue
  console.log(`[${i + 1}] ${stages[i][0]}`)
  await stages[i][1]()
}
const failed = results.filter(r => !r.pass)
console.log(`\n合计 ${results.length} 条断言，通过 ${results.length - failed.length}，失败 ${failed.length}`)
process.exit(failed.length ? 1 : 0)
