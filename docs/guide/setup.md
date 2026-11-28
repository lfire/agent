---
title: 第 006 讲 · 环境准备：Node、Python、uv、API Key 与本地模型
description: 搭好一套可复现的开发环境，并让第一次调用不受网络与密钥问题干扰
---

<StageHeader stage="L0 · 建立地图" level="★" time="35 分钟" goal="搭好一套可复现的开发环境，并让第一次调用不受网络与密钥问题干扰" prereq="005" />

# 第 006 讲 · 环境准备：Node、Python、uv、API Key 与本地模型

> 本教程的可运行工程全是零依赖的 Node 脚本，装好 Node 18+ 就能跑通全课；Python 只出现在 090 讲的一份表格解析片段里，属于可选补充。

## 从 Node 版本到零密钥验证的完整安装路径

MCP SDK、a2a-js、VitePress 生态都以 Node 为主，本教程的 `examples/starter/` 与 `examples/atlas/` 也全部是零依赖 .mjs 脚本。Python 在全课只出现一次：090 讲讲表格解析时的片段 `examples/lessons/090-tabular.py`，不装也不影响任何一讲的学习与验收。所以环境准备只要求 Node 18+；把时间花在跑通 --stub 上，比装两套运行时更值。

所有密钥只放在环境变量里，不进代码、不进 Git、不进示例仓库。本地模型（Ollama）作为无网络时的兜底方案。

MCP SDK：把工具做成标准服务的开发包；a2a-js：Agent 之间通信的 JS 实现；VitePress：本站用的静态站点生成器；Ollama：在本机跑模型的工具。它们都只是「后面会用到的工具」，现在不需要安装，也不需要理解原理。

stub 指「固定脚本的假模型」：不联网、不花钱，每次返回事先写好的回复。教程里所有 --stub 示例都靠它跑通链路，让你没有 API Key 也能练完前几讲；[第 098 讲](/production/judge)会用它做确定性评测。

环境这一步还该确认一件事：本机时间与证书是否正常。很多模型接口的 401 其实是系统时间偏差导致签名过期，而 base64 图片上传失败可能是本地代理改了请求头。把「node -v」「python3 --version」「一次 --stub 运行」「一次真实接口运行」四步的输出存档，后面换机器时能直接对照，不必重新猜环境问题。

为什么要先手写裸调用？框架会把请求体与响应字段藏起来，出问题时你连 usage 和 `finish_reason` 都看不见；先看清底层，后面读任何抽象都不慌。

## 三个必现的环境报错与它们的定位顺序

报错一：缺少 `OPENAI_API_KEY` / `OPENAI_BASE_URL`。请复制 .env.example 为 .env 后填写，或改用 --stub 免密钥运行。这是 `makeRealLlm` 主动抛的，不是网络问题；先确认文件在 `examples/starter/.env` 而不是仓库根目录（`config.mjs` 用 new `URL('./.env', import.meta.url)` 定位，路径是相对模块自身的）。报错二：模型接口返回 404，多半是 `BASE_URL` 末尾多了斜杠或漏了 /v1，`getConfig()` 用 `replace(/\/+$/, '')` 去掉尾斜杠，但补不了缺失的版本前缀。报错三：SyntaxError: Cannot use import statement outside a module，说明 Node 版本低于 18 或文件后缀不是 .mjs。

排查顺序固定为：先跑 node -v 确认 ≥ 18，再跑 --stub 确认工程本身没问题，最后才接真实密钥。这个顺序把「环境」「代码」「外部服务」三类故障隔开，比一上来就换模型、改提示词有效得多。零基础阶段最常见的挫败感来自把三类问题混在一起试。

## 为什么第一次调用必须先跑 --stub

stub 的价值不是省钱，是**固定输入**。`makeStubLlm(SCRIPTS.normal)` 每次都返回同一串回复，`run_id` 之外的所有变量都可控；这样当你改了 messages 结构或步数上限，输出的差异一定来自你的改动，而不是模型抽样。等真实密钥接进来，temperature 设为 0 也只能降低抖动，做不到完全复现。

三个场景要各跑一次并记录输出：--stub（正常闭环）、--stub --case=param-error（参数错误后模型自我修正）、--stub --case=loop（重复动作被 `REPEATED_ACTION` 强制终止）。第三条尤其重要：它证明步数预算和重复检测是代码里的硬保证，不是提示词里的请求。把这三条输出存进自己的笔记，后面 017、022、045 讲都会回来对照。

**三条命令与应当看到的结论**

```bash
node examples/starter/run.mjs --stub
# 预期：成功工具调用 1 次，模型第 2 步收束
node examples/starter/run.mjs --stub --case=param-error
# 预期：#0 tool.call error=BAD_PARAMS，改对参数后成功
node examples/starter/run.mjs --stub --case=loop
# 预期：guard.stop REPEATED_ACTION，不会跑满 MAX_STEPS
```

> 三条都无需 .env、无需网络；任何一条不符合预期，先检查 Node 版本再检查是否被改过源码。

**配置项的读取位置与常见错值**

| 变量 | 读取处 | 常见错值 | 后果 |
| --- | --- | --- | --- |
| `OPENAI_API_KEY` | `config.mjs` `getConfig()` | 写进代码或提交到 git | 密钥泄漏，.gitignore 已排除 .env |
| `OPENAI_BASE_URL` | `llm.mjs` 拼接 /chat/completions | 末尾多 / 或漏 /v1 | 404 / 双斜杠 |
| `MODEL_NAME` | `cfg.model` | 填成厂商名而非模型名 | 400 model not found |
| `MAX_STEPS` | `config.mjs` 固定为 8 | 调大到 50 想「让它多想想」 | 死循环成本失控 |

<StepBox title="四步装好环境" :steps='[{"title":"1 · Node 18+ 与 pnpm","body":"node -v 确认版本；corepack enable && corepack prepare pnpm@latest --activate","tip":"Node 18 以下没有原生 fetch，会让流式示例报错"},{"title":"2 · Python / uv（可选，仅 090 讲）","body":"Python 与 uv 不是本课必需：全课只有 090 讲的一份 .py 片段会用到，且那一段只读、不依赖第三方包。想读它时再装 Python 3.11+ 即可，本阶段没有任何一步需要验证它们。","tip":"别为了「两套环境都装好」卡在这里，先跑通 node `examples/starter/run.mjs` --stub"},{"title":"3 · 模型密钥","body":"复制 examples/starter/.env.example 为 examples/starter/.env 并填写；不填也能用 --stub 学习","tip":"把 .env 加入 .gitignore，示例里只读 `process.env`"},{"title":"4 · 本地兜底","body":"ollama pull qwen2.5:7b；用 http://localhost:11434/v1 兼容接口","tip":"本地模型工具调用能力较弱，先用于跑通链路"}]' />

**最小配置（不要提交真实密钥）**

```bash
cp examples/starter/.env.example examples/starter/.env
# examples/starter/.env（纯 KEY=VALUE，不要写 export）
OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://api.example.com/v1
MODEL_NAME=qwen-plus
# .gitignore（仓库根）
.env
**/.env
node_modules/
dist/

# 立刻验证：不需要密钥、不需要网络
node examples/starter/run.mjs --stub
```

> 配置读取统一封装在 `examples/starter/config.mjs`；llm / tools / trace 都在同一工程里。完整可运行版本见[示例代码索引](/examples/)。

<StepBox title="从零装好并验证（每一步都有预期输出）" :steps='[{"title":"1 · 确认 Node","body":"node --version，应输出 v18 或更高。低于 18 没有原生 fetch，流式示例会直接报错。","tip":"用 nvm 或 fnm 切版本，别改系统自带 Node"},{"title":"2 · Python / uv（可选）","body":"Python 与 uv 不是本课必需：全课只有 090 讲的一份 .py 片段会用到，且那一段只读、不依赖第三方包。想读它时再装 Python 3.11+ 即可，本阶段没有任何一步需要验证它们。","tip":"别为了「两套环境都装好」卡在这里，先跑通 node `examples/starter/run.mjs` --stub"},{"title":"3 · 配置密钥","body":"cp examples/starter/.env.example examples/starter/.env，按需填 OPENAI_API_KEY / OPENAI_BASE_URL / MODEL_NAME。","tip":"纯 KEY=`VALUE`，不要写 export；.env 已被 .gitignore 忽略"},{"title":"4 · 零密钥验证","body":"node examples/starter/run.mjs --stub，应打印工具调用、结果回注、最终答案与 Trace 摘要。","tip":"这一步不联网、不花钱，用来确认环境没装错"},{"title":"5 · 真实接口验证（可选）","body":"去掉 --stub 再跑；若报 401 先查 BASE_URL 末尾的 /v1 与组织头，若工具调用不生效先确认模型支持 tool_calls。","tip":"失败时按[第 006 讲](/guide/setup)的常见坑逐条排查"}]' />

<CheckList id="check-006" title="环境自检" items="node -v ≥ 18（唯一硬性要求）|node examples/starter/run.mjs --stub 能打印完整工具循环与 Trace|三个 --case 场景都能复现|真实密钥未进入 Git，.env 已被 .gitignore 排除|知道 Python / uv 只与 090 讲片段有关，属于可选" />

<Callout type="warn" title="最常见的四个坑" text="① `BASE_URL` 末尾少了 /v1；② 组织/项目头缺失导致 401；③ 本地模型不支持 `tool_calls`，却按工具示例去跑，误以为代码写错了；④ .env 里写成 export KEY=value，配置解析会把它当成注释而读不到值。" />

**安装阶段常见故障速查**

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| fetch is not defined | Node 低于 18 | 切到 Node 18+ |
| 401 Unauthorized | `BASE_URL` 少了 /v1 或缺组织头 | 对照服务商文档补齐 |
| 模型不返回 `tool_calls` | 本地/小模型不支持函数调用 | 先用 --stub 跑链路，再换支持的模型 |
| 配置读不到值 | 在 .env 里写了 export KEY=... | 改成纯 KEY=`VALUE` |

<Callout type="tip" title="现在就验收" text="装完环境立刻运行起步工程：node `examples/starter/run.mjs` --stub。它能打印完整的工具循环与执行轨迹；不需要申请任何模型账号，后面几讲都可以先靠它练习。" />
