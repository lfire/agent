#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按阶段输出全部讲次的生成正文，用于逐讲通读走查。

用法：python3 tools/course/read_stage.py L0 [--plain]
  --plain 省略组件标签，只保留标题、讲解、表格与代码，便于快速通读
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sid = sys.argv[1]
plain = "--plain" in sys.argv

stages = {s["id"]: s["slug"] for s in json.loads((ROOT / "content/stages.json").read_text(encoding="utf-8"))}
if sid not in stages:
    sys.exit(f"未知阶段 {sid}")

data = None
for f in sorted((ROOT / "content/lessons").glob("L*.json")):
    d = json.loads(f.read_text(encoding="utf-8"))
    if d["stage"] == sid:
        data = d
        break
if data is None:
    sys.exit(f"找不到 {sid} 的内容数据")

for l in data["lessons"]:
    p = ROOT / "docs" / stages[sid] / f"{l['slug']}.md"
    text = p.read_text(encoding="utf-8")
    if plain:
        text = "\n".join(line for line in text.splitlines() if not line.lstrip().startswith("<"))
    print(f"\n===== 第 {l['no']:03d} 讲 · {l['title']} =====")
    print(text)
