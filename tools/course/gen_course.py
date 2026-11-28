#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《Agent 从零到资深》站点内容生成器。

单一数据源：content/lessons/L*.json（每讲自定义 sections）、content/stages.json、
content/scenarios.json、content/appendices/**/*.md。

产出：
  docs/<stage>/<slug>.md          每讲正文（结构由该讲的 sections 决定，不套模板）
  docs/<stage>/index.md           阶段导览
  docs/guide/curriculum.md        104 讲总目录
  docs/<appendix>/*.md            附录页（原样复制）
  examples/lessons/*              含代码块的讲次各一份可运行示例
  docs/.vitepress/course/generated.ts  导航 / 侧栏 / 进度 / 阶段 / 场景（单一数据源）

后期精修只改 content/ 下的数据或附录原文，再跑一次本脚本即可。
用法：python3 tools/course/gen_course.py [--check]
"""
from __future__ import annotations

import html
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
DOCS = ROOT / "docs"
GENERATED = DOCS / ".vitepress" / "course" / "generated.ts"
EXAMPLES = ROOT / "examples" / "lessons"
ADDENDA = CONTENT / "lesson_addenda.json"
STAGE_EVIDENCE = json.loads((CONTENT / "stage_evidence.json").read_text(encoding="utf-8"))

# ---- 行内代码标注 ----------------------------------------------------------
# 正文里出现的技术标识符（文件名 / 字段 / 函数 / 错误码 / 协议方法）必须包反引号，
# VitePress 才会生成 <code> 并应用行内代码样式。此前 104 讲正文只有约 88 处，
# 而附录页有 496 处，说明是数据层规范缺失，不是 CSS 问题。
#
# 为什么用受控词表而不是泛正则：候选里会切出 angGraph / iniAgent 这类残片，
# 也会把 JSON / HTTP / ReAct 这类概念词当成代码；且只有 Callout / Quiz /
# AnswerReview 用 RichText 解析反引号，其它组件是直接插值，乱标会显示成字面符号。
INLINE_TERMS = json.loads((CONTENT / "inline_code_terms.json").read_text(encoding="utf-8"))["terms"]
INLINE_RE = re.compile(
    r"(?<![\w`.])(?:" + "|".join(re.escape(t) for t in INLINE_TERMS) + r")(?![\w`.])"
)

# ---- 讲次交叉引用 → 目标讲义链接 ------------------------------------------
# 这是确定性映射：讲次号在 content/lessons 里有唯一对应页面，不存在语义猜测。
def _lesson_links() -> dict[int, str]:
    # 模块加载期执行，此时 load() 尚未定义，直接读文件
    stage_slug = {
        s["id"]: s["slug"]
        for s in json.loads((CONTENT / "stages.json").read_text(encoding="utf-8"))
    }
    out: dict[int, str] = {}
    for f in sorted((CONTENT / "lessons").glob("L*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        for l in d["lessons"]:
            out[int(l["no"])] = f"/{stage_slug[d['stage']]}/{l['slug']}"
    return out

LESSON_LINK = _lesson_links()
LESSON_REF = re.compile(r"第\s*(\d{1,3})\s*讲")


def linkify_lessons(text: str) -> str:
    """把正文里的「第 N 讲」换成指向该讲页面的链接；已有链接与行内代码不动。"""
    if not isinstance(text, str) or not text:
        return text
    saved: list[str] = []

    def protect(m):
        saved.append(m.group(0))
        return f"\x01{len(saved) - 1}\x01"

    s = re.sub(r"\[[^\]]+\]\([^)]+\)|`[^`]+`", protect, text)

    def repl(m):
        path = LESSON_LINK.get(int(m.group(1)))
        return f"[{m.group(0)}]({path})" if path else m.group(0)

    s = LESSON_REF.sub(repl, s)
    for i, v in enumerate(saved):
        s = s.replace(f"\x01{i}\x01", v)
    return s


def decorate(text: str) -> str:
    """先做行内代码标注，再补讲次链接（顺序不能反，否则链接路径会被误标）。"""
    return linkify_lessons(mark_inline_code(text))


def mark_inline_code(text: str) -> str:
    """把受控词表里的技术标识符包上行内代码标记；幂等，不破坏已有反引号。"""
    if not isinstance(text, str) or not text:
        return text
    saved: list[str] = []

    def protect(m):
        saved.append(m.group(0))
        return f"\x00{len(saved) - 1}\x00"

    s = re.sub(r"`[^`]+`", protect, text)
    s = INLINE_RE.sub(lambda m: "`" + m.group(0) + "`", s)
    for i, v in enumerate(saved):
        s = s.replace(f"\x00{i}\x00", v)
    return s


def mark_section_texts(s: dict) -> None:
    """只装饰会经过 Markdown 编译或 RichText 解析的字段。

    代码块 body、SVG 标签、直接插值的结构化数据一律不动，避免出现字面
    `[第 N 讲](...)` 或破坏代码内容。讲次链接是确定性映射，见 linkify_lessons。
    """
    k = s.get("kind")
    if k in ("prose", "chapter"):
        s["paras"] = [decorate(p) for p in s.get("paras", [])]
        for f in ("lead", "title"):
            if s.get(f):
                s[f] = decorate(s[f])
    if k == "code":
        for f in ("lead", "note", "title"):
            if s.get(f):
                s[f] = decorate(s[f])
    if k == "chapter" and isinstance(s.get("code"), dict):
        c = s["code"]
        for f in ("title", "note"):
            if c.get(f):
                c[f] = decorate(c[f])
    if k == "table":
        if s.get("title"):
            s["title"] = decorate(s["title"])
        s["headers"] = [decorate(str(h)) for h in s.get("headers", [])]
        s["rows"] = [[decorate(str(c)) for c in r] for r in s.get("rows", [])]
    if k == "callout":  # Callout.vue → RichText
        for f in ("title", "text"):
            if s.get(f):
                s[f] = decorate(s[f])
    if k in ("quiz", "predict"):  # Quiz.vue / AnswerReview.vue → RichText
        for f in ("q", "explain"):
            if s.get(f):
                s[f] = decorate(s[f])
    if k == "exercise":  # Exercise.vue → explain / hints 均走 RichText
        if s.get("explain"):
            s["explain"] = decorate(s["explain"])
        hints = s.get("hints")
        if isinstance(hints, list):
            s["hints"] = [decorate(str(h)) for h in hints]
        elif isinstance(hints, str):
            s["hints"] = "|".join(decorate(x) for x in hints.split("|"))
    if k == "sequence" and s.get("caption"):  # FigureLightbox.vue → RichText
        s["caption"] = decorate(s["caption"])
    if k == "steps":  # StepBox.vue → 仅 tip 接 RichText，body/title 仍是纯文本
        for step in s.get("steps", []):
            if isinstance(step, dict) and step.get("tip"):
                step["tip"] = decorate(step["tip"])


# ---- 代码块格式化 ----------------------------------------------------------
def format_code(lang: str, body: str) -> str:
    """只做安全的 JSON 缩进重排；其余语言原样输出。

    不要在这里做通用折行：按逗号机械切断会拆开函数参数列表、
    把对象属性与结束括号拆散，反而破坏代码可读性。长代码块一律在
    content/ 数据源里按语法手工排版，再由本函数原样呈现。
    """
    body = body.strip()
    if lang.lower() in ("json", "jsonc"):
        try:
            return json.dumps(json.loads(body), ensure_ascii=False, indent=2)
        except (ValueError, TypeError):
            pass  # 含注释或 JSON-RPC 报文示例，保持原样
    return body

EXT = {
    "ts": ".ts", "typescript": ".ts", "js": ".js", "javascript": ".js",
    "python": ".py", "py": ".py", "json": ".json", "bash": ".sh", "sh": ".sh",
    "sql": ".sql", "yaml": ".yaml", "yml": ".yaml", "text": ".txt", "": ".txt",
}


def load(path: Path):
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def attr(value) -> str:
    """普通组件属性：双引号包裹，HTML 实体转义，换行转成 \\n 字面量。"""
    s = str(value if value is not None else "").replace("\n", "\\n")
    return html.escape(s, quote=True)


def js(value) -> str:
    """数组/对象属性：单引号包裹的 JSON；消除会提前结束属性的裸单引号。"""
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("'", "\\u0027")


def joined(value, sep: str = "|") -> str:
    """数据里既允许写数组，也允许写已经拼好的字符串。"""
    if isinstance(value, str):
        return value
    return sep.join(str(x) for x in (value or []))


def stars(level: int) -> str:
    return "★" * max(1, min(5, int(level or 1)))


def block(tag: str, props: dict, self_close: bool = True) -> str:
    parts = [tag]
    for k, v in props.items():
        if v is None or v == "" or v == []:
            continue
        if k.startswith("@"):
            # JSON / 数组属性用单引号包裹，避免与 JSON 内部的双引号冲突
            parts.append(f":{k[1:]}='{js(v)}'")
        elif isinstance(v, (int, float, bool)):
            parts.append(f":{k}=\"{js(v)}\"")
        else:
            parts.append(f"{k}=\"{attr(v)}\"")
    return "<" + " ".join(parts) + (" />" if self_close else ">")


def render_section(s: dict, lesson: dict) -> str:
    k = s.get("kind", "prose")
    title = s.get("title", "")
    out: list[str] = []

    if k == "prose":
        out.append(f"## {title}" if title else "")
        out.append("\n\n".join(s.get("paras", [])))

    elif k == "chapter":
        # 分层教学章节：独立的定制小标题 + 连贯讲授，可内嵌一段可运行代码。
        # 与 prose 分开是为了让审计工具能识别「深讲章节」并逐讲校验。
        out.append(f"## {title}" if title else "")
        if s.get("lead"):
            out.append(s["lead"])
        out.append("\n\n".join(s.get("paras", [])))
        demo = s.get("code") or {}
        if demo.get("body"):
            if demo.get("title"):
                out.append(f"**{demo['title']}**")
            out.append(f"```{demo.get('lang', 'ts')}\n{format_code(demo.get('lang', 'ts'), demo['body'])}\n```")
            if demo.get("note"):
                out.append(f"> {demo['note']}")

    elif k == "callout":
        out.append(block("Callout", {
            "type": s.get("type", "tip"), "title": title, "text": s.get("text", ""),
        }))

    elif k == "code":
        if title:
            out.append(f"**{title}**")
        if s.get("lead"):
            out.append(s["lead"])
        lang = s.get("lang", "ts")
        out.append(f"```{lang}\n{format_code(lang, s.get('code',''))}\n```")
        if s.get("note"):
            out.append(f"> {s['note']}")

    elif k == "linebyline":
        out.append(block("LineByLine", {
            "title": title, "code": s.get("code", ""), "notes": joined(s.get("notes", [])),
        }))

    elif k == "codetabs":
        out.append(block("CodeTabs", {"title": title, "@tabs": s.get("tabs", [])}))

    elif k == "compare":
        out.append(block("Compare", {
            "title": title, "@panels": s.get("panels", []), "note": s.get("note", ""),
        }))

    elif k == "steps":
        out.append(block("StepBox", {"title": title, "@steps": s.get("steps", [])}))

    elif k == "timeline":
        out.append(block("FlowTimeline", {
            "title": title, "@steps": s.get("steps", []), "direction": s.get("direction", "horizontal"),
        }))

    elif k == "diagram":
        out.append(block("ConceptDiagram", {
            "type": s.get("type", "flow3"), "title": title,
            "labels": joined(s.get("labels", [])), "caption": s.get("caption", ""),
        }))

    elif k == "blueprint":
        out.append(block("ArchBlueprint", {
            "title": title, "@layers": s.get("layers", []), "caption": s.get("caption", ""),
        }))

    elif k == "sequence":
        out.append(block("SequenceDiagram", {
            "title": title, "actors": joined(s.get("actors", [])),
            "@steps": s.get("steps", []), "caption": s.get("caption", ""),
        }))

    elif k == "agentloop":
        out.append(block("AgentLoop", {
            "title": title, "@steps": s.get("steps", []), "budget": s.get("budget", 8),
        }))

    elif k == "budget":
        out.append(block("ContextBudget", {"title": title or "上下文预算实验台", "limit": s.get("limit", 8192)}))

    elif k == "topology":
        out.append(block("AgentTopology", {}))

    elif k == "toolcall":
        out.append(block("ToolCallTimeline", {"title": title, "@steps": s.get("steps", [])}))

    elif k == "scorecard":
        out.append(block("EvalScorecard", {
            "title": title, "@items": s.get("items", []), "threshold": s.get("threshold", 75),
        }))

    elif k == "redteam":
        out.append(block("RedTeamLab", {}))

    elif k == "quiz":
        out.append(block("Quiz", {
            "no": s.get("no", f"S-{lesson['no']:03d}"), "q": s.get("q", ""),
            "@options": s.get("options", []), "answer": str(s.get("answer", 0)),
            "explain": s.get("explain", ""),
        }))

    elif k == "predict":
        out.append(block("Predict", {
            "no": s.get("no", ""), "q": s.get("q", ""), "@options": s.get("options", []),
            "answer": str(s.get("answer", 0)), "output": s.get("output", ""),
            "explain": s.get("explain", ""),
        }))

    elif k == "fill":
        out.append(block("FillBlank", {
            "tpl": s.get("tpl", ""), "answers": joined(s.get("answers", [])),
            "hint": s.get("hint", ""), "explain": s.get("explain", ""),
            "no": s.get("no", ""),
        }))

    elif k == "exercise":
        out.append(block("Exercise", {
            "title": title, "task": s.get("task", ""), "hints": joined(s.get("hints", [])),
            "solution": s.get("solution", ""), "explain": s.get("explain", ""),
        }))

    elif k == "checklist":
        out.append(block("CheckList", {
            "id": s.get("id", f"check-{lesson['no']:03d}"), "title": title,
            "items": joined(s.get("items", [])),
        }))

    elif k == "table":
        # 表格各行必须连续，不能用空行分隔，否则 Markdown 不会渲染成表格
        lines = []
        if title:
            lines.append(f"**{title}**")
            lines.append("")
        heads = s.get("headers", [])
        rows = s.get("rows", [])
        lines.append("| " + " | ".join(str(h) for h in heads) + " |")
        lines.append("| " + " | ".join("---" for _ in heads) + " |")
        for r in rows:
            lines.append("| " + " | ".join(str(c).replace("|", "\\|") for c in r) + " |")
        return "\n".join(lines)

    elif k == "output":
        out.append(block("OutputBox", {
            "title": title, "output": s.get("output", ""), "note": s.get("note", ""),
            "guess": "true" if s.get("guess") else "",
        }))

    elif k == "knowledge":
        out.append(block("KnowledgeCard", {
            "title": title, "points": joined(s.get("points", [])),
            "pitfalls": joined(s.get("pitfalls", [])), "summary": s.get("summary", ""),
        }))

    else:
        raise ValueError(f"未知的 section kind: {k}（第 {lesson['no']} 讲）")

    return "\n\n".join(p for p in out if p)


def render_lesson(lesson: dict, stage: dict) -> str:
    no = lesson["no"]
    header = block("StageHeader", {
        "stage": f"{stage['id']} · {stage['name'].split(' · ')[-1]}",
        "level": stars(lesson.get("level", 1)),
        "time": lesson.get("time", "25 分钟"),
        "goal": lesson.get("goal", ""),
        "prereq": lesson.get("prereq", "无"),
    })
    parts = [
        "---",
        f"title: 第 {no:03d} 讲 · {lesson['title']}",
        f"description: {lesson.get('goal','')}",
        "---",
        "",
        header,
        "",
        f"# 第 {no:03d} 讲 · {lesson['title']}",
        "",
        f"> {decorate(lesson.get('intro',''))}",
        "",
    ]
    # 同讲内多道主动回忆题自动生成不重复的题号
    quiz_count = 0
    for s in lesson.get("sections", []):
        mark_section_texts(s)
        if s.get("kind") in ("quiz", "predict"):
            quiz_count += 1
            if not s.get("no"):
                s["no"] = f"S-{no:03d}" if quiz_count == 1 else f"S-{no:03d}-{chr(64 + quiz_count)}"
        parts.append(render_section(s, lesson))
        parts.append("")
    if lesson.get("example_note"):
        parts.append(block("Callout", {
            "type": "note", "title": "可运行示例",
            "text": decorate(lesson["example_note"]),
        }))
        parts.append("")
    return "\n".join(parts).rstrip() + "\n"


# 本阶段对应的 run.mjs 断言组号（1–6，见 examples/atlas/run.mjs 的 stages 数组）
# None 表示该阶段没有独立断言组，用起步工程 + 全量自检。
STAGE_ASSERT = {
    "guide": None, "llm": None, "tools": 1, "mcp": 1, "rag": 2,
    "runtime": 3, "memory": 2, "frameworks": 3, "workflow": 4,
    "deep": 3, "multi": 5, "multimodal": 2, "production": 6,
}

# 本阶段建议阅读的源码。注意：这些 .mjs 只有导出、没有入口，
# 直接 `node 模块名` 不会打印任何东西，必须统一由 run.mjs 调用。
STAGE_SOURCES = {
    "guide": "`examples/starter/` 的 config / llm / tools / trace / stub / run 六个文件",
    "llm": "`examples/starter/llm.mjs`、`stub.mjs`",
    "tools": "`examples/atlas/tools.mjs`、`runtime.mjs`",
    "mcp": "`examples/mcp/` 的 server / client / run 三个文件，以及 `examples/atlas/tools.mjs`",
    "rag": "`examples/atlas/knowledge.mjs`",
    "runtime": "`examples/atlas/runtime.mjs`",
    "memory": "`examples/atlas/knowledge.mjs`、`runtime.mjs`",
    "frameworks": "`examples/atlas/workflow.mjs`",
    "workflow": "`examples/atlas/workflow.mjs`",
    "deep": "`examples/atlas/runtime.mjs`、`eval.mjs`",
    "multi": "`examples/atlas/events.mjs`",
    "multimodal": "`examples/atlas/knowledge.mjs`、`eval.mjs`",
    "production": "`examples/atlas/run.mjs`、`eval.mjs`",
}

ASSERT_GROUPS = "1=L2/L3 工具与协议、2=L4 知识与证据、3=L5 运行时、4=L8 工作流、5=L10 事件与任务、6=L12 评测与门禁"


def stage_run_block(slug: str) -> str:
    group = STAGE_ASSERT[slug]
    if group is None:
        cmd = ("node examples/starter/run.mjs --stub              # 零密钥跑通完整闭环\n"
               "node examples/starter/run.mjs --stub --case=param-error\n"
               "node examples/atlas/run.mjs                      # 一次跑完全部 14 条断言")
    else:
        cmd = (f"node examples/atlas/run.mjs --stage={group}            # 只跑本阶段对应的一组\n"
               "node examples/atlas/run.mjs                      # 一次跑完全部 14 条断言")
    if slug == "mcp":
        cmd = ("node examples/mcp/run.mjs                      # L3 的 stdio MCP 端点：9 条断言\n"
               "node examples/atlas/run.mjs --stage=1            # 工具白名单与身份注入\n"
               "node examples/atlas/run.mjs                      # 一次跑完全部 14 条断言")
    if slug == "mcp":
        source_note = ("`examples/mcp/` 是本阶段独立的可运行端点：server.mjs 只有协议消息写 stdout，"
                       "日志全部走 stderr；client.mjs 演示按 id 配对；run.mjs 的 9 条断言把 026/028/030/031 讲的结论"
                       "变成可观察现象。而 `examples/atlas/*.mjs` 仍只有导出，直接 `node 模块名` 不会打印任何东西。")
    else:
        source_note = ("这些模块**只有导出、没有入口**，直接 `node 模块名` 不会打印任何东西；"
                       "它们统一由 `run.mjs` 调用。想单独试某个函数，用[示例代码索引](/examples/)里的 "
                       "`node --input-type=module -e` 写法。")
    return (f"```bash\n{cmd}\n```\n\n"
            f"分组编号：{ASSERT_GROUPS}。\n\n"
            f"本阶段要读的源码：{STAGE_SOURCES[slug]}。" + source_note)


def stage_evidence_block(sid: str) -> str:
    """把阶段出口能力拆成「依据 + 可验证现象」，让学习者能判定自己是否达标。"""
    rows = STAGE_EVIDENCE.get(sid, [])
    if not rows:
        return ""
    lines = ["| 学完应具备 | 教程里的依据 | 怎么算达标 |", "| --- | --- | --- |"]
    for ability, evidence, criterion in rows:
        lines.append("| " + " | ".join([ability, evidence.replace("|", "\\|"),
                                       criterion.replace("|", "\\|")]) + " |")
    return ("学完这八讲，用下面三行自查：能指出依据、并且「怎么算达标」那一列真的做得到，"
            "才算通过本阶段；只看懂文字不算。\n\n" + "\n".join(lines))


def render_stage_index(stage: dict, lessons: list[dict], prev_slug: str = "guide") -> str:
    rows = "\n".join(
        f"| {l['no']:03d} | [{l['title']}](/{stage['slug']}/{l['slug']}) | {stars(l.get('level',1))} | {l.get('time','')} | {l.get('goal','')} |"
        for l in lessons
    )
    return f"""---
title: {stage['name']} · 阶段导览
description: {stage['desc']}
---

<StageHeader stage="{stage['id']} · 阶段导览" level="{stars(stage['level'])}" time="8 讲" goal="{stage['goal']}" prereq="{stage['prereq']}" />

# {stage['name']}

{stage['desc']}

## 开始前自检

- 进入本阶段前，先确认你能说清上一阶段的出口能力；说不清就回看[上一阶段](/{prev_slug}/)。
- 本阶段前置：{stage['prereq']}。零基础者请按[学习契约](/guide/learning-contract)顺序推进，不要跳阶段。
- 卡住时先查[常见问题](/practice/faq)与[术语表](/practice/glossary)，再回看对应讲次。

## 本阶段动手对应

{stage_run_block(stage['slug'])}

模块说明见[示例代码索引](/examples/)；正文里的代码块是机制示意，不是可直接运行的完整工程。

## 本阶段怎么算学完

{stage_evidence_block(stage['id'])}

## 这一阶段解决什么问题

- **为什么出现在这里**：{stage['goal']}
- **学完的出口能力**：{stage['exit']}
- **前置**：{stage['prereq']}
- **本阶段工程场景**：{stage['project']}

<ConceptDiagram type="flow4" title="{stage['name']} · 能力递进" labels="建立直觉|跑通最小实现|验证边界|工程落地" caption="同一条学习闭环，八讲各自的章节结构由主题决定" />

## 八讲目录

| # | 讲名 | 难度 | 建议用时 | 出口目标 |
| --- | --- | --- | --- | --- |
{rows}

## 阶段自检

<Quiz no="STAGE-{stage['id']}" q="关于本阶段的定位，下面哪种说法最准确？" :options='["把概念背下来就够了", "前一阶段的产出是这一阶段的前置，每讲都要能跑通并验证边界", "只要看完示例代码即可", "阶段之间彼此独立"]' answer="1" explain="整站按「能力叠加」设计：每一层都建立在上一层可运行的产出之上，且必须能验证边界与失败表现。" />

<CheckList id="stage-{stage['id']}" title="{stage['name']} · 自检清单" items="跑通本阶段示例代码|能解释每讲的核心取舍|完成随堂检测与动手练习|能说出本阶段与下一阶段的衔接点" />

<PathMap />
"""


def render_curriculum(stages: list[dict], by_stage: dict[str, list[dict]]) -> str:
    parts = [
        "---",
        "title: 课程总目录 · 104 讲",
        "description: 13 个递进阶段、104 讲的完整目录，按阶段分组。",
        "---",
        "",
        "# 课程总目录",
        "",
        "13 个阶段 / 104 讲。顺序按认知负担设计：先能对，再能连；先会执行，再会编排；先能跑通，再能上线。",
        "",
        "<ProgressTracker />",
        "",
    ]
    for st in stages:
        parts.append(f"## {st['id']} · {st['name']}")
        parts.append("")
        parts.append(f"{st['desc']} · 出口：{st['exit']}")
        parts.append("")
        parts.append("| # | 讲名 | 难度 | 建议用时 | 页面 |")
        parts.append("| --- | --- | --- | --- | --- |")
        for l in by_stage.get(st["id"], []):
            parts.append(
                f"| {l['no']:03d} | {l['title']} | {stars(l.get('level',1))} | {l.get('time','')} | [进入](/{st['slug']}/{l['slug']}) |"
            )
        parts.append("")
    return "\n".join(parts)


def write_examples(all_lessons: list[dict]) -> int:
    EXAMPLES.mkdir(parents=True, exist_ok=True)
    count = 0
    for l in all_lessons:
        code_sections = [s for s in l.get("sections", []) if s.get("kind") in ("code", "linebyline")]
        if not code_sections:
            continue
        s = code_sections[0]
        lang = s.get("lang", "ts")
        ext = EXT.get(lang.lower(), ".txt")
        path = EXAMPLES / f"{l['no']:03d}-{l['slug']}{ext}"
        header = (
            f"// 第 {l['no']:03d} 讲 · {l['title']}\n"
            f"// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。\n"
            f"//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/\n"
            f"//   零密钥起步：node examples/starter/run.mjs --stub\n"
            f"// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。\n\n"
        )
        path.write_text(header + format_code(lang, s.get("code", "")) + "\n", encoding="utf-8")
        count += 1
    return count


def build_generated(stages, all_lessons, scenarios, by_stage) -> str:
    stage_meta = []
    stage_label, stage_color = {}, {}
    curriculum_lessons = []
    nav_stage_items = []
    sidebar = {}

    for idx, st in enumerate(stages):
        sid, slug = st["id"], st["slug"]
        stage_label[sid] = st["name"]
        stage_color[sid] = st["color"]
        stage_meta.append({
            "lv": st["lv"], "name": st["name"], "desc": st["desc"],
            "link": f"/{slug}/", "color": st["color"], "meta": st["meta"],
            "goal": st["goal"], "exit": st["exit"],
        })
        nav_stage_items.append({"text": st["name"], "link": f"/{slug}/"})
        curriculum_lessons.append({"path": f"/{slug}/", "title": f"阶段导览 · {st['name']}", "stage": sid})
        items = []
        if slug == "guide":
            items += [
                {"text": "阶段导览 · 导学", "link": "/guide/"},
                {"text": "开始之前 · 教程使用说明", "link": "/guide/before-you-start"},
                {"text": "课程总目录（104 讲）", "link": "/guide/curriculum"},
                {"text": "学习路线", "link": "/guide/roadmap"},
                {"text": "学习契约", "link": "/guide/learning-contract"},
            ]
        else:
            items.append({"text": f"阶段导览 · {st['name']}", "link": f"/{slug}/"})
        for l in by_stage.get(sid, []):
            path = f"/{slug}/{l['slug']}"
            items.append({"text": f"{l['no']:03d} {l['title']}", "link": path})
            curriculum_lessons.append({
                "path": path, "title": f"第 {l['no']:03d} 讲 · {l['title']}",
                "stage": sid, "level": l.get("level", 1), "time": l.get("time", ""),
                "goal": l.get("goal", ""),
            })
        sidebar[f"/{slug}/"] = [{"text": f"{st['id']} · {st['name']}", "collapsed": False, "items": items}]

    extra = {
        "/practice/": [("练习与速查", "/practice/"), ("语法与概念速查表", "/practice/cheatsheet"),
                       ("常见坑与反模式", "/practice/pitfalls"), ("常见问题", "/practice/faq"),
                       ("术语表", "/practice/glossary"), ("面试与能力自评", "/practice/interview"),
                       ("逐讲实操任务卡", "/practice/tasks"),
                       ("结课通关考核", "/practice/final-exam"),
                       ("故障排查手册", "/practice/debugging-playbook"),
                       ("能力覆盖地图", "/practice/coverage-map")],
        "/scenarios/": [("工程场景矩阵", "/scenarios/")],
        "/projects/": [("贯穿项目与项目库", "/projects/")],
        "/examples/": [("示例代码索引", "/examples/")],
        "/playground/": [("组件自检", "/playground/")],
        "/about/": [("关于本站", "/about/"), ("本地运行与 Pages 部署", "/about/deploy")],
    }
    for key, pairs in extra.items():
        sidebar[key] = [{"text": pairs[0][0], "collapsed": False,
                         "items": [{"text": t, "link": link} for t, link in pairs]}]

    nav = [
        {"text": "开始之前", "link": "/guide/before-you-start"},
        {"text": "课程总目录", "link": "/guide/curriculum"},
        {"text": "学习路线", "link": "/guide/roadmap"},
        {"text": "阶段课程", "items": nav_stage_items},
        {"text": "工程场景", "link": "/scenarios/"},
        {"text": "贯穿项目", "link": "/projects/"},
        {"text": "练习与速查", "link": "/practice/"},
        {"text": "示例代码", "link": "/examples/"},
        {"text": "组件自检", "link": "/playground/"},
        {"text": "关于", "link": "/about/"},
    ]

    path_by_no = {l["no"]: f"/{next(s['slug'] for s in stages if s['id'] == l['stage'])}/{l['slug']}"
                  for l in all_lessons}
    scenario_rows = []
    for sc in scenarios:
        link = path_by_no.get(sc.get("lesson"), "/guide/curriculum")
        scenario_rows.append({
            "cat": sc["cat"], "name": sc["name"], "desc": sc["desc"],
            "level": sc["level"], "prereq": sc["prereq"], "link": link,
        })
    cats = ["全部"] + list(dict.fromkeys(s["cat"] for s in scenarios))
    stats = {
        "stages": len(stages), "lessons": len(all_lessons),
        "scenarios": len(scenarios), "components": 29,
    }

    def dump(o) -> str:
        return json.dumps(o, ensure_ascii=False, indent=2)

    return "\n".join([
        "// 本文件由 tools/course/gen_course.py 自动生成，请勿直接编辑。",
        "// 修改课程结构 / 导航 / 场景请改 content/ 下的数据后重新运行生成脚本。",
        "",
        "export interface LessonMeta {",
        "  path: string; title: string; stage: string; level?: number; time?: string; goal?: string",
        "}",
        "",
        f"export const STAGES = {dump(stage_meta)}",
        "",
        f"export const LESSONS: LessonMeta[] = {dump(curriculum_lessons)}",
        "",
        f"export const SCENARIOS = {dump(scenario_rows)}",
        "",
        f"export const SCENARIO_CATS: string[] = {dump(cats)}",
        "",
        f"export const STAGE_LABEL: Record<string, string> = {dump(stage_label)}",
        "",
        f"export const STAGE_COLOR: Record<string, string> = {dump(stage_color)}",
        "",
        f"export const STAGE_IDS: string[] = {dump([s['id'] for s in stages])}",
        "",
        f"export const STATS = {dump(stats)}",
        "",
        f"export const NAV = {dump(nav)}",
        "",
        f"export const SIDEBAR = {dump(sidebar)}",
        "",
    ]) + "\n"


def copy_appendices() -> int:
    src_root = CONTENT / "appendices"
    if not src_root.exists():
        return 0
    count = 0
    for src in sorted(src_root.rglob("*.md")):
        rel = src.relative_to(src_root)
        dst = DOCS / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        # 附录是纯 Markdown：逐行补讲次链接，跳过 frontmatter、代码块与组件标签行
        # （组件属性是直接插值，插入 Markdown 链接会显示成字面方括号）。
        lines = src.read_text(encoding="utf-8").split("\n")
        out: list[str] = []
        in_fence = False
        in_front = False
        for line in lines:
            if line.strip() == "---" and not in_fence:
                in_front = not in_front
                out.append(line)
                continue
            if line.startswith("```"):
                in_fence = not in_fence
                out.append(line)
                continue
            if in_front or in_fence or line.lstrip().startswith("<"):
                out.append(line)
            else:
                out.append(linkify_lessons(line))
        dst.write_text("\n".join(out), encoding="utf-8")
        count += 1
    return count


def main() -> int:
    stages = load(CONTENT / "stages.json")
    scenarios = load(CONTENT / "scenarios.json")
    lesson_files = sorted((CONTENT / "lessons").glob("L*.json"))
    if len(lesson_files) != len(stages):
        print(f"[WARN] 阶段 {len(stages)} 个，内容文件 {len(lesson_files)} 个")

    by_stage: dict[str, list[dict]] = {}
    all_lessons: list[dict] = []
    for f in lesson_files:
        data = load(f)
        sid = data["stage"]
        lessons = data["lessons"]
        by_stage[sid] = lessons
        for l in lessons:
            l["stage"] = sid
        all_lessons.extend(lessons)

    # 合并每讲定制的收束块：内容单独写在 lesson_addenda.json，便于后期精修
    if ADDENDA.exists():
        # 同一讲可以有多条补丁（基础收束块 + 走查补充块），按顺序累加
        extra = {}
        for a in load(ADDENDA)["addenda"]:
            extra.setdefault(a["no"], []).extend(a["sections"])
        for l in all_lessons:
            if l["no"] in extra:
                l["sections"] = l["sections"] + extra[l["no"]]

    stage_by_id = {s["id"]: s for s in stages}
    written = 0
    for idx, st in enumerate(stages):
        sid, slug = st["id"], st["slug"]
        lessons = by_stage.get(sid, [])
        stage_dir = DOCS / slug
        stage_dir.mkdir(parents=True, exist_ok=True)
        prev_slug = stages[idx - 1]["slug"] if idx > 0 else "guide"
        (stage_dir / "index.md").write_text(render_stage_index(st, lessons, prev_slug), encoding="utf-8")
        written += 1
        for l in lessons:
            (stage_dir / f"{l['slug']}.md").write_text(render_lesson(l, st), encoding="utf-8")
            written += 1

    (DOCS / "guide").mkdir(parents=True, exist_ok=True)
    (DOCS / "guide" / "curriculum.md").write_text(render_curriculum(stages, by_stage), encoding="utf-8")
    written += 1
    written += copy_appendices()

    GENERATED.parent.mkdir(parents=True, exist_ok=True)
    GENERATED.write_text(build_generated(stages, all_lessons, scenarios, by_stage), encoding="utf-8")

    examples = write_examples(all_lessons)
    print(f"[OK] {len(stages)} 阶段 / {len(all_lessons)} 讲 / {written} 个页面 / {examples} 份示例 / {len(scenarios)} 个场景")
    print(f"[OK] 生成 {GENERATED.relative_to(ROOT)}")

    if "--check" in sys.argv:
        missing = [l["no"] for l in all_lessons if not l.get("sections")]
        empty = [l["no"] for l in all_lessons if len(l.get("sections", [])) < 4]
        print(f"[CHECK] 无 sections: {missing or '无'}；sections < 4: {empty or '无'}")
        return 1 if missing or empty else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
