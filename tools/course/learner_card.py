#!/usr/bin/env python3
"""按讲次顺序输出「零基础学习者卡片」，用于逐讲四问自评。

每张卡只保留学习者判断「目标是否达成」所需的证据：
  目标 / 引言 / 每个结构块的标题与首句 / 主动回忆题 / 可运行命令 / 阶段出口能力。
用法：
  python3 tools/course/learner_card.py --from 1 --to 8
  python3 tools/course/learner_card.py --stage L0
  python3 tools/course/learner_card.py --from 1 --to 104 --gaps   # 只看目标-证据对齐线索
"""
from __future__ import annotations

import argparse
import glob
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"


def short(s: str, n: int = 108) -> str:
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return s[:n] + ("…" if len(s) > n else "")


def first_line(s: dict) -> str:
    if s.get("kind") in ("prose", "chapter"):
        return short((s.get("lead") or "") + " " + " ".join(s.get("paras", [])), 120)
    if s.get("kind") == "code":
        return f"lang={s.get('lang','ts')} | {short(s.get('code',''),80)}"
    if s.get("kind") == "table":
        return "列: " + " / ".join(str(x) for x in s.get("headers", []))
    if s.get("kind") in ("quiz", "predict"):
        return f"题: {short(s.get('q',''),90)} | 正确项索引 {s.get('answer')} | 解析 {short(s.get('explain',''),70)}"
    if s.get("kind") == "checklist":
        return "自检: " + "；".join(str(x) for x in s.get("items", []))[:140]
    if s.get("kind") == "exercise":
        return "练习: " + short(s.get("task", ""), 100)
    if s.get("kind") == "callout":
        return short(s.get("text", ""), 100)
    if s.get("kind") == "knowledge":
        return "要点: " + "；".join(str(x) for x in s.get("points", []))[:120]
    if s.get("kind") in ("steps", "timeline", "agentloop", "toolcall", "sequence"):
        return "步骤: " + " → ".join(str(x.get("title", x.get("name", ""))) for x in s.get("steps", []))[:120]
    if s.get("kind") == "compare":
        return "对照: " + " / ".join(str(p.get("title", "")) for p in s.get("panels", []))[:110]
    return ""


def runs_of(lesson: dict) -> list[str]:
    out: set[str] = set()
    blob = json.dumps(lesson, ensure_ascii=False)
    for cmd in re.findall(r"node\s+examples/[A-Za-z0-9_./-]+\.mjs(?:\s+--[A-Za-z0-9=-]+)?", blob):
        out.add(cmd.strip())
    for cmd in re.findall(r"node\s+--input-type=module[^\"\\`]{0,80}", blob):
        out.add(cmd.strip())
    return sorted(out)[:5]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="lo", type=int, default=1)
    ap.add_argument("--to", dest="hi", type=int, default=8)
    ap.add_argument("--stage", type=str, default="")
    ap.add_argument("--gaps", action="store_true", help="只输出目标-证据对齐线索")
    args = ap.parse_args()

    lessons: list[dict] = []
    for f in sorted(glob.glob(str(CONTENT / "lessons/L*.json"))):
        d = json.loads(Path(f).read_text())
        for l in d["lessons"]:
            l["_stage"] = d["stage"]
            lessons.append(l)
    lessons.sort(key=lambda x: x["no"])

    stages = {s["id"]: s for s in json.loads((CONTENT / "stages.json").read_text())}
    by_stage = {}
    for l in lessons:
        by_stage.setdefault(l["_stage"], []).append(l)

    selected = [l for l in lessons if (args.lo <= l["no"] <= args.hi) and (not args.stage or l["_stage"] == args.stage)]
    for l in selected:
        st = stages[l["_stage"]]
        secs = l.get("sections", [])
        kinds = [s.get("kind") for s in secs]
        quizzes = [s for s in secs if s.get("kind") in ("quiz", "predict", "fill", "exercise")]
        code = [s for s in secs if s.get("kind") in ("code", "linebyline", "codetabs", "chapter")]
        runs = runs_of(l)

        if args.gaps:
            flag = []
            if not quizzes:
                flag.append("无主动回忆题")
            if not runs:
                flag.append("无可执行命令")
            if not any(k in kinds for k in ("code", "linebyline", "codetabs", "steps", "table", "diagram")):
                flag.append("无动手/图示证据")
            print(f"{l['no']:03d} | goal={short(l['goal'],70)} | 块={len(secs)} 题={len(quizzes)} 代码/章节={len(code)} 命令={len(runs)} | {', '.join(flag) or 'OK'}")
            continue

        print(f"\n===== {l['no']:03d} · {l['title']} | {l['_stage']} | {'★'*int(l.get('level',1))} | {l.get('time','')} | 前置 {l.get('prereq','无')} =====")
        print(f"GOAL   : {l['goal']}")
        print(f"INTRO  : {short(l['intro'],150)}")
        print(f"阶段出口: {st['exit']}")
        print("SECTIONS:")
        for s in secs:
            t = s.get("title") or "(无标题)"
            line = first_line(s)
            print(f"  [{s.get('kind')}] {short(t,58)}" + (f" → {line}" if line else ""))
            c = (s.get("code") or {}) if s.get("kind") == "chapter" else {}
            if c.get("body"):
                print(f"      内嵌代码: {short(c['body'],90)}")
        print("RUN    : " + (" ; ".join(runs) if runs else "(本讲无命令，靠前序工程验证)"))
        tail = [s for s in secs if s.get("kind") in ("checklist", "knowledge")]
        if tail:
            s = tail[-1]
            print(f"收束   : {short(s.get('title',''),40)} | {short(s.get('summary') or ' '.join(s.get('items',[])),130)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
