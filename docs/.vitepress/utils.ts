/** 学习进度：全部保存在浏览器本地，SSR 安全；课程清单来自 content/ 单一数据源。 */
import { withBase } from 'vitepress'
import {
  STAGE_IDS,
  LESSONS as GENERATED_LESSONS,
} from './course/generated'

export type Stage = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10' | 'L11' | 'L12'

export interface Lesson { path: string; title: string; stage: Stage }

// generated.ts 的 STAGES 是阶段卡片对象（给 PathMap 用），这里需要的是阶段 ID（给进度汇总用）
export const STAGES: Stage[] = STAGE_IDS as Stage[]
export const LESSONS: Lesson[] = GENERATED_LESSONS as Lesson[]

// 课程清单里还含 13 个阶段导览页（path 以 / 结尾），它们用于目录与导航，
// 不是课程节。学习进度与打卡只统计 104 讲正文，避免「117 节 / 每阶段 9 讲」。
export const COURSE_LESSONS: Lesson[] = LESSONS.filter(l => !l.path.endsWith('/'))

export { STAGE_LABEL, STAGE_COLOR } from './course/generated'

// 与同一域名下的其它教程站点共用 localStorage，键名必须区分，避免进度互相串数据。
export const PROGRESS_KEY = 'agent-course-done-v1'
export const CHECKS_KEY = 'agent-course-checks-v1'

// 内部事件名沿用框架命名空间（与教程主题无关），组件里监听的是同一个字符串。
const PROGRESS_EVENT = 'go-progress-change'

/** useRoute().path 会带部署 base（如 /agent/guide/），LESSONS 里记的是 /guide/。 */
function basePrefix(): string {
  try {
    const b = withBase('/')
    return b === '/' ? '' : b.replace(/\/$/, '')
  } catch { return '' }
}

export function normPath(path: string): string {
  let p = String(path || '').replace(/\.html$/, '')
  const base = basePrefix()
  if (base && p.startsWith(base + '/')) p = p.slice(base.length)
  else if (base && p === base) p = '/'
  return p
}

export function readDone(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]')
    return (Array.isArray(raw) ? raw : []).map((p) => normPath(String(p)))
  } catch { return [] }
}

export function isDone(path: string) { return readDone().includes(normPath(path)) }

export function setDone(path: string, done: boolean) {
  if (typeof window === 'undefined') return
  const key = normPath(path)
  const cur = new Set(readDone())
  done ? cur.add(key) : cur.delete(key)
  localStorage.setItem(PROGRESS_KEY, JSON.stringify([...cur]))
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT))
}

export function readChecks(id: string): boolean[] {
  if (typeof window === 'undefined') return []
  try {
    const all = JSON.parse(localStorage.getItem(CHECKS_KEY) || '{}')
    return all[id] || []
  } catch { return [] }
}

export function setChecks(id: string, arr: boolean[]) {
  if (typeof window === 'undefined') return
  let all: Record<string, boolean[]> = {}
  try { all = JSON.parse(localStorage.getItem(CHECKS_KEY) || '{}') } catch { /* ignore */ }
  all[id] = arr
  localStorage.setItem(CHECKS_KEY, JSON.stringify(all))
}
