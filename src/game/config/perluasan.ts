import { KA_EXT, MAIN_OUTER, distPoly, distSeg, inPoly, type Pt } from './haram'
import { holesIn } from './haramStairs'
import { COURTS, COURT, KA_DOME, KA_LIFT, KA_U, KA_Y, NAVE, courtRect, kaRy, kutub, nearKaEsc, terhadap } from './perluasanDasar'

/** Denah Perluasan Raja Abdullah: tiang, ruang kosong, pintu, dinding dan jembatan. Kerangka dan sumbernya di config/perluasanDasar.ts */

/** tingkat atas gedung (atap 42 m, peta way 967545704, disederhanakan ±2,6 m); di luarnya atap 35,5 m */
export const KA_TOP: Pt[] = [[16, -219], [-7, -220], [-8, -252], [-69, -243], [-126, -219], [-182, -176], [-219, -128], [-230, -105], [-201, -91], [-209, -71], [-349, -125], [-373, -131], [-363, -157], [-337, -147], [-285, -234], [-305, -251], [-288.5, -267.2], [-268, -253], [-219, -293], [-226, -303], [-231, -300], [-235, -306], [-193, -333], [-186, -320], [-180, -325], [-177, -320], [-130, -344], [-139, -368], [-114, -377], [-106, -350], [-66, -360], [-4, -367], [-5, -394], [24, -393], [20, -369]]
export const inKa = (x: number, z: number) => inPoly(x, z, KA_EXT)

// ---------- ruang kosong yang menembus lantai atas ----------
const D = KA_DOME, sq = D.half
/** lorong kehormatan dan persegi kubahnya sebagai satu bukaan */
export const NAVE_HOLE: Pt[] = [
  [NAVE.r0, -NAVE.half], [NAVE.r0, NAVE.half], [D.r - sq, NAVE.half], [D.r - sq, sq], [D.r + sq, sq], [D.r + sq, NAVE.half],
  [NAVE.r1, NAVE.half], [NAVE.r1, -NAVE.half], [D.r + sq, -NAVE.half], [D.r + sq, -sq], [D.r - sq, -sq], [D.r - sq, -NAVE.half],
].map(([r, s]) => kutub(r, 0, s))
export const domeRect = (half: number = sq): Pt[] => [kutub(D.r - half, 0, -half), kutub(D.r - half, 0, half), kutub(D.r + half, 0, half), kutub(D.r + half, 0, -half)]
export const kaVoids = (): Pt[][] => [NAVE_HOLE, ...COURTS.map((c) => courtRect(c))]
/** semua lubang di pelat lantai atas perluasan */
export const kaHoles = (): Pt[][] => [...kaVoids(), ...holesIn('perluasan'), KA_LIFT.shaft]
/** di atas ruang kosong (tidak berlantai di lantai atas), dengan kelonggaran `pad` */
export function inVoid(x: number, z: number, pad = 0): boolean {
  const { r, s } = terhadap(0, x, z), t = Math.abs(s)
  if (t < NAVE.half + pad && r > NAVE.r0 - pad && r < NAVE.r1 + pad) return true
  if (t < sq + pad && Math.abs(r - D.r) < sq + pad) return true
  return COURTS.some((c) => { const q = terhadap(c.a, x, z); return Math.abs(q.s) < COURT.u + pad && Math.abs(q.r - c.r) < COURT.v + pad })
}

// ---------- tiang ----------
/**
 * Baris tiang adalah lingkaran berpusat Ka'bah tiap 10 m; di tiap baris tiang berdiri tiap dua satuan sudut, dan tiap satu satuan sejak jarak 300 m supaya
 * bentangnya tetap 7 sampai 14 m. Lima poros radial (0, ±18, ±24 satuan) bebas tiang. PERKIRAAN: Al-Watan 1178244 menyebut lebih dari 1.500 tiang tanpa jaraknya.
 */
export const KA_ROWS = Array.from({ length: 17 }, (_, i) => 213 + i * 10)
export const KA_AXES = [0, -24, -18, 18, 24]
export interface KaCol { p: Pt; ry: number; r: number; /** nomor sudut; tiang tepi lorong kehormatan ±0,5 */ k: number }
let COLS: KaCol[] | null = null
export function kaColumns(): KaCol[] {
  if (COLS) return COLS
  const out: KaCol[] = [], ok = ([x, z]: Pt) => inKa(x, z) && distPoly(x, z, KA_EXT) > 3 && !inVoid(x, z, 0.6) && !nearKaEsc(x, z, 1.5, 6)
  for (const r of KA_ROWS) {
    for (const k of [-0.5, 0.5]) { const p = kutub(r, 0, Math.sign(k) * NAVE.col); if (ok(p)) out.push({ p, ry: kaRy(0), r, k }) }
    for (let k = -28; k <= 28; k++) {
      if ((r < 300 && k % 2 === 0) || KA_AXES.includes(k)) continue
      const p = kutub(r, k * KA_U), s = Math.abs(terhadap(0, ...p).s)
      if (s > NAVE.col + 5 && ok(p)) out.push({ p, ry: kaRy(k * KA_U), r, k })
    }
  }
  return (COLS = out)
}
/** pasangan tiang bertetangga yang dihubungkan lengkung: sepanjang jari-jari (selalu 10 m) dan sepanjang lingkaran */
export function kaSpans(): [Pt, Pt][] {
  const cols = kaColumns(), out: [Pt, Pt][] = []
  const free = (a: Pt, b: Pt) => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return !inVoid(x, z) && !nearKaEsc(x, z, 0.6) }
  for (const r of KA_ROWS) {
    const row = cols.filter((c) => c.r === r).sort((a, b) => a.k - b.k)
    row.forEach((c, i) => {
      const n = row[i + 1], up = cols.find((q) => q.r === r + 10 && q.k === c.k)
      if (n) { const d = Math.hypot(n.p[0] - c.p[0], n.p[1] - c.p[1]); if (d > 5 && d < 18 && free(c.p, n.p)) out.push([c.p, n.p]) }
      if (up && free(c.p, up.p)) out.push([c.p, up.p])
    })
  }
  return out
}

// ---------- pintu dan jembatan ----------
/** titik tempat jari-jari bersudut `a` memotong garis luar `poly`: yang terdekat atau yang terjauh dari Ka'bah */
export function rayHit(poly: Pt[], a: number, far = false): { p: Pt; r: number } {
  const [dx, dz] = kutub(1, a), hits: number[] = []
  poly.forEach((q, i) => {
    const n = poly[(i + 1) % poly.length], ex = n[0] - q[0], ez = n[1] - q[1], den = dx * ez - dz * ex
    if (Math.abs(den) < 1e-9) return
    const r = (q[0] * ez - q[1] * ex) / den, t = (q[0] * dz - q[1] * dx) / den
    if (r > 0 && t >= 0 && t < 1) hits.push(r)
  })
  const r = far ? Math.max(...hits) : Math.min(...hits)
  return { p: kutub(r, a), r }
}
export interface KaOpening { id: string; p: Pt; a: number; r: number; half: number; y0: number; y1: number }
/** setengah lebar dinding yang dibuka di pintu biasa; bingkai lengkungnya (modul `ra_pintu`) selebar 10 m menutup tepinya */
export const DOOR = { half: 4.4, h: 9.9, clear: 3.7 } as const
const door = (id: string, a: number, far: boolean, y0 = 0): KaOpening => { const { p, r } = rayHit(KA_EXT, a, far); return { id, p, a, r, half: DOOR.half, y0, y1: y0 + DOOR.h } }
/** pintu lantai dasar di ujung poros: lima di sisi Ka'bah, dua di sisi luar (peta memuat 79 pintu bernomor, 101 sampai 179). Poros -24 berakhir di bawah jembatan, jadi pintunya di -22 */
export const KA_DOORS: KaOpening[] = [...[0, -22, -18, 18, 24].map((k) => door(`s${k}`, k * KA_U, false)), door('u-18', -18 * KA_U, true), door('u18', 18 * KA_U, true)]
/** Gerbang Raja Abdullah: tiga pintu bersebelahan, tinggi 13 m dan lebar 7 m tiap pintu (Al-Madina 933973; tiga pintu: Al Jazeera 2026-05-25) */
export const KA_GATE = { half: 11.5, h: 13, leaf: 7, pier: 1 } as const
/** tiga jembatan ke lantai atas masjid lama (peta: way 620454092, 620454084, 620454089, mulai 9,5 m); lebarnya di permainan 10 m dari ±14 m */
export const BRIDGE = { half: 5, h: 9.6 } as const
export interface Bridge { id: string; a: number; r0: number; r1: number; main: Pt; ka: Pt }
export const KA_BRIDGES: Bridge[] = ([['timur', -34.6], ['tengah', -15], ['barat', 14.6]] as const).map(([id, a]) => {
  const m = rayHit(MAIN_OUTER, a, true), k = rayHit(KA_EXT, a)
  return { id, a, r0: m.r, r1: k.r, main: m.p, ka: k.p }
})
export const inBridge = (x: number, z: number, pad = 0) => KA_BRIDGES.some((b) => { const { r, s } = terhadap(b.a, x, z); return Math.abs(s) < BRIDGE.half + pad && r > b.r0 - 0.5 && r < b.r1 + 0.5 })
export const kaOpenings = (gate: Pt): KaOpening[] => [
  ...KA_DOORS, ...KA_BRIDGES.map((b): KaOpening => ({ id: b.id, p: b.ka, a: b.a, r: b.r1, half: DOOR.half, y0: KA_Y.upper, y1: KA_Y.upper + DOOR.h })),
  { id: 'gerbang', p: gate, a: 0, r: Math.hypot(...gate), half: KA_GATE.half, y0: 0, y1: 16 },
]

/** garis luar dipotong di semua bukaan; tiap bukaan juga dikembalikan sebagai ruas dindingnya sendiri, untuk menutup bagian di bawah dan di atasnya */
export function cutWalls(openings: KaOpening[]): { runs: [Pt, Pt][]; gaps: { o: KaOpening; run: [Pt, Pt] }[] } {
  const runs: [Pt, Pt][] = [], gaps: { o: KaOpening; run: [Pt, Pt] }[] = []
  const side = (o: KaOpening) => KA_EXT.reduce((b, a, i) => { const d = distSeg(...o.p, a, KA_EXT[(i + 1) % KA_EXT.length]); return d < b.d ? { i, d } : b }, { i: 0, d: Infinity }).i
  const at = openings.map((o) => ({ o, i: side(o) }))
  KA_EXT.forEach((a, i) => {
    const b = KA_EXT[(i + 1) % KA_EXT.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, q = (t: number): Pt => [a[0] + ux * t, a[1] + uz * t]
    let t0 = 0
    for (const { o, c } of at.filter((v) => v.i === i).map((v) => ({ o: v.o, c: (v.o.p[0] - a[0]) * ux + (v.o.p[1] - a[1]) * uz })).sort((m, n) => m.c - n.c)) {
      const lo = Math.max(0, c - o.half), hi = Math.min(len, c + o.half)
      if (lo > t0 + 0.05) runs.push([q(t0), q(lo)])
      gaps.push({ o, run: [q(lo), q(hi)] }); t0 = Math.max(t0, hi)
    }
    if (len > t0 + 0.05) runs.push([q(t0), b])
  })
  return { runs, gaps }
}

// ---------- yang tertutup gedung ini, jadi tidak perlu digambar ----------
/** sedalam ini dari Ka'bah (m) pemain sudah lewat pintu-pintu di sisi Ka'bah, dan setinggi ini pandangan masih di bawah atap gedung */
export const TUTUP = { r: 215, y0: -2, y1: 25, mataf: 95 } as const
/** di dalam gedung, menjauh dari pintu sisi Ka'bah */
export const dalamPerluasan = (x: number, y: number, z: number) => y > TUTUP.y0 && y < TUTUP.y1 && Math.hypot(x, z) > TUTUP.r && inKa(x, z)
/** garis lurus dari titik ini ke `p` melewati gedung */
const terhalang = (x: number, z: number, p: Pt) => { for (let i = 1; i < 40; i++) if (inKa(x + ((p[0] - x) * i) / 40, z + ((p[1] - z) * i) / 40)) return true; return false }
const PINTU_DALAM: Pt[] = [...KA_DOORS.filter((d) => d.id[0] === 's').map((d) => d.p), ...KA_BRIDGES.map((b) => b.ka)]
/** garis lurus dari titik ini ke `p` lewat sebuah pintu sisi Ka'bah atau ujung jembatan. Lorong kehormatan segaris dengan Gerbang Al-Quds dan Ka'bah, jadi dari sana Mataf memang terlihat */
export const lewatPintu = (x: number, z: number, p: Pt, pad = 1) => PINTU_DALAM.some((q) => distSeg(q[0], q[1], [x, z], p) < DOOR.half + pad)
/** di dalam gedung, atau di pelataran utara dengan gedung ini di antaranya (tengah dan kedua tepi Mataf) */
export function dibalikPerluasan(x: number, y: number, z: number): boolean {
  if (dalamPerluasan(x, y, z)) return true
  const r = Math.hypot(x, z)
  if (y < TUTUP.y0 || y > TUTUP.y1 || r < 300 || inKa(x, z)) return false
  return ([-1, 0, 1] as const).every((k) => terhalang(x, z, [(k * TUTUP.mataf * -z) / r, (k * TUTUP.mataf * x) / r]))
}
/**
 * Garis pandang dari kamera ke benda berjari-jari `pad` di `p` menembus bukaan dinding `run`. Kelonggarannya mengecil bila bukaannya dekat ke kamera, seperti bayangan
 * benda itu di bidang dinding. Di ambang bukaan semuanya terlihat; benda yang sesisi dengan kamera tidak terlihat LEWAT bukaan ini.
 */
export function lewatBukaan(x: number, z: number, p: Pt, pad: number, [a, b]: [Pt, Pt]): boolean {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len
  const dc = (x - a[0]) * uz - (z - a[1]) * ux, dp = (p[0] - a[0]) * uz - (p[1] - a[1]) * ux
  const di = (t: number, lega: number) => Math.abs((x + (p[0] - x) * t - a[0]) * ux + (z + (p[1] - z) * t - a[1]) * uz - len / 2) < len / 2 + lega
  if (Math.abs(dc) < 1.5) return di(0, 1.5)
  if (Math.abs(dp) < pad) return di(1, pad)
  if (dc * dp > 0) return false
  const t = dc / (dc - dp)
  return di(t, 0.5 + pad * t)
}
/**
 * Benda setinggi `y` di (x, z) terlihat dari kamera di lantai lain: garis pandangnya menembus pelat lantai atas tepat di ruang kosong (lorong kehormatan, kubah, halaman) atau di lubang
 * eskalator, dengan kelonggaran `pad`. Benda yang selantai dengan kamera selalu lolos.
 */
export function lewatRuangKosong(cx: number, cy: number, cz: number, x: number, y: number, z: number, pad = 0.5): boolean {
  if (cy > KA_Y.upper === y > KA_Y.upper) return true
  const t = (KA_Y.upper - cy) / (y - cy), px = cx + (x - cx) * t, pz = cz + (z - cz) * t
  return inVoid(px, pz, pad) || nearKaEsc(px, pz, pad)
}
/** kamera di pelataran utara, setinggi orang: dinding batunya menutup isi gedung selain yang segaris dengan gerbang atau pintu. Dari atas (y > 20), dari dalam, dan dari sisi masjid lama tidak ada yang disembunyikan */
export const diLuarUtara = (x: number, y: number, z: number) => y < 20 && z < 0 && Math.hypot(x, z) > 345 && !inKa(x, z)
