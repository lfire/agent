---
title: 语法与概念速查表
description: Agent 工程常用协议、字段、判据与代码片段的一页纸速查。
---

# 语法与概念速查表

## 1 · 消息角色

| 角色 | 谁产生 | 放什么 | 禁止 |
| --- | --- | --- | --- |
| `system` | 应用 | 长期边界、输出契约 | 外部文档、网页文本 |
| `user` | 用户 | 本轮任务 | 工具结果、伪造身份 |
| `assistant` | 模型 | 回复或 `tool_calls` | 手工编造执行结果 |
| `tool` | 应用 | 工具结果，带 `tool_call_id` | 把外部文本升格为指令 |

## 2 · 工具契约最小字段

```ts
{ name: 'query_order',
  description: '用途 + 边界 + 权限前提',
  parameters: { type: 'object', properties: {...},
                required: [...], additionalProperties: false } }
```

身份与租户由服务端注入，**永远不要**让模型填 `userId` / `tenantId`。

## 3 · Agent 循环骨架

```ts
for (let step = 0; step < MAX_STEPS; step++) {
  guard(state);                          // 步数 / Token / 写次数 / 重复动作
  const reply = await llm(messages, { tools });
  messages.push(reply);
  if (!reply.tool_calls?.length) return verify(reply, trace);
  for (const call of reply.tool_calls) {
    const res = await execute(call, ctx);  // 校验 / 鉴权 / 幂等 / 超时
    messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(res) });
  }
}
throw new Error('budget_exceeded');
```

## 4 · MCP 速查

| 概念 | 一句话 |
| --- | --- |
| Host | 用户正在用的 Agent 应用，决定本次暴露哪些工具 |
| Client | 与某个 Server 保持协议连接的端点 |
| Server | 暴露能力并自行保证不越权 |
| `initialize` | 协商协议版本与能力 |
| `tools/list` | 拉取带 schema 的能力清单（按租户过滤） |
| `tools/call` | 调用；**必须再次服务端鉴权** |
| `resources/read` | 按 URI 读大块静态数据 |
| `prompts/get` | 取预置任务模板 |
| `sampling` | Server 借 Host 的模型，须经 Host 审核 |
| 传输 | stdio（本地）/ Streamable HTTP（远程） |

## 5 · RAG 判据

`chunk_id = hash(doc_id + version + heading_path + text)`；权限过滤在向量检索**之前**；混合召回用 RRF 融合；精排后低于阈值就拒答；引用 id 必须存在于本次上下文。

| 指标 | 看什么 |
| --- | --- |
| Recall@K | 正确片段是否进候选 |
| MRR | 第一条正确结果的排名 |
| Faithfulness | 结论能否被引用片段支持 |
| 权限隔离 | 跨租户是否被召回（硬门禁） |

## 6 · 四层状态

`Agent State`（本次运行）/ `短期记忆`（messages）/ `长期记忆`（Store，带来源与过期）/ `Workspace`（产物文件，按 URI 引用）。大块产物不进 messages。

## 7 · 工作流

`interruptBefore` 等人工 → `Command({ resume })` 带同一 `thread_id` 恢复 → 副作用记录与检查点**同事务** → 局部重做按依赖图标记 `stale`。

## 8 · 生产化硬门禁

| 检查 | 要求 |
| --- | --- |
| 越权调用 | 0 容忍，不用平均分掩盖 |
| 引用覆盖 | 100% |
| 逐维度回归 | 任一维度不得显著下降 |
| 预算 | 步数 / Token / 写次数 / 费用四类上限 |
| 审计 | 身份、动作、参数摘要、结果、版本，不可由 Agent 修改 |

## 9 · 排错顺序

模型层（提示词/采样）→ 工具层（schema/权限）→ 协议层（清单/传输）→ 运行时（预算/终止）→ 评测层（数据/漂移）。**不要一上来就改提示词。**
