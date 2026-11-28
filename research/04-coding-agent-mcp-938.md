# 参考课程 04 · AI Agent+MCP 从0到1打造个人专属编程智能体

- 来源：https://coding.imooc.com/class/chapter/938.html#Anchor
- 抓取时间：2026-11-28
- 概览：已完结 / 难度初级 / 时长 28 小时 / 学习人数 492 / 综合评分 8.00 / 27 章（含 2026 更新章节）
- 副标题：LangChain + LangGraph + MCP + 大模型，打造编程智能体
- 主线项目：具备终端 / 浏览器 / 数据库 / 知识库 / 沙盒能力的个人编程智能体，最终完成「小慕书城」前后端自动化开发。

## 目录（原文标题，27 章）

### 第1章 课程简介（4 节 | 38 分钟）
- 1-1 为什么普通程序员一定要抓住这次AI Agent大爆发的机会？
- 1-2 【课程答疑和指导】2025.6.9-6.15
- 1-3 【课程答疑和指导】2025.6.16-6.22
- 1-4 课程课件查看

### 第2章 智能体必学必会的那些事—AI智能体的基础概念和技术架构（7 节 | 42 分钟）
- 2-1 什么是智能体？常见的AI智能体能力展示
- 2-2 主流智能体产品介绍和效果对比（DeepResearch、Manus、GLM沉思、通义千问）
- 2-3 智能体的核心特性：自主性、适应性、交互性
- 2-4 智能体和大模型的区别
- 2-5 智能体5级分层及商业应用
- 2-6 智能体技术架构讲解——Langgraph+LLM+Tools+MCP+RAG
- 2-7 本章知识总结和回顾

### 第3章 AI智能体开发之大模型调用（9 节 | 46 分钟）
anaconda / uv / Ollama 本地模型 / 百炼 Qwen / 流式调用 / LangChain 特性。
- 3-1 python多版本管理工具anaconda使用方法
- 3-2 python项目管理工具uv安装和应用
- 3-3 智能体开发流程&Ollama本地大模型部署
- 3-4 使用langchain-ollama库调用本地大模型
- 3-5 ollama大模型的流式调用
- 3-6 阿里云百炼平台大模型调用
- 3-7 百炼平台推理大模型调用
- 3-8 LangChain框架基本特性和概念介绍
- 3-9 本章重点内容回顾和复习

### 第4章 AI智能体开发之LangChain大模型工具开发（9 节 | 54 分钟）
PromptTemplate / ChatPromptTemplate / FewShotPromptTemplate / 链式调用 / @tool 装饰器 / args_schema。
- 4-1 langchain_openai实例化qwen大模型+pydantic SecretStr加密api_key
- 4-2 提示词模板之文本提示词PromptTemplate
- 4-3 对话提示词模板ChatPromptTemplate用法
- 4-4 ChatPromptTemplate+ChatMessagePromptTemplate联合实现对提示词+消息体的抽象和复用
- 4-5 FewShotPromptTemplate通过提示词实现大模型少样本学习
- 4-6 提示词模板对比及场景分析+链式调用大模型
- 4-7 大模型调用自定义工具全流程开发
- 4-8 tool装饰器注册工具+args_schema精确控制工具入参
- 4-9 本章重点内容回顾和复习

### 第5章 AI智能体开发之内置工具调用+返回体控制能力（8 节 | 61 分钟）
- 5-1 使用langchain.agents库快速完成智能体创建和调用
- 5-2 应用JsonOutputParser规范智能体返回值
- 5-3 PythonPerl基本用法介绍
- 5-4 利用PythonPerlTool自动编写企业官网
- 5-5 智能体企业官网提示词修改和优化
- 5-6 langchain基础解析器讲解——精准控制大模型响应结果
- 5-7 langchain DateOutputParser实现将自然语言转为日期格式
- 5-8 本章重点内容回顾和复习

### 第6章 AI智能体开发之深入MCP协议（10 节 | 92 分钟）
MCP 三种通讯方式、高德 SSE MCP、复杂路径规划与旅行规划可视化、stdio / SSE / streamable-http 服务端客户端实现。
- 6-1 本章内容概览——走近MCP
- 6-2 彻底搞懂MCP的原理和发展现状
- 6-3 高德MCP服务接入原理讲解
- 6-4 使用langchain_mcp_adatpers创建高德MCP客户端
- 6-5 结合高德MCP使智能体具备位置服务能力
- 6-6 基于高德MCP的复杂路径规划+可视化展示
- 6-7 高德MCP实现复杂的旅行规划+可视化页面生成
- 6-8 MCP通讯协议之stdio——实现本地MCP服务端+客户端
- 6-9 MCP通讯协议之sse&streamable-http——实现远程MCP服务端
- 6-10 本章重点内容回顾和复习

### 第7章 AI智能体开发之Cursor+MCP接入（10 节 | 83 分钟）
Playwright MCP、LangGraph create_react_agent、Cursor 接入高德 / Github / Playwright MCP、开源项目二次开发。
- 7-1 本章内容概览+Node环境搭建
- 7-2 LangChain+MCP读取Playwright工具
- 7-3 LangGraph+create_react_agent创建智能体运行Playwright工具
- 7-4 Playwright工具执行流程分析+日志结构化输出
- 7-5 Cursor下载、安装并接入Playwright MCP服务
- 7-6 Cursor+高德MCP服务制定旅行计划
- 7-7 Cursor+Github MCP服务集成
- 7-8 小项目：Cursor+Github MCP二次开发vue-element-admin项目
- 7-9 LangGraph agent接入Github MCP服务
- 7-10 本章重点内容回顾和复习

### 第8章 AI编程智能体项目规划+多轮对话能力实现（11 节 | 87 分钟）
Runnable / LCEL / ChatMessageHistory / RunnableWithMessageHistory / FileChatMessageHistory / agent 集成多轮对话。
- 8-1 项目目标及整体架构设计
- 8-2 多轮对话能力原理介绍
- 8-3 多轮对话LCLE创建
- 8-4 使用对话历史类ChatMessageHistory解决历史对话注入问题
- 8-5 基于RunnableWithMessageHistory构建多轮对话Runnable实例
- 8-6 多轮对话交互实现
- 8-7 使用FileChatMessageHistory实现会话持久化
- 8-8 将agent集成到多轮对话
- 8-9 LangChain核心组件Runnables介绍
- 8-10 Runnables组件核心功能演示
- 8-11 本章重点内容回顾和复习

### 第9章 AI编程智能体记忆能力实现（12 节 | 106 分钟）
RedisSaver / MongoDB 持久化 / 手写 FileSaver put 与 get_tuple / 多轮对话恢复 / Docker 环境。
- 9-1 本章内容概览+Agent内存记忆能力实现
- 9-2 Windows&MacOS Redis环境搭建
- 9-3 运用RedisSaver实现Agent会话持久化
- 9-4 MongoDB环境搭建&MongoDB持久化实现
- 9-5 文件持久化原理讲解+手写FileSaver实例化
- 9-6 文件持久化FileSaver存储方法put实现
- 9-7 文件持久化FileSaver恢复方法get_tuple实现
- 9-8 基于FileSaver的agent多轮对话能力实现
- 9-9 （加餐）使用Docker安装redis服务
- 9-10 （加餐）使用Docker安装mongodb服务
- 9-11 （加餐）mongosh命令行工具安装和使用
- 9-12 本章重点内容回顾和复习

### 第10章 AI编程智能体开发之终端控制工具开发（10 节 | 116 分钟）
subprocess run / Popen、shell MCP 工具、流式输出、AppleScript 终端控制、psutil + pyautogui PowerShell 控制。
- 10-1 本章内容概览+subprocess run方法讲解
- 10-2 subprocess Popen方法实战
- 10-3 mcp工具封装+agent集成shell mcp工具
- 10-4 智能体流式输出+输出结果视觉优化
- 10-5 MacOS终端工具原理介绍+关闭终端工具开发
- 10-6 终端新增工具开发
- 10-7 实现向终端输入脚本命令+获取终端全部信息
- 10-8 使用Cursor封装终端mcp工具
- 10-9 windows利用psutil+pyautogui开发powershell控制工具
- 10-10 本章重点内容回顾和复习

### 第11章 AI编程智能体开发之知识库开发（9 节 | 103 分钟）
百炼知识库创建与 SDK 接入、RAG 查询封装为 MCP 工具、Terminal 发送按键工具、知识库优化任务规划。
- 11-1 本章内容概览+利用提示词优化大模型指令遵循问题
- 11-2 通过阿里云百炼完成知识库创建
- 11-3 阿里云百炼SDK接入和知识库查询
- 11-4 RAG知识查询方法封装+MCP工具集成
- 11-5 RAG MCP工具集成
- 11-6 通过知识库解决智能体创建Vue项目的方案问题
- 11-7 开发Terminal发送按键工具解决命令行交互
- 11-8 优化知识库内容解决智能体的任务规划问题
- 11-9 本章重点内容回顾和复习

### 第12章 AI编程智能体开发之RAG自学习机制（11 节 | 89 分钟）
文件上传租约、数据中心、分类、向量化任务、工作空间知识库、自学习 MCP 工具、自总结 + 自沉淀。
- 12-1 本章内容概览+百炼SDK上传知识文件流程分析
- 12-2 百炼SDK获取文件上传租约代码实现
- 12-3 百炼SDK上传文件至数据中心代码实现
- 12-4 添加数据中心文件至指定分类代码实现
- 12-5 文件上传状态查询&上传文件代码封装
- 12-6 创建百炼知识库API接入
- 12-7 提交向量化任务并查询任务执行状态
- 12-8 工作空间知识库查询+追加向量化任务API接入
- 12-9 基于百炼知识库的自学习MCP工具封装
- 12-10 【实战】智能体实现自总结+自学习+自沉淀知识能力
- 12-11 本章重点内容回顾和复习

### 第13章 AI编程智能体开发之浏览器控制开发（10 节 | 93 分钟）
Selenium 启动与 API、搜索工具与翻页、控制已打开 Chrome、多标签页、HTML 瘦身（无用标签 / display none / 注释 / 属性）。
- 13-1 本章内容概览+selenium启动流程介绍
- 13-2 selenium常见属性和API介绍
- 13-3 基于selenium的baidu搜索工具开发
- 13-4 百度搜索工具翻页功能支持
- 13-5 （高能）使用selenium+chromedriver控制已经打开的Chrome浏览器
- 13-6 （划重点）Chrome浏览器多标签页控制技术
- 13-7 大模型结果瘦身之html移除无用标签
- 13-8 移除display none的标签+移除所有注释
- 13-9 移出无用属性使html瘦身5倍
- 13-10 结合浏览器mcp工具重新优化编程智能体，准确高效解决搜索问题

### 第14章 AI编程智能体开发之实现Agent运行沙盒（13 节 | 87 分钟）
lima-vm 虚拟机、NAT 网络、docker nginx、docker-compose、uploads 目录与前端发布、shell 执行封装、文件与文件夹 MCP 工具。
- 14-1 本章内容概览+lima-vm虚拟机工具安装
- 14-2 lima虚拟机NAT网络配置（1）
- 14-3 lima虚拟机NAT网络配置（2）
- 14-4 lima虚拟机docker nginx环境搭建+docker镜像源配置
- 14-5 docker-compose安装+nginx配置优化（1）
- 14-6 docker-compose安装+nginx配置优化（2）
- 14-7 （重点）docker nginx uploads目录配置+前端发布原理讲解
- 14-8 封装limavm虚拟机的shell执行命令方法（1）
- 14-9 封装limavm虚拟机的shell执行命令方法（2）
- 14-10 limavm创建文件夹和查看文件夹mcp工具开发
- 14-11 limavm创建文件工具开发+智能体自动编码部署
- 14-12 上传文件夹MCP工具开发-克隆本地文件目录结构
- 14-13 上传文件夹MCP工具开发-实现文件上传

### 第15章 AI编程智能体开发之数据库工具开发（9 节 | 72 分钟）
MySQL on Docker、MCP MySQL 工具、通用查询、库表列举、表结构、查询 / 插入 / 更新 / 删除。
- 15-1 虚拟机Docker环境下搭建MySQL环境
- 15-2 MCP MySQL工具创建+通用查询方法封装
- 15-3 MCP MySQL列举数据库和数据表工具开发
- 15-4 MySQL MCP工具与Agent进行连接实现AI控制数据库
- 15-5 返回结果封装+查询表结构工具开发
- 15-6 数据库查询工具开发
- 15-7 MySQL插入数据工具开发
- 15-8 MySQL更新数据工具开发
- 15-9 MySQL 删除数据工具开发

### 第16章 AI编程智能体开发之LangGraph多智能体架构（6 节 | 54 分钟）
- 16-1 MySQL创建数据库工具开发
- 16-2 MySQL建表工具开发+智能体应用
- 16-3 MySQL执行SQL工具开发+数据库Agent的综合运用
- 16-4 LangGraph基本概念+核心优势+图数据结构介绍
- 16-5 LangGraph核心概念和运行机制讲解
- 16-6 LangGraph入门案例代码演示

### 第17章 AI编程智能体开发之实现代码辅助开发能力（7 节 | 53 分钟）
工作流构建与导出图片、关键词节点、搜索 + 回复节点串联、MessagesState 扩展、多智能体架构、Supervisor。
- 17-1 LangGraph实战案例之LangGraph工作流构建+导出图片
- 17-2 LangGraph工作流运行+提取关键词节点开发
- 17-3 LangGraph百度搜索+回复用户节点开发+工作流整体串联
- 17-4 MessagesState类继承和能力扩展
- 17-5 LangGraph多智能体架构介绍
- 17-6 LangGraph构建Supervisor架构
- 17-7 Supervisor多智能体信息打印优化

### 第18章 智能体实际项目中落地：小慕书城前端页面自动化开发（8 节 | 53 分钟）
- 18-1 通过LangGraph Supervisor架构搭建编程智能体
- 18-2 编程智能体运行+简单编程任务执行
- 18-3 基于vue3-element-admin项目模板创建本地前端项目
- 18-4 使用终端工具解决前端运行报错
- 18-5 使用Agent完成菜单的修改和删除
- 18-6 小慕书城-图书管理菜单和列表页开发
- 18-7 小慕书城-使用Agent开发封面、链接、翻页等功能
- 18-8 小慕书城-使用Agent修复重置功能bug+增加新筛选项+排序功能支持

### 第19章 智能体实际项目中落地：小慕书城后端API与数据库自动化开发（7 节 | 56 分钟）
- 19-1 使用自研Agent完成限定或自主规划的数据库任务
- 19-2 通过Agent实现数据库测试数据造数
- 19-3 使用Code Agent实现后端项目初始化
- 19-4 通过智能体实现后端数据库连接代码编写
- 19-5 让智能体编写数据库连接测试接口并提供curl语句
- 19-6 智能体快速完成接口CRUD代码及BUG修复
- 19-7 扩展查询接口支持筛选、排序和翻页功能

### 第20章 课程总结与技术整合展望（6 节 | 31 分钟）
- 20-1 大模型应用能力回顾
- 20-2 智能体的工具能力回顾
- 20-3 智能体的MCP协议+工具能力回顾
- 20-4 智能体的多轮对话+记忆能力回顾
- 20-5 智能体的自研MCP工具回顾
- 20-6 智能体技术整合与未来商业应用展望

### 第21章 LangChain基础用法讲解（2026更新）（10 节 | 76 分钟）
- 21-1 更新内容简介
- 21-2 LangChain+TypeScript项目初始化
- 21-3 LangChain最新版本调用方法讲解
- 21-4 LangChain流式大模型调用开发讲解
- 21-5 LangChain CoreComponents核心组件介绍
- 21-6 Messages组件三种用法讲解
- 21-7 Tools开发方法讲解
- 21-8 ToolMessage解析+手动完成工具的FuntionCalling调用
- 21-9 createAgent创建智能体+调用智能体方法讲解
- 21-10 Agents智能体流式调用+深入响应体解析

### 第22章 LangChain进阶之记忆能力讲解（2026更新）（7 节 | 85 分钟）
- 22-1 本章重点知识讲解+agent StreamMode介绍
- 22-2 LangChain messages 流式输出模式开发
- 22-3 LangChain messages 流式模式调优+关闭推理模式
- 22-4 LangGraph内存记忆能力MemorySaver讲解
- 22-5 文件记忆持久化类FileSaver原理和代码框架搭建
- 22-6 记忆持久化的核心方法save方法实现
- 22-7 记忆持久化的核心方法load方法实现

### 第23章 LangChain+MCP能力进阶：MCP+自定义Tools集成（2026更新）（4 节 | 30 分钟）
- 23-1 MCP协议的三种传输方式——stdio、sse和streamable-http
- 23-2 基于mcp sdk实现stdio服务端
- 23-3 实现stdio客户端+工具的加载和读取
- 23-4 streamable-http协议server+client实现

### 第24章 LangChain+Skills能力进阶（2026更新）（7 节 | 52 分钟）
- 24-1 Skills基本概念+安装流程讲解
- 24-2 Skills类的定义和实现Skills加载
- 24-3 拓展agent的command用法+封装Command类
- 24-4 通过Command实现Skills和用户提示词的融合
- 24-5 web-design-guidelines技能的运行测试
- 24-6 ui-ux-pro-max Skills安装
- 24-7 使用ui-ux-pro-max开发精美的网站

### 第25章 LangGraph 多Agent协作能力进阶（2026更新）（7 节 | 60 分钟）
- 25-1 本章内容介绍+LangGraph基本概念讲解
- 25-2 定义LangGraph模型、工具和State
- 25-3 LangGraph的Node、Graph定义和实现
- 25-4 深入剖析LangGraph图的执行过程
- 25-5 LangGraph Supervisor架构原理讲解
- 25-6 通过langgraph-supervisor构建Supervisor图
- 25-7 supervisor图执行过程分析和拆解

### 第26章 human-in-loop+A2A协议实现多Agent协作（2026更新）（8 节 | 62 分钟）
- 26-1 LangGraph Human-In-Loop机制原理讲解+Supervisor图实现
- 26-2 运行Human-In-Loop Agent观察执行结果
- 26-3 处理LangGraph中断后__interrupt__的返回结果
- 26-4 Node readline实现人机效果+LangGraph恢复执行方法
- 26-5 A2A协议的基本概念讲解
- 26-6 a2a-js实现A2A Server服务端搭建
- 26-7 A2A Server核心逻辑AgentExecutor类+execute方法实现
- 26-8 A2A Client客户端连接调通

### 第27章 LangChain+DeepAgents实现深度智能体（2026更新）（9 节 | 63 分钟）
- 27-1 deepagents基础用法讲解
- 27-3 deepagents调用自定义工具方法解析
- 27-6 进阶：deepagent MemorySaver内存记忆能力集成
- 27-7 进阶：deepagents人格AGENT.md文件注入记忆
- 27-8 进阶：deepagents使用FilesystemBackend实现调度真实文件系统
- 27-9 高阶：deepagents middleware实现安全围栏+工具调用耗时统计
