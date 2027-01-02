# Langkah kaki orang berjalan: tumit mendarat, telapak rata, tumit terangkat, ujung jari menolak, lalu kaki diayun. Dipakai build_human.py untuk klip tokoh, dan
#
#   python tools/blender/langkah.py
#
# menulis src/game/data/langkah.json untuk kerumunan (sudut paha, lutut dan telapak sebagai deret Fourier, dibaca render/people/gait.ts).
#
# Selama menapak, telapaknya mundur dengan laju tetap sebesar laju jalannya, jadi tidak tergelincir di lantai. Panjang langkah, bagian waktu menapak dan miring telapak
# dipilih supaya sudut sendinya mendekati orang berjalan biasa (paha sekitar 35 derajat ke depan dan 15 ke belakang, lutut paling tekuk 56 saat diayun). PERKIRAAN, bukan rekaman gerak.
import json
import math
import os

import numpy as np

# sendi pada bidang samping tokoh [ke depan, ke atas], meter; sama dengan HJ, KN, AN, TO di build_human.py
HIP, KNEE, ANKLE, BALL, HEEL, TIP = (np.array(p) for p in ((0, .885), (.008, .475), (-.022, .085), (.118, .014), (-.068, 0.), (.185, .004)))
T1, T2 = float(np.linalg.norm(KNEE - HIP)), float(np.linalg.norm(ANKLE - KNEE))
#: panjang satu langkah ganda (m), bagian waktu menapak. `KERUMUNAN` = langkah penuh kerumunan; tiap orang memakai sebagian darinya (gait.ts)
BIASA, KERUMUNAN = 1.25, 1.25


def naik(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)


def putar(v, q): c, s = math.cos(q), math.sin(q); return np.array([v[0] * c - v[1] * s, v[0] * s + v[1] * c])


def telapak(p, L, tapak=.62, jari=True, datar=False):
    """letak mata kaki [ke depan dari pinggul, atas] dan miring telapak (radian, + = ujung jari naik) pada bagian langkah `p` (0 = tumit mendarat).
    `jari` = ujung jari menekuk saat menolak; tanpa itu telapaknya kaku dan bertumpu lebih dekat ke ujungnya. `datar` = langkah lansia: telapak hampir rata. `tapak` di bawah .6 = jalan cepat: kaki mendarat lebih dekat ke bawah badan dan menolak lebih jauh di belakang"""
    p %= 1; r = L / BIASA; cepat = max(0, .6 - tapak); mendarat = .33 * min(1, r) * (.45 if datar else 1); tolak = (.95 if jari else .62) * min(1, r) ** .6 * (.6 if datar else 1) + cepat * 3.2; x0 = L * (.25 - cepat * .75)
    if p <= tapak:
        q = mendarat * (1 - naik(0, .10, p)) - tolak * naik(tapak * .66, tapak * 1.10, p) ** 1.3
        sumbu = (HEEL if q > 0 else BALL if jari else BALL * .35 + TIP * .65) * [1, 0] - ANKLE * [1, 0]
        return np.array([x0 - L * p, 0]) + sumbu + putar([0, ANKLE[1]] - sumbu, q), q
    u = (p - tapak) / (1 - tapak); k = 1 - tapak; e = 1e-4; A, qa = telapak(tapak, L, tapak, jari, datar); B, qb = telapak(0, L, tapak, jari, datar)
    va = (A - telapak(tapak - e, L, tapak, jari, datar)[0]) / e * k; vb = np.array([-L * k, -.02])
    P = (2 * u**3 - 3 * u**2 + 1) * A + (u**3 - 2 * u**2 + u) * va + (3 * u**2 - 2 * u**3) * B + (u**3 - u**2) * vb; P[1] += .034 * (16 * (u * (1 - u))**2)
    return P, qa * (1 - naik(-.1, .60, u)) + qb * naik(.40, .95, u)


def pinggul(L, tapak=.62, jari=True, datar=False, n=96):
    """naik-turunnya pinggul (m, paling tinggi 0) pada `n` bagian langkah: terendah saat kedua kaki menapak, setinggi mungkin tanpa kaki harus memanjang"""
    a = .019 * min(1, L / BIASA)**2; z = np.array([-a * math.cos(4 * math.pi * (i / n - .02)) for i in range(n)]); d = 0
    for i in range(n):
        for p in (i / n, i / n + .5):
            P, _ = telapak(p, L, tapak, jari, datar)
            if p % 1 <= tapak: d = min(d, P[1] + math.sqrt(((T1 + T2) * .9985)**2 - P[0]**2) - HIP[1] - z[i])
    return np.minimum(z + d, 0)


#: berlari kecil: bagian waktu satu kaki menapak (kurang dari setengah, jadi di antara dua langkah kedua kaki melayang) dan tinggi angkat kaki saat diayun (m)
TAPAK_LARI, ANGKAT_LARI = .34, .17


def telapak_lari(p, L, tapak=TAPAK_LARI, angkat=ANGKAT_LARI):
    """sama dengan `telapak`, untuk berlari: kaki mendarat hampir rata, cepat menolak, lalu tumitnya naik ke belakang sebelum lutut dibawa ke depan"""
    p %= 1; x0 = L * tapak * .40
    if p <= tapak:
        q = .14 * (1 - naik(0, .06, p)) - 1.05 * naik(tapak * .42, tapak * 1.12, p) ** 1.25; sumbu = (HEEL if q > 0 else BALL) * [1, 0] - ANKLE * [1, 0]
        return np.array([x0 - L * p, 0]) + sumbu + putar([0, ANKLE[1]] - sumbu, q), q
    u = (p - tapak) / (1 - tapak); k = 1 - tapak; e = 1e-4; A, qa = telapak_lari(tapak, L, tapak); B, qb = telapak_lari(0, L, tapak); va = (A - telapak_lari(tapak - e, L, tapak)[0]) / e * k * [.55, .8]; vb = np.array([-L * k * .55, -.25])
    P = (2 * u**3 - 3 * u**2 + 1) * A + (u**3 - 2 * u**2 + u) * va + (3 * u**2 - 2 * u**3) * B + (u**3 - u**2) * vb; b = (u / .40)**1.6 * ((1 - u) / .60)**2.4; P[1] += angkat * b
    return P, qa * (1 - naik(.20, .85, u)) + qb * naik(.55, .97, u)


def pinggul_lari(L, tapak=TAPAK_LARI, n=96):
    """pinggul terendah di tengah tapak (lutut meredam) dan tertinggi saat melayang"""
    z = np.array([-.052 - .034 * math.cos(4 * math.pi * (i / n - tapak / 2)) for i in range(n)]); d = 0
    for i in range(n):
        P, _ = telapak_lari(i / n, L, tapak)
        if i / n <= tapak: d = min(d, P[1] + math.sqrt(max(0, ((T1 + T2) * .9985)**2 - P[0]**2)) - HIP[1] - z[i], P[1] + math.sqrt(max(0, ((T1 + T2) * .9985)**2 - P[0]**2)) - HIP[1] - z[(i + n // 2) % n])
    return z + d


def sendi(P, z):
    """sudut paha (+ = ke depan), tekuk lutut, dari pose diam, supaya mata kaki sampai di `P` dengan pinggul turun `z`"""
    d = P - (HIP + [0, z]); D = min(float(np.linalg.norm(d)), (T1 + T2) * .9995); k = math.pi - math.acos(max(-1, min(1, (T1 * T1 + T2 * T2 - D * D) / (2 * T1 * T2))))
    th = math.atan2(d[0], -d[1]) + math.asin(min(1, T2 * math.sin(k) / D)); a = math.atan2(*(KNEE - HIP) * [1, -1]); b = math.atan2(*(ANKLE - KNEE) * [1, -1])
    return th - a, k - (a - b)


TAPAK_TONGKAT = .52


def tongkat(p):
    """ujung tongkat sepanjang langkah kaki kiri: letak ke depan (bagian dari panjang langkah) dan tinggi angkatnya (0-1); sama dengan `caneStep` di gait.ts"""
    c = TAPAK_TONGKAT; q = (p - .04) % 1
    if q <= c: return c / 2 - q, 0
    u = (q - c) / (1 - c); m = -(1 - c); return (2*u**3 - 3*u**2 + 1) * -c / 2 + (u**3 - 2*u**2 + u) * m + (3*u**2 - 2*u**3) * c / 2 + (u**3 - u**2) * m, 16 * (u * (1 - u))**2


def kerumunan(n=96, suku=4):
    z = pinggul(KERUMUNAN, jari=False, n=n); R = []
    for i in range(n): P, q = telapak(i / n, KERUMUNAN, jari=False); R.append((*sendi(P, z[i]), q))
    F = np.fft.rfft(np.array(R), axis=0) / n; F[1:] *= 2
    # a0, lalu pasangan (cos, sin) tiap suku; fase 0 = tumit mendarat
    return {k: [round(float(F[0, j].real), 4)] + [round(float(v), 4) for s in range(1, suku + 1) for v in (F[s, j].real, -F[s, j].imag)] for j, k in enumerate(('paha', 'lutut', 'telapak'))}


if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'game', 'data', 'langkah.json'); d = dict(panjang=KERUMUNAN, tapak=.62, **kerumunan())
    json.dump(d, open(out, 'w', encoding='utf8', newline='\n'), separators=(',', ':')); print(d)
