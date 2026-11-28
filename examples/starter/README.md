# 可运行起步工程（零依赖）

这是整站**真正可以跑起来**的最小 Agent。`examples/lessons/` 里的文件是讲内代码片段（为配合逐行讲解做了精简，不能直接运行）；这里的工程把它们缺的 `config`、`llm`、`tools`、`trace` 补齐了。

## 三步跑通（不需要 API Key、不需要网络）

```bash
node --version                              # 需要 18 或以上
cd /path/to/agent
node examples/starter/run.mjs --stub
```

你会看到：模型提出工具调用 → 应用层校验并执行 → 结果以 `tool` 消息回注 → 模型收束回答 → 打印执行轨迹与 Token 摘要。

再跑两个确定性场景，它们对应教程里「验证边界」的要求：

```bash
node examples/starter/run.mjs --stub --case=param-error   # 参数错误 → 结构化错误回注 → 下一轮改对
node examples/starter/run.mjs --stub --case=loop          # 反复同一动作 → 重复检测强制终止
```

`--stub` 使用固定脚本模型，结果每次都一样，适合做练习与回归；这也是第 024 讲「用 stub 模型做确定性测试」的实际实现。

## 接真实模型（可选）

```bash
cp examples/starter/.env.example examples/starter/.env
# 编辑 .env，填入 OPENAI_API_KEY / OPENAI_BASE_URL / MODEL_NAME
node examples/starter/run.mjs
```

- `OPENAI_BASE_URL` 一般要以 `/v1` 结尾（代码会自动去掉末尾斜杠再拼 `/chat/completions`）。
- 兼容 OpenAI 协议的国内模型、Ollama 的 `/v1` 接口都可以；但**本地/小模型可能不支持 `tool_calls`**，先用 `--stub` 跑通链路再换。
- `.env` 已被 `.gitignore` 忽略，不要提交真实密钥。

## 文件与讲次对应

| 文件 | 对应讲次 | 你能学到什么 |
| --- | --- | --- |
| `config.mjs` | 006 / 007 | 环境变量与配置统一入口，密钥不进代码 |
| `llm.mjs` | 007 / 012 / 017 | 裸 HTTP 调用、响应规范化、结构化输出与有上限的修复重试 |
| `tools.mjs` | 018 / 021 / 022 / 031 | JSON Schema、白名单、参数校验、结构化错误与 `retryable` 分类 |
| `stub.mjs` | 017 / 024 / 098 | 固定脚本模型，稳定复现成功、参数错误、重复动作三条轨迹 |
| `trace.mjs` | 042 / 099 | 结构化步骤事件，用于回放与失败归因 |
| `run.mjs` | 017 / 024 / 045 / 046 / 048 | 完整循环：guard → 模型 → 执行 → 回注 → 校验 → 终止 |

## 自己改一改

1. 把 `run.mjs` 里的 `MAX_STEPS`（在 `config.mjs`）改成 2，观察步数预算如何强制终止。
2. 在 `tools.mjs` 里加一个 `multiply` 工具，注意同时写 schema 和 `execute` 分支。
3. 把 `stub.mjs` 的 `normal` 脚本改成一个会调用两次不同工具的轨迹，观察消息链怎么变长。
4. 故意把 `.env` 的 `OPENAI_BASE_URL` 写成不带 `/v1`，对照第 006 讲的常见坑看报错。

这些改动都不影响站点内容：`examples/starter/` 是手写工程，不会被 `gen_course.py` 覆盖。
