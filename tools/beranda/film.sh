#!/usr/bin/env bash
# bahan film untuk Remotion: 80 gambar terbang dirapatkan menjadi 24 fps, ditambah empat foto. Pakai: film.sh <folder kerja>
set -e; S=$1; H="$(cd "$(dirname "$0")/../.." && pwd)/video/public/halaman"; mkdir -p "$H"
for u in lebar tegak; do
  ffmpeg -v error -y -framerate 12 -i "$S/film/terbang-$u/%02d.jpg" -vf "minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,tpad=stop_mode=clone:stop_duration=2" -c:v libx264 -crf 12 -g 12 -pix_fmt yuv420p "$H/terbang-$u.mp4"
  cp "$S/film/terbang-$u/00.jpg" "$H/$u-awal.jpg"
done
for t in atas masaa nabawi arafah; do n=$t; [ $t = nabawi ] && n=nabawi2; cp "$S/foto/$n.jpg" "$H/lebar-$t.jpg"; cp "$S/foto/tegak/$n.jpg" "$H/tegak-$t.jpg"; done
