#!/bin/bash
# deploy_2026-11-clone26.sh — 7 个克隆语种补齐剩余 26 主题（182 篇新增真实译文）
# 每语 32 -> 58 篇；全站 1152 -> 1334 篇。
# 老流程：scp 到宿主机源码树 + docker cp 进卷 -> merge-originals -> build --no-cache
#         -> force-recreate -> gen-rss + indexnow -> nginx reload -> 验收
set -e
SRV=root@43.155.171.45; REMOTE=/root/global-news-starteday
LOCAL=F:/workbuddyxingqiuge/starteday.com/global-news-starteday; C=global-headlines
TS=$(date +%Y%m%d_%H%M%S); BATCH=2026-11-last
LANGS="ms fil vi th my bn ur"

echo "=== 0. 部署前复核（防并发覆盖） ==="
ssh -o BatchMode=yes $SRV "docker exec $C node -e 'const a=JSON.parse(require(\"fs\").readFileSync(\"/app/data/articles.json\",\"utf8\"));const arr=Array.isArray(a)?a:(a.articles||[]);console.log(\"TOTAL_BEFORE\",arr.length)'"

echo "=== 1. 备份数据 ==="
ssh -o BatchMode=yes $SRV "mkdir -p /root/gh_archive && docker exec $C sh -c 'cp /app/data/articles.json /app/data/articles.json.bak-clone26-$TS' && echo backup done"

echo "=== 2. scp 7 个译文 JSON 到宿主机源码树 ==="
for l in $LANGS; do
  f="premium-$l-$BATCH.json"
  scp -q "$LOCAL/data/original/$f" "$SRV:$REMOTE/data/original/$f" && echo "scp ok $f"
done

echo "=== 3. docker cp 7 个 JSON 进容器 volume ==="
for l in $LANGS; do
  f="premium-$l-$BATCH.json"
  ssh -o BatchMode=yes $SRV "docker cp $REMOTE/data/original/$f $C:/app/data/original/$f" && echo "docker cp ok $f"
done

echo "=== 4. 容器内 merge-originals（upsert） ==="
ssh -o BatchMode=yes $SRV "docker exec $C node scripts/merge-originals.mjs 2>&1 | tail -3"

echo "=== 5. build --no-cache + up --force-recreate ==="
ssh -o BatchMode=yes $SRV "cd $REMOTE && docker compose build --no-cache 2>&1 | tail -5 && docker compose up -d --force-recreate 2>&1 | tail -3"

sleep 25
echo "=== 6. RSS + IndexNow + nginx reload ==="
ssh -o BatchMode=yes $SRV "docker exec $C node scripts/gen-rss.mjs 2>&1 | tail -2 && docker exec $C node scripts/indexnow.mjs 72 2>&1 | tail -4"
ssh -o BatchMode=yes $SRV "docker exec ai-nav-nginx nginx -s reload && echo nginx reloaded"

echo "=== 7. 验收：总数 1334 / 每语 58 / 无英文复读 ==="
ssh -o BatchMode=yes $SRV "docker exec $C node -e '
const a=JSON.parse(require(\"fs\").readFileSync(\"/app/data/articles.json\",\"utf8\"));const arr=Array.isArray(a)?a:(a.articles||[]);
const L=[\"ms\",\"fil\",\"vi\",\"th\",\"my\",\"bn\",\"ur\"];
const c={};for(const x of arr){if(L.includes(x.locale))c[x.locale]=(c[x.locale]||0)+1}
const en=new Map(arr.filter(x=>x.locale===\"en\").map(x=>[x.id.replace(/-(zh-Hant|zh|en|ja|ko|es|fr|de|it|pt|tr|ru|uk|ar|hi|id|ms|fil|vi|th|my|bn|ur)\$/, \"\"),x]));
let dup=0;for(const x of arr){if(!L.includes(x.locale))continue;const b=x.id.replace(/-(zh-Hant|zh|en|ja|ko|es|fr|de|it|pt|tr|ru|uk|ar|hi|id|ms|fil|vi|th|my|bn|ur)\$/, \"\");const e=en.get(b);if(e&&e.title===x.title&&e.summary===x.summary)dup++}
console.log(\"FINAL_TOTAL\",arr.length,\"CLONE_COUNTS\",JSON.stringify(c),\"ENGLISH_DUP\",dup);
'"
echo "=== deploy_2026-11-clone26 done ==="
