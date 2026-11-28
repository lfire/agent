# examples/mcp · L3 的可运行 MCP 教学端点

零依赖、免密钥、免网络。对应第 026 / 028 / 030 / 031 / 032 讲。

```bash
node examples/mcp/run.mjs          # 9 条断言，一次跑完
```

## 三个文件

| 文件 | 职责 | 对应讲次 |
| --- | --- | --- |
| `server.mjs` | stdio 端点：initialize / notifications/initialized / tools/list / tools/call；三层权限、限流、审计、结构化错误 | 026 / 028 / 030 / 031 |
| `client.mjs` | spawn 子进程、按 id 配对请求与响应、收集 stderr 审计 | 028 |
| `run.mjs` | 9 条自检断言，把正文结论逐条变成可观察现象 | 031 / 032 |

## 手工看一条报文

```bash
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' | node examples/mcp/server.mjs
```

stdout 会恰好输出一行 initialize 结果。再手工发 `tools/list`，会看到 `NOT_INITIALIZED`——因为还没发 `notifications/initialized`。这个顺序正是 026 讲的握手时序。

## 九条断言分别证明什么

1. **initialize** 返回 protocolVersion 与 capabilities，且 stdout 没被日志污染。
2. **握手顺序**：未 initialized 时 `tools/list` 被拒，证明通知不是可跳过的装饰。
3. **清单过滤**：普通 agent 看不到 `refund`，每个工具都带 `inputSchema`。
4. **tools/call** 正常返回结构化订单结果。
5. **身份覆盖**：即使参数里伪造 `tenantId: 't2'`，也只能查 t1 的订单，跨租户返回 `NOT_FOUND`。
6. **执行时复验**：清单里没有的 `refund` 被直接提出时，`execute` 层返回 `FORBIDDEN`，且审计留下拦截记录。
7. **审计脱敏**：参数里的 `api_key` 在日志中变成 `***`。
8. **限流**：超过 `query_order` 的演示上限后返回 `RESOURCE_EXHAUSTED` 且 `retryable: true`。
9. **stdout 纯净**：所有日志只走 stderr，Client 全程解析成功。

## 与真实 MCP 的边界

这里用**换行分隔** JSON-RPC，是为了让零基础者能用 `echo | node` 直接看见报文；官方 stdio 传输用 `Content-Length` 分帧，生产环境请用官方 SDK。

协议方法名、能力声明形状、三层权限（连接 / 工具 / 参数）、`fail(code, message, retryable)` 错误形状都与正文一致。教学版用内存 Map 做限流与审计，真实服务要换成带唯一约束的数据库表与留存策略（第 101 讲）。

`node examples/atlas/run.mjs --stage=1` 验证的是工具白名单与身份注入；这里验证的是**协议层**。两者互补，不要互相替代。
