#!/usr/bin/env python3
"""清理逐讲讲授段落里的逐字/近义重复句子。

多轮扩写把新段落直接拼接进 prose.paras，导致同一结论在一段里出现两三次。
本脚本只做「保守去重」：仅删除几乎逐字重复、或完全被更长句子包含的句子，
避免误删带有增量信息的近似表述。可用 --dry-run 先看清单。
"""
from __future__ import annotations

import argparse
import difflib
import glob
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# 只按句末标点切分；按「；」切会把并列要点拆碎，容易误删半句
SPLIT = re.compile(r"(?<=[。！？])")
CLEAN = re.compile(r"[\s，,、：:；;。.！!？?「」『』“”\"'（）()｜|—\-*#>\[\]{}]")


def norm(s: str) -> str:
    return CLEAN.sub("", s)


def sentences(paras: list[str]) -> list[str]:
    out: list[str] = []
    for p in paras:
        for piece in SPLIT.split(p):
            piece = piece.strip()
            if piece:
                out.append(piece)
    return out


def is_dup(a: str, b: str) -> bool:
    """a 是待判定句，b 是已保留句。"""
    na, nb = norm(a), norm(b)
    if len(na) < 12 or len(nb) < 12:
        return False
    if na == nb:
        return True
    # 不做「子串包含」判定：一个长句常以前一句开头、后面带增量信息，
    # 按包含关系删会丢掉那部分增量。只处理整体高度相似的改写句。
    if len(na) / max(len(nb), 1) < 0.72 or len(nb) / max(len(na), 1) < 0.72:
        return False
    return difflib.SequenceMatcher(None, na, nb).ratio() >= 0.88


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    total_removed = 0
    report: list[str] = []
    for path in sorted(glob.glob(str(ROOT / "content/lessons/L*.json"))):
        data = json.loads(Path(path).read_text())
        changed = False
        for lesson in data["lessons"]:
            kept: list[str] = []
            for sec in lesson.get("sections", []):
                if sec.get("kind") not in ("prose", "chapter"):
                    continue
                new_paras: list[str] = []
                for para in sec.get("paras", []):
                    keep_sents: list[str] = []
                    for sent in sentences([para]):
                        if any(is_dup(sent, prev) for prev in kept):
                            total_removed += 1
                            report.append(f"  [{lesson['no']:03d}] 删: {sent[:56]}")
                            continue
                        keep_sents.append(sent)
                        kept.append(sent)
                    if keep_sents:
                        new_paras.append("".join(keep_sents))
                if new_paras != sec.get("paras", []):
                    sec["paras"] = new_paras
                    changed = True
        if changed and not args.dry_run:
            Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    if args.dry_run:
        print("\n".join(report[:80]))
    print(f"[DEDUPE] 删除重复句 {total_removed} 条" + ("（dry-run，未写盘）" if args.dry_run else ""))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
