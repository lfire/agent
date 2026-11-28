# 参考课程 01 · DeepAgents+MCP+A2A+Skills 超级多智能体全流程实战

- 来源：https://coding.imooc.com/class/chapter/993.html#Anchor
- 抓取时间：2026-11-28
- 概览：已完结 / 难度初级 / 时长 35 小时 / 学习人数 75 / 综合评分 10.00 / 21 章
- 主线项目：ImoocClaw（TypeScript + pnpm monorepo + NestJS + ant-design-pro / ant-design-x 的全栈智能体平台）

## 概览要点

以 OpenClaw 为参照，从 TypeScript / Node 模块化、HTTP / WebSocket、pnpm 工程化出发，逐步接入大模型（百炼 Qwen 文生文、图文理解、文生图、文生视频），用 LangChain 1.x + LangGraph + DeepAgents 构建智能体核心，落地 MCP（stdio / SSE / Streamable HTTP）、Skills、Supervisor 多智能体、Human-in-the-Loop、A2A 协议，最终形成带 WebUI、会话记忆、文件与终端能力的完整产品。

## 目录（原文标题，21 章）

### 第1章 课程简介（1 节 | 16 分钟）
1-1 课程导学

### 第2章 VibeCoding入门——破局程序员的AI困惑和VibeCoding工具介绍（6 节 | 41 分钟）
破局传统程序员在 AI 开发转型中的认知迷茫，介绍 VibeCoding 常用工具，建立 AI 辅助开发的全新认知体系。
- 2-1 VibeCoding基本概念+常用工具介绍
- 2-2 Cursor基本功能和用法介绍
- 2-3 Trae基本功能介绍+国内和海外版本对比
- 2-4 Qoder基本功能介绍+国内和海外版本对比
- 2-5 ClaudeCode+Codex使用技巧分享
- 2-6 谈谈AI时代程序员的一些典型困惑和破局方法

### 第3章 OpenClaw核心技术栈——TypeScript、Node&模块化技术（8 节 | 95 分钟）
讲解 OpenClaw 的技术架构和核心技术栈，深入学习 Node.js 模块化机制。
- 3-1 自主AI智能体研发的技术路线图
- 3-2 OpenClaw核心技术栈：JavaScript和Node的基本概念和应用
- 3-3 Node的进阶用法和ES6介绍
- 3-4 OpenClaw开发语言：TypeScript基础概念讲解
- 3-5 OpenClaw代码模块化机制：CommonJS标准讲解
- 3-6 CommonJS进阶用法：模块间调用
- 3-7 OpenClaw代码模块化机制：ESModule标准讲解
- 3-8 模块化的高级用法：CommonJS和ESModule的双向引用

### 第4章 OpenClaw核心技术栈——HTTP&WebSocket（9 节 | 90 分钟）
- 4-1 OpenClaw的网络架构介绍
- 4-2 HTTP协议"请求-响应"模型介绍
- 4-3 HTTP请求协议内容介绍和实战
- 4-4 HTTP响应协议内容介绍和实战
- 4-5 OpenClaw网关通信协议——WebSocket基本原理讲解
- 4-6 手写代码实现WebSocket服务端和客户端
- 4-7 深入分析WebSocket通信原理和时序
- 4-8 高能——基于WebSocket协议的IM应用原理
- 4-9 手写代码实现基于WebSocket的IM应用

### 第5章 OpenClaw安装&运行+NPM基础讲解（6 节 | 81 分钟）
从 NPM 仓库、Workspace 工程化切入，完成 pnpm 下 OpenClaw 安装配置、公有与自研大模型接入、飞书渠道对接。
- 5-1 npm仓库的基本概念+npm组织创建&上传演示
- 5-2 npm workspace概念讲解+实践
- 5-3 OpenClaw pnpm安装+基础配置
- 5-4 OpenClaw 大模型配置方法讲解
- 5-5 OpenClaw连接自主大模型+大模型相关配置
- 5-6 飞书+OpenClaw渠道配置实战

### 第6章 ImoocClaw架构设计+大模型调用能力开发（9 节 | 112 分钟）
第一版架构（model provider）、百炼 Qwen 多模态模型对接、TS + LangChain 重构、思考链路与流式输出。
- 6-1 imooc_claw第一版架构设计（基于model provider）
- 6-2 使用openai库调用qwen大模型实现文生文
- 6-3 使用qwen大模型实现图片&视频理解功能
- 6-4 通义万相qwen-image生图大模型调用
- 6-5 通义万相qwen-image图片下载功能开发
- 6-6 应用axios简化图片保存方法
- 6-7 通义万相qwen-t2v大模型调用实现视频生成和下载
- 6-8 langchain+typescript快速实现大模型调用
- 6-9 langchain实现大模型的思考过程+流式调用

### 第7章 LangChain工具调用+ImoocClaw WebUI开发（9 节 | 106 分钟）
工具调用原理、自定义工具、Agent 自主调度、本地文件访问工具；ant-design-pro + Trae 完成 monorepo 与 Agents/Models/Tools 三大页面。
- 7-1 LangChain Tools调用原理讲解
- 7-2 LangChain自定义Tools开发讲解
- 7-3 LangChain+Agent开发实现工具自主调用
- 7-4 LangChain内置文件工具包tooltik引入
- 7-5 自研LangChain文件夹访问工具
- 7-6 ant-design-pro项目下载和运行
- 7-7 通过Trae完成ImoocCli monorepo工程初始化
- 7-8 ImoocClaw下Agents、Models、Tools 三个新页面开发（1）
- 7-9 使用Trae对Agents配置页面进行交互优化

### 第8章 ImoocClaw后端Nestjs应用开发+智能体联调（9 节 | 112 分钟）
Node 原生 vs Express vs NestJS 选型，三大模块 CRUD 与 RESTful 协议，前后端联调。
- 8-1 node服务端开发原生VS express VS nestjs框架对比
- 8-2 使用Trae完成nestjs代码初始化
- 8-3 Agents相关CRUD接口开发
- 8-4 Agents restful接口协议字段调整
- 8-5 前端Agents配置页面查询接口联调
- 8-6 Models相关CRUD接口开发
- 8-7 前端Models配置页面增删改查接口联调
- 8-8 Tools相关CRUD接口开发+Tools页面联调
- 8-9 Agents页面保存、更新和删除接口联调

### 第9章 ImoocClaw对话式AI页面构建（9 节 | 103 分钟）
agent-core 子项目、配置读取封装、SSE + Chunked 流式接口、全局异常过滤、ant-design-x 对话 UI。
- 9-1 ImoocClaw agent-core项目初始化
- 9-2 ImoocClaw agent-core读取配置文件
- 9-3 ImoocClaw agent&model配置文件读取方法封装
- 9-4 LangChain+model配置实现大模型实例创建
- 9-5 【重点】http流式接口实现：chunked streaming+sse
- 9-6 nestjs解决全局过滤器白名单问题
- 9-7 pnpm workspace工程优化+api引用agent-core根据配置生成model对象
- 9-8 大模型流式http接口开发
- 9-9 通过ant-design-x实现大模型对话UI与后端接口联调

### 第10章 ImoocClaw思考过程+记忆功能开发（8 节 | 90 分钟）
思考过程展示、流式协议优化、大模型记忆原理、Message 对象记忆、系统提示词、内存式对话记忆。
- 10-1 ImoocClaw当前架构梳理+本章开发功能规划
- 10-2 ImoocClaw对话产品实现思考过程展示
- 10-3 AI流式接口协议优化+前端适配协议
- 10-4 交互优化：AI回复的思考过程转为流式显示
- 10-5 【重点】大模型具备记忆能力的实现原理
- 10-6 基于LangChain+Message对象实现大模型记忆能力
- 10-7 ImoocClaw实例化大模型时集成系统提示词
- 10-8 【难点】ImoocClaw实现基于内存的对话记忆能力

### 第11章 LangChain基础用法总结（Model+Agent+Tools能力）（10 节 | 76 分钟）
LangChain 1.x 核心组件、最新 API、Messages、Tools、ToolMessage、createAgent、流式调用与响应体解析。
- 11-1 ImoocClaw&LangChain知识体系系统介绍
- 11-2 LangChain+TypeScript项目初始化
- 11-3 LangChain最新版本调用方法讲解
- 11-4 LangChain流式大模型调用开发讲解
- 11-5 LangChain CoreComponents核心组件介绍
- 11-6 Messages组件三种用法讲解
- 11-7 Tools开发方法讲解
- 11-8 ToolMessage解析+手动完成工具的FuntionCalling调用
- 11-9 createAgent创建智能体+调用智能体方法讲解
- 11-10 Agents智能体流式调用+深入响应体解析

### 第12章 LangChain进阶之记忆能力（Message+Memory能力）（7 节 | 85 分钟）
StreamMode、MemorySaver、自研 FileSaver 实现记忆持久化。
- 12-1 本章重点知识讲解+agent StreamMode介绍
- 12-2 LangChain messages 流式输出模式开发
- 12-3 LangChain messages 流式模式调优+关闭推理模式
- 12-4 LangGraph内存记忆能力MemorySaver讲解
- 12-5 文件记忆持久化类FileSaver原理和代码框架搭建
- 12-6 记忆持久化的核心方法save方法实现
- 12-7 记忆持久化的核心方法load方法实现

### 第13章 LangChain+MCP能力进阶（MCP+自定义Tools集成）（6 节 | 50 分钟）
- 13-1 MCP协议的基本概念和价值
- 13-2 MCP协议的三种传输方式——stdio、sse和streamable-http
- 13-3 基于mcp sdk实现stdio服务端
- 13-4 实现stdio客户端+工具的加载和读取
- 13-5 streamable-http协议server+client实现
- 13-6 实战：Agent集成MCP stdio服务

### 第14章 ImoocClaw集成LangChain+MCP能力（7 节 | 86 分钟）
FileSaver 持久化、会话历史列表、MCP 文件工具与 shell 工具集成、报错修复与日志。
- 14-1 ImoocClaw实现对FileSaver能力的集成
- 14-2 在agent-core库中完成对FileSaver会话持久化能力的集成和测试
- 14-3 ImoocClaw+VibeCoding实现会话历史列表和memory能力的集成
- 14-4 ImoocClaw集成mcp fileTools实现文件操作
- 14-5 agent集成mcp-shell-server的方法讲解
- 14-6 完成mcp-shell-server对接ImoocClaw
- 14-7 api集成mcp-shell-server运行报错问题修复和日志打印

### 第15章 LangChain+Skills能力进阶（Skills+自主编排能力）（7 节 | 52 分钟）
Skills 封装注册、Command 类、技能与提示词融合、web-design-guidelines / ui-ux-pro-max 实战。
- 15-1 Skills基本概念+安装流程讲解
- 15-2 Skills类的定义和实现Skills加载
- 15-3 拓展agent的command用法+封装Command类
- 15-4 通过Command实现Skills和用户提示词的融合
- 15-5 web-design-guidelines技能的运行测试
- 15-6 ui-ux-pro-max Skills安装
- 15-7 使用ui-ux-pro-max开发精美的网站

### 第16章 LangGraph 多Agent协作能力进阶（7 节 | 60 分钟）
State / Node / Graph / 执行过程 / Supervisor 架构。
- 16-1 本章内容介绍+LangGraph基本概念讲解
- 16-2 定义LangGraph模型、工具和State
- 16-3 LangGraph的Node、Graph定义和实现
- 16-4 深入剖析LangGraph图的执行过程
- 16-5 LangGraph Supervisor架构原理讲解
- 16-6 通过langgraph-supervisor构建Supervisor图
- 16-7 supervisor图执行过程分析和拆解

### 第17章 LangGraph human-in-loop+A2A协议实现多Agent协作（8 节 | 62 分钟）
Human-In-Loop 中断与恢复、__interrupt__ 返回值、readline 人机交互、A2A Server/Client（a2a-js）、AgentExecutor。
- 17-1 LangGraph Human-In-Loop机制原理讲解+Supervisor图实现
- 17-2 运行Human-In-Loop Agent观察执行结果
- 17-3 处理LangGraph中断后__interrupt__的返回结果
- 17-4 Node readline实现人机效果+LangGraph恢复执行方法
- 17-5 A2A协议的基本概念讲解
- 17-6 a2a-js实现A2A Server服务端搭建
- 17-7 A2A Server核心逻辑AgentExecutor类+execute方法实现
- 17-8 A2A Client客户端连接调通

### 第18章 ImoocClaw项目实战：DeepAgents实现深度智能体（9 节 | 63 分钟）
深度智能体原理、任务拆解、write_todos 规划、多 agents 处理复杂任务、MemorySaver、AGENT.md 人格注入、FilesystemBackend、middleware 安全围栏与耗时统计。
- 18-1 deepagents基础用法讲解
- 18-2 deepagents流式输出开发+chunk解析过程详解
- 18-3 deepagents调用自定义工具方法解析
- 18-4 通过deepagents内置write_todos工具实现复杂任务规划
- 18-5 进阶：deepagents快速搭建多agents处理复杂任务规划+执行
- 18-6 进阶：deepagent MemorySaver内存记忆能力集成
- 18-7 进阶：deepagents人格AGENT.md文件注入记忆
- 18-8 进阶：deepagents使用FilesystemBackend实现调度真实文件系统
- 18-9 高阶：deepagents middleware实现安全围栏+工具调用耗时统计

### 第19章 ImoocClaw项目实战：平台Skills能力集成+DeepAgents集成（6 节 | 49 分钟）
- 19-1 ImoocClaw Skills功能规划和初版代码生成
- 19-2 Skills安装和删除功能调试
- 19-3 Skills和ImoocClaw Agent能力集成测试
- 19-4 ImoocClaw集成Deepagents能力
- 19-5 解决会话和agent的绑定关系缓存问题
- 19-6 deepagents思维链执行过程交互优化

### 第20章 ImooClaw项目实战：智能体文件管理能力开发与升级（6 节 | 51 分钟）
思维链组件、多模态附件、OSS 上传、Folder 组件与工作区面板。
- 20-1 思维链组件展开效果优化+attachments组件引入
- 20-2 附件功能优化支持多模态大模型+思维链组件展开功能优化
- 20-3 OSS文件上传功能接入+多模态大模型接入完成
- 20-4 Folder组件的引入+工作区面板开发
- 20-5 ImoocClaw产品7项小优化
- 20-6 ImoocClaw DeepAgents根目录问题修复

### 第21章 课程总结（1 节 | 6 分钟）
- 21-1 课程总结
