#!/usr/bin/env python3
"""重建「行内代码」受控词表。

正文里出现的技术标识符（文件名 / 字段 / 函数 / 错误码 / 协议方法）必须包反引号，
VitePress 才会生成 <code>。词表由本脚本从最终数据源 content/lessons/L*.json
逐字扫描生成，再经黑名单剔除概念术语与残片；gen_course.py 在渲染期统一标注，
因此数据源保持干净、merge_deep_teaching.py 重新合并也不会冲掉标注。

为什么不用泛正则即时标注：
  1. 正则会把 MiniAgent 切成 iniAgent、LangGraph 切成 angGraph；
  2. JSON / HTTP / ReAct 这类概念词不是代码字面量；
  3. 只有 Callout / Quiz / AnswerReview 用 RichText 解析反引号，
     其余组件直接插值，标了会显示成字面符号。

内容有改动后重跑：python3 tools/course/build_inline_terms.py
"""
from __future__ import annotations

import glob
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
OUT = CONTENT / "inline_code_terms.json"

# 概念 / 技术名 / 缩略语：不是代码字面量，不做行内代码
STOP = set("""JSON HTTP HTML XML API SQL RAG MCP A2A LLM SLO CI UI URL URI JWT CSS SDK CLI DSL
BPE VAD DDD HITL Saga SRE TTL QPS GPU CPU IO CRUD REST OCR ASR TTS SSE AST OAuth mTLS
BM25 LCEL ReAct HyDE AutoGen CrewAI MetaGPT LangGraph Middleware Reducer Transformer
VitePress AG-UI KV POST GET PUT DELETE NULL LIMIT ARGS TODO TBD OK PASS FAIL NOTE TIP
GROUP ORDER COUNT SUM AVG MIME TEXT UUID""".split())
# 正则残片（大写开头词被切掉首字母）
FRAG = set("""angGraph iniAgent oolMessage itePress akeTools ilesystemBackend roupChat
ebSocket onflictError yDE utoGen rewAI etaGPT opK eAct""".split())

# 含嵌套括号 / 省略号的协议报文：自动规则切不出来，显式整体收录
EXTRA = [
    '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{...}}',
]

B = r"(?<![A-Za-z0-9_@./-])"
E = r"(?![A-Za-z0-9_])"
PAT = re.compile(B + r"(?:"
    r"[A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*)+(?:\([^)]{0,45}\))?"   # obj.method()
    r"|[A-Za-z_][\w]*_[A-Za-z_][\w]*"                              # snake_case
    r"|[A-Za-z_][\w]*\([^)]{0,45}\)"                                # fn()
    r"|[A-Z][A-Z0-9_]{3,}"                                          # 全大写错误码/事件
    r"|(?:examples|docs|tools|content)/[\w./-]+"                    # 路径
    r"|[\w-]+\.(?:mjs|ts|js|json|md|py|sh|yaml|yml|csv|txt)"        # 文件名
    r"|[a-z]+[A-Z][A-Za-z0-9]*"                                     # camelCase
    r"|Recall@\d*K?|MRR|TopK|P95|p95Ms"                             # 指标
    r"|tools/[a-z]+|[a-z]+\.[a-z]+\.[a-z]+"                         # 协议方法 / 事件
    r"|__[a-z_]+__"                                                  # __end__ 等
    r")" + E)


def collect_texts() -> list[str]:
    """只收集 gen_course.mark_section_texts 会标注的字段。"""
    texts: list[str] = []

    def walk(o):
        if isinstance(o, dict):
            k = o.get("kind")
            if k in ("prose", "chapter") and isinstance(o.get("paras"), list):
                texts.extend(o["paras"])
            if k == "code":
                for f in ("lead", "note"):
                    if isinstance(o.get(f), str):
                        texts.append(o[f])
            if k == "chapter" and isinstance(o.get("code"), dict):
                c = o["code"]
                for f in ("title", "note"):
                    if isinstance(c.get(f), str):
                        texts.append(c[f])
            if k == "callout":
                for f in ("title", "text"):
                    if isinstance(o.get(f), str):
                        texts.append(o[f])
            if k in ("quiz", "predict"):
                for f in ("q", "explain"):
                    if isinstance(o.get(f), str):
                        texts.append(o[f])
            if k == "table":
                texts.extend(str(x) for x in o.get("headers", []))
                for r in o.get("rows", []):
                    texts.extend(str(x) for x in r)
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    for f in sorted(glob.glob(str(CONTENT / "lessons/L*.json"))):
        walk(json.loads(Path(f).read_text(encoding="utf-8")))
    return texts


def main() -> int:
    texts = collect_texts()
    c: Counter = Counter()
    for t in texts:
        clean = re.sub(r"`[^`]*`", "", t)
        for m in PAT.finditer(clean):
            c[m.group(0)] += 1
        # 带引号的技术词：整体标，避免出现 '`ERROR_CODE`' 这种半截高亮
        for m in re.finditer(r"'([A-Za-z_][\w.]{1,40})'|\"([A-Za-z_][\w.]{1,40})\"", clean):
            c[m.group(0)] += 1
        # 内联对象/数组片段：整体作为行内代码，避免只标其中一两个字段显得斑驳。
        # 上限放到 220，覆盖 JSON-RPC 报文这类较长的内联示例。
        for m in re.finditer(r"[\[{][^\[\]{}\n]{4,220}[\]}]", clean):
            v = m.group(0)
            if len(re.findall(r"[A-Za-z_][A-Za-z0-9_]*", v)) >= 1:
                c[v] += 1

    terms = []
    for w in c:
        if w in STOP or w in FRAG or len(w) < 3 or len(w) > 220:
            continue
        if re.fullmatch(r"L\d+|[A-Z]{1,2}", w):
            continue
        if any(x in w for x in ("=>", "&&", "===", "...", "\n")):
            continue
        if w.count("(") > 1 or (w.count(" ") > 30 and not w.startswith(("{", "["))):
            continue
        terms.append(w)
    # 显式补充的报文片段含省略号，放在通用过滤之后直接加入
    terms.extend(EXTRA)
    # 长词优先：整段对象或带引号形式先命中，避免内部字段被逐个标
    terms = sorted(set(terms), key=lambda x: (-len(x), x))
    OUT.write_text(json.dumps({"terms": terms}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[TERMS] 扫描 {len(texts)} 段文本 → 收录 {len(terms)} 条 → {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
