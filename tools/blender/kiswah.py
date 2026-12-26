# Sulaman kiswah: tirai pintu (sitarah), hizam, panel, dan medali, digambar dua kali dengan letak yang sama:
#   kiswah_kosong_{1,2,3}.webp  bidang kaligrafi berisi sulur dan tanda "perlu aset kaligrafi" (yang tampil sampai pemilik proyek menyatakan tulisannya benar)
#   kiswah_tulis_{1,2,3}.webp   bidang yang sama berisi kaligrafi dari tools/kaligrafi (teks.json dan out/*.png)
# Letak tiap bidang (kotak UV) dipakai build_tahap1.py; pilihannya di src/game/config/kaligrafi.ts. Tidak ada huruf Arab di berkas ini.
# Susunan tirai mengikuti foto sitarah, susunan sabuk dan panel mengikuti docs/UKURAN.md.
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from asetlib import Atlas

KAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../kaligrafi')
LABEL = 'perlu aset kaligrafi'
GD, GM, GL = (142, 102, 34), (222, 174, 74), (250, 222, 140)  # emas gelap, badan, kilau
LG = 150                                                     # kadar logam (0..255): sebagian saja, supaya emas tetap terbaca di sisi teduh
K = (13, 12, 12)
BENANG, PERAKB = (GD, GM, GL), ((120, 122, 126), (196, 198, 202), (238, 240, 243))      # benang emas dan benang perak: gelap, badan, kilau
SISI = ('pintu', 'hijr', 'barat_daya', 'tenggara')           # tiap sisi punya dua lembar hizam: 1 di kanan (dibaca lebih dulu), 2 di kiri
MEDALI = ('q_hayy', 'q_hamd', 'q_rahman')                    # medali di bawah hizam, dari kiri ke kanan
# medali berbentuk lampu gantung: separuh kanan garis luarnya, dari bawah ke atas (lebar dan tinggi 1)
LAMP = [(0, 0), (.08, .03), (.13, .08), (.34, .14), (.49, .29), (.49, .43), (.38, .60), (.24, .70), (.27, .78), (.20, .86), (.08, .92), (0, 1)]

ATLAS = []                                                   # atlas yang sedang digambar; build_tahap1.py menambahkan atlas pintu dan batunya


def X(n): return next(a for a in ATLAS if n in a.at)
def fill(n, col, hgt, r, m): X(n).poly(X(n).pen(n)([(-.01, -.01), (1.01, -.01), (1.01, 1.01), (-.01, 1.01)]), col, hgt, r, m)


def garis(n, pts, w, b=BENANG, kadar=LG):
    p = X(n).pen(n)(pts); X(n).line(p, w, b[0], 150, 110, kadar); X(n).line(p, w * .68, b[1], 205, 85, kadar)
    if w > 2.4: X(n).line(p, w * .26, b[2], 230, 65, kadar)


def lingkar(n, pts, w, b=BENANG): garis(n, list(pts) + list(pts[:2]), w, b)


def sulur(n, box, s, w, b=BENANG):
    """sulaman sulur bersambung dengan daun dan bunga (hiasan tumbuhan, bukan huruf) memenuhi kotak `box`; s = lebar satu gelung dan w = tebal benang dalam piksel"""
    _, _, W, HH = X(n).at[n]; x0, y0, x1, y1 = box; nx, ny = max(1, round(W * (x1 - x0) / s)), max(1, round(HH * (y1 - y0) / s)); cw, ch = (x1 - x0) / nx, (y1 - y0) / ny
    for j in range(ny):
        for i in range(nx):
            cx, cy, d = x0 + cw * (i + .5), y0 + ch * (j + .5), 1 if (i + j) % 2 else -1
            at = lambda q, k: (cx + math.cos(q) * cw * .5 * k, cy + math.sin(q) * ch * .5 * k * d)
            daun = lambda q, k, p, l: X(n).poly(X(n).pen(n)([at(q, k), at(q + p * .30, k + l * .75), at(q + p, k + l), at(q + p * .75, k + l * .30)]), b[1], 200, 85, LG)
            # batang lewat setengah lingkaran di atas atau di bawah, lalu menggulung ke dalam; batang kotak berikutnya mulai dari ujung setengah lingkaran itu
            garis(n, [at(math.pi + k * math.pi / 9, .94) for k in range(10)] + [at(2 * math.pi + k * .42, .94 - .66 * k / 17) for k in range(1, 18)], w, b)
            for q, k in ((3.9, .94), (5.2, .94), (7.3, .75), (8.8, .62), (10.4, .52)): daun(q, k, .62, .22 if k > .9 else .26)
            for q, k in ((4.4, .90), (5.8, .90), (8.0, .66)): daun(q, k, .55, -.24)
            for k in range(5): q = k * 2 * math.pi / 5 + i; X(n).poly(X(n).pen(n)([at(q, .03), at(q - .5, .17), at(q, .27), at(q + .5, .17)]), b[2], 220, 75, LG)


def oval(cx, cy, rx, ry, k=32): return [(cx + math.cos(i * 2 * math.pi / k) * rx, cy + math.sin(i * 2 * math.pi / k) * ry) for i in range(k)]
def lamp_pts(cx, cy, w, h, k=1.0): return [(cx + a * w * k, cy + (.5 - b) * h * k) for a, b in LAMP + [(-a, b) for a, b in reversed(LAMP[1:-1])]]
def kotak(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def kapsul(n, x0, y0, x1, y1, k=.5):
    """kotak berujung bulat; k = jari-jari sudut dibanding sisi pendeknya"""
    _, _, W, H = X(n).at[n]; r = k * min((x1 - x0) * W, (y1 - y0) * H); a, b = r / W, r / H; out = []
    for cx, cy, q in ((x1 - a, y0 + b, -.5), (x1 - a, y1 - b, 0), (x0 + a, y1 - b, .5), (x0 + a, y0 + b, 1)): out += [(cx + a * math.cos((q + t / 8) * math.pi), cy + b * math.sin((q + t / 8) * math.pi)) for t in range(5)]
    return out


def bidang(n, pts, s=0, w=2.4, tepi=3, b=BENANG, sb=None):
    """bidang hitam bergaris tepi `b`; bila s > 0 berisi sulur `sb` yang dipotong tepat pada bentuk bidangnya"""
    P = X(n).pen(n)(pts); X(n).poly(P, K, 90, 185, 0); _, _, W, H = X(n).at[n]
    if s:
        kot = (int(min(p[0] for p in P)) - 40, int(min(p[1] for p in P)) - 40, int(max(p[0] for p in P)) + 40, int(max(p[1] for p in P)) + 40); im = (X(n).c, X(n).h, X(n).r, X(n).m); lama = [g.crop(kot) for g in im]
        xs, ys = [q[0] for q in pts], [q[1] for q in pts]; sulur(n, (min(xs) + tepi / W, min(ys) + tepi / H, max(xs) - tepi / W, max(ys) - tepi / H), s, w, sb or b)
        luar = Image.new('L', lama[0].size, 255); ImageDraw.Draw(luar).polygon([(x - kot[0], y - kot[1]) for x, y in P], fill=0)
        for g, l in zip(im, lama): g.paste(l, kot[:2], luar)
    X(n).line(X(n).pen(n)(list(pts) + list(pts[:2])), tepi + 2, K, 90, 185, 0); lingkar(n, pts, tepi, b)


def mark(n, px, cx=.5, cy=.5):
    """tanda bahwa isi bidang ini masih menunggu kaligrafi"""
    x, y, W, H = X(n).at[n]; w = px * 9.2 / W / 2; h = px * .85 / H
    X(n).poly(X(n).pen(n)(kotak(cx - w, cy - h, cx + w, cy + h)), K, 90, 185, 0); X(n).text((x + W * cx, y + H * cy), LABEL, px, (190, 150, 70))


def topeng(kunci): return Image.open(os.path.join(KAL, 'out', f'{kunci}.png')).getchannel('A')


def sulam(n, m, cx, cy, w, h, b):
    """menyulam topeng tulisan m (gambar L) berpusat di (cx, cy), selebar w dan setinggi h piksel atlas: bayangan, badan benang, lalu kilaunya"""
    a = X(n); x, y, W, H = a.at[n]; S = a.S; m = m.resize((max(1, round(w * S)), max(1, round(h * S))), Image.LANCZOS); at = (round((x + cx * W) * S - m.width / 2), round((y + cy * H) * S - m.height / 2))
    a.c.paste(b[0], (at[0] + 1, at[1] + 1), m); a.c.paste(b[1], at, m); a.c.paste(b[2], at, m.filter(ImageFilter.MinFilter(3)).point(lambda v: v // 2))


def cincin(m, d, dalam):
    """melengkungkan topeng memanjang menjadi lingkaran bergaris tengah d piksel: kepala huruf ke luar, dibaca berlawanan arah jarum jam mulai dari atas"""
    q = np.asarray(m, float); H, W = q.shape; yy, xx = np.mgrid[0:d, 0:d] + .5 - d / 2; r = np.hypot(xx, yy) / (d / 2)
    u = (np.arctan2(xx, -yy) / (2 * np.pi)) % 1; v = (1 - r) / (1 - dalam); ok = (v > 0) & (v < 1)
    return Image.fromarray(np.where(ok, q[np.clip((v * H).astype(int), 0, H - 1), np.clip((u * W).astype(int), 0, W - 1)], 0).astype('uint8'))


def gambar(tulis, slit_v, slit_w):
    """tiga atlas sulaman; tulis = berisi kaligrafi, selain itu bidangnya kosong bertanda"""
    B1, B2, B3 = Atlas(1024), Atlas(1024), Atlas(1024); lama = ATLAS[:]; ATLAS[:] = [B1, B2, B3]
    for n, *q in (('sitarah', 0, 0, 540, 1022), ('persegi', 548, 0, 210, 210), ('tepi', 770, 0, 64, 64), ('plat', 770, 76, 250, 60),
                  ('q_akbar', 548, 220, 150, 216), ('q_hayy', 706, 220, 150, 216), ('q_rahman', 864, 220, 150, 216), ('q_hamd', 548, 446, 150, 216)): B1.region(n, *q)
    lembar = [f'hizam_{s}_{i}' for s in SISI for i in (1, 2)]
    for i, n in enumerate(lembar): (B2 if i < 6 else B3).region(n, 0, (i % 6) * 170, 1024, 168)
    B3.region('panjang', 0, 344, 1024, 161)
    for i, n in enumerate(f'panel_{s}_{j}' for s in SISI[1:] for j in (1, 2)): B3.region(n, (i % 2) * 506, 512 + (i // 2) * 170, 500, 168)
    B2.region('tepi2', 0, 1020, 64, 4); B3.region('tepi3', 1010, 512, 14, 64)

    def isi(n, kunci, cx, cy, w, h, s, b=BENANG, putar=False, tanda=0):
        """tulisan `kunci` di tengah (cx, cy), w x h piksel; tanpa kaligrafi: sulur, dan tanda bila `tanda` > 0"""
        _, _, W, H = X(n).at[n]
        if tulis: m = topeng(kunci); sulam(n, m.rotate(90, expand=True) if putar else m, cx, cy, w, h, b); return
        sulur(n, (cx - w / W / 2, cy - h / H / 2, cx + w / W / 2, cy + h / H / 2), s, 2.2, b)
        if tanda: mark(n, tanda, cx, cy)

    for n in ('tepi', 'tepi2', 'tepi3'): fill(n, GM, 80, 80, LG)
    # hizam: pita sulur perak di atas dan bawah, lalu satu bidang panjang berujung bulat; di kedua ujung lembar ada sulur kecil
    for n in lembar:
        fill(n, K, 90, 185, 0)
        for y0, y1 in ((.030, .135), (.865, .970)): sulur(n, (0, y0, 1, y1), 24, 1.8, PERAKB)
        for y in (.020, .145, .855, .980): garis(n, [(-.01, y), (1.01, y)], 3.4)
        sulur(n, (.0, .19, .045, .81), 40, 2.2, PERAKB); sulur(n, (.955, .19, 1, .81), 40, 2.2, PERAKB)
        bidang(n, kapsul(n, .016, .175, .984, .825), 0, 0, 3.4); isi(n, n, .5, .5, 932, 102, 48, tanda=12)
    # panel panjang di dinding pintu: di tempat aslinya berisi keterangan persembahan; teksnya belum ada sumbernya, jadi tetap sulur
    for n in ['panjang'] + [f'panel_{s}_{j}' for s in SISI[1:] for j in (1, 2)]:
        _, _, W, H = B3.at[n]; fill(n, K, 90, 185, 0); e = 4 / W, 4 / H; sulur(n, (e[0], e[1], 1 - e[0], 1 - e[1]), 30, 2.2); lingkar(n, kotak(e[0], e[1], 1 - e[0], 1 - e[1]), 5)
        k = kapsul(n, e[0] * 2.6, e[1] * 2.6, 1 - e[0] * 2.6, 1 - e[1] * 2.6); bidang(n, k, 0, 0, 4); lingkar(n, kapsul(n, e[0] * 4.4, e[1] * 4.4, 1 - e[0] * 4.4, 1 - e[1] * 4.4), 1.8, PERAKB)
        if n == 'panjang': sulur(n, (.05, .20, .95, .80), 48, 3)
        else: isi(n, n, .5, .5, 404, 112, 40)
        if not tulis: mark(n, 11)
    # persegi di keempat rusuk: surah Al-Ikhlas melingkar
    n = 'persegi'; fill(n, K, 90, 185, 0); bidang(n, kotak(.02, .02, .98, .98), 42, 2.6, 6); bidang(n, oval(.5, .5, .44, .44), 0, 0, 4)
    if tulis: sulam(n, cincin(topeng('ikhlas'), 700, .50), .5, .5, 176, 176, BENANG); lingkar(n, oval(.5, .5, .20, .20), 1.8); sulam(n, topeng('basmalah'), .5, .5, 62, 46, BENANG)
    else: sulur(n, (.12, .12, .88, .88), 40, 2.6); mark(n, 9)
    for n in ('q_akbar',) + MEDALI:
        fill(n, K, 90, 185, 0); bidang(n, lamp_pts(.5, .5, 1, 1, .94), 0 if tulis else 40, 2.8, 7)
        if tulis: isi(n, n, .5, .60, 100, 108, 0); lingkar(n, lamp_pts(.5, .5, 1, 1, .85), 1.6)
        else: mark(n, 7, cy=.60)
    n = 'plat'; fill(n, (206, 159, 64), 140, 85, LG); lingkar(n, kotak(.02, .08, .98, .92), 4, (GD, GD, GL))

    # tirai pintu: angka u, v diukur dari foto sitarah (u dari kiri, v dari atas, 0..1)
    n = 'sitarah'; W, H = 540, 1022; fill(n, K, 90, 185, 0); sulur(n, (.150, .012, .850, .995), 30, 2)
    for x in (.024, .976): sulur(n, (x - .018, .010, x + .018, .995), 20, 1.8)
    sulur(n, (.05, .008, .95, .026), 20, 1.8)
    for x in (.098, .902):
        sulur(n, (x - .046, .028, x + .046, .990), 24, 1.8)
        for v in (.052, .314, .504, .837): bidang(n, oval(x, v, 25 / W, 25 / H), 0, 0, 2.4, PERAKB); isi(n, 's_rabbi', x, v, 34, 34, 17)
        for i, (v0, v1) in enumerate(((.100, .264), (.358, .460), (.548, .664), (.688, .794))):
            bidang(n, kapsul(n, x - .046, v0, x + .046, v1), 0, 0, 2.4, PERAKB); isi(n, f's_k{"k" if x > .5 else "l"}{i + 1}', x, (v0 + v1) / 2, 36, (v1 - v0) * H - 30, 22, putar=True)

    def dua(kunci, v0, v1, w, h, s):
        for sd in (-1, 1): a, b_ = sorted((.5 + sd * .062, .5 + sd * .352)); bidang(n, kapsul(n, a, v0, b_, v1), 0, 0, 2.4, PERAKB); isi(n, kunci + ('k' if sd > 0 else 'l'), .5 + sd * .207, (v0 + v1) / 2, w, h, s)
    dua('s_1', .030, .073, 134, 34, 22); dua('s_4', .287, .336, 138, 42, 22); dua('s_6', .479, .527, 138, 42, 22)
    for v in (.052, .312): bidang(n, oval(.5, v, 24 / W, 24 / H), 0, 0, 2.4, PERAKB); isi(n, 's_hasbi', .5, v, 32, 32, 17)
    bidang(n, kotak(.148, .079, .852, .149), 26, 1.8, 2.4, PERAKB, BENANG); bidang(n, kapsul(n, .158, .083, .842, .145, .4), 0, 0, 2.4, PERAKB); isi(n, 's_2', .5, .114, 340, 56, 28)
    bidang(n, kotak(.148, .155, .852, .282), 27, 2, 2.4, PERAKB, BENANG)
    for u in (.246, .415, .585, .754): bidang(n, lamp_pts(u, .218, .150, .108), 0, 0, 2.4, PERAKB); isi(n, 's_lampu', u, .226, 48, 58, 20, PERAKB)
    bidang(n, kotak(.148, .342, .852, .474), 24, 2, 2.4, PERAKB, BENANG); bidang(n, kapsul(n, .156, .347, .844, .469, .36), 0, 0, 3, PERAKB); isi(n, 's_besar', .5, .408, 336, 108, 34, PERAKB, tanda=11)
    dalam = lambda v: slit_w * max(0, v - slit_v) / (1 - slit_v) + .022      # jarak tepi dalam bidang dari sumbu tirai pada tinggi v
    for sd, k in ((1, 's_ikhlas'), (-1, 's_fath')):
        q = lambda v0, v1, l=.352: [(.5 + sd * l, v0), (.5 + sd * dalam(v0), v0), (.5 + sd * dalam(v1), v1), (.5 + sd * l, v1)]
        bidang(n, q(.532, .680), 26, 2, 2.4, PERAKB, BENANG); u = .5 + sd * .226; bidang(n, oval(u, .606, .118, .118 * W / H), 0, 0, 2.6)
        if tulis: sulam(n, cincin(topeng(k), 640, .46), u, .606, 122, 122, PERAKB)
        else: sulur(n, (u - .10, .606 - .055, u + .10, .606 + .055), 26, 2, PERAKB)
        bidang(n, oval(u, .606, .046, .046 * W / H), 0, 0, 2); isi(n, 'basmalah', u, .606, 38, 30, 22)
        for v0, v1, c in ((.685, .724, 7), (.728, .767, 8), (.771, .809, 9)):
            a, b_ = .5 + sd * (dalam(v1) + .012), .5 + sd * .350; bidang(n, kapsul(n, min(a, b_), v0, max(a, b_), v1), 0, 0, 2.2, PERAKB); isi(n, f's_{c}' + ('k' if sd > 0 else 'l'), (a + b_) / 2, (v0 + v1) / 2, abs(b_ - a) * W - 22, 31, 20)
        a, b_ = .5 + sd * (dalam(.865) + .012), .5 + sd * .350; bidang(n, kapsul(n, min(a, b_), .814, max(a, b_), .862), 0, 0, 2.4, PERAKB); isi(n, 's_10' + ('k' if sd > 0 else 'l'), (a + b_) / 2, .838, abs(b_ - a) * W - 26, 40, 24)
        bidang(n, q(.870, .992, .448), 24, 2, 2.4, PERAKB, BENANG); a, b_ = .5 + sd * (dalam(.985) + .016), .5 + sd * .425
        bidang(n, kapsul(n, min(a, b_), .905, max(a, b_), .982, .25), 0, 0, 2.4, PERAKB); isi(n, 's_11' + ('k' if sd > 0 else 'l'), (a + b_) / 2, .9435, abs(b_ - a) * W - 16, 62, 26)
        garis(n, [(.5, slit_v - .012), (.5 + sd * (slit_w + .012), 1)], 4, PERAKB)          # pelipit di sepanjang tepi belahan
    lingkar(n, kotak(.004, .003, .996, .997), 4, PERAKB); lingkar(n, kotak(.046, .027, .954, .995), 2.4, PERAKB)
    ATLAS[:] = lama
    return B1, B2, B3


def tenun():
    """kain hitam bertenun tulisan dalam pola zigzag, 1 x 1 m (512 px), seperti pada foto 2024"""
    F = Image.new('L', (512, 512), 0); d = ImageDraw.Draw(F); P = 256
    for j in (0, P):
        for y in (0, 46, 92): d.line([(0, j + y), (512, j + y)], fill=190, width=3)
        for kunci, y in (('tenun_1', 25), ('tenun_2', 71)):
            m = topeng(kunci).resize((232, 38), Image.LANCZOS)
            for x in (0, P): F.paste(210, (x + 12, j + y - 19), m)
    f = np.asarray(F, float); yy, xx = np.mgrid[0:512, 0:512]; z = (74 * np.abs(2 * ((xx / P) % 1) - 1)).astype(int); q = f[(yy - z) % 512, xx]
    out = Image.fromarray(q.astype('uint8')); m = topeng('tenun_3').resize((104, 50), Image.LANCZOS)
    for j in (0, P):
        for x in (0, P): out.paste(220, (x + 76, j + 146), m)
    q = np.asarray(out, float) / 255; thread = .5 + .5 * np.sin(2 * np.pi * (xx + yy) / 8); base = 22 + q * 34 + thread * 3
    base -= 9 * np.exp(-(np.minimum(xx, 511 - xx) / 3) ** 2) + 8 * np.exp(-(np.minimum(yy, 511 - yy) / 2) ** 2)      # jahitan antarlembar
    return Image.fromarray(np.clip(np.dstack([base, base * 1.02, base * 1.18]), 0, 255).astype('uint8'))


def simpan(out, slit_v, slit_w):
    """tulis semua gambar ke folder `out`; kembalikan ketiga atlas (untuk letak UV-nya)"""
    teks = json.load(open(os.path.join(KAL, 'teks.json'), encoding='utf8')); kurang = [k for k in teks if not os.path.exists(os.path.join(KAL, 'out', f'{k}.png'))]
    if kurang: raise SystemExit(f'jalankan dulu: bun tools/kaligrafi/topeng.ts (belum ada: {kurang})')
    for nama, tulis in (('tulis', True), ('kosong', False)):
        A = gambar(tulis, slit_v, slit_w)
        for i, a in enumerate(A): a.c.resize((a.n, a.n), Image.LANCZOS).save(os.path.join(out, f'kiswah_{nama}_{i + 1}.webp'), quality=84, method=6)
    tenun().save(os.path.join(out, 'kiswah_tenun.webp'), quality=92, method=6)
    return A
