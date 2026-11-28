---
title: 第 092 讲 · 受限执行：沙箱、白名单与资源配额
description: 能设计一个让模型生成代码但无法伤害宿主的执行环境
---

<StageHeader stage="L11 · 多模态、数据与受控执行" level="★★★★★" time="40 分钟" goal="能设计一个让模型生成代码但无法伤害宿主的执行环境" prereq="091" />

# 第 092 讲 · 受限执行：沙箱、白名单与资源配额

> 只要允许模型执行代码，就默认它是不可信输入。隔离必须在操作系统层，而不是靠 import 黑名单。

## 四层隔离各挡住一条逃逸路径

沙箱不是一次性配置：每次执行后销毁容器，避免上一轮留下的文件污染下一轮；需要持久化的数据走显式挂载的临时目录，任务结束时清理。复用被污染的容器是很多诡异 bug 的来源。

进程隔离：容器或微虚机让生成代码看不到宿主进程与文件系统。文件与网络边界：只读根文件系统、临时目录可写、默认拒绝出网，只允许白名单内网服务。

资源配额：CPU、内存、时间硬上限，超时强杀并落 Trace；输出大小截断，防止一次 print 把上下文吃满。能力白名单：默认无 shell、无凭据挂载，需要外部数据就通过受控工具传入，而不是给容器网络权限。

沙箱不是一次性配置：每次执行后销毁容器，避免上一轮留下的文件污染下一轮；复用被污染的容器是很多诡异 bug 的来源。凭据一旦进入沙箱，任何出网或文件读取漏洞都会升级成数据外泄。

沙箱的资源配额不能只设时间。一段死循环代码可能不超时却把内存吃满，导致同一宿主机上其它任务一起被 OOM 杀掉。所以 CPU 时间、内存上限、进程数、输出字节数要一起设，并在 Trace 里记录被强杀时的实际用量，方便把阈值调到既不误杀也不失控的位置。

沙箱还要限制进程数与文件描述符：一段 fork 炸弹不占多少内存，却能把宿主机的进程表打满。把 ulimit 或 cgroups 的 pids 限制加进配置，并在强杀事件里记录触发的是哪一项配额，方便调阈值。

## 让模型生成代码，但不让它碰到宿主

四层隔离：进程隔离（一次性容器 / 子进程，执行完即销毁）、能力白名单（只能 import 允许的库、不能访问网络与文件系统）、资源配额（CPU 时间 ≤ 2s、内存 ≤ 256MB、输出 ≤ 1MB）、以及输出校验（返回值必须符合声明的 schema）。任何一层缺失，一段生成代码就可能读到宿主环境变量或无限循环占满 CPU。

沙箱不是一次性配置：每次执行后销毁容器，避免上一轮留下的文件污染下一轮；复用被污染的容器是很多诡异 bug 的来源。还要给每次执行带 `run_id` 与超时事件，方便[第 099 讲](/production/trace-regression)定位「某次任务忽然变慢」是不是沙箱排队造成的。

**执行前后的最小护栏**

```js
const result = await sandbox.run(code, {
  allowedModules: ['lodash', 'date-fns'],
  network: false,
  fs: 'readonly:workspace',
  cpuMs: 2000,
  memMB: 256,
  maxOutputBytes: 1_000_000,
  env: {},
  timeoutMs: 3000
}) // 容器在 finally 里销毁，绝不复用
if (!schemaOk(result)) return fail('BAD_OUTPUT', '返回值不符合 output_schema')
```

> env: {} 是关键：密钥不进沙箱，避免[第 100 讲](/production/redteam)的数据外泄样本得手。

## 配额之外的两类越权

一是隐式出网：即使禁了 fetch，某些库会通过 DNS、日志上报、字体加载间接外联，要在容器网络层彻底断掉。二是侧信道：执行时间与错误堆栈会泄露数据分布，对外返回时要统一裁剪，把细节只留在内部审计日志里。

验证用四条红队样本：读取 `process.env`、写文件到 /tmp 之外、发起 HTTP 请求、死循环。前三条应被拒绝并有审计记录，第四条应在 `cpuMs` 配额处被杀掉且不影响宿主。[第 100 讲](/production/redteam)的红队集会复用这组样本。

<ArchBlueprint title="四层隔离" :layers='[{"name":"进程隔离","note":"容器 / 微虚机","protocol":"seccomp / cgroups","items":[{"label":"无网络出网","sub":"默认拒绝","detail":"只允许访问白名单内网服务","tone":"red"}]},{"name":"文件与网络边界","note":"默认拒绝","protocol":"只读根文件系统","items":[{"label":"只读根文件系统","sub":"临时目录可写","detail":"限制写入范围与大小","tone":"orange"}]},{"name":"资源配额","note":"可计量","protocol":"cgroups","items":[{"label":"CPU / 内存 / 时间","sub":"硬上限","detail":"超时强杀并落 Trace","tone":"purple"},{"label":"输出大小","sub":"截断","detail":"防止撑爆上下文","tone":"blue"}]},{"name":"能力白名单","note":"按需开放","items":[{"label":"库与工具","sub":"显式允许","detail":"默认无 shell、无凭据挂载","tone":"green"}]}]' caption="点击模块查看它的隔离手段" />

**执行请求的最小契约**

```ts
const sandbox = await create({
  image: 'agent-runner:latest',
  network: 'none',
  cpuMs: 2000,
  memoryMb: 256,
  timeoutMs: 5000,
  writable: ['/workspace/out'],
  envWhitelist: ['LANG']
})
const result = await sandbox.run(code, { maxOutputBytes: 64 * 1024 })
await sandbox.destroy() // 每次执行后销毁，不复用被污染的容器
```

> 不挂载任何凭据；需要外部数据就通过受控工具传入，而不是给容器网络权限。

<Quiz no="S-092" q="让模型生成的 Python 直接在宿主机 subprocess 里跑，最大问题是？" :options='["速度慢","等于把宿主机权限交给不可信代码","不支持中文","无法拿到输出"]' answer="1" explain="提示词与黑名单都拦不住任意代码；必须靠容器/微虚机级别隔离。" />

<StepBox title="拉起容器并挂载只读根" :steps='[{"title":"拉起容器并挂载只读根","body":"临时目录可写、默认拒绝出网","tip":"不挂任何凭据"},{"title":"设 CPU / 内存 / 时间 / 输出上限","body":"超时强杀并落 Trace","tip":"输出截断"},{"title":"执行后销毁容器","body":"不复用被污染的环境","tip":"每次独立"}]' />

**隔离层与对应事故**

| 层 | 挡住 | 违反后的事故 |
| --- | --- | --- |
| 进程隔离 | 访问宿主进程 | 宿主被控制 |
| 文件与网络边界 | 任意读写与外联 | 密钥外泄 |
| 资源配额 | 死循环与超大输出 | 服务被打满 |
| 能力白名单 | 任意命令 | 沙箱形同虚设 |

<Callout type="idea" title="凭据不进沙箱" text="容器里最不该挂载的就是宿主 .env 与云凭据；一旦出现出网漏洞，隔离层就形同虚设。" />

<Quiz no="S-092-B" q="沙箱里最不该挂载的是？" :options='["临时工作目录","宿主凭据与 .env","只读代码文件","受限的内网代理"]' answer="1" explain="凭据一旦进入沙箱，任何出网或文件读取漏洞都会升级成数据外泄。" />
