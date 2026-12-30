"""Mengubah hasil render menjadi gambar halaman pembuka: python3 gambar.py <folder kerja>. Lihat README.md di folder ini."""
import sys
from pathlib import Path
from PIL import Image

S = Path(sys.argv[1]); out = Path(__file__).resolve().parents[2] / 'public/assets/beranda/v2'
for d in ('lebar', 'tegak', 'hp'): (out / d).mkdir(parents=True, exist_ok=True)
def simpan(dari, ke, mutu, ukuran=None):
    g = Image.open(dari).convert('RGB')
    if ukuran and g.size != ukuran: g = g.resize(ukuran, Image.LANCZOS)
    g.save(out / ke, quality=mutu, method=6)

for u, uk in (('lebar', (1280, 720)), ('tegak', None)):
    for f in sorted((S / f'film/putaran-{u}').glob('*.jpg')): simpan(f, f'{u}/{f.stem}.webp', 68, uk)
    simpan(S / f'film/terbang-{u}/00.jpg', f'sampul-{u}.webp', 76)
for f in (S / 'foto').glob('*.jpg'): simpan(f, f"{f.stem.replace('nabawi2', 'nabawi')}.webp", 74)
for f in (S / 'foto/tegak').glob('*.jpg'): simpan(f, f"hp/{f.stem.replace('nabawi2', 'nabawi')}.webp", 72)
for n in ('nabawi', 'arafah'): (out / f'hp/{n}.webp').unlink(missing_ok=True)   # hanya dipakai film
simpan(S / 'layar/layar-laptop.png', 'layar-laptop.webp', 80); simpan(S / 'layar/layar-hp.png', 'layar-hp.webp', 80, (618, 1305))
g = Image.open(S / 'film/terbang-lebar/00.jpg').convert('RGB'); h = round(1280 * 630 / 1200)
g.crop((0, 720 - h, 1280, 720)).resize((1200, 630), Image.LANCZOS).save(out / 'bagikan.jpg', quality=84)
