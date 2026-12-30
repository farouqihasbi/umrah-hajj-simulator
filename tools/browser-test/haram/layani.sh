#!/usr/bin/env bash
# sajikan folder out/ di port 4173 (jalankan `bun run build` dulu, dan jalankan ulang ini setiap habis build)
cd "$(dirname "$0")/../../.." || exit 1
pkill -f "http.server 4173"; pkill -f "layani.py 4173"; sleep .5
setsid nohup python3 tools/browser-test/haram/layani.py 4173 out >/dev/null 2>&1 &
sleep 1.5; curl -s -o /dev/null -w "server %{http_code}\n" localhost:4173/app
