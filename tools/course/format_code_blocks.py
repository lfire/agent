#!/usr/bin/env python3
"""全工程代码块格式化（可重跑、幂等）。

用 prettier 统一重排 JS/TS 代码块，用 json.dumps(indent=2) 重排 JSON 块。
只改 content/ 下的数据源与手写 Markdown；docs/ 由 gen_course.py 重新生成。

为什么不在生成器里折行：按逗号机械切断会拆开函数参数列表、把对象属性
与结束括号拆散。格式化应在数据源层一次做好，渲染期原样输出。

跳过 codetabs.tabs[].code：那是配置片段或说明文字，不是完整 JS。
用法：python3 tools/course/format_code_blocks.py
"""
from __future__ import annotations

import glob
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
TMP = Path(tempfile.mkdtemp(prefix="agent-fmt-"))
JS_LANGS = {"js", "javascript", "ts", "typescript"}
EXT = {"js": ".js", "javascript": ".js", "ts": ".ts", "typescript": ".ts"}

# 记录 (文件, 定位键) → 代码文本；回写时按同一顺序还原
records: list[dict] = []


def collect_json(path: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    changed = False

    def walk(o, trail: list):
        nonlocal changed
        if isinstance(o, dict):
            k = o.get("kind")
            lang = str(o.get("lang", "")).lower()
            # code / linebyline 的字符串代码
            code_key = None
            if k in ("code", "linebyline") and isinstance(o.get("code"), str):
                code_key = "code"
                if k == "linebyline" and not lang:
                    lang = "ts"
            # 内嵌代码 dict：讲次数据里带 kind='chapter'，深讲素材里是纯 dict，
            # 两种形态都要收集，否则 merge 会把旧格式覆盖回来。
            inner = o.get("code")
            if isinstance(inner, dict) and isinstance(inner.get("body"), str):
                ilang = str(inner.get("lang", "ts")).lower()
                records.append({
                    "file": path, "trail": trail + ["code", "body"],
                    "lang": ilang, "text": inner["body"],
                })
            if code_key and lang in JS_LANGS | {"json", "jsonc"}:
                records.append({
                    "file": path, "trail": trail + [code_key],
                    "lang": lang, "text": o[code_key],
                })
            for key, v in o.items():
                walk(v, trail + [key])
        elif isinstance(o, list):
            for i, v in enumerate(o):
                walk(v, trail + [i])

    walk(data, [])
    # 数据本身不在此处改写，等 prettier 结果回来后统一 set
    FILES[str(path)] = data


def set_by_trail(data, trail, value):
    cur = data
    for t in trail[:-1]:
        cur = cur[t]
    cur[trail[-1]] = value


FILES: dict[str, dict] = {}
MD_FILES: list[Path] = []


def main() -> int:
    json_files = sorted(glob.glob(str(CONTENT / "lessons/L*.json"))) + sorted(
        glob.glob(str(CONTENT / "expansions/deep_teaching/*.json"))
    )
    for f in json_files:
        collect_json(Path(f))

    # Markdown 源文件：附录 + 手写页
    md_files = sorted(glob.glob(str(CONTENT / "appendices/**/*.md"), recursive=True)) + [
        str(ROOT / "docs/index.md"),
        str(ROOT / "docs/playground/index.md"),
        str(ROOT / "docs/about/index.md"),
    ]
    md_records: list[dict] = []
    for f in md_files:
        p = Path(f)
        if not p.exists():
            continue
        text = p.read_text(encoding="utf-8")
        for m in re.finditer(r"```(\w*)\n(.*?)\n```", text, re.S):
            lang = m.group(1).lower()
            if lang in JS_LANGS | {"json", "jsonc"}:
                md_records.append({
                    "file": p, "start": m.start(2), "end": m.end(2),
                    "lang": lang, "text": m.group(2), "raw": text,
                })

    # 写临时文件，交给 prettier 一次批量格式化
    js_records = [r for r in records + md_records if r["lang"] in JS_LANGS]
    for i, r in enumerate(js_records):
        ext = EXT[r["lang"]]
        (TMP / f"b{i:04d}{ext}").write_text(r["text"].strip() + "\n", encoding="utf-8")

    if js_records:
        cmd = [
            "npx", "--yes", "prettier@3.3.3", "--write",
            "--single-quote", "--no-semi", "--print-width", "88",
            "--arrow-parens", "avoid", "--trailing-comma", "none",
            str(TMP),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, cwd=str(ROOT))
        if proc.returncode:
            print("[WARN] prettier 部分文件无法解析（保持原样）:")
            print(proc.stderr[:600])

    formatted = 0
    failed = 0
    for i, r in enumerate(js_records):
        ext = EXT[r["lang"]]
        f = TMP / f"b{i:04d}{ext}"
        new = f.read_text(encoding="utf-8").rstrip("\n") if f.exists() else r["text"]
        if new != r["text"].strip():
            formatted += 1
        r["new"] = new
    failed = sum(1 for r in js_records if "Error" in str(r.get("new", "")))

    # JSON 块：标准缩进
    for r in records + md_records:
        if r["lang"] in ("json", "jsonc"):
            try:
                r["new"] = json.dumps(json.loads(r["text"]), ensure_ascii=False, indent=2)
            except (ValueError, TypeError):
                r["new"] = r["text"]  # JSON-RPC 报文示例等，保持原样

    # 回写 JSON 数据源
    for f, data in FILES.items():
        for r in records:
            if str(r["file"]) == f:
                set_by_trail(data, r["trail"], r.get("new", r["text"]))
        Path(f).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 回写 Markdown（从后往前替换，避免偏移）
    by_file: dict[str, list] = {}
    for r in md_records:
        by_file.setdefault(str(r["file"]), []).append(r)
    for f, rs in by_file.items():
        p = Path(f)
        text = p.read_text(encoding="utf-8")
        for r in sorted(rs, key=lambda x: -x["start"]):
            text = text[: r["start"]] + r.get("new", r["text"]) + text[r["end"] :]
        p.write_text(text, encoding="utf-8")

    shutil.rmtree(TMP, ignore_errors=True)
    print(f"[FMT] 扫描 {len(records) + len(md_records)} 个代码块 | "
          f"JS/TS 格式化 {formatted} 个 | JSON 重排 "
          f"{sum(1 for r in records + md_records if r['lang'] in ('json', 'jsonc'))} 个 | "
          f"更新 {len(FILES)} 个 JSON 数据源 / {len(by_file)} 个 Markdown")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
