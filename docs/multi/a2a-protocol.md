---
title: 第 086 讲 · A2A 协议：Agent Card、任务与工件
description: 能解释 A2A 与 MCP 的分工，并读懂一次远程任务的状态机
---

<StageHeader stage="L10 · 多智能体协作与协议" level="★★★★★" time="40 分钟" goal="能解释 A2A 与 MCP 的分工，并读懂一次远程任务的状态机" prereq="085" />

# 第 086 讲 · A2A 协议：Agent Card、任务与工件

> MCP 连接「Agent 与工具」，A2A 连接「Agent 与 Agent」。一个管能力，一个管协作。

## MCP 与 A2A 分层而不是二选一

任务状态机至少要有 submitted / working / input-required / completed / failed / canceled 六态。每次状态转换都带时间戳与触发者，否则跨组织争议无法裁决「是谁在什么时候停了任务」。

一份 Agent Card 的最小字段：`{ name: 'report-writer', url: 'https://agent.example.com/a2a', skills: [{ id: 'write-report', inputModes: ['application/json'], outputModes: ['text/markdown'] }], authentication: { schemes: ['bearer'] }, capabilities: { streaming: true } }`。

跨组织调用流程是：Client 先取 Card 做能力发现，再用独立 Token 发 tasks/send，Server 校验 scope 后启动自己的 Runtime，最后回传工件 URI。Card 里的 url 与 capabilities 只用于发现，不构成授权；把「能发现」当成「能调用」，是这类集成最常见的安全错误。

任务状态机还要定义「状态转换是否允许」：从 completed 直接回 working 应该是非法的。把允许的转换写成一张表并在 transition 里校验，非法转换直接拒绝并记录审计，跨组织协作才不会出现状态倒退。

## A2A（Agent 间协议）与 MCP 的分工

一句话分界：MCP 让 Agent 用**工具与数据**，A2A 让 Agent 委托**任务**给另一个 Agent。前者的交互单位是 `tools/call`，秒级、无状态、结果确定；后者的交互单位是一个有生命周期的 Task，可能跑几分钟到几天，中间会经历 submitted → working → input-required → completed 等状态。

所以不要试图用 MCP 表达「帮我写一份报告、写完发我」——工具调用没有任务状态、没有工件版本、也没有进度事件。反过来，用 A2A 去查一个订单号，等于为一次毫秒级查询建一套任务状态机，纯属负担。判断问句：**对方需要持续工作并汇报进度吗？**

**Agent Card 的最小字段**

```json
{
  "name": "report-agent",
  "version": "2.0",
  "url": "https://agent.example.com/a2a",
  "capabilities": {
    "streaming": true,
    "pushNotifications": false
  },
  "skills": [
    {
      "id": "quarterly-report",
      "inputModes": [
        "application/json"
      ],
      "outputModes": [
        "application/pdf"
      ]
    }
  ],
  "auth": {
    "schemes": [
      "bearer"
    ]
  },
  "security": {
    "scopes": [
      "report:write"
    ]
  }
}
```

> Agent Card 是「对方能做什么、怎么连、要什么权限」的可发现声明，不是提示词。

## Task、Message、Artifact 三者的边界

Task 是状态机载体，带 id 与 status；Message 是双方交换的通信内容（角色 user/agent）；Artifact 是任务产出的具名结果，带 name、parts、版本。把最终报告塞进 Message 的文本里，就丢了版本、丢了可寻址的工件、也没法做[第 069 讲](/workflow/redo-version)的局部重做。

状态机在 `examples/atlas/events.mjs` 里是六个枚举：submitted / working / input-required / completed / failed / canceled。跨组织调用时 input-required 尤其重要：对方可能要等它自己的人工审批，调用方必须能把这个状态透传给自己的用户，而不是一直显示「处理中」。

## 一次跨组织任务的完整状态序列

Client 取到 Agent Card 后发 tasks/send，Server 立即回 submitted 并给 `taskId=r-9`；十几秒后推 `STATE_DELTA` 到 working，再推两条 `TOOL_CALL_START`/END；随后因为对方法规要求人工确认，状态变成 input-required，Message 里写明「需提供数据来源说明」；调用方把这一状态透传给自己的用户并等待；补材料后回到 working，最后产出 Artifact 并置 completed。

全过程没有一次「同步等结果」，靠的是 `taskId` + 递增 step + 可重放事件。断线时 `replay(from=4)` 只补最后几步，前端不会把已展示的进度重放一遍。若把 input-required 当成 failed，调用方会不断重发任务，对方那边就可能生成两份报告与两份账单。

**按状态分支，而不是按 HTTP 成败分支**

```text
#0 TASK_SUBMITTED   taskId=r-9
#1 STATE_DELTA      submitted -> working
#2 TOOL_CALL_START  fetch_source
#3 TOOL_CALL_END    fetch_source ok
#4 STATE_DELTA      working -> input-required
#5 STATE_DELTA      input-required -> working
#6 ARTIFACT_PUBLISHED  report@v1.pdf
#7 RUN_FINISHED     reason=completed
```

> #4 是等待而非失败；[第 088 讲](/multi/ag-ui-trust)会要求前端为它渲染待办卡片。

<Callout type="note" title="缩写速记：A2A" text="A2A = Agent-to-Agent 协议，用于 Agent 之间发现能力、下发任务与回传工件；与 MCP（Agent 连工具）是分层关系。" />

<Compare title="两个协议别混用" :panels='[{"label":"MCP","code":"Host → Server：tools/list、tools/call\n对象：工具、资源、提示模板\n关注：能力描述与受控执行","note":"被调用方通常无自主规划"},{"label":"A2A","code":"Client Agent → Remote Agent：tasks/send、artifacts\n对象：能自主完成任务的智能体\n关注：能力发现、任务状态、工件回传","note":"被调用方有自己的 Runtime 与状态"}]' note="远程 Agent 也可以自己用 MCP，两者是分层关系。" />

**Agent Card 描述能力**

```json
{
  "name": "report-writer",
  "description": "按结构化大纲生成带引用的研究报告",
  "url": "https://agent.example.com/a2a",
  "skills": [
    {
      "id": "write-report",
      "inputModes": [
        "application/json"
      ],
      "outputModes": [
        "text/markdown"
      ]
    }
  ],
  "authentication": {
    "schemes": [
      "bearer"
    ]
  },
  "capabilities": {
    "streaming": true,
    "pushNotifications": false
  }
}
```

> Card 是发现入口，不等于授权；调用仍需独立鉴权。

**六个任务状态与触发动作**

| 状态 | 含义 | 谁触发 |
| --- | --- | --- |
| submitted | 任务已受理 | Client |
| working | 执行中 | Server |
| input-required | 需要补充信息 | Server |
| completed | 工件已回传 | Server |
| failed | 执行失败 | Server |
| canceled | 被取消 | Client / 管理员 |

<Quiz no="S-086" q="远程 Agent 处理长任务时，A2A 相比一次性 HTTP 调用最关键的补充是？" :options='["更大的响应体","任务状态机、工件与流式/通知机制","更高的并发","自动换模型"]' answer="1" explain="长任务需要 submitted → working → completed/failed 的状态与中间工件，而不是等一个最终响应。" />

**MCP 与 A2A 对照**

| 维度 | MCP | A2A |
| --- | --- | --- |
| 对象 | 工具/资源/模板 | 能自主执行的 Agent |
| 调用 | `tools/call` | tasks/send |
| 状态 | 单次调用为主 | 任务状态机 |
| 产物 | 工具结果 | Artifact / 工件 URI |
| 关注 | 能力描述与受控执行 | 发现、授权、协作与回传 |

<CheckList id="wrap-086" title="Card 只是发现入口" items="Card 只是发现入口|任务状态机覆盖六种状态|工件用 URI 而不是全文" />
