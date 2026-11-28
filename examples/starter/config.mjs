// 第 006 讲 · 配置读取统一入口（对应正文里说的 config.ts，这里用零依赖的 .mjs）
// 只用 Node 标准库，无需安装 dotenv；环境变量优先于 .env 文件。
import { readFileSync, existsSync } from 'node:fs'

const ENV_PATH = new URL('./.env', import.meta.url)

export function loadEnv() {
  if (!existsSync(ENV_PATH)) return
  for (const line of readFileSync(ENV_PATH, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!m || m[1].startsWith('#')) continue
    if (process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
  }
}

export function getConfig() {
  loadEnv()
  return {
    apiKey: process.env.OPENAI_API_KEY || '',
    // 末尾不带斜杠，拼接 /chat/completions；BASE_URL 通常要以 /v1 结尾
    baseUrl: (process.env.OPENAI_BASE_URL || '').replace(/\/+$/, ''),
    model: process.env.MODEL_NAME || 'qwen-plus',
    MAX_STEPS: 8,
    systemPrompt: '你是严谨的技术助手。只使用提供的工具获取事实，不得编造执行结果；信息足够时直接回答。'
  }
}
