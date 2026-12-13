# -*- coding: utf-8 -*-
"""fetch_12b_candidates.py — 为 2026-12b 三主题搜索 Commons 候选图元数据"""
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
UA = "starteday-editorial/1.0 (contact: admin@starteday.com)"
API = "https://commons.wikimedia.org/w/api.php"

# 每个 slug 一组搜索关键词（英文具体名词）
QUERIES = {
    "game-localization-fan-dubbing": [
        "video game controller", "voice recording microphone studio",
        "gamepad console", "video game console",
    ],
    "streaming-split-season-release": [
        "television screen living room", "streaming media device",
        "cinema seats", "smart tv",
    ],
    "bronze-exhibition-naples": [
        "Sanxingdui bronze", "Chinese bronze vessel",
        "bronze museum exhibition", "archaeological museum interior",
    ],
}


def api(params):
    params = dict(params)
    params["format"] = "json"
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


def search(query):
    try:
        d = api({
            "action": "query", "list": "search",
            "srsearch": "filetype:bitmap " + query,
            "srnamespace": 6, "srlimit": 8,
        })
        return [x["title"] for x in d.get("query", {}).get("search", [])]
    except Exception as e:
        print("  search err", query, e, flush=True)
        return []


def info(titles):
    if not titles:
        return {}
    try:
        d = api({
            "action": "query", "prop": "imageinfo",
            "titles": "|".join(titles),
            "iiprop": "size|extmetadata|url",
        })
        out = {}
        for p in d.get("query", {}).get("pages", {}).values():
            ii = p.get("imageinfo")
            if not ii:
                continue
            x = ii[0]
            em = x.get("extmetadata", {})
            artist = em.get("Artist", {}).get("value", "")
            lic = em.get("LicenseShortName", {}).get("value", "")
            out[p["title"]] = {
                "title": p["title"],
                "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(p["title"].replace(" ", "_")),
                "w": x.get("width"), "h": x.get("height"),
                "artist": artist, "license": lic,
            }
        return out
    except Exception as e:
        print("  info err", e, flush=True)
        return {}


def is_ai(title):
    t = title.lower()
    return any(k in t for k in ("dall", "stable diffusion", "midjourney", "ai-generated", "ai generated"))


def main():
    allc = {}
    for slug, qs in QUERIES.items():
        titles = []
        for q in qs:
            titles += search(q)
            time.sleep(2)
        # 去重、排除 AI、排除非位图后缀
        seen = set()
        uniq = []
        for t in titles:
            if t in seen or is_ai(t):
                continue
            if not re.search(r"\.(jpg|jpeg|png|webp)$", t, re.I):
                continue
            seen.add(t)
            uniq.append(t)
        inf = info(uniq)
        cands = []
        for t in uniq:
            v = inf.get(t)
            if not v or not v["w"] or not v["h"]:
                continue
            if min(v["w"], v["h"]) < 900:
                continue
            cands.append(v)
        allc[slug] = cands
        print("==", slug, "候选", len(cands), "==", flush=True)
        for i, c in enumerate(cands):
            print("  %2d %sx%s %-12s %s" % (i, c["w"], c["h"], c["license"][:12], c["title"][:70]), flush=True)
        time.sleep(2)
    (ROOT / "candidates_12b.json").write_bytes(
        (json.dumps(allc, ensure_ascii=False, indent=2) + "\n").encode("utf8"))
    print("SAVED candidates_12b.json", flush=True)


if __name__ == "__main__":
    main()
