#!/usr/bin/env python3
"""清理「后加深讲」对正文讲解的语义复述。

教程的讲解分两批写入：先有 prose 讲解，后来补的 chapter 深讲里常把同一结论
换措辞再说一遍。字面去重抓不到，但句子级近似度能识别；删掉复述句，保留深讲里
的数值、案例、报文与代码说明，段落被删空才整段移除。幂等，重复执行结果稳定。
用法（合并深讲之后跑一次）：python3 tools/course/dedupe_restatements.py [--dry-run]
"""
from __future__ import annotations

import argparse
import difflib
import glob
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
THRESHOLD = 0.66


def norm(s: str) -> str:
    return re.sub(r"[^\w\u4e00-\u9fff]", "", s)


def sents(p: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[。！？])", p) if len(norm(s)) >= 16]


def said_from_lessons() -> dict[int, list[str]]:
    """按讲次收集正文 prose 里讲过的句子，作为「已讲过」基线。"""
    said: dict[int, list[str]] = {}
    for f in sorted(glob.glob(str(CONTENT / "lessons/L*.json"))):
        d = json.loads(Path(f).read_text(encoding="utf-8"))
        for l in d["lessons"]:
            acc = said.setdefault(int(l["no"]), [])
            for sec in l["sections"]:
                if sec.get("kind") != "prose":
                    continue
                for p in sec.get("paras", []):
                    for s in sents(p):
                        acc.append(norm(s))
    return said


def prune(paras: list[str], said: list[str], dry: bool) -> tuple[list[str], int]:
    out: list[str] = []
    removed = 0
    local = list(said)
    for p in paras:
        kept = []
        for s in re.split(r"(?<=[。！？])", p):
            s = s.strip()
            n = norm(s)
            if len(n) < 16:
                kept.append(s)
                continue
            best = max((difflib.SequenceMatcher(None, n, q).ratio() for q in local), default=0)
            if best >= THRESHOLD:
                removed += 1
                if dry:
                    print(f"  - {s[:72]}")
                continue
            local.append(n)
            kept.append(s)
        v = "".join(kept)
        if v.strip():
            out.append(v)
    return out, removed


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    dry = ap.parse_args().dry_run
    said = said_from_lessons()
    total = 0
    files = sorted(glob.glob(str(CONTENT / "lessons/L*.json"))) + sorted(
        glob.glob(str(CONTENT / "expansions/deep_teaching/*.json"))
    )
    for f in files:
        p = Path(f)
        d = json.loads(p.read_text(encoding="utf-8"))
        n = 0

        if "lessons" in d:  # 合并后的讲次数据
            for l in d["lessons"]:
                base = said.get(int(l["no"]), [])
                for sec in l["sections"]:
                    if sec.get("kind") != "chapter" or not isinstance(sec.get("paras"), list):
                        continue
                    sec["paras"], k = prune(sec["paras"], base, dry)
                    n += k
        elif "items" in d:  # 深讲素材，用对应讲次的 prose 作基线
            for it in d["items"]:
                for ch in it.get("chapters", []):
                    if isinstance(ch.get("paras"), list):
                        ch["paras"], k = prune(ch["paras"], said.get(int(it["no"]), []), dry)
                        n += k
        total += n
        if n and not dry:
            p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"[PRUNE] {p.name}: 删除复述句 {n}")
    print(f"[PRUNE] 合计 {total} 句" + ("（dry-run）" if dry else ""))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
