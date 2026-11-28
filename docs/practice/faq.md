---
title: 常见问题
description: 环境、模型调用、工具循环、MCP、RAG、记忆与评测的常见故障排查。
---

# 常见问题

## 环境与调用

**Q：复制 `examples/lessons/` 里的文件运行，报 `Cannot find module './config'`？**
那是配合逐行讲解的**代码片段**，不是完整工程。请用[可运行起步工程](/examples/)：`node examples/starter/run.mjs --stub` 零依赖、免密钥、免网络，`config / llm / tools / trace` 都补齐了。

**Q：没有模型 API Key，前几讲能学吗？**
能。`--stub` 用固定脚本模型，可以跑通工具循环、参数错误恢复与重复动作终止；等跑到需要真实模型的讲次，再按[第 006 讲](/guide/setup)配置 `.env`。

**Q：401 / 404，明明 API Key 是对的？**
先查 `BASE_URL` 末尾是否带了 `/v1`，再查是否需要组织/项目头。用 `examples/starter/run.mjs`（不带 `--stub`）单独验证裸调用，确认接口通了再接框架；`.env` 里写纯 `KEY=VALUE`，不要写 `export`。

**Q：本地模型跑工具示例没反应？**
很多本地/小模型不支持 `tool_calls`，或参数格式不兼容。先用支持函数调用的模型验证链路，再考虑本地兜底；这属于模型能力边界，不是代码 bug。

**Q：为什么同一段提示词每次结果不一样？**
采样参数在起作用。结构化抽取用 `temperature: 0` + 固定 `seed`，并把模型版本、完整请求、采样参数一起记录；`seed` 不等于绝对确定性。

## 工具与循环

**Q：工具明明执行成功了，模型却说「没有查到」？**
十有八九是没把结果作为 `role: 'tool'` 的消息回注，或 `tool_call_id` 没对上。见[工具结果回注](/tools/tool-message)。

**Q：Agent 反复调用同一个工具停不下来？**
缺少程序化的终止与重复动作检测。把步数/Token/写次数上限与「同一动作第二次出现即中断」写进 Runtime，而不是写进提示词。见[执行预算](/runtime/budget)。

**Q：模型说「已退款」，但业务系统里没有记录？**
这是幻觉动作。最终答案输出前要拿 Trace 里的 `tool.call(ok)` 事件做事实校验。见[结果校验](/runtime/result-verification)。

**Q：并发工具调用结果串了？**
用 `tool_call_id` 配对，并按调用顺序回注；乱序会让模型把 A 的结果当成 B 的。

## MCP 与 RAG

**Q：MCP Server 一连接就报 JSON 解析错？**
stdio 传输下 Server 的 `stdout` 被协议占用，任何 `console.log` 都要写到 `stderr`。先用 MCP Inspector 单独跑通 Server。

**Q：`tools/list` 里没出现某个工具，就安全了吗？**
不安全。清单是展示层，每次 `tools/call` 都要在服务端重新鉴权并校验参数。见[授权与白名单](/mcp/authorization)。

**Q：RAG 回答得很流畅，但引用是编的？**
缺少引用校验。要求答案逐条标注 chunk_id，并在输出后断言这些 id 确实存在于本次上下文。见[Rerank 与引用](/rag/rerank-citation)。

**Q：文档更新后旧答案还在？**
检查 `chunk_id` 是否稳定、旧版本是否按 `doc_id + version` 失效、以及是否有墓碑记录防止增量任务把旧向量写回来。

## 记忆与工作流

**Q：会话一长就变慢、变贵，还开始无视最初的约束？**
历史累积让输入 Token 近似按步数平方增长，同时关键约束被稀释。用消息安全裁剪 + 结构化摘要回写，system 永不裁剪，tool_calls 与 tool 消息成对处理。

**Q：服务重启后任务从头跑了一遍，还发了两封邮件？**
副作用记录没有和检查点放在同一事务，或写操作没有幂等键。见[持久化执行](/workflow/durable-execution)。

## 评测与安全

**Q：换了个提示词，感觉变好了，怎么确认？**
没有基线就无法确认。先固定评测集与 fixture，再逐维度比较，安全类指标零容忍。见[回归门禁](/production/trace-regression)。

**Q：网页内容让 Agent 去调用了不该调用的工具？**
典型提示注入。外部文本一律作为数据放在 tool 消息里并标注边界，配合域名白名单、参数白名单与动作前确认。见[红队靶场](/production/redteam)。

还有没覆盖的问题？看[常见坑与反模式](/practice/pitfalls)，或从[场景矩阵](/scenarios/)反查讲次。
