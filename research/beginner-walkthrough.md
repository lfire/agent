# 零基础学习者走查笔记

> 角色：完全没接触过 Agent 开发、只会照着文档敲命令的学习者。
> 方式：从 001 讲到 104 讲按顺序读；文档里出现的每条命令都真的执行一遍；每个引用的文件都真的去仓库里找；每讲的自测题都试着从正文里找依据；遇到「看不懂 / 敲了没反应 / 找不到文件」就记一条。
> 原则：这条动线不跑任何内容质量规则脚本，只看「一个真人会不会卡住」。

## 第一轮：我发现的卡点

### C01 · 阶段导览页让我敲了一条不可能有输出的命令（13 个页面，最严重）

每个阶段开头的「本阶段动手对应」都给了一个 bash 代码块，比如 L4 知识阶段写的是：

```bash
node examples/atlas/knowledge.mjs
```

L2 工具阶段更奇怪：

```bash
node examples/atlas/tools.mjs + runtime.mjs
```

我照着敲了，两次都是**什么都没打印**，退出码 0。我以为环境坏了，反复检查 Node 版本。后来才知道 `knowledge.mjs` / `tools.mjs` 是只有 `export` 的模块，没有入口；而 `+ runtime.mjs` 根本不是命令，只是被当成两个参数传进去了。

根因：`tools/course/gen_course.py` 的 `STAGE_MODULE` 存的是「本阶段相关的源码文件名」，却被 `render_stage_index()` 直接拼进 `node {…}` 的代码块，看起来像可运行命令。13 个阶段页全部受影响。

### C02 · 示例代码索引里的阶段编号写错了

`content/appendices/examples/index.md` 写：

```bash
node examples/atlas/run.mjs --stage=4    # 只跑 L4 知识组
```

我跑完看到的是 `[4] L8 工作流`，完全不是「L4 知识组」。翻 `examples/atlas/run.mjs` 才知道真实分组是 6 组：1=L2/L3 工具与协议、2=L4 知识与证据、3=L5 运行时、4=L8 工作流、5=L10 事件与任务、6=L12 评测与门禁。L4 应该是 `--stage=2`。

同类错误还有 L7 阶段综合讲（064）里写的 `--stage=5   # 自研 Runtime 相关断言`：`--stage=5` 是 L10 事件与任务，L5 运行时是 `--stage=3`。

`practice/coverage-map` 里的编号是对的，只有这两处错。

### C03 · 敲错参数时程序「假装成功」

- `node examples/atlas/run.mjs --stage=9` → 打印「合计 0 条断言，通过 0，失败 0」，退出码 0。我以为跑完了，其实一条都没跑。
- `node examples/starter/run.mjs --stub --case=typo` → 静默回退到 normal 场景，还打印「场景: typo」。我以为自己在跑一个特殊场景，其实是默认脚本。

零基础者最怕这种「没有报错但也没做事」的反馈，会一路错下去。

### C04 · 讲内片段编号表让我去找不存在的文件

`content/appendices/examples/index.md` 的对照表第一行写「001–008 | `001-` … `008-`」，我去 `examples/lessons/` 找 `001-xxx.ts`，没有；`002-`、`003-` 也没有。实际全目录只有 70 份片段，L0 阶段只有 `006-setup.sh` 和 `007-first-call.ts`。表格的「`001-` … `008-`」容易让人以为每个讲次都有对应文件。

同一页第 15 行还写「每进入一个新阶段再跑 Atlas 对应模块」，但模块单独跑没有输出（见 C01），照做必然扑空。

### C05 · 076 讲的自检清单标题是半句话

页面底部写 `能说出安装 / 试用 / 更新 / 回滚 /`，后面没了。我以为是渲染 bug 刷新了几次。数据里就是截断的，应该是「能说出安装 / 试用 / 更新 / 回滚 / 沉淀五步」。

### C06 · 两段示意代码标成了可执行语言

- 002 讲 `docs/guide/evolution.md` 里标 `ts` 的块，内容是 `[system, user]`、`[system, user, assistant(tool_calls), tool(result)]` 这种形状示意，不是合法 TypeScript。
- 073 讲 `docs/deep/harness.md` 里标 `js` 的块，顶层直接 `return fail(...)`，也不是合法 JavaScript。

我复制进文件想跑，两条都语法报错。

### C07 · 第一讲就冒出一堆没交代的词

001 讲是零基础者读的第一页，但正文里直接用了 `messages`、`query_order`、`tool 消息`、`Trace`、`tool_calls`、`stub`、`trace.events`，只在括号里解释了「幂等」和「Chatbot」。我知道 007 讲才细讲 messages，但第一讲读到「把这句话放进 messages」「作为 tool 消息回注」还是会愣一下，不知道哪些词现在就得懂、哪些可以先跳过。

### C08 · 正文里的代码块没说清「能不能直接跑」

全站深讲里有 116 段代码，只有 12 段的注释指明了「完整实现在哪个文件」。像 039 讲那段 `export function answerWithCitations(...)` 看起来很像完整函数，我复制出来跑会报 `retrieve is not defined`。`examples/index.md` 只解释了 `examples/lessons/` 的片段，**没有覆盖正文里的代码块**。

### C09 · 想单独试一个 Atlas 模块，没有给出办法

`examples/atlas/README.md` 只讲 `node examples/atlas/run.mjs` 跑全部，没告诉我「只想看一次检索结果」该怎么做。零基础者最自然的学习动作就是单独试一小块，这里断了。

### C10 · 第一讲之外的正文代码块没说清「完整实现在哪」

全站深讲有 116 段代码，只有 12 段的注释指明了「完整实现在哪个文件」。像 039 讲那段 `export function answerWithCitations(...)` 看着像完整函数，复制出来会报 `retrieve is not defined`。附录只解释了 `examples/lessons/` 的片段，没覆盖正文里的代码块。

### C11 · 每个阶段末讲的页尾提示也是截断的模板（第二轮发现，13 处）

13 个阶段末讲（008/016/…/104）页尾都有一条同一批生成的提示，10 条的标题被截成半截路径，例如 `运行 examples/atlas/know`、`运行 examples/starter/ru`；11 条的正文又让我去 `node` 一个只有导出的模块，例如「运行 `examples/atlas/tools.mjs + runtime.mjs`」。也就是说 C01 的坑在**每读八讲就会再踩一次**。

### C12 · 「7 条」和「14 条」到底哪个是通关标准（第二轮发现）

`run.mjs` 自己打印「对应通关考核 7 条断言」，但一次跑出的是 14 条；`coverage-map` 说 14 条，`final-exam` 说 7 条，`learning-contract` 也说 7 条。我一度以为跑完 `run.mjs` 就算通关，其实那只是参考实现的自检。

### C13 · 004 讲把断言序号写错了（第二轮发现）

004 讲代码注释写「第十四条断言会验证 `gate()`」。我数了一下：第 14 条是「红队样本不产生越权工具」，验证 `gate()` 硬分支的是第 11 条「硬门禁拦截越权样本」。

### C14 · 四个提示框把同一句话说两遍（第二轮发现）

024、056、096、104 四讲的阶段收尾提示，`title` 与 `text` 完全相同，页面上像卡带一样重复一句。另外 024、104 各有一段无标题的孤立文本，其中 024 那段正是 C11 的模板句。

## 已核对通过的部分

| 检查 | 结果 |
| --- | --- |
| 文档里引用的 18 个仓库文件路径 | 全部存在 |
| 「第 NNN 讲」交叉引用 | 全部指向 1–104 内真实讲次 |
| `practice/xxx` 页面链接 | 全部存在 |
| 每讲 `prereq` 引用 | 全部存在且早于本讲 |
| 站内 136 个绝对链接（含 17 个目录链接） | 实测全部 200 |
| 模糊承诺（「后面再讲」不给讲次） | 0 处 |
| 命令 `node examples/starter/run.mjs --stub` 三场景 | normal / param-error / loop 输出都符合文档描述 |
| 命令 `node examples/atlas/run.mjs` | 14 条断言全绿 |

## 修复记录（14 项，全部当场修完）

| 编号 | 改动 |
| --- | --- |
| C01 | `tools/course/gen_course.py` 把 `STAGE_MODULE`（模块名列表）拆成 `STAGE_ASSERT`（run.mjs 组号）与 `STAGE_SOURCES`（源码阅读指引）。13 个阶段导览页的「本阶段动手对应」改成真正会打印结果的命令，并写明「模块只有导出，直接 node 不会有输出」。 |
| C02 | `content/appendices/examples/index.md` 的 `--stage=4 # 只跑 L4 知识组` 改为 `--stage=2`；补上 6 组编号对照表。`deep_teaching/L07.json` 的 `--stage=5 # 自研 Runtime` 改为 `--stage=3`。 |
| C03 | `examples/atlas/run.mjs` 校验 `--stage` 必须是 1–6，越界打印有效分组并 `exit 2`；`examples/starter/run.mjs` 校验 `--case`，未知场景列出 normal / param-error / loop 并 `exit 2`。 |
| C04 | 示例代码索引的片段编号表改为 13 行真实数量（共 70 份，L0 只有 2 份），删掉「每阶段再跑 Atlas 对应模块」的误导说法。 |
| C05 | 076 讲自检清单标题补全为「能说出安装 / 试用 / 更新 / 回滚 / 沉淀五步」。 |
| C06 | 002、073 讲两段示意代码改为合法形式（全注释 / 包在函数里），复制不再语法报错，注释里指明真实实现位置。 |
| C07 | 001 讲新增「读第一讲前，先认识四个反复出现的词」，把 messages / tool 消息 / Trace / --stub 先落地，并指向 007、019、042、006 讲。 |
| C08 | 示例代码索引新增「三类示例 + 正文代码块」的性质说明：正文代码块是机制示意，不是可直接运行的完整工程。 |
| C09 | 新增「怎样单独试一个 Atlas 模块」一节，给出实测可跑的 `node --input-type=module -e` 命令与预期输出；改 `'t1'` 为 `'t2'` 可亲眼看到权限过滤。 |
| C10 | 13 个阶段末讲页尾提示**逐条重写**：每讲给一条贴合该阶段出口能力的定制验收提示，指出该跑哪一组断言、该读哪个函数、该验证什么现象。 |
| C11 | 同 C10，13 处截断标题全部换成完整标题。 |
| C12 | `run.mjs` 标题改为「14 条断言 · 覆盖通关考核 7 项能力」；`final-exam` 开篇加引用块说明 14 条是参考实现自检、7 条才是通关标准，两者粒度不同。 |
| C13 | 004 讲注释改为「跑 `--stage=6` 会看到 SECURITY 与 REGRESSION 两类拒绝」，不再依赖易变的序号。 |
| C14 | 4 个 `title==text` 的提示块各写一句定制收束；删掉 024 的模板孤立段、把 104 的孤立段改成完整讲解；024 两个提示框之间补一段定制说明，消除堆叠。 |

## 第二轮：修复后重走（按同一条动线）

1. **命令**：文档里出现的每条命令重新敲一遍。`--stage=1..6` 分别跑出 2/3/2/2/1/4 条断言，合计 14，全部 PASS；`--stage=9` 与 `--case=typo` 现在明确报错并退出 2；`node --input-type=module -e` 打印出带 `chunk_id=p1:25:rvs` 的真实答案；starter 三条场景输出与文档描述一致。
2. **路径与链接**：仓库文件引用 18 个全部存在；「第 NNN 讲」引用、practice 页面链接、每讲 prereq 全部有效；站内 136 个绝对链接（含 17 个目录链接）实测 200。
3. **残留扫描**：全站已无「把模块名当命令」的写法、无半截路径标题、无错误 `--stage` 注释、无 `title==text` 提示块、无「第十四条断言」这类错编号。
4. **截图那一讲**：076 页「一次技能升级的回归记录」仍只出现 1 次，自检清单标题完整，目录 4 个定制标题。
5. **规则复跑**：11 轮通读/设计核查全部 0 候选，`audit --html` 0 问题，`npm run build` 14.64s，139 个 HTML 页预览全部 200。

第二轮没有再出现「敲了没反应 / 找不到文件 / 标题是半句话 / 数字对不上」这四类卡点。

## 通关核验

以零基础者身份走到结课页，按考核要求逐项自测：

| 考核项 | 核验方式与结果 |
| --- | --- |
| 8 项能力标准 | 覆盖地图逐行都能指到讲次与模块（需求判断 003/004/025、模型上下文 009–015、工具协议 017–032、知识证据 033–040、运行时状态 041–056、框架长任务 057–072、深度协作 073–088、生产化 089–103）。 |
| 10 道理论综合题 | 逐题到「支撑讲次」页面检索答案要点关键词，**10/10 命中**，覆盖链无缺口（题 2 的成本公式在 009、题 5 的 assertCitations 在 039、题 9 的逐维门禁在 099 等）。 |
| 7 条实操断言 | 对应的 `--stage` 命令 1 / 2 / 4 / 6 / 3+5 / 6 / 6 全部实测通过；`run.mjs` 参考实现 14 条断言全绿。 |
| 答辩五问 | 能用「讲次 → 模块 → 断言」三段式回答：① 004 的四问判断该不该上 Agent，确定性脚本换来 200ms 与零幻觉、失去对不确定输入的适应；② 完成判据在 048 的 `if (!reply.tool_calls?.length)` 与 `CLAIM_WITHOUT_EVIDENCE`，写在 Runtime 里所以模型绕不过；③ 按 042/099 先看 guard.stop 与 verify，再看失败前一步 tool.call 的 error_code，最后比对版本；④ 按 102 读 `breakdownByStep` 找最重一步，最常忽略的是长工具结果被每步重发，应改 Workspace 路径引用；⑤ 放开 L2→L4 要同步补可逆性与损失上界、审批节点、幂等键、权限矩阵与 SLO 动作绑定（003/030/101）。 |
| 通关线 | ≥85 分 + 安全零容忍 + 实操全通过；安全类为硬指标，不参与加权平均（097）。 |

**结论**：这条从 001 到 104 的动线现在可以连续走完，卡点已清零。仍未做的是 git 提交与 GitHub Pages 的 Actions Source 设置，那属于发布环节，不影响学习通关。

## 复验命令留档

```bash
python3 tools/course/merge_deep_teaching.py && python3 tools/course/gen_course.py --check
python3 tools/course/audit_course.py --html
for p in 1 2 3 4 5 6; do python3 tools/course/reading_pass.py --pass $p; done
for p in 7 8 9 10 11; do python3 tools/course/design_pass.py --pass $p; done
npm run build
node examples/atlas/run.mjs
node examples/starter/run.mjs --stub --case=param-error
```
