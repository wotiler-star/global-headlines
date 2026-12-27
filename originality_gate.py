# -*- coding: utf-8 -*-
"""originality_gate.py — 多语种原创度门禁（发稿前必跑）

依据 2026-12-27 诊断报告第 4.1 节「量化判定门禁」，把 Google 2026
Scaled content abuse / 多语言重复内容 风险拆成可机器检测的信号：

  1) 同源引用：同一 sourceUrl 被 >8 个语种共用，且新增语种未提供本地来源
  2) 段落结构：与源语（zh）段落数差值 ≤1 且顺序一致（结构等价）
  3) 数字/论据重合：与英文版数字集合 Jaccard >0.75（允许核心事实数字，
     但至少 30% 论据应为本地补充）
  4) 首段切入：首 120 字实体与数字顺序与源语完全一致
  5) UI 语言一致：非中文/日文文章出现中文残留，或主题页跨语种正文相同
  6) 主题页重复：同 slug 跨语种正文归一化后完全相同

用法：
  python originality_gate.py                  # 全站审计（只报告，退出码 0）
  python originality_gate.py --strict         # 全站硬门禁（存量会报 FAIL，慎用）
  python originality_gate.py --topic <slug>   # 只查指定主题
  python originality_gate.py --ids <id> ...   # 只查指定文章 id（发稿批次）
  python originality_gate.py --strict --topic <slug>   # 发稿前硬门禁，退出码 2 拒绝上线

说明：存量 1388 篇是批量翻译时代的产物，`--strict` 用于「新发批次」而非
存量一次性清洗；存量按报告第 4.4 节决策树逐批重写。
"""
import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEFAULT_FILE = ROOT / "data" / "articles.json"

CORE_LOCALES = ["zh", "zh-Hant", "en", "ja", "ko", "es", "fr", "de"]
SOURCE_LOCALE = "zh"
REF_LOCALE = "en"

# 阈值（报告 4.1）
MAX_SHARED_LOCALES = 8          # >8 语种共用同一 sourceUrl
STRUCT_DIFF_MIN = 0.20          # 核心语种段落结构差异 ≥20%
JACCARD_HARD = 0.75             # >0.75 判高风险
JACCARD_GATE = 0.70             # 建议门禁 ≤0.70
UI_RESIDUE_MAX = 3              # 可见非目标语言模板词 >3 处

CJK_RE = re.compile(r"[\u4e00-\u9fff]")
# 日语里正常使用汉字，只拦「简体中文特有」的高频字，避免误伤日文汉字
ZH_ONLY_RE = re.compile(
    r"[们这为说时发经济与对个问长见现实际应该还让从将并则吗呢吧着过没给于虽须么]"
)
NUM_RE = re.compile(r"\d+(?:[.,]\d+)?%?")
WS_RE = re.compile(r"\s+")


def digits(text):
    """抽取数字集合（去重，保留百分号）。"""
    out = set()
    for m in NUM_RE.findall(text or ""):
        out.add(m.replace(",", "."))
    return out


def jaccard(a, b):
    if not a and not b:
        return 0.0
    return len(a & b) / len(a | b)


def norm(text):
    return WS_RE.sub(" ", (text or "").strip().lower())


def topic_of(article, locales):
    """去掉末尾 -<locale> 得到主题基 id。"""
    aid = article.get("id", "")
    for loc in sorted(locales, key=len, reverse=True):
        suffix = "-" + loc
        if aid.endswith(suffix):
            return aid[: -len(suffix)]
    return aid


def check_group(topic, articles, fail, warn):
    locales = [a["locale"] for a in articles]
    n = len(articles)

    # 1) 同源引用
    sources = Counter(a.get("sourceUrl") for a in articles if a.get("sourceUrl"))
    if n > MAX_SHARED_LOCALES:
        shared = sources.most_common(1)
        if shared and shared[0][1] > MAX_SHARED_LOCALES:
            fail.append(
                f"[同源引用] {topic}: {shared[0][1]}/{n} 个语种共用 sourceUrl "
                f"{shared[0][0]}（>{MAX_SHARED_LOCALES}），新增语种需提供本地来源/本地数据"
            )
        elif not sources:
            warn.append(f"[同源引用] {topic}: {n} 个语种，但均未标注 sourceUrl")

    by_loc = {a["locale"]: a for a in articles}
    src = by_loc.get(SOURCE_LOCALE)
    ref = by_loc.get(REF_LOCALE)

    # 2) 段落结构 + 3) 数字 Jaccard + 4) 首段切入（对核心语种）
    if src:
        src_body = src.get("body") or []
        src_nums = digits(" ".join(src_body))
        src_head_nums = NUM_RE.findall((src_body[0] if src_body else "")[:120])
        for loc in CORE_LOCALES:
            a = by_loc.get(loc)
            if not a or loc == SOURCE_LOCALE:
                continue
            body = a.get("body") or []
            # 2) 段落结构差异
            if src_body:
                diff = abs(len(body) - len(src_body)) / max(len(src_body), 1)
                if diff < STRUCT_DIFF_MIN:
                    fail.append(
                        f"[段落结构] {topic}/{loc}: 段落数 {len(body)} vs 源语 {len(src_body)}，"
                        f"结构差异 {diff:.0%} < {STRUCT_DIFF_MIN:.0%}"
                    )
            # 3) 数字 Jaccard（对英文参考版）
            if ref and loc != REF_LOCALE:
                ref_nums = digits(" ".join(ref.get("body") or []))
                j = jaccard(digits(" ".join(body)), ref_nums)
                if j > JACCARD_HARD:
                    fail.append(
                        f"[数字重合] {topic}/{loc}: 与英文版数字集合 Jaccard={j:.2f} > {JACCARD_HARD}"
                    )
                elif j > JACCARD_GATE:
                    warn.append(
                        f"[数字重合] {topic}/{loc}: 与英文版数字集合 Jaccard={j:.2f} > {JACCARD_GATE}"
                    )
            # 4) 首段切入
            head = (body[0] if body else "")[:120]
            if src_head_nums and NUM_RE.findall(head) == src_head_nums:
                warn.append(
                    f"[首段切入] {topic}/{loc}: 首 120 字数字顺序与源语完全一致"
                )

    # 5) 中文残留（非 zh/zh-Hant 文章；ja 允许汉字但拦简体中文特有高频字）
    for a in articles:
        loc = a["locale"]
        text = " ".join([a.get("title", ""), a.get("summary", "")] + list(a.get("body") or []))
        if loc in ("zh", "zh-Hant"):
            continue
        hits = ZH_ONLY_RE.findall(text) if loc == "ja" else CJK_RE.findall(text)
        if hits:
            fail.append(
                f"[语言残留] {topic}/{loc}: 出现 {len(hits)} 个中文字符"
                f"（如 {''.join(hits[:8])}）"
            )

    # 6) 主题页/正文跨语种重复
    seen = {}
    for a in articles:
        key = norm(" ".join([a.get("title", ""), a.get("summary", "")] + list(a.get("body") or [])))
        if not key:
            continue
        if key in seen:
            fail.append(f"[正文重复] {topic}: {a['locale']} 与 {seen[key]} 正文归一化后完全相同")
        else:
            seen[key] = a["locale"]

    return {
        "topic": topic,
        "locales": sorted(locales),
        "n": n,
        "sources": len(sources),
        "struct_fail": 0,
        "jaccard_max": 0.0,
    }


def main():
    ap = argparse.ArgumentParser(description="多语种原创度门禁")
    ap.add_argument("--file", default=str(DEFAULT_FILE), help="articles.json 路径")
    ap.add_argument("--strict", action="store_true", help="存在 FAIL 时退出码 2")
    ap.add_argument("--topic", action="append", default=[], help="只查指定主题 slug（可多次）")
    ap.add_argument("--ids", nargs="*", default=[], help="只查指定文章 id")
    args = ap.parse_args()

    path = Path(args.file)
    if not path.exists():
        print(f"[gate] 找不到 {path}", file=sys.stderr)
        return 1
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        data = list(data.values())
    articles = [a for a in data if isinstance(a, dict) and a.get("id")]

    locales = {a["locale"] for a in articles}
    if args.ids:
        ids = set(args.ids)
        articles = [a for a in articles if a["id"] in ids]
    groups = defaultdict(list)
    for a in articles:
        groups[topic_of(a, locales)].append(a)
    if args.topic:
        wanted = set(args.topic)
        groups = {k: v for k, v in groups.items() if k in wanted or any(k.endswith(t) for t in wanted)}

    if not groups:
        print("[gate] 没有待检文章")
        return 0

    fail, warn = [], []
    rows = []
    for topic in sorted(groups):
        arts = groups[topic]
        rows.append(check_group(topic, arts, fail, warn))

    print("=" * 78)
    print("originality_gate — 多语种原创度门禁（报告 4.1）")
    print("=" * 78)
    for r in rows:
        print(f"{r['topic'][:48]:<48} 语种 {r['n']:>2}  source {r['sources']}")
    print(f"\n主题 {len(rows)} 个 / 文章 {sum(r['n'] for r in rows)} 篇")
    print(f"FAIL {len(fail)} 条 / WARN {len(warn)} 条")
    if warn:
        print("\n--- WARN ---")
        for w in warn[:40]:
            print("  " + w)
        if len(warn) > 40:
            print(f"  ... 另有 {len(warn) - 40} 条")
    if fail:
        print("\n--- FAIL ---")
        for f in fail[:60]:
            print("  " + f)
        if len(fail) > 60:
            print(f"  ... 另有 {len(fail) - 60} 条")
        if args.strict:
            print("\n[gate] 未通过 ❌ —— 退出码 2，拒绝发布/上线")
            return 2
        print("\n[gate] 审计完成：存在风险项（非严格模式不阻断）")
        return 0
    print("\n[gate] 通过 ✅")
    return 0


if __name__ == "__main__":
    sys.exit(main())
