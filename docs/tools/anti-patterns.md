---
title: 第 023 讲 · 工具设计的十个反模式与重写
description: 能审查一份工具清单，指出会引发幻觉、越权或死循环的写法
---

<StageHeader stage="L2 · 工具调用与 Function Calling" level="★★★" time="35 分钟" goal="能审查一份工具清单，指出会引发幻觉、越权或死循环的写法" prereq="018 / 022" />

# 第 023 讲 · 工具设计的十个反模式与重写

> 工具清单的质量，比换更强的模型更能决定 Agent 的稳定性。下面这些反模式在真实项目里出现频率极高。

## 十个反模式各对应哪类事故

学完怎么设计好工具，还要能一眼看出坏工具。这一讲把真实项目里最高频的十个反模式摆在一起改，重点不是背清单，而是理解每条背后对应哪一类事故。

万能工具对应「模型不知道该传什么」，事故表现是参数全靠猜；description 不写权限前提，对应「越权调用」；参数用自由文本，对应「注入与格式错」；把身份交给模型填，对应「跨租户数据泄露」。这四条都属于信任边界没画清。

工具名相似、返回整页 HTML、错误直接抛堆栈，对应的是「上下文污染与不可诊断」：模型选错工具、一次回注吃掉几千 Token、失败后开始瞎猜。写操作没幂等键对应重复副作用；只读与写混在一个工具对应权限无法最小化；工具太多却不动态注册对应每轮重发的固定成本。

审查一份工具清单时，不要逐条打勾，而是问「这份清单能不能让一个不知情的模型自然地做对事」。能，说明契约清楚；不能，就先改描述与 schema，别急着换模型。

一次工具清单评审可以直接问五个问题：这个工具能否只用只读权限？参数里有没有身份字段？描述里有没有写不适用场景？失败时返回的是结构化错误还是堆栈？返回体最长可能多少 Token？五个问题都答得上来，再谈工具数量与模型能力。评审记录随清单一起版本化，下次加工具时照着问一遍即可。

评审工具清单时，可以先把所有工具的 description 单独导出来读一遍，遮住实现。如果仅凭描述你无法判断「这个工具什么时候该用、什么时候不该用」，模型更不可能判断。这个简单的遮挡测试，比逐条检查 schema 更能提前发现万能工具和含糊描述。

清单里还有一类隐性反模式：工具之间语义重叠。比如 `search_order` 与 `query_order` 都能查订单，只是返回字段不同。模型在这种清单上会反复摇摆，评测里表现为「工具选择」维度分数低，但你很难从单次轨迹看出原因。定期按 description 做一次聚类，把重叠工具合并或写成互斥组，比换更强的模型有效。

清单评审还可以量化：统计每个工具的 description 长度、参数个数、枚举数量，以及近 30 天的调用成功率与误选次数。参数特别多、误选率高的工具，通常就是职责没切清。把这张统计表按月生成一次，工具治理就从一次性的评审变成持续的过程。

## 四个反模式，逐个写成重写前后

反模式一：名字含糊。`do_stuff`(params) 改成 `query_order_by_id`(id)——模型选错工具的概率直接下降。反模式二：一个工具干两件事。`manage_order`(action, id, data) 里 action 有四种取值，改成 `query_order` / refund / cancel 三个独立工具，schema 才能表达约束。反模式三：让模型算数。把「根据单价和数量算总价」交给模型，改成 `calculate_total`(`unit_price`, qty) 由代码计算并返回值。反模式四：错误信息写成人话。「出错了」改成 `{ code:'INVALID_PARAM', message:'id 必须是字符串', retryable:true }`。

还有一类隐蔽反模式：description 里写「如果失败请重试五次」。重试策略属于 Runtime，不属于工具声明；写进提示词等于把控制权交给模型，预算和审计同时失效。审查一份工具清单时，按「名字 / 入参 / 副作用 / 错误 / 权限 / 幂等」六列过一遍，比凭感觉找问题快得多。

**反模式与重写后的对照**

```js
// 差：一个工具两种语义，参数全靠字符串约定
manage_order({ action: 'refund', id: '9527', data: '299' })
// 好：语义单一、类型明确、写操作带幂等键
register('refund', {
  scope: ['supervisor'],
  schema: {
    type: 'object',
    properties: { id: { type: 'string' }, amount: { type: 'number' } },
    required: ['id', 'amount'],
    additionalProperties: false
  },
  run: async (a, ctx) => ledger.refund(ctx.idempotencyKey, a.id, a.amount)
})
```

> scope 决定谁能看见、谁能调用；[第 030 讲](/mcp/authorization)会验证「清单过滤」与「执行时复验」缺一不可。

## 审查清单怎么用在自己的项目上

拿现有工具清单，逐条问六句：这个名字能否让没读过代码的人猜对用途？每个参数是否有类型、是否有 required、是否关掉了 `additionalProperties`？这个工具有没有写副作用，有的话幂等键在哪？错误是否返回结构化 code 与 retryable？scope 是否按最小权限设置？description 里有没有混入重试、循环、审批这类本该由 Runtime 管的事？

六问都过之后再做一次实证：把清单交给模型，用 20 条边界请求（缺参、多字段、跨租户、超大输入）跑一遍，统计选错工具与参数错误的次数。这个数字就是[第 097 讲](/production/eval-layers)「工具选择」「工具参数」两维评分的来源。只做静态审查不做回放，很容易漏掉「两个工具 description 太像导致混淆」这类问题。

<Compare title="两个典型重写" :panels='[{"label":"反模式","code":"name: do_everything\nargs: { input: string, mode?: string }\ndescription: 万能工具，什么都能做","note":"模型无法判断何时用、参数怎么填；权限也无法最小化"},{"label":"重写后","code":"name: query_order\nargs: { order_id: string, fields: enum[] }\ndescription: 按订单号查询，仅返回有权限的字段","note":"职责单一、schema 收窄、权限可审计"}]' note="一个工具一个职责，是所有后续治理（白名单、限流、评测）的前提。" />

<CheckList id="check-023" title="十个反模式自查" items="万能工具或粒度太粗|description 不写边界与权限|参数用自由文本而不是枚举/schema|把身份与租户交给模型填|工具名相似导致误选|返回一整页 HTML 或超长日志|错误直接抛堆栈|写操作没有幂等键|只读和写操作混在同一个工具|工具数量过多却不动态注册" />

<StepBox title="挑出参数里含身份字段的工具" :steps='[{"title":"挑出参数里含身份字段的工具","body":"userId 与 tenantId 必须删掉","tip":"身份由服务端注入"},{"title":"检查每个 description 有没有不适用场景","body":"没有就补负样本","tip":"避免相似任务全命中"},{"title":"给每个工具设返回长度上限","body":"超长结果改为 URI 引用","tip":"一次回注不能吃满预算"}]' />

<Exercise title="动手：审一份工具清单" task="给出 file_read / file_write / run_shell / http_request 四个工具，指出每个的最小权限、必填校验与应该回传的错误类型。" hints="先区分只读与写|再想路径与域名白名单|最后想超时与输出上限" solution="file_read 限制根目录 + 返回长度；file_write 限制目录 + 幂等键；run_shell 命令白名单 + 超时；http_request 域名白名单 + 禁止外带敏感字段。" explain="工具设计的本质是权限设计，不是函数签名设计。" />

**四个高频工具的最小权限清单**

| 工具 | 必须限制 | 禁止 |
| --- | --- | --- |
| `file_read` | 根目录 resolve 前缀、返回长度上限 | 读 .env / 密钥文件 |
| `file_write` | 目录白名单、幂等键 | 写工作区外 |
| `run_shell` | 命令白名单、超时、无凭据 | 任意命令、挂载宿主环境 |
| `http_request` | 域名白名单、方法白名单 | 把敏感字段拼进出站 URL |

<KnowledgeCard title="先把工具治理好" points="单一职责 + 严谨 schema|身份由服务端注入|错误分类回传|写操作幂等" pitfalls="万能工具|把参数约束写进提示词而不是 schema" summary="先把工具治理好，再谈模型能力。" />
