"""Mengubah tangkapan layar (jpg) dari dunia 3D menjadi gambar halaman pembuka. Lihat README.md di folder ini.
python3 gambar.py <folder putaran> <folder waktu> <folder tempat>"""
import sys
from pathlib import Path
from PIL import Image

putaran, waktu, tempat = map(Path, sys.argv[1:4])
out = Path(__file__).resolve().parents[2] / 'public/assets/beranda/v1'
for d in ('lebar', 'tegak'): (out / d).mkdir(parents=True, exist_ok=True)

for i, f in enumerate(sorted(putaran.glob('h*.jpg'))):
    g = Image.open(f).convert('RGB'); w, h = g.size
    g.resize((1360, 765), Image.LANCZOS).save(out / 'lebar' / f'{i:02d}.webp', quality=66, method=6)
    lebar = int(h * .95)
    g.crop(((w - lebar) // 2, 0, (w + lebar) // 2, h)).resize((760, 800), Image.LANCZOS).save(out / 'tegak' / f'{i:02d}.webp', quality=60, method=6)
    if i == 18: g.crop((80, 0, 1520, 900)).resize((1200, 750), Image.LANCZOS).save(out / 'tawaf.webp', quality=74, method=6)
    if i == 4: g.crop((0, 30, 1600, 870)).resize((1200, 630), Image.LANCZOS).save(out / 'bagikan.jpg', quality=82)
for f in waktu.glob('w-*.jpg'): Image.open(f).convert('RGB').save(out / f'waktu-{f.stem[2:]}.webp', quality=72, method=6)
for asal, nama in {'birali': 'birali', 'maqam': 'maqam', 'masaa': 'masaa', 'nabawi2': 'nabawi', 'arafah': 'arafah', 'mina': 'mina'}.items():
    g = Image.open(tempat / f'{asal}.jpg').convert('RGB')
    if nama == 'birali': g = g.crop((150, 40, 1110, 640)).resize((1200, 750), Image.LANCZOS)  # halaman kosong di depan masjid dipotong
    g.save(out / f'{nama}.webp', quality=74, method=6)
