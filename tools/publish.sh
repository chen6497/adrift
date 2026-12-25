#!/usr/bin/env bash
# 构建并发布 dist/荒岛求生.html 到豆包网页（app_17mkmzwfq8w）
set -euo pipefail
cd "$(dirname "$0")/.."
APP_ID="app_17mkmzwfq8w"
node build.mjs
ls -la ./dist/荒岛求生.html
RESP=$(lark-cli apps +deploy --file-path ./dist/荒岛求生.html --app-id "$APP_ID" 2>/tmp/hdsq_deploy.err) || true
echo "$RESP"
OK=$(printf '%s' "$RESP" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const j=JSON.parse(s);console.log(j.ok?'1':'0')}catch(e){console.log('0')}})")
if [ "$OK" != "1" ]; then echo "[publish] deploy 未成功"; exit 1; fi
URL=$(printf '%s' "$RESP" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log((j.data&&j.data.online_url)||'')})")
if [ -n "$URL" ]; then echo "[publish] online_url: $URL"; exit 0; fi
RID=$(printf '%s' "$RESP" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log((j.data&&j.data.release_id)||'')})")
echo "[publish] release_id=$RID, polling..."
for i in $(seq 1 60); do
  sleep 5
  R=$(lark-cli apps +release-get --app-id "$APP_ID" --release-id "$RID" 2>/dev/null || true)
  ST=$(printf '%s' "$R" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const j=JSON.parse(s);console.log((j.data&&j.data.status)||'')}catch(e){console.log('')}})")
  echo "  [$i] status=$ST"
  if [ "$ST" = "finished" ]; then
    printf '%s' "$R" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log('[publish] online_url: '+(j.data.online_url||''))})"
    exit 0
  fi
  if [ "$ST" = "failed" ] || [ "$ST" = "error" ]; then echo "[publish] 发布失败"; printf '%s\n' "$R"; exit 1; fi
done
echo "[publish] 轮询超时"; exit 2
