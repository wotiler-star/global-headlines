# -*- coding: utf-8 -*-
"""build_images_12b.py — 2026-12b 配图定稿。
  python build_images_12b.py fetch   # 下载 9 张（Special:FilePath + 魔法字节校验）
  python build_images_12b.py build   # 转 9 张 webp + CREDITS + imageCredits.ts + 3 og
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent
REAL = ROOT / "brand_real_12b"
DST = ROOT / "public/original"
OGD = ROOT / "public/og"
CREDITS = DST / "CREDITS.json"
TS = ROOT / "src/lib/imageCredits.ts"
CANDS = json.loads((ROOT / "candidates_12b.json").read_text(encoding="utf8"))
UA = "starteday-editorial/1.0 (contact: admin@starteday.com)"

PICKS = {
    "game-localization-fan-dubbing": {"cover": 6, "fig1": 7, "fig2": 23},
    "streaming-split-season-release": {"cover": 1, "fig1": 19, "fig2": 14},
    "bronze-exhibition-naples": {"cover": 6, "fig1": 13, "fig2": 23},
}
TOP_ANCHOR = {
    ("bronze-exhibition-naples", "cover"),  # 三星堆祭坛竖构图偏上
}


def magic_ok(p):
    b = p.read_bytes()[:12]
    return (b.startswith(b"\xff\xd8\xff") or b.startswith(b"\x89PNG")
            or (b[:4] == b"RIFF" and b[8:12] == b"WEBP"))


def fetch():
    REAL.mkdir(exist_ok=True)
    n = 0
    for slug, roles in PICKS.items():
        for role, idx in roles.items():
            h = CANDS[slug][idx]
            local = REAL / f"{slug}-{role}.jpg"
            if local.exists() and magic_ok(local) and local.stat().st_size > 20000:
                print("SKIP", local.name, local.stat().st_size // 1024, "KB", flush=True)
                continue
            name = h["title"].replace("File:", "", 1).replace(" ", "_")
            dlurl = ("https://commons.wikimedia.org/wiki/Special:FilePath/"
                     + urllib.parse.quote(name, safe="") + "?width=2000")
            ok = False
            for attempt in range(4):
                try:
                    req = urllib.request.Request(dlurl, headers={"User-Agent": UA})
                    with urllib.request.urlopen(req, timeout=120) as r:
                        data = r.read()
                    local.write_bytes(data)
                    if magic_ok(local) and len(data) > 20000:
                        print("OK", local.name, len(data) // 1024, "KB", flush=True)
                        n += 1
                        ok = True
                        break
                    print("  bad magic/size", len(data), flush=True)
                except Exception as e:
                    print("  attempt", attempt + 1, "err", e, flush=True)
                time.sleep(8)
            if not ok:
                print("FAIL", local.name, flush=True)
            time.sleep(4)
    print("FETCHED", n, flush=True)


def clean_artist(s):
    s = re.sub(r"<[^>]+>", "", s or "")
    s = re.sub(r"^User:\s*", "", s)
    return re.sub(r"\s+", " ", s).strip()[:160] or "Wikimedia Commons contributor"


def convert(src, dst, size=(1200, 800), anchor="center"):
    im = Image.open(src).convert("RGB")
    sw, sh = im.size
    W, H = size
    scale = max(W / sw, H / sh)
    nw, nh = round(sw * scale), round(sh * scale)
    if (nw, nh) != (sw, sh):
        im = im.resize((nw, nh), Image.LANCZOS)
    l = (nw - W) // 2
    t = round((nh - H) * 0.12) if anchor == "top" else (nh - H) // 2
    im.crop((l, t, l + W, t + H)).save(dst, "WEBP", quality=88, method=6)
    return dst.stat().st_size


def build():
    credits = json.loads(CREDITS.read_text(encoding="utf8"))
    OGD.mkdir(parents=True, exist_ok=True)
    for slug, roles in PICKS.items():
        grp = {"cover": None, "figs": []}
        for role in ("cover", "fig1", "fig2"):
            h = CANDS[slug][roles[role]]
            src = REAL / f"{slug}-{role}.jpg"
            if not src.exists():
                raise SystemExit(f"MISSING {src}")
            out = f"{slug}-{role}.webp"
            anchor = "top" if (slug, role) in TOP_ANCHOR else "center"
            sz = convert(src, DST / out, anchor=anchor)
            e = {
                "file": f"/original/{out}",
                "source": "Wikimedia Commons",
                "commons_title": h["title"],
                "commons_page": h["page"],
                "artist": clean_artist(h["artist"]),
                "license": h["license"],
                "size_kb": round(sz / 1024),
            }
            if role == "cover":
                grp["cover"] = e
            else:
                grp["figs"].append(e)
            print(f"WEBP {out:44s} {sz:8d}B  {e['artist'][:28]:28s} {e['license']}", flush=True)
        credits[slug] = grp
        convert(DST / f"{slug}-cover.webp", OGD / f"{slug}.jpg", size=(1200, 630))
        print(f"OG   {slug}.jpg", flush=True)

    CREDITS.write_bytes((json.dumps(credits, ensure_ascii=False, indent=2) + "\n").encode("utf8"))

    def q(s):
        return json.dumps(str(s), ensure_ascii=False)

    lines = [
        "// Wikimedia Commons 真实照片署名（CC BY / CC BY-SA 要求可见署名）",
        "// 数据来源：public/original/CREDITS.json；全量重建，保留历史批次署名",
        "export type ImageCredit = { artist: string; license: string; url: string };",
        "",
        "export const IMAGE_CREDITS: Record<string, ImageCredit> = {",
    ]
    for slug, grp in credits.items():
        for e in [grp["cover"]] + list(grp.get("figs") or []):
            if not e:
                continue
            lines.append(f'  {q(e["file"])}: {{ artist: {q(e["artist"])}, license: {q(e["license"])}, url: {q(e["commons_page"])} }},')
    lines.append("};")
    TS.write_bytes(("\n".join(lines) + "\n").encode("utf8"))
    print("CREDITS groups", len(credits), "imageCredits entries", len(lines) - 6, flush=True)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "fetch"
    if mode == "fetch":
        fetch()
    elif mode == "build":
        build()
    else:
        raise SystemExit("usage: fetch | build")
