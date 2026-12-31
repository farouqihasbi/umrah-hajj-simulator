#!/usr/bin/env bash
# film.sh <folder kerja> [bab...]: rapatkan bingkai (tools/bab/film.py) menjadi klip 24 fps, potong mendatar dan tegak, rangkai dengan Remotion, dan simpan sampulnya.
# PERAMBAN=<alamat chrome> bila Remotion tidak bisa mengunduh perambannya sendiri
set -e; S=$1; shift; AKAR="$(cd "$(dirname "$0")/../.." && pwd)"; B="$AKAR/video/public/bab"; K="$AKAR/public/assets/bab/v2"; mkdir -p "$B" "$K"
for c in "${@:-c1 c2 c3 c4 c5 c6 c7 c8}"; do for c in $c; do
  for x in a b; do
    # 23 atau 45 gambar selama 4,5 detik; gambar terakhir ditahan karena sela antargambar kurang satu
    # potongan mendatar sedikit dinaikkan untuk adegan bermenara, supaya puncaknya terlihat
    case $c$x in c5b) y=96;; c6a|c7a) y=124;; *) y=224;; esac
    n=$(ls "$S/bab/$c$x"/*.jpg | wc -l)
    ffmpeg -v error -y -framerate "$(python3 -c "print($n / 4.5)")" -i "$S/bab/$c$x/%02d.jpg" -vf "tpad=stop_mode=clone:stop=1,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,tpad=stop_mode=clone:stop_duration=1" -c:v libx264 -crf 10 -g 12 -pix_fmt yuv420p "$S/bab/$c$x.mp4"
    ffmpeg -v error -y -i "$S/bab/$c$x.mp4" -vf "crop=1024:576:0:$y" -c:v libx264 -crf 12 -g 12 -pix_fmt yuv420p "$B/$c$x-lebar.mp4"
    ffmpeg -v error -y -i "$S/bab/$c$x.mp4" -vf "crop=576:1024" -c:v libx264 -crf 12 -g 12 -pix_fmt yuv420p "$B/$c$x-tegak.mp4"
  done
  for u in lebar tegak; do
    (cd "$AKAR/video" && npx remotion render "Bab-$c-$u" "$K/$c-$u.mp4" --muted --crf 30 --x264-preset veryslow --log error ${PERAMBAN:+--browser-executable="$PERAMBAN"})
    ffmpeg -v error -y -i "$K/$c-$u.mp4" -frames:v 1 "$S/bab/$c-$u.png"; ffmpeg -v error -y -i "$S/bab/$c-$u.png" -c:v libwebp -quality 72 "$K/$c-$u.webp"
  done
done; done
