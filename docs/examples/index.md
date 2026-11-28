---
title: 示例代码索引
description: 可运行起步工程、Atlas 阶段自检、讲内代码片段，以及如何零密钥跑通完整 Agent 循环。
---

# 示例代码索引

仓库里有四类示例，**用途不同，别混**：

| 位置 | 是什么 | 能不能直接运行 |
| --- | --- | --- |
| `examples/starter/` | 手写的**完整起步工程**（config / llm / tools / trace / stub / run），说明见同目录 README | ✅ 能，零依赖、无需密钥与网络 |
| `examples/mcp/` | L3 的**stdio MCP 教学端点**（server / client / run），说明见同目录 README | ✅ `node examples/mcp/run.mjs` 跑 9 条断言；也能用 `echo` 管道手工发一条报文 |
| `examples/atlas/` | L2–L12 的**渐进式工程**，统一入口是 `run.mjs` | ✅ 用 `node examples/atlas/run.mjs`；单个 `.mjs` 模块只有导出，**直接 `node 模块名` 不会打印任何东西** |
| `examples/lessons/` | 每讲正文里的**代码片段**，共 70 份，按 `NNN-<slug>` 编号 | ❌ 不能，是为逐行讲解精简过的片段 |
| 每讲正文里的代码块 | 从上面两套工程摘出的**机制示意**，常省略 import 与上下文 | ❌ 不能，用来读懂机制，完整实现按注释里给的路径去找 |

片段里出现的 `llm()`、`TOOLS`、`config`、`trace` 等，在 `examples/starter/` 与 `examples/atlas/` 里都有对应实现。**先跑通起步工程，再跑一次 Atlas 全量自检，之后每读一讲对照该讲的源码与片段**，是零基础最省力的顺序。

## 三步跑通（推荐从这里开始）

```bash
node --version                                   # 需要 18 或以上
node examples/starter/run.mjs --stub             # 免密钥、免网络，跑通完整工具循环
node examples/starter/run.mjs --stub --case=param-error   # 参数错误 → 结构化回注 → 恢复
node examples/starter/run.mjs --stub --case=loop          # 重复动作 → Runtime 强制终止

# L3 之后：一次跑完 14 条阶段断言
node examples/atlas/run.mjs
node examples/atlas/run.mjs --stage=2            # 只跑「L4 知识与证据」组

# L3 学完后：单独验收 stdio MCP 端点
node examples/mcp/run.mjs                       # 9 条断言
```

Atlas 自检固定分 6 组，`--stage` 只接受 1–6：

| 组号 | 内容 | 对应阶段 |
| --- | --- | --- |
| 1 | L2/L3 工具与协议 | L2、L3 |
| 2 | L4 知识与证据 | L4、L6、L11 |
| 3 | L5 运行时 | L5、L7、L9 |
| 4 | L8 工作流 | L8 |
| 5 | L10 事件与任务 | L10 |
| 6 | L12 评测与门禁 | L12 |

敲了范围外的编号（例如 `--stage=9`）会打印有效范围并以非零码退出，不会一声不响地「跑完 0 条」。

`--stub` 用固定脚本模型，每次结果一致，适合练习与回归。想接真实模型：

```bash
cp examples/starter/.env.example examples/starter/.env
# 填入 OPENAI_API_KEY / OPENAI_BASE_URL / MODEL_NAME
node examples/starter/run.mjs
```

`.env` 已在 `.gitignore` 中，不要提交真实密钥；`OPENAI_BASE_URL` 一般以 `/v1` 结尾。

## 怎样单独试一个 Atlas 模块

`examples/atlas/*.mjs` 只有 `export`、没有入口，所以 `node examples/atlas/knowledge.mjs` 什么都不会打印。想看某个函数的真实输出，用 `node --input-type=module -e` 在仓库根目录显式 import：

```bash
node --input-type=module -e "
  import { answerWithCitations } from './examples/atlas/knowledge.mjs'
  console.log(answerWithCitations('质量问题 7 日内', 't1').answer)
"
```

预期输出是一行带引用的答案：

```text
[1] 质量问题 7 日内可退换，需提供订单号与商品照片。（chunk_id=p1:25:rvs）
```

把 `'t1'` 换成 `'t2'` 再跑一次，就能亲眼看到权限过滤的效果。想系统验证所有模块，还是回到 `node examples/atlas/run.mjs`。

## 讲内片段的编号约定

`examples/lessons/` 共 **70 份**片段，文件名以讲次编号开头，例如 `006-setup.sh`、`034-chunking.ts`。**不是每讲都配了片段**，各阶段实际数量如下：

| 阶段 | 讲次范围 | 片段数 | 实际首例 |
| --- | --- | --- | --- |
| L0 | 001–008 | 2 | `006-setup.sh` |
| L1 | 009–016 | 5 | `009-token-cost.ts` |
| L2 | 017–024 | 7 | `017-function-calling-loop.ts` |
| L3 | 025–032 | 4 | `026-host-client-server.json` |
| L4 | 033–040 | 6 | `034-chunking.ts` |
| L5 | 041–048 | 7 | `042-trace.ts` |
| L6 | 049–056 | 7 | `049-four-states.ts` |
| L7 | 057–064 | 6 | `058-component-protocol.ts` |
| L8 | 065–072 | 4 | `067-durable-execution.ts` |
| L9 | 073–080 | 4 | `074-skill-anatomy.txt` |
| L10 | 081–088 | 6 | `082-delegation-contract.ts` |
| L11 | 089–096 | 6 | `089-vision.ts` |
| L12 | 097–104 | 6 | `097-eval-layers.ts` |

片段文件与正文同源：精修时改 `content/lessons/` 里的数据再重跑 `gen_course.py`，不要直接改生成出来的文件（会被覆盖）。`examples/starter/` 与 `examples/atlas/` 是手写工程，不会被生成器覆盖。

<Callout type="tip" title="为什么片段不写成可直接运行？" text="逐行讲解需要把一段代码压到一屏内，省掉导入、配置与错误处理。把这些省略项全塞回去，反而看不清当前讲的核心机制。完整工程单独放在 starter/ 与 atlas/，各司其职。" />

## 三条约定

1. **先用 stub 跑成功路径**：`--stub` 不需要密钥，先把闭环、错误分类与预算终止看明白。
2. **再改坏一次**：把 `tools.mjs` 的参数或 `config.mjs` 的 `MAX_STEPS` 改坏，观察报错与恢复。
3. **改动回到数据源**：正文片段改 `content/`，起步工程改 `examples/starter/` 或 `examples/atlas/`。

<CheckList id="example-check" title="示例使用自检" items="跑通 --stub 的 normal / param-error / loop 三种场景|能说出 --stage 的 6 个组号各对应什么|能用 node --input-type=module 单独试一个模块|能指出片段里缺的模块在 starter 或 atlas 的哪个文件|密钥只在 .env 里|修改回到数据源或手写工程" />
