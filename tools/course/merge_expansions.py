#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 content/expansions/L*.json 中每讲单独撰写的扩写块合并进 lessons 数据。

每条扩写块带 at（插入位置），合并脚本只做搬运，不生成任何模板内容。
块带 `_expansion: true` 标记，重复运行不会重复插入。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "content/expansions"
DST = ROOT / "content/lessons"


def main():
    count = 0
    lessons_touched = 0
    for f in sorted(SRC.glob("L*.json")):
        data = json.loads(f.read_text(encoding="utf-8"))
        target = DST / f.name
        lessons = json.loads(target.read_text(encoding="utf-8"))
        by_no = {l["no"]: l for l in lessons["lessons"]}
        dirty = False
        for item in data["lessons"]:
            no = item["no"]
            if no not in by_no:
                raise SystemExit(f"{f.name} 含不存在的讲次 {no}")
            secs = by_no[no]["sections"]
            blocks = [b for b in item["blocks"] if not any(
                x.get("_expansion") and x.get("_eid") == b["eid"] for x in secs
            )]
            if not blocks:
                continue
            # 从大到小插入，避免索引漂移
            for b in sorted(blocks, key=lambda x: x["at"], reverse=True):
                sec = dict(b["section"])
                sec["_expansion"] = True
                sec["_eid"] = b["eid"]
                at = min(max(0, int(b["at"])), len(secs))
                secs.insert(at, sec)
                count += 1
            dirty = True
            lessons_touched += 1
        if dirty:
            target.write_text(json.dumps(lessons, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[MERGE] 合并 {count} 个扩写块，覆盖 {lessons_touched} 讲")


if __name__ == "__main__":
    main()
