#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
全教程体检：以零基础学习者的视角检查 content/ 的每一讲。

用法：python3 tools/course/audit_course.py [--html]
  --html 同时检查构建产物 docs/.vitepress/dist 下的页面渲染（需先 npm run build）

输出：终端摘要 + research/audit-report.md 完整报告
检查项：结构完整性、学习交互、图文、代码、前置引用、占位符、题目、
        组件属性、难度、重复内容、术语首次出现、内部链接、HTML 渲染异常。
"""
from __future__ import annotations

import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
DOCS = ROOT / "docs"
DIST = DOCS / ".vitepress" / "dist"
REPORT = ROOT / "research" / "audit-report.md"

ACTIVE = {"quiz", "predict", "fill", "exercise", "checklist", "output"}
VISUAL = {"diagram", "blueprint", "sequence", "table", "compare", "timeline",
          "steps", "codetabs", "linebyline", "agentloop", "topology",
          "toolcall", "scorecard", "redteam", "budget"}
CODE_KINDS = {"code", "linebyline", "codetabs", "compare"}
KINDS = {"prose", "chapter", "callout", "code", "linebyline", "codetabs", "compare", "steps",
         "timeline", "diagram", "blueprint", "sequence", "agentloop", "budget",
         "topology", "toolcall", "scorecard", "redteam", "quiz", "predict", "fill",
         "exercise", "checklist", "table", "output", "knowledge"}
DIAGRAM_NODES = {"flow3": 3, "flow4": 4, "layers3": 4, "hub4": 4, "compare2": 4, "placeholder": 3}

# 零基础术语：首次出现时应当给解释或指向术语表
TERMS = {
    "Chatbot": "聊天", "Token": "Token", "Prompt": "提示词", "RAG": "检索增强",
    "Embedding": "向量", "Rerank": "精排", "MCP": "协议", "Host": "Host",
    "Checkpointer": "检查点", "HITL": "人工", "A2A": "协议", "AG-UI": "事件流",
    "Workspace": "产物", "SKILL.md": "技能", "Sampling": "采样",
    "Transformer": "注意力", "KV cache": "缓存", "logits": "分数",
    "BPE": "分词", "Saga": "补偿", "Trace": "轨迹", "幂等": "重复",
    "stub": "固定脚本", "SSE": "流式", "JSON Schema": "契约",
    "LangGraph": "状态图", "Middleware": "中间件", "Agentic RAG": "按需检索",
    "Reducer": "合并", "DDD": "领域", "SLO": "指标",
}


def joined(v):
    return v if isinstance(v, str) else "|".join(str(x) for x in (v or []))


def text_of(l):
    parts = [l.get("title", ""), l.get("intro", ""), l.get("goal", ""), l.get("prereq", "")]
    for s in l["sections"]:
        parts.append(json.dumps(s, ensure_ascii=False))
    return "\n".join(parts)


def load_lessons():
    addenda = {}
    p = CONTENT / "lesson_addenda.json"
    if p.exists():
        # 与 gen_course.py 保持一致：同一讲允许多条补丁，按顺序累加
        for a in json.loads(p.read_text(encoding="utf-8"))["addenda"]:
            addenda.setdefault(a["no"], []).extend(a["sections"])
    out = []
    for f in sorted((CONTENT / "lessons").glob("L*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        for l in d["lessons"]:
            l["stage"] = d["stage"]
            l["sections"] = l["sections"] + addenda.get(l["no"], [])
            out.append(l)
    return out


def audit(lessons, stages, scenarios, check_html=False):
    issues = defaultdict(list)

    def bad(cat, no, msg):
        issues[cat].append(f"{no:03d} · {msg}")

    slugs = {s["id"]: s["slug"] for s in stages}
    existing = {l["no"] for l in lessons}
    path_by_no = {l["no"]: f"/{slugs[l['stage']]}/{l['slug']}" for l in lessons}

    # 1. 每讲结构与学习设计
    for l in lessons:
        no = l["no"]
        kinds = [s.get("kind") for s in l["sections"]]
        if len(l["sections"]) < 4:
            bad("结构", no, f"sections 仅 {len(l['sections'])} 个")
        for k in kinds:
            if k not in KINDS:
                bad("结构", no, f"未知 kind={k}")
        for field in ("title", "intro", "goal", "prereq", "time", "level"):
            if not l.get(field):
                bad("结构", no, f"缺字段 {field}")
        if not (set(kinds) & ACTIVE):
            bad("学习交互", no, "没有任何主动回忆/练习组件")
        if not (set(kinds) & VISUAL):
            bad("图文", no, "没有任何图示/表格/对照结构")
        # 概念/复盘/架构讲允许不配代码，但必须至少有一种图示或对照结构（图文并茂）
        if not (set(kinds) & CODE_KINDS) and not (set(kinds) & VISUAL):
            bad("示例代码", no, "纯文字讲：既无代码块也无图示/表格")

        # 学习体验：讲解、题目间距、提示框密度、速记卡收尾
        if not (set(kinds) & {"prose", "callout"}):
            bad("学习体验", no, "没有任何文字讲解，整讲全是组件")
        for i in range(len(kinds) - 1):
            if kinds[i] in ("quiz", "predict", "fill") and kinds[i + 1] in ("quiz", "predict", "fill"):
                bad("学习体验", no, f"#{i+1}/#{i+2} 两道主动回忆题连续")
        run = 0
        for k in kinds:
            run = run + 1 if k == "callout" else 0
            if run >= 3:
                bad("学习体验", no, "连续 3 个提示框堆叠")
                break
        if "knowledge" in kinds and kinds[-1] != "knowledge":
            bad("学习体验", no, "一页纸速记不在末尾")
        body_len = len(text_of(l))
        if body_len < 900:
            bad("内容厚度", no, f"正文数据仅 {body_len} 字符，内容偏薄")
        # 同讲题号重复 / 引言与正文整句重复
        nos = [x.get("no") for x in l["sections"] if x.get("kind") in ("quiz", "predict") and x.get("no")]
        if len(nos) != len(set(nos)):
            bad("重复", no, "同讲内题号重复")
        intro = l.get("intro", "")
        for x in l["sections"]:
            if x.get("kind") != "prose":
                continue
            for para in x.get("paras", []):
                dup = 0
                for n in range(min(len(intro), len(para)), 17, -1):
                    if any(intro[j:j+n] in para for j in range(0, len(intro)-n+1, 7)):
                        dup = n
                        break
                if dup >= 30:
                    bad("重复", no, f"引言与正文重复 {dup} 字")
                    break
        paras = [p for x in l["sections"] if x.get("kind") == "prose" for p in x.get("paras", [])]
        for a in range(len(paras)):
            for b in range(a + 1, len(paras)):
                x, y = paras[a], paras[b]
                dup = 0
                for n in range(min(len(x), len(y)), 24, -1):
                    if any(x[j:j+n] in y for j in range(0, len(x)-n+1, 7)):
                        dup = n
                        break
                if dup >= 45:
                    bad("重复", no, f"两段讲解重复 {dup} 字")
                    break

        # 前置引用：不能指向未来讲或不存在的讲
        nums = [int(x) for x in re.findall(r"\b(\d{3})\b", str(l.get("prereq", "")))]
        for n in nums:
            if n >= no:
                bad("前置", no, f"prereq 引用了未来/本讲 {n}")
            elif n not in existing:
                bad("前置", no, f"prereq 引用了不存在的讲 {n}")

        # 占位符 / 半成品
        blob = text_of(l)
        # 只查真正的半成品；JS 展开符 `...x`、示例密钥 sk-xxx、示例 ID chatcmpl-... 属正常写法
        for token in ("TODO", "TBD", "待补充", "待定", "占位符", "占位文本"):
            # TODO 只匹配独立占位符：TODOS_INCOMPLETE 这类全大写业务常量不算半成品
            hit = re.search(r"(?<![A-Z_])TODO(?![A-Z_])", blob) if token == "TODO" else token in blob
            if hit:
                bad("占位符", no, f"含 {token}")
        if re.search(r"SELECT\s+\.\.\.|=\s*\.\.\.\s*[;,\n]", blob):
            bad("占位符", no, "含未展开的 SQL / 赋值省略号")

        # 2. 组件属性合法性
        for i, s in enumerate(l["sections"], 1):
            k = s.get("kind")
            tag = f"#{i}:{k}"
            if k == "diagram":
                want = DIAGRAM_NODES.get(s.get("type"), 3)
                got = len(joined(s.get("labels")).split("|"))
                if got != want:
                    bad("图示数据", no, f"{tag} type={s.get('type')} 需 {want} 个 labels，实为 {got}")
                if s.get("type") not in DIAGRAM_NODES:
                    bad("图示数据", no, f"{tag} 未知 type={s.get('type')}")
            if k == "sequence":
                actors = [x.strip() for x in joined(s.get("actors")).split("|")]
                for st in s.get("steps", []):
                    if st.get("from") not in actors or st.get("to") not in actors:
                        bad("图示数据", no, f"{tag} actor 不在列表：{st.get('from')}→{st.get('to')}")
                        break
            if k == "fill":
                blanks = str(s.get("tpl", "")).count("___")
                answers = s.get("answers")
                n = len(answers) if isinstance(answers, list) else len(joined(answers).split("|"))
                if blanks != n:
                    bad("题目", no, f"{tag} 空 {blanks} 个 / 答案 {n} 个")
            if k in ("quiz", "predict"):
                opts = s.get("options", [])
                if int(s.get("answer", 0)) >= len(opts):
                    bad("题目", no, f"{tag} 答案越界")
                if not s.get("explain"):
                    bad("题目", no, f"{tag} 缺解析")
            if k == "table":
                h = len(s.get("headers", []))
                if any(len(r) != h for r in s.get("rows", [])):
                    bad("表格", no, f"{tag} 行列数不一致")
            if k in ("agentloop", "toolcall", "steps", "timeline", "codetabs", "compare", "scorecard", "blueprint", "checklist", "knowledge"):
                for key in ("steps", "tabs", "panels", "items", "layers", "points", "options", "actors"):
                    if key in s and isinstance(s[key], list) and not s[key]:
                        bad("组件属性", no, f"{tag} {key} 为空")
            if k == "agentloop":
                budget = int(s.get("budget", 8) or 8)
                if budget < 1 or len(s.get("steps", [])) < 2:
                    bad("组件属性", no, f"{tag} budget/steps 不合法")
            if k == "scorecard":
                for it in s.get("items", []):
                    if not 0 <= it.get("score", 0) <= 100:
                        bad("组件属性", no, f"{tag} score 越界")
            if k == "prose" and not s.get("paras"):
                bad("组件属性", no, f"{tag} 段落为空")

    # 3. 难度递进（同一阶段内不应出现明显回落）
    per_stage = defaultdict(list)
    for l in lessons:
        per_stage[l["stage"]].append((l["no"], int(l.get("level", 1))))
    for st, seq in per_stage.items():
        for (n1, lv1), (n2, lv2) in zip(seq, seq[1:]):
            if lv2 < lv1 - 1:
                bad("难度", n2, f"{st} 内难度从 {lv1}★ 回落到 {lv2}★")

    # 4. 重复内容（跨讲复用会让学生疲劳）
    seen_q, seen_para = {}, {}
    for l in lessons:
        for s in l["sections"]:
            if s.get("kind") in ("quiz", "predict"):
                q = s.get("q", "")
                if q in seen_q and seen_q[q] != l["no"]:
                    bad("重复", l["no"], f"与 {seen_q[q]:03d} 讲题干重复")
                seen_q[q] = l["no"]
            if s.get("kind") == "prose":
                for p in s.get("paras", []):
                    key = p[:60]
                    if key in seen_para and seen_para[key] != l["no"]:
                        bad("重复", l["no"], f"与 {seen_para[key]:03d} 讲段落重复")
                    seen_para[key] = l["no"]

    # 5. 术语首次出现
    first = {}
    all_text = [(l["no"], text_of(l)) for l in lessons]
    for term in TERMS:
        for no, txt in all_text:
            if term in txt:
                first[term] = (no, txt)
                break
    for term, (no, txt) in first.items():
        hint = TERMS[term]
        if hint not in txt and "/practice/glossary" not in txt:
            bad("术语首现", no, f"「{term}」首次出现在第 {no:03d} 讲，未见解释线索（{hint}）")

    # 6. 内部链接（Markdown + 附录）
    def page_exists(path):
        p = path.strip("/")
        return (DOCS / f"{p}.md").exists() or (DOCS / p / "index.md").exists() or (DOCS / "index.md").exists() and p == ""
    for md in list(DOCS.rglob("*.md")) + list((CONTENT / "appendices").rglob("*.md")):
        for m in re.finditer(r"\]\((/[^)#\s]+)", md.read_text(encoding="utf-8")):
            link = m.group(1).split("#")[0]
            if not page_exists(link):
                bad("死链", 0, f"{md.relative_to(ROOT)} → {link}")

    # 7. 场景链接
    for sc in scenarios:
        if sc.get("lesson") not in existing:
            bad("场景", 0, f"场景「{sc['name']}」指向不存在的讲 {sc.get('lesson')}")

    # 8. HTML 渲染异常
    if check_html and DIST.exists():
        htmls = list(DIST.rglob("*.html"))
        for h in htmls:
            t = h.read_text(encoding="utf-8")
            rel = str(h.relative_to(DIST))
            for tok in ("[object Object]", ">undefined<", ">NaN<", "<!--[--><undefined"):
                if tok in t:
                    bad("HTML", 0, f"{rel} 含 {tok}")
            if any(x in t for x in ("<Quiz", "<Callout", "<AgentLoop", "<ConceptDiagram", "<StageHeader")):
                bad("HTML", 0, f"{rel} 有未编译组件标签")
            if len(t) < 600:
                bad("HTML", 0, f"{rel} 页面内容过短（{len(t)} 字符）")
    return issues, first, len(lessons)


def main():
    check_html = "--html" in sys.argv
    lessons = load_lessons()
    stages = json.loads((CONTENT / "stages.json").read_text(encoding="utf-8"))
    scenarios = json.loads((CONTENT / "scenarios.json").read_text(encoding="utf-8"))
    issues, first, n = audit(lessons, stages, scenarios, check_html)

    lines = ["# 全教程体检报告", "",
             f"- 检查范围：{n} 讲 / {sum(len(l['sections']) for l in lessons)} 个结构块 / {len(stages)} 阶段 / {len(scenarios)} 场景",
             f"- 检查模式：{'内容 + HTML 渲染' if check_html else '内容'}", ""]
    total = sum(len(v) for v in issues.values())
    lines.append(f"## 结论：{total} 个待处理项" if total else "## 结论：全部通过")
    lines.append("")
    for cat in sorted(issues):
        lines += [f"### {cat}（{len(issues[cat])}）", ""]
        lines += [f"- {x}" for x in issues[cat][:200]]
        lines.append("")
    lines += ["## 术语首次出现位置", "", "| 术语 | 首现讲次 |", "| --- | --- |"]
    for term, (no, _) in sorted(first.items(), key=lambda kv: kv[1][0]):
        lines.append(f"| {term} | {no:03d} |")
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"[AUDIT] {n} 讲 / {sum(len(l['sections']) for l in lessons)} 结构块 / 问题 {total} 项")
    for cat in sorted(issues):
        print(f"  {cat}: {len(issues[cat])}")
        for x in issues[cat][:8]:
            print("    -", x)
    print(f"[AUDIT] 完整报告：{REPORT.relative_to(ROOT)}")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
