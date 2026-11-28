#!/usr/bin/env python3
"""把逐讲定制的深讲章节幂等合并进 content/lessons/L*.json。

素材位于 content/expansions/deep_teaching/*.json，每讲包含：
  chapters: 带定制小标题的分层讲授（kind=chapter，可内嵌代码）
  blocks:   额外的实例表格 / 步骤 / 对照 / 练习等

同一讲可以分布在多个素材文件里（阶段主文件 + 短板补齐），先按讲次聚合。
插入位置固定在「第一段 prose 之后」，这样原有交互组件与末尾速记卡
的顺序不受影响；重复执行会先移除上一轮插入的块。
"""
from __future__ import annotations

import glob
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "deep-"


def main() -> int:
    by_no: dict[int, tuple] = {}
    for path in sorted(glob.glob(str(ROOT / "content/lessons/L*.json"))):
        data = json.loads(Path(path).read_text())
        for lesson in data["lessons"]:
            by_no[lesson["no"]] = (path, data, lesson)

    sources = sorted(glob.glob(str(ROOT / "content/expansions/deep_teaching/*.json")))
    if not sources:
        print("[MERGE] 尚未找到深讲素材，跳过")
        return 0

    merged = defaultdict(lambda: {"chapters": [], "blocks": []})
    for src in sources:
        payload = json.loads(Path(src).read_text())
        for item in payload["items"]:
            no = item["no"]
            if no not in by_no:
                raise KeyError(f"深讲素材引用了不存在的讲次: {no} ({src})")
            merged[no]["chapters"].extend(item.get("chapters", []))
            merged[no]["blocks"].extend(item.get("blocks", []))

    touched: set[str] = set()
    chapters = blocks = 0
    for no, item in sorted(merged.items()):
        path, data, lesson = by_no[no]
        secs = lesson["sections"]
        # 幂等：先清掉上一轮插入的深讲块
        secs[:] = [s for s in secs if not str(s.get("_eid", "")).startswith(PREFIX)]

        insert: list[dict] = []
        for i, ch in enumerate(item["chapters"]):
            sec = {"kind": "chapter", "title": ch["title"], "paras": ch.get("paras", [])}
            if ch.get("lead"):
                sec["lead"] = ch["lead"]
            if ch.get("code"):
                sec["code"] = ch["code"]
            sec["_eid"] = f"{PREFIX}{no:03d}-c{i}"
            insert.append(sec)
            chapters += 1
        for i, b in enumerate(item["blocks"]):
            sec = dict(b)
            sec["_eid"] = f"{PREFIX}{no:03d}-b{i}"
            insert.append(sec)
            blocks += 1

        at = next((i + 1 for i, s in enumerate(secs) if s.get("kind") == "prose"), 0)
        secs[at:at] = insert
        touched.add(path)

    for path in sorted(touched):
        _, data, _ = by_no[next(n for n, v in by_no.items() if v[0] == path)]
        Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")

    print(f"[MERGE] 覆盖 {len(merged)} 讲：章节 {chapters} 个 / 实例块 {blocks} 个 / 更新 {len(touched)} 个文件")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
