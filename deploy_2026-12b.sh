#!/bin/bash
# deploy_2026-12b.sh — 每日三篇原创稿（游戏/娱乐/文化 3 主题 × 8 语种 = 24 篇）+ 9 张 Commons 真实配图
set -e
SRV=root@43.155.171.45; REMOTE=/root/global-news-starteday
LOCAL=F:/workbuddyxingqiuge/starteday.com/global-news-starteday; C=global-headlines
BATCH=2026-12b
LANGS="en ja ko es fr pt tr"
SLUGS="game-localization-fan-dubbing streaming-split-season-release bronze-exhibition-naples"

echo "=== 1. 备份 ==="
ssh -o BatchMode=yes $SRV "mkdir -p /root/gh_archive && docker exec $C sh -c 'cp /app/data/articles.json /app/data/articles.json.bak-$BATCH-\$(date +%Y%m%d_%H%M%S)' && echo backup ok"

echo "=== 2. scp 8 个 premium JSON 到宿主机源码树 ==="
scp -q "$LOCAL/data/original/premium-$BATCH.json" "$SRV:$REMOTE/data/original/" && echo "scp zh ok"
for l in $LANGS; do
  scp -q "$LOCAL/data/original/premium-$l-$BATCH.json" "$SRV:$REMOTE/data/original/" && echo "scp $l ok"
done

echo "=== 3. scp 9 张 webp + 署名文件 + og ==="
for s in $SLUGS; do for r in cover fig1 fig2; do
  scp -q "$LOCAL/public/original/$s-$r.webp" "$SRV:$REMOTE/public/original/"
done; done
echo "scp webp ok (9)"
scp -q "$LOCAL/public/original/CREDITS.json" "$SRV:$REMOTE/public/original/CREDITS.json" && echo "scp CREDITS ok"
scp -q "$LOCAL/src/lib/imageCredits.ts" "$SRV:$REMOTE/src/lib/imageCredits.ts" && echo "scp imageCredits ok"
for s in $SLUGS; do scp -q "$LOCAL/public/og/$s.jpg" "$SRV:$REMOTE/public/og/" || true; done
echo "scp og ok (3)"

echo "=== 4. docker cp 8 个 JSON 进容器 volume ==="
docker_cp() { ssh -o BatchMode=yes $SRV "docker cp $REMOTE/data/original/$1 $C:/app/data/original/$1"; }
docker_cp "premium-$BATCH.json"
for l in $LANGS; do docker_cp "premium-$l-$BATCH.json"; done
echo "docker cp ok (8)"

echo "=== 5. reset-to-editorial（增量保留全部批次）==="
ssh -o BatchMode=yes $SRV "docker exec $C node scripts/reset-to-editorial.mjs 2>&1 | tail -3"

echo "=== 6. build（自动跑 gen-zhhant + merge + gen-rss）+ up ==="
ssh -o BatchMode=yes $SRV "cd $REMOTE && docker compose build 2>&1 | tail -6 && docker compose up -d --force-recreate 2>&1 | tail -3"

sleep 25
echo "=== 7. 二次 reset + RSS + IndexNow + 条数 ==="
ssh -o BatchMode=yes $SRV "docker exec $C node scripts/reset-to-editorial.mjs 2>&1 | tail -2 && docker exec $C node scripts/gen-rss.mjs 2>&1 | tail -2 && docker exec $C node scripts/indexnow.mjs 72 2>&1 | tail -4 && docker exec $C node -e 'const a=JSON.parse(require(\"fs\").readFileSync(\"/app/data/articles.json\",\"utf8\"));const arr=Array.isArray(a)?a:(a.articles||[]);const m={};arr.forEach(x=>m[x.locale]=(m[x.locale]||0)+1);console.log(\"FINAL_TOTAL\",arr.length,\"LOCALES\",JSON.stringify(m));const n=arr.filter(x=>x.id&&x.id.includes(\"2026-12b\"));console.log(\"BATCH_12B\",n.length)'"
ssh -o BatchMode=yes $SRV "/root/geocache-purge.sh 2>/dev/null; nginx -s reload 2>/dev/null && echo reloaded"
echo "=== deploy_2026-12b done ==="
