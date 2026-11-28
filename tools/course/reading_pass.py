#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
逐讲通读迭代工具：每一轮都从 001 到 104 逐字遍历全部结构块，按不同视角检查。

用法：python3 tools/course/reading_pass.py --pass 1..5
  1 教学正确性   2 零基础可读性   3 题目与交互质量
  4 一致性与连贯 5 通关对齐与交付

脚本内部会读取每一讲的标题、引言、每段讲解、每行代码、每个表格单元、
每道题的题干/选项/解析，并输出覆盖确认与候选问题（附原文片段）。
每轮报告写入 research/reading-pass-N.md。
"""
from __future__ import annotations

import argparse
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
CONTENT = ROOT / "content"
REPORT_DIR = ROOT / "research"

LETTERS = "ABCDE"


def load():
    stages = {s["id"]: s["slug"] for s in json.loads((CONTENT / "stages.json").read_text(encoding="utf-8"))}
    out = []
    for f in sorted((CONTENT / "lessons").glob("L*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        for l in d["lessons"]:
            l["stage"] = d["stage"]
            l["_slug"] = stages[d["stage"]]
            out.append(l)
    return out


def texts(sec):
    """把一个结构块里的所有人类可读文本摊平。"""
    parts = []
    k = sec.get("kind")
    for key in ("title", "text", "q", "explain", "task", "solution", "note", "hint", "caption", "labels", "output", "summary", "summaryMessage"):
        v = sec.get(key)
        if isinstance(v, str):
            parts.append(v)
    for key in ("paras", "points", "pitfalls", "items", "options", "answers", "hints", "actors"):
        v = sec.get(key)
        if isinstance(v, list):
            parts += [str(x) for x in v]
        elif isinstance(v, str):
            parts.append(v)
    if isinstance(sec.get("code"), str):
        parts.append(sec["code"])
    if isinstance(sec.get("rows"), list):
        for r in sec["rows"]:
            parts += [str(x) for x in r]
    if isinstance(sec.get("tabs"), list):
        for t in sec["tabs"]:
            parts += [str(t.get("label", "")), str(t.get("code", "")), str(t.get("note", ""))]
    if isinstance(sec.get("panels"), list):
        for t in sec["panels"]:
            parts += [str(t.get("label", "")), str(t.get("code", "")), str(t.get("note", ""))]
    if isinstance(sec.get("steps"), list):
        for t in sec["steps"]:
            parts += [str(t.get("title", "")), str(t.get("desc", "")), str(t.get("label", "")), str(t.get("detail", "")), str(t.get("body", "")), str(t.get("tip", ""))]
    if isinstance(sec.get("layers"), list):
        for layer in sec["layers"]:
            parts += [str(layer.get("name", "")), str(layer.get("note", ""))]
            for it in layer.get("items", []):
                parts += [str(it.get("label", "")), str(it.get("sub", "")), str(it.get("detail", ""))]
    return [p for p in parts if p]


def check(lessons, which):
    issues = defaultdict(list)

    def add(no, cat, msg, snippet=""):
        issues[cat].append((no, msg, snippet[:160]))

    all_blobs = {}
    for l in lessons:
        no = l["no"]
        blob = "\n".join([l["title"], l.get("intro", ""), l.get("goal", "")] +
                         ["\n".join(texts(s)) for s in l["sections"]])
        all_blobs[no] = blob

    for l in lessons:
        no = l["no"]
        secs = l["sections"]
        blob = all_blobs[no]

        # ---------- 轮 1：教学正确性 ----------
        if which == 1:
            for i, s in enumerate(secs, 1):
                tag = f"#{i}:{s.get('kind')}"
                if s.get("kind") in ("quiz", "predict"):
                    ans = int(s.get("answer", 0))
                    opts = s.get("options", [])
                    letter = LETTERS[ans] if ans < len(LETTERS) else "?"
                    ex = s.get("explain", "")
                    # 解析里若点名某选项字母，必须与 answer 一致
                    m = re.search(r"(?:^|[\s（(])([A-D])\s*(?:里|项|是|中)", ex)
                    if m and m.group(1) != letter:
                        add(no, "答案与解析冲突", f"{tag} answer={letter}，解析却点名 {m.group(1)}", ex)
                    if len(opts) != 4:
                        add(no, "选项数量", f"{tag} 选项 {len(opts)} 个", str(opts))
                if s.get("kind") in ("code", "linebyline", "codetabs", "compare"):
                    code = str(s.get("code", ""))
                    if re.search(r"\bTODO\b|待实现|省略实现|省略号", code):
                        add(no, "代码半成品", f"{tag} 含未完成标记", code)
                    if "notifications/initialized" in code and "Host" in code:
                        add(no, "协议方向", f"{tag} initialized 与 Host 同时出现，需人工确认", code)
                # 数值自洽：同一讲里同时出现 X 个/ X 层与列表数
                # 比较「文案说 N 层」与蓝图实际层数（不是模块数）
                m = re.search(r"([三四五六七八九十])层", blob)
                if m and s.get("kind") == "blueprint":
                    want = {"三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8}[m.group(1)]
                    got = len(s.get("layers", []))
                    if want != got:
                        add(no, "图文层数不符", f"{tag} 文案说 {want} 层，蓝图只有 {got} 层")

        # ---------- 轮 2：零基础可读性 ----------
        if which == 2:
            first = secs[0].get("kind") if secs else ""
            if first not in ("prose", "callout", "diagram", "table", "blueprint", "agentloop", "topology", "redteam", "budget"):
                add(no, "入口生硬", f"首块是 {first}，零基础者没有铺垫")
            for i, s in enumerate(secs, 1):
                for para in s.get("paras", []):
                    # 无标点长句
                    for sent in re.split(r"[。！？；，、：]", para):
                        if len(sent) > 110 and not any(c in sent for c in "{}[]"):
                            add(no, "长句", f"#{i} 单句 {len(sent)} 字无句读", sent)
            # 缩写首现：允许「专门一个解释块」，按整讲范围判断是否有白话解释
            for abbr in ("HITL", "SLO", "RRF", "AST", "VAD", "DDD", "SSE", "KV cache", "AG-UI", "A2A"):
                first_no = next((n for n in sorted(all_blobs) if abbr in all_blobs[n]), None)
                if first_no != no:
                    continue
                b = all_blobs[no]
                explained = (
                    f"缩写速记：{abbr}" in b
                    or re.search(re.escape(abbr) + r"\s*(?:=|＝|即|指|是|（|\()", b)
                )
                if not explained:
                    add(no, "缩写首现", f"{abbr} 首次出现，全讲未见白话解释", b[:120])
            if l.get("level", 1) == 1 and no > 24:
                add(no, "难度", f"L{no//8} 之后仍标 ★", l["title"])

        # ---------- 轮 3：题目与交互质量 ----------
        if which == 3:
            for i, s in enumerate(secs, 1):
                tag = f"#{i}:{s.get('kind')}"
                if s.get("kind") in ("quiz", "predict"):
                    opts = s.get("options", [])
                    ans = int(s.get("answer", 0))
                    if len(opts) >= 2:
                        lens = [len(str(o)) for o in opts]
                        right = lens[ans]
                        others = [x for j, x in enumerate(lens) if j != ans]
                        if right > max(others) * 1.8 + 6:
                            add(no, "弱干扰项", f"{tag} 正确项明显更长，容易被猜出", str(opts))
                        if any(str(o).strip() == "" for o in opts):
                            add(no, "空选项", tag, str(opts))
                    ex = s.get("explain", "")
                    q = s.get("q", "")
                    if ex and q and ex[:24] == q[:24]:
                        add(no, "解析复述题干", tag, ex)
                    if len(ex) < 20:
                        add(no, "解析过短", tag, ex)
                if s.get("kind") == "fill":
                    for a in (s.get("answers") if isinstance(s.get("answers"), list) else str(s.get("answers", "")).split("|")):
                        if len(str(a)) > 18:
                            add(no, "填空过长", f"{tag} 答案「{a}」不适合填空")
                if s.get("kind") == "exercise":
                    if not s.get("solution"):
                        add(no, "练习无参考解", tag)
                    if not s.get("hints"):
                        add(no, "练习无提示", tag)
                if s.get("kind") == "checklist":
                    items = s.get("items") if isinstance(s.get("items"), list) else str(s.get("items", "")).split("|")
                    if len(items) < 3:
                        add(no, "清单过短", tag, str(items))

        # ---------- 轮 4：一致性与连贯 ----------
        if which == 4:
            # 引用讲次编号有效性
            for m in re.finditer(r"第\s*(\d{3})\s*讲", blob):
                target = int(m.group(1))
                if target not in all_blobs:
                    add(no, "引用不存在的讲", f"正文提到第 {target:03d} 讲", blob[max(0, m.start()-40):m.end()+40])
            # 跨讲重复段落
            for i, s in enumerate(secs, 1):
                for para in s.get("paras", []):
                    key = para[:40]
                    if len(key) < 20:
                        continue
                    hits = [n for n, b in all_blobs.items() if n != no and key in b]
                    if hits:
                        add(no, "跨讲重复", f"与 {hits[:3]} 讲段落重复", para)
            # 路径/命令真实性
            # 只查真实文件路径；排除 tools/list、tools/call 这类 MCP 方法名
            for m in re.finditer(r"(?:examples|docs|tools/course)/[\w./-]+\.(?:ts|mjs|py|md|json|yaml|yml)", blob):
                rel = m.group(0).rstrip(".，。、）)")
                if rel.endswith(("/", ".")):
                    continue
                if not (ROOT / rel).exists() and not any((ROOT / rel).parent.glob(Path(rel).name + "*")):
                    add(no, "路径不存在", f"正文引用 {rel}", blob[max(0, m.start()-30):m.end()+30])

        # ---------- 轮 6：收束与实证密度 ----------
        if which == 6:
            kinds = [s.get("kind") for s in secs]
            if len(set(kinds)) < 3:
                add(no, "结构单一", f"只有 {len(set(kinds))} 种结构块", ",".join(kinds))
            tail = kinds[-1] if kinds else ""
            if tail not in ("knowledge", "checklist", "exercise", "quiz", "predict", "fill", "callout", "prose"):
                add(no, "收束悬空", f"最后一节是 {tail}，学生读完没有落点", tail)
            evidence = (
                re.search(r"\d", blob)
                or any(s.get("kind") in ("code", "linebyline", "codetabs", "compare", "table", "sequence", "agentloop", "steps") for s in secs)
            )
            if not evidence:
                add(no, "缺实证", "整讲没有任何具体数字、表格、代码或命令", blob[:100])
            active = sum(1 for k in kinds if k in ("quiz", "predict", "fill", "exercise", "checklist", "output"))
            visual = sum(1 for k in kinds if k in ("diagram", "blueprint", "sequence", "table", "compare", "timeline", "topology", "toolcall", "scorecard", "redteam", "budget", "agentloop", "steps"))
            if active < 1 or visual < 1:
                add(no, "学习闭环缺口", f"主动回忆 {active} 个 / 可视化 {visual} 个")

        # ---------- 轮 5：通关对齐与交付 ----------
        if which == 5:
            exam = (DOCS / "practice/final-exam.md")
            if not exam.exists():
                add(0, "交付缺失", "结课通关考核页不存在")
            else:
                exam_text = exam.read_text(encoding="utf-8")
                for key in ("8 项能力标准", "理论综合题", "实操", "答辩", "通关线"):
                    if key not in exam_text:
                        add(0, "考核页缺项", f"通关考核缺少「{key}」")
            for s in secs:
                if s.get("kind") == "callout" and "通关" in str(s.get("title", "")):
                    if "/practice/final-exam" not in str(s.get("text", "")):
                        add(no, "通关链接", "提到通关但没有指向考核页", s.get("text", ""))
            if l.get("prereq") and l["prereq"] != "无" and no == 1:
                add(no, "前置", "第 001 讲不应有前置", str(l.get("prereq")))
            # 每讲必须有可点击的下一步（侧栏由生成器保证，这里检查末讲的收束）
            if no == 104 and not any(s.get("kind") == "knowledge" for s in secs):
                add(no, "收束", "结课讲缺少全课速记")

    return issues, all_blobs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pass", dest="which", type=int, required=True)
    a = ap.parse_args()
    if not 1 <= a.which <= 6:
        raise SystemExit("--pass 取值 1..6")
    lessons = load()
    issues, blobs = check(lessons, a.which)
    total_chars = sum(len(b) for b in blobs.values())
    names = {1: "教学正确性", 2: "零基础可读性", 3: "题目与交互质量", 4: "一致性与连贯", 5: "通关对齐与交付", 6: "收束与实证密度"}
    total = sum(len(v) for v in issues.values())

    lines = [f"# 第 {a.which} 轮通读报告 · {names[a.which]}", "",
             f"- 遍历：001–{lessons[-1]['no']:03d} 共 {len(lessons)} 讲，{sum(len(l['sections']) for l in lessons)} 个结构块，{total_chars} 字符",
             f"- 候选问题：{total} 项", ""]
    for cat in sorted(issues):
        lines += [f"## {cat}（{len(issues[cat])}）", ""]
        for no, msg, snip in issues[cat][:60]:
            lines.append(f"- **{no:03d}** {msg}" + (f" ｜ `{snip}`" if snip else ""))
        lines.append("")
    out = REPORT_DIR / f"reading-pass-{a.which}.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"[PASS {a.which}] {names[a.which]} | 已逐字遍历 {len(lessons)} 讲 / {total_chars} 字符 | 候选 {total} 项")
    for cat in sorted(issues):
        print(f"  {cat}: {len(issues[cat])}")
        for no, msg, snip in issues[cat][:6]:
            print(f"    {no:03d} {msg}" + (f" | {snip[:70]}" if snip else ""))
    print(f"  报告: {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
