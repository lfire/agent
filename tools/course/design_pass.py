#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
学习设计通读：每轮从 001 到 104 逐字遍历，核查「零基础 → 高级工程师」的内容设计合理性。

用法：python3 tools/course/design_pass.py --pass 7..11
  7 前置依赖与认知负荷   8 动手闭环与可运行性   9 能力覆盖与通关对齐
 10 进阶台阶与项目串联  11 实用性与排错能力
"""
from __future__ import annotations

import argparse
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
DOCS = ROOT / "docs"
RESEARCH = ROOT / "research"

# 高级工程师必备主题（用于覆盖度核查）
TOPICS = {
    "选型": ["什么时候不该", "不该上", "伪需求", "确定性脚本"],
    "成本": ["成本", "Token", "预算", "账单", "cache_hit"],
    "可观测": ["Trace", "执行轨迹", "事件", "run_id"],
    "评测": ["评测集", "回归", "门禁", "评分", "基线"],
    "安全": ["提示注入", "越权", "红队", "白名单", "脱敏"],
    "可靠性": ["幂等", "重试", "补偿", "限流", "灰度", "回滚", "SLO"],
    "协作": ["委派", "产物契约", "Reviewer", "拓扑", "A2A"],
    "知识": ["RAG", "引用", "拒答", "权限隔离", "chunk"],
    "状态": ["Checkpointer", "Workspace", "记忆", "持久化"],
    "交付": ["CI", "部署", "验收", "交付物", "答辩"],
}

STAGE_FINALE = [8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 104]


def load():
    stages = {s["id"]: s["slug"] for s in json.loads((CONTENT / "stages.json").read_text(encoding="utf-8"))}
    out = []
    for f in sorted((CONTENT / "lessons").glob("L*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        for l in d["lessons"]:
            l["stage"] = d["stage"]
            l["_dir"] = stages[d["stage"]]
            out.append(l)
    return out


def blob_of(l):
    parts = [l["title"], l.get("intro", ""), l.get("goal", ""), l.get("prereq", "")]
    for s in l["sections"]:
        parts.append(json.dumps(s, ensure_ascii=False))
    return "\n".join(parts)


def check(lessons, p):
    issues = defaultdict(list)

    def add(no, cat, msg, snip=""):
        issues[cat].append((no, msg, snip[:110]))

    blobs = {l["no"]: blob_of(l) for l in lessons}
    # 覆盖统计包含附录页（部署、交付物、答辩等主题主要在附录）
    appendix = "\n".join(p.read_text(encoding="utf-8") for p in DOCS.rglob("*.md"))
    alltext = "\n".join(blobs.values()) + "\n" + appendix

    for l in lessons:
        no = l["no"]
        secs = l["sections"]
        kinds = [s.get("kind") for s in secs]
        b = blobs[no]
        lvl = int(l.get("level", 1))

        # -- 轮 7：前置依赖与认知负荷 --
        if p == 7:
            prev = lessons[lessons.index(l) - 1] if lessons.index(l) > 0 else None
            if prev and lvl - int(prev.get("level", 1)) >= 2:
                add(no, "难度跳跃", f"{prev['no']:03d}({prev['level']}★) → {no:03d}({lvl}★)")
            if no > 1 and l.get("prereq") in (None, "", "无"):
                add(no, "缺前置标注", "非首讲未写前置")
            # 讲内是否给出「为什么这样设计」而不只是「怎么做」
            if not re.search(r"为什么|而不是|取舍|代价|风险|容易|不该|最该|关键在|所以", b):
                add(no, "缺设计理由", "整讲只讲做法，没讲为什么这样设计")
            # 目标可判定
            if not re.match(r"^(能|会|搭|不用|写|交付|把|为|让|从|判断|解释|说|设计|实现|识别|定位|追踪|给出|画|算|理解|掌握)", l.get("goal", "")):
                add(no, "目标不可判定", l.get("goal", ""))

        # -- 轮 8：动手闭环与可运行性 --
        if p == 8:
            actionable = any(k in ("exercise", "steps", "code", "linebyline", "codetabs", "checklist") for k in kinds)
            if not actionable:
                add(no, "无动手环节", "概念讲没有练习/代码/清单（允许，但需阶段整体有动手密度）")
            # 可运行路径按阶段收束讲核查即可，不要求每个概念讲都引用工程文件
            if no in STAGE_FINALE and "examples/" not in b:
                add(no, "阶段无可运行路径", "阶段收束讲未指向实际工程模块")
            if no in STAGE_FINALE and not re.search(r"断言|验收|用例|通过条件|交付", b):
                add(no, "阶段综合缺验收", "阶段收束讲没有可判定验收")

        # -- 轮 9：能力覆盖在整体层面统计（见函数末尾），不逐讲打断 --

        # -- 轮 10：进阶台阶与项目串联 --
        if p == 10:
            if no in STAGE_FINALE and "stage-exit" not in b:
                add(no, "阶段收束不明确", "阶段最后一讲未标出出口能力")
            if no in (9, 17, 25, 33, 41, 49, 57, 65, 73, 81, 89, 97) and not re.search(r"上一阶段|L\d", b):
                add(no, "阶段缺桥接", "阶段第一讲未承接上一阶段")

        # -- 轮 11：实用性与排错 --
        if p == 11:
            if not re.search(r"坑|反模式|失败|错误|排错|定位|别|不要|不该|误", b):
                add(no, "缺反例/失败视角", "只讲正确路径，没有失败或反例")

    # 轮 9 的整体覆盖统计
    if p == 9:
        for topic, words in TOPICS.items():
            cnt = {w: alltext.count(w) for w in words}
            weak = [w for w, c in cnt.items() if c == 0]
            if weak:
                add(0, "主题覆盖不足", f"{topic}: {weak} 全站未出现")
        # 生产阶段（L11–L12）整体必须覆盖可观测/评测/可靠性
        late = "\n".join(blobs[n] for n in blobs if n >= 89)
        for topic in ("可观测", "评测", "可靠性"):
            if not any(w in late for w in TOPICS[topic]):
                add(0, "生产阶段主题缺失", f"L11–L12 整体未覆盖「{topic}」")

    return issues, sum(len(b) for b in blobs.values())


NAMES = {7: "前置依赖与认知负荷", 8: "动手闭环与可运行性", 9: "能力覆盖与通关对齐",
         10: "进阶台阶与项目串联", 11: "实用性与排错能力"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pass", dest="p", type=int, required=True)
    a = ap.parse_args()
    if not 7 <= a.p <= 11:
        raise SystemExit("--pass 取值 7..11")
    lessons = load()
    issues, chars = check(lessons, a.p)
    total = sum(len(v) for v in issues.values())
    lines = [f"# 设计通读 第 {a.p} 轮 · {NAMES[a.p]}", "",
             f"- 遍历 001–104 共 {len(lessons)} 讲 / {sum(len(l['sections']) for l in lessons)} 结构块 / {chars} 字符",
             f"- 候选设计问题 {total} 项", ""]
    for cat in sorted(issues):
        lines += [f"## {cat}（{len(issues[cat])}）", ""]
        for no, msg, snip in issues[cat][:80]:
            lines.append(f"- **{no:03d}** {msg}" + (f" ｜ `{snip}`" if snip else ""))
        lines.append("")
    (RESEARCH / f"design-pass-{a.p}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"[DESIGN PASS {a.p}] {NAMES[a.p]} | 遍历 {len(lessons)} 讲 / {chars} 字符 | 候选 {total} 项")
    for cat in sorted(issues):
        print(f"  {cat}: {len(issues[cat])}")
        for no, msg, _ in issues[cat][:5]:
            print(f"    {no:03d} {msg}")
    print(f"  报告: research/design-pass-{a.p}.md")


if __name__ == "__main__":
    main()
