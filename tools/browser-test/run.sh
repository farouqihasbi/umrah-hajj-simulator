#!/bin/bash
# Uji permainan di Chrome headless (Chrome Windows dipanggil dari WSL).
# Profil Chrome sementara dibuat di dalam Ubuntu (/tmp) dan dihapus setelah selesai; tidak ada yang ditulis ke C:\Users\Public.
# Profil di WSL tidak menyimpan localStorage antar-jalan, jadi simpanan dibaca dan disuntikkan dalam SATU sesi lewat capture.html.
#
#   run.sh auto <nama> [budget]            jalankan /?autopilot=<nama>, cetak baris #autotest
#   run.sh capture '<query>' <ms> <keluar> mainkan /<query> selama <ms> (waktu virtual), simpan localStorage ke <keluar>
#   run.sh migrate <simpanan.json> <keluar> suntik simpanan lama, muat permainan, simpan hasilnya ke <keluar>
#   run.sh click '<query>' 'teks1|teks2|…' <keluar> [ms]  muat /<query>, tekan tombol berurutan menurut teksnya, simpan localStorage
#   run.sh shot '<query>' <keluar.png> [lebar] [tinggi]  tangkapan layar
#   run.sh dom '<query>' [budget]          cetak DOM halaman /<query> setelah [budget] ms waktu virtual (bawaan 12000)
# Variabel: OUT_DIR (bawaan: out/ proyek), PORT (bawaan: 4180), CHROME, BUDGET (waktu virtual untuk shot, bawaan 12000).
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
CHROME="${CHROME:-/mnt/c/Program Files/Google/Chrome/Application/chrome.exe}"
PORT="${PORT:-4180}"; SRC="${OUT_DIR:-$ROOT/out}"
WORK="$(mktemp -d /tmp/umrahsim-chrome.XXXXXX)"
cleanup() { [ -n "$SRV" ] && kill "$SRV" 2>/dev/null; rm -r "$WORK" 2>/dev/null || true; }
trap cleanup EXIT
mkdir "$WORK/profile" "$WORK/site"; cp -r "$SRC/." "$WORK/site/"; cp "$HERE/capture.html" "$WORK/site/capture.html"
(cd "$WORK/site" && exec python3 -m http.server "$PORT" >/dev/null 2>&1) & SRV=$!
curl -s --retry 8 --retry-connrefused -o /dev/null "http://localhost:$PORT/capture.html"
chrome() { "$CHROME" --headless=new --disable-gpu --user-data-dir="$(wslpath -w "$WORK/profile")" "$@" 2>/dev/null; }
enc() { python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1],safe=""))' "$1"; }
case "$1" in
  auto) chrome --virtual-time-budget="${3:-1500000}" --dump-dom "http://localhost:$PORT/?autopilot=$2" | grep -o 'id="autotest"[^<]*' | sed 's/.*hidden="">//' ;;
  capture) chrome --virtual-time-budget=$(( $3 + 6000 )) --dump-dom "http://localhost:$PORT/capture.html?q=$(enc "$2")&ms=$3" | python3 "$HERE/parse_out.py" "$4" ;;
  click) chrome --virtual-time-budget=$(( ${5:-16000} + 6000 )) --dump-dom "http://localhost:$PORT/capture.html?q=$(enc "$2")&klik=$(enc "$3")&ms=${5:-16000}" | python3 "$HERE/parse_out.py" "$4" ;;
  migrate) cp "$2" "$WORK/site/_save.json"; chrome --virtual-time-budget=10000 --dump-dom "http://localhost:$PORT/capture.html?save=/_save.json&ms=4000" | python3 "$HERE/parse_out.py" "$3" ;;
  shot) chrome --window-size="${4:-1280},${5:-720}" --virtual-time-budget="${BUDGET:-12000}" --screenshot="$(wslpath -w "$WORK/shot.png")" "http://localhost:$PORT/$2" >/dev/null; cp "$WORK/shot.png" "$3"; echo "tersimpan: $3" ;;
  dom) chrome --virtual-time-budget="${3:-12000}" --dump-dom "http://localhost:$PORT/$2" ;;
  *) sed -n '2,13p' "$0"; exit 2 ;;
esac
