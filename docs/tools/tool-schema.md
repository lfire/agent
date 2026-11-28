---
title: 第 018 讲 · 工具契约：JSON Schema 设计与参数校验
description: 能写出让模型少犯错的工具描述，并在服务端做真正的参数校验
---

<StageHeader stage="L2 · 工具调用与 Function Calling" level="★★" time="35 分钟" goal="能写出让模型少犯错的工具描述，并在服务端做真正的参数校验" prereq="017" />

# 第 018 讲 · 工具契约：JSON Schema 设计与参数校验

> 工具描述是给模型看的接口文档。写得含糊，模型就会用想象补参数；写得清楚，一半的「模型幻觉」会直接消失。

## schema 如何让模型从猜参数变成填参数

先别急着背字段。把左边这份工具定义当成「给模型看的接口文档」，逐行看它如何让模型少猜一个参数。

先看最差的写法：name: `do_it`，description: 处理数据，参数只有一个自由文本 input。模型要自己决定传订单号还是用户描述、要不要带租户、格式是字符串还是数字——于是它只能靠上下文猜，猜错就产生一次无效调用。

改写成 `query_order` 后：description 明确写「按订单号查询订单状态，只返回调用者有权限查看的订单」，`order_id` 用 pattern 限制为 4–12 位数字，fields 用枚举收窄到 status / `shipped_at` / carrier，required 只留 `order_id`，`additionalProperties`: false 禁止多余字段。模型不再需要决定「能不能查别人的订单」，因为身份根本不在参数里。

schema 校验解决格式，业务校验解决权限，两者都在服务端。description 的作用不是给模型科普，而是把「什么时候该用、什么时候不该用」写成可匹配的触发条件。

schema 里最容易被忽略的是「描述字段的措辞」。同一个参数写成 `id: string` 和 `order_id: string, 4–12 位数字，不能带租户前缀`，模型的填参正确率完全不同。把它当成给新同事写的接口文档：字段名要有业务含义，枚举值要列全，边界要写死。改 schema 后记得重跑工具选择评测集，否则一个字段名调整可能让一批任务选错工具。

schema 也要随业务演进而版本化：加一个枚举值、放宽一个 pattern，都应触发工具选择评测集重跑。把 schema 文件放进仓库并给每个工具一个 version 字段，Trace 里记录本次调用使用的是哪一版，出现「模型突然开始传新字段」时能立刻定位到是 schema 变了还是模型变了。

## 把 echo 的 schema 逐字段读一遍

`examples/starter/tools.mjs` 里 echo 的声明是：外层 { type:`'function'`, function:`{ name, description, parameters }` }，parameters 里 type:`'object'`、`properties.text`:`{ type:'string', description:'要返回的文本' }`、required:`['text']`、`additionalProperties:false`。四个位置各有作用：description 决定模型什么时候选它；properties 决定参数形状；required 阻止漏参；`additionalProperties:false` 阻止模型顺手塞一个没定义的字段。

反直觉的一点是 description 不必写得「智能」，而要写清**边界**：「原样返回一段文本，用于演示工具结果回注；只读、无副作用」比「强大的文本处理工具」有用得多，因为前者明确了它不改变外部状态。add 的 description 也特意写了「结构化数据必须由真实代码计算」——把计算交给工具而不是模型，是 023 讲反模式清单里最常犯的一条。

## 参数校验发生在应用层，模型不参与裁决

跑 --stub --case=param-error：模型第一次提出 `echo({ text: 123 })`，`execute()` 检查 typeof `args.text` !== `'string'`，返回 { ok:false, error:`{ code:'INVALID_PARAM', message:'text 必须是字符串…', retryable:true }` }。这条错误同样以 tool 消息回注，模型第二轮提出 `echo({ text:'修正后的文本' })` 并成功。注意 retryable 是**应用判定**的：模型不能自己说「我重试一下」，否则重试次数就不可控了。

同一个文件里还有 `TOO_LARGE`（文本超过 200 字）没有设 retryable，因为「截断」需要业务判断，盲目重试只会重复失败。[第 022 讲](/tools/tool-errors)把这套分类扩成表；[第 030 讲](/mcp/authorization)进一步把身份与权限校验加进 `execute()`。核心原则不变：**工具声明是给模型看的请求，参数校验是给系统用的拒绝**，两者不能互相替代。

**结构化错误的最小形状**

```js
function fail(code, message, retryable = false) {
  return { ok: false, error: { code, message, retryable } }
}
if (typeof args.text !== 'string')
  return fail('INVALID_PARAM', 'text 必须是字符串', true)
if (args.text.length > 200) return fail('TOO_LARGE', '文本过长，请截断后重试')
```

> code 供程序分支，message 供模型理解，retryable 供 Runtime 决策——三个字段各服务不同消费者。

<LineByLine title="一个好用的工具定义" code="{\n  name: &#x27;query_order&#x27;,\n  description: &#x27;按订单号查询订单状态。只返回调用者有权限查看的订单。&#x27;,\n  parameters: {\n    type: &#x27;object&#x27;,\n    properties: {\n      order_id: { type: &#x27;string&#x27;, pattern: &#x27;^[0-9]{4,12}$&#x27;, description: &#x27;订单号，纯数字&#x27; },\n      fields: { type: &#x27;array&#x27;, items: { type: &#x27;string&#x27;, enum: [&#x27;status&#x27;, &#x27;shipped_at&#x27;, &#x27;carrier&#x27;] } }\n    },\n    required: [&#x27;order_id&#x27;],\n    additionalProperties: false\n  }\n}" notes="name 用动词开头，避免与其他工具混淆|description 写清用途、边界与权限前提|必须声明 object 与 properties|pattern 把格式约束交给 schema，而不是靠提示词|枚举把可选值收窄|required 明确必填|禁止多余字段，防止悄悄塞入越权参数" />

<FillBlank tpl="参数格式约束应该写在 ___ 里，而用户身份必须从 ___ 注入，不能让模型填。" answers="JSON Schema|服务端会话" hint="一个是声明，一个是运行时" explain="身份与租户属于信任边界，永远由服务端决定；模型最多只能提出业务参数。" />

<Callout type="tip" title="校验分两层" text="schema 校验解决「格式对不对」，业务校验解决「能不能做」。后者必须在服务端做，且失败信息要能被模型理解以便重试或换乘。" />

<StepBox title="先写 name 与 description" :steps='[{"title":"先写 name 与 description","body":"用途、边界、权限前提三件事","tip":"不写不适用场景"},{"title":"再声明 parameters","body":"pattern 管格式、enum 管取值、required 管必填","tip":"`additionalProperties` 设 false"},{"title":"最后补服务端校验","body":"身份注入与作用域断言","tip":"schema 只管格式，权限在服务端"}]' />

**schema 每个字段对应的真实事故**

| 字段 | 不写的后果 | 真实表现 |
| --- | --- | --- |
| pattern | 格式错误的参数直达数据库 | 报错信息被模型当成事实继续推理 |
| enum | 模型自由发挥字段名 | 查出不存在列，整轮失败 |
| required | 缺参调用 | 工具抛异常，模型瞎猜补参 |
| `additionalProperties` | 模型夹带 `tenantId` / `userId` | 越权读取别的租户数据 |

**工具描述四要素**

| 要素 | 写什么 | 漏了会怎样 |
| --- | --- | --- |
| name | 动词开头、职责单一 | 模型误选工具 |
| description | 用途、边界、权限前提 | 模型靠想象补参数 |
| parameters | 类型、枚举、pattern | 参数越界或格式错 |
| required / `additionalProperties` | 必填与禁多余字段 | 悄悄塞入越权参数 |

<Quiz no="S-018" q="下面哪种工具描述最有利于模型正确调用？" :options='["name: do_it，描述：处理各类数据","name: query_order，描述：查订单状态","name: tool1，描述：按需调用","不写 description，靠 few-shot 兜底"]' answer="1" explain="命名、用途、参数格式、边界四件事写清楚，比多给几个示例更有效。" />
