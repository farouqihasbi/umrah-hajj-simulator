import { BIG_GATES, FENCE_GATES, GATE_SIGNS, MQ, PLAZA, PLAZA_RING, SERVICES, STRIP, fenceRuns, gateDoors, GATE, type Pt, type Rect } from '../config/madinah'
import { BORDES, lantaiNabawi } from '../render/madinah/nabawiTangga'
import { LOW_WALL, fenceLeaves, inPlaza, inService, LEAF_W, mosqueDist, plazaUmbrellas } from '../render/madinah/nabawiModules'
import { GUARD_VEST, makeLook, rng, type Look } from '../render/people/look'
import { pathOf, type CrowdNpc } from './haramCrowd'
import { PRAY_LEN, type PrayTiming } from './haramPrayer'
import { H1 } from './hari1'
import { NABAWI_STEPS } from './madinahMission'
import { MIHRABS } from './nabawiOld'
import { BAQI_TO_HALTE, TO_BAQI } from './ziarahMd'

/**
 * Jamaah tanpa nama di pelataran Masjid Nabawi: duduk bersandar di umpak payung, duduk melingkar, bersaf di atas sajadah menghadap kiblat (selatan), berdiri bercakap-cakap,
 * dan berjalan dari gerbang pagar ke gerbang masjid, ke bangunan layanan, atau menyeberangi pelataran. Jumlah, letak dan jalurnya PENATAAN SIMULASI, jauh di bawah keadaan ramai.
 * Seluruh penghuni disusun sekali dan letaknya fungsi murni dari waktu; yang digambar hanya yang dekat pemain (`ambang`), jadi bebannya tetap walau pelatarannya luas.
 * Tiap kelompok seluruhnya pria atau seluruhnya wanita; yang menuju pintu wanita semuanya wanita, yang menuju pintu lain semuanya pria. Dijaga pelataranNabawi.test.ts.
 */
export type Kelas = 'pria' | 'wanita' | 'petugas'
export interface Warga {
  kelas: Kelas
  /** urutan tampil kelompoknya, 0 sampai 1: makin kecil makin jauh sudah digambar. Petugas 0 */ u: number
  npc: CrowdNpc
  duduk?: boolean
  /** memperagakan salat sunnah sendiri-sendiri */ salat?: PrayTiming
  /** beralas sajadah */ alas?: boolean
}
/** setengah lebar umpak payung (build_nabawi_luar.py: tiang_payung), dan jarak bebas di sekitar jalur misi */
export const UMPAK = 1, BEBAS_MISI = 3.6
/**
 * Imam berdiri di Mihrab Utsmani di dinding kiblat (data/nabawiOld.ts). Jamaah harus di belakangnya, jadi saf dan sajadah hanya ada di utara garis ini;
 * di pelataran selatan, yang letaknya di depan imam, orang hanya duduk bercakap-cakap, berdiri, atau lewat.
 */
export const IMAM_Z = MIHRABS.find((m) => m.id === 'utsmani')!.p[1], SAF_MAX_Z = IMAM_Z - 1.5
/** jari-jari (m) seluruh penghuni tampil, jarak terjauh orang digambar, dan banyaknya orang yang sanggup digambar sekaligus, menurut kualitas grafis */
export const TAMPIL = { lite: { r0: 11, jauh: 85, n: 120 }, low: { r0: 17, jauh: 105, n: 200 }, medium: { r0: 30, jauh: 130, n: 380 }, high: { r0: 40, jauh: 150, n: 560 } } as const
/** penghuni dengan `u` di bawah nilai ini digambar pada jarak `d`: semuanya di dekat pemain, makin jauh makin jarang. `ramai` = kepadatan menurut waktu */
export const ambang = (d: number, r0: number, jauh: number, ramai = 1) => (d > jauh ? -1 : ramai * (d <= r0 ? 1 : Math.pow(r0 / d, 1.5)))
/** pembagian orang yang sanggup digambar: tampilannya tetap, orangnya bergiliran */
export const jatah = (n: number): Record<Kelas, number> => { const petugas = Math.max(4, Math.round(n * 0.05)), wanita = Math.round((n - petugas) * 0.44); return { petugas, wanita, pria: n - petugas - wanita } }
export const CLEANER_NB: Partial<Look> = { female: false, age: 1, outfit: 'koko', cloth: '#2f6f8f', cloth2: '#2f6f8f', idCard: true, sling: false, beard: 0 }
const GUARD: Partial<Look> = { female: false, age: 1, outfit: 'staff', vest: GUARD_VEST, cloth: '#5b6b4a', cloth2: '#2b2f38', idCard: true, sling: false, beard: 0 }
/** tampilan tetap tiap giliran gambar, berurutan petugas, wanita, pria. Petugas bernomor ganjil petugas kebersihan */
export function tampilan(n: number): { kelas: Kelas; look: Look }[] {
  const j = jatah(n), rata = { elder: false, cane: false }
  return (['petugas', 'wanita', 'pria'] as Kelas[]).flatMap((kelas, k) => Array.from({ length: j[kelas] }, (_, i) => ({ kelas, look: makeLook(31000 + k * 5000 + i * 13, 'city', kelas === 'petugas' ? (i % 2 ? CLEANER_NB : GUARD) : { ...rata, female: kelas === 'wanita' }) })))
}

// ---------- petak halangan 1 m ----------
const G0: Pt = [PLAZA.x0 - 20, PLAZA.z0 - 20], NX = PLAZA.x1 - PLAZA.x0 + 40, NZ = STRIP.z1 - PLAZA.z0 + 20
class Petak {
  a = new Uint8Array(NX * NZ)
  kotak(r: Rect, m: number) {
    const x0 = Math.max(0, Math.floor(r.x0 - m - G0[0])), x1 = Math.min(NX - 1, Math.floor(r.x1 + m - G0[0])), z0 = Math.max(0, Math.floor(r.z0 - m - G0[1])), z1 = Math.min(NZ - 1, Math.floor(r.z1 + m - G0[1]))
    for (let j = z0; j <= z1; j++) this.a.fill(1, j * NX + x0, j * NX + x1 + 1)
  }
  bulat(x: number, z: number, r: number) {
    for (let j = Math.floor(z - r); j <= z + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { const p = i - Math.floor(G0[0]), q = j - Math.floor(G0[1]); if (p >= 0 && q >= 0 && p < NX && q < NZ && (i + 0.5 - x) ** 2 + (j + 0.5 - z) ** 2 <= r * r) this.a[q * NX + p] = 1 }
  }
  ruas(a: Pt, b: Pt, r: number) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8); for (let i = 0; i <= n; i++) this.bulat(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, r) }
  isi(x: number, z: number) { const i = Math.floor(x - G0[0]), j = Math.floor(z - G0[1]); return i < 0 || j < 0 || i >= NX || j >= NZ || this.a[j * NX + i] === 1 }
  /** garis lurus dari a ke b tidak mengenai halangan */
  lurus(a: Pt, b: Pt) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let i = 0; i <= n; i++) if (this.isi(a[0] + ((b[0] - a[0]) * i) / (n || 1), a[1] + ((b[1] - a[1]) * i) / (n || 1))) return false; return true }
}
const jarakRuas = (x: number, z: number, a: Pt, b: Pt) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.sqrt((x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2) }
/** jalur misi dan rombongan yang melewati pelataran: tidak ada yang duduk atau berdiri di situ */
export const JALUR_MISI: [Pt, Pt][] = (() => {
  const misi = NABAWI_STEPS.filter((s) => s.zone === 'city').flatMap((s) => s.route as Pt[])
  return [misi, H1.toBus, TO_BAQI, BAQI_TO_HALTE].flatMap((r) => r.slice(1).map((b, i): [Pt, Pt] => [r[i], b]))
})()
export const dekatMisi = (x: number, z: number, m: number = BEBAS_MISI) => JALUR_MISI.some(([a, b]) => jarakRuas(x, z, a, b) < m)

// ---------- yang duduk dan berdiri ----------
const hadap = (p: Pt, q: Pt) => Math.atan2(q[0] - p[0], q[1] - p[1])
/** tempat ini boleh dipakai: di dalam pagar, tidak menempel dinding, tangga, bangunan layanan, celah gerbang, atau jalur misi */
const boleh = (x: number, z: number) => !inService(x, z, 4) && !(x > MQ.x0 && x < MQ.x1 && z > MQ.zNorth && z < MQ.zWing) && !FENCE_GATES.some((g) => Math.hypot(g.x - x, g.z - z) < g.half + 6) && !BORDES.some((b) => x > b.r.x0 - 9 && x < b.r.x1 + 9 && z > b.r.z0 - 9 && z < b.r.z1 + 9) && !dekatMisi(x, z) && inPlaza(x, z, 3) && mosqueDist(x, z) > 5
function diam(r: () => number, U: ReturnType<typeof plazaUmbrellas>): Warga[] {
  const out: Warga[] = [], petak = new Map<string, Pt[]>(), kunci = (x: number, z: number) => `${Math.floor(x / 3)},${Math.floor(z / 3)}`
  /** satu kelompok; ditiadakan seluruhnya bila ada yang letaknya tidak boleh atau terlalu dekat dengan kelompok lain */
  const tambah = (orang: { pos: Pt; ry: number; duduk?: boolean; alas?: boolean; salat?: PrayTiming }[]) => {
    if (!orang.length || !orang.every((o) => boleh(...o.pos) && !(petak.get(kunci(...o.pos)) ?? []).some((q) => Math.hypot(q[0] - o.pos[0], q[1] - o.pos[1]) < 2.4))) return
    const kelas: Kelas = r() < 0.44 ? 'wanita' : 'pria', u = r()
    for (const o of orang) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = kunci(o.pos[0] + i * 3, o.pos[1] + j * 3); petak.set(k, [...(petak.get(k) ?? []), o.pos]) }
    for (const o of orang) out.push({ kelas, u, duduk: o.duduk, alas: o.alas, salat: o.salat, npc: { role: 'berdoa', bob: 0, stand: { pos: o.pos, ry: o.ry } } })
  }
  const kelompok = (cx: number, cz: number) => {
    const jenis = r()
    if (jenis < (cz < SAF_MAX_Z ? 0.34 : 0.72)) {                                        // duduk melingkar
      const n = 3 + Math.floor(r() * 4), a0 = r() * 6, R = 0.45 + n * 0.17
      tambah(Array.from({ length: n }, (_, i) => { const a = a0 + (i * Math.PI * 2) / n, pos: Pt = [cx + Math.cos(a) * R, cz + Math.sin(a) * R]; return { pos, ry: hadap(pos, [cx, cz]), duduk: true } }))
    } else if (jenis < 0.8 && cz < SAF_MAX_Z) {                                  // bersaf di atas sajadah, menghadap kiblat: duduk berzikir, satu dari empat salat sunnah
      const n = 2 + Math.floor(r() * 5)
      tambah(Array.from({ length: n }, (_, i) => ({ pos: [cx + (i - (n - 1) / 2) * 0.86, cz + (r() - 0.5) * 0.08] as Pt, ry: 0, duduk: true, alas: true, salat: r() < 0.25 ? { off: r() * PRAY_LEN, tempo: 0.85 + r() * 0.3, sit: false } : undefined })))
    } else {                                                   // berdiri bercakap-cakap
      const n = 2 + Math.floor(r() * 3), a0 = r() * 6, R = 0.5 + n * 0.08
      tambah(Array.from({ length: n }, (_, i) => { const a = a0 + (i * Math.PI * 2) / n, pos: Pt = [cx + Math.cos(a) * R, cz + Math.sin(a) * R]; return { pos, ry: hadap(pos, [cx, cz]) } }))
    }
  }
  for (const { p: [x, , z] } of U) {
    // bersandar di umpak payung, menghadap ke luar: satu sampai tiga sisi, satu atau dua orang tiap sisi
    const sisi = [0, 1, 2, 3].filter(() => r() < 0.55)
    tambah(sisi.flatMap((k) => { const a = (k * Math.PI) / 2, n = r() < 0.6 ? 2 : 1, d = UMPAK + 0.62; return Array.from({ length: n }, (_, i) => { const t = n === 2 ? (i ? 0.52 : -0.52) : (r() - 0.5) * 0.8; return { pos: [x + Math.sin(a) * d + Math.cos(a) * t, z + Math.cos(a) * d - Math.sin(a) * t] as Pt, ry: a, duduk: true } }) }))
    // tiga kelompok di bawah kain payungnya, di luar lajur jalan di antara payung
    const lewat = Math.floor(r() * 4)
    ;[[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz], i) => { if (i !== lewat) kelompok(x + sx * (5.8 + r() * 1.4), z + sz * (5.8 + r() * 1.4)) })
  }
  // pelataran yang tidak berpayung: marmer di sekeliling masjid dan di tepi pagar
  for (let i = 0; i < 1500; i++) { const x = PLAZA.x0 + r() * (PLAZA.x1 - PLAZA.x0), z = PLAZA.z0 + r() * (PLAZA.z1 - PLAZA.z0); if (boleh(x, z) && !U.some(({ p }) => Math.abs(p[0] - x) < 13 && Math.abs(p[2] - z) < 13)) kelompok(x, z) }
  return out
}
/** petugas berjaga berpasangan di kiri dan kanan gerbang besar masjid, di pelataran di luar tangganya; yang jatuh di celah gerbang pagar ditiadakan */
function jaga(): Warga[] {
  return BIG_GATES.flatMap((g) => { const b = BORDES.find((q) => q.id === g.name)!, d = (g.alongX ? b.r.z1 - b.r.z0 : b.r.x1 - b.r.x0) + 2.4; return [-1, 1].map((s): Warga => { const u = s * (gateDoors(g.kind) * GATE.pitch * 0.5 + 1), pos: Pt = g.alongX ? [g.x + u, g.z + g.out * d] : [g.x + g.out * d, g.z + u]; return { kelas: 'petugas', u: 0, npc: { role: 'keamanan', bob: 0, stand: { pos, ry: g.alongX ? (g.out > 0 ? 0 : Math.PI) : (g.out * Math.PI) / 2 } } } }) }).filter((w) => !FENCE_GATES.some((g) => Math.hypot(g.x - w.npc.stand!.pos[0], g.z - w.npc.stand!.pos[1]) < g.half + 3))
}

// ---------- yang berjalan ----------
interface Ujung { /** titik-titik dari ujung jalan (di dalam pintu, di luar pagar) sampai ke tempat terbuka */ pts: Pt[]; wanita?: boolean; masjid?: boolean }
/** gerbang masjid: dari 4 m di dalam pintu, lurus melewati tangganya */
function pintuMasjid(r: () => number): Ujung[] {
  const wanita = (x: number, z: number) => GATE_SIGNS.some((s) => s.women && Math.hypot(s.x - x, s.z - z) < 1)
  return BORDES.flatMap((b): Ujung[] => {
    const g = BIG_GATES.find((q) => q.name === b.id), cx = (b.r.x0 + b.r.x1) / 2, cz = (b.r.z0 + b.r.z1) / 2, x = b.alongX ? cx : b.out > 0 ? b.r.x0 : b.r.x1, z = b.alongX ? (b.out > 0 ? b.r.z0 : b.r.z1) : cz, d = (b.alongX ? b.r.z1 - b.r.z0 : b.r.x1 - b.r.x0) + 3.4
    const n = g ? gateDoors(g.kind) : 1, kali = g ? n : 2
    return Array.from({ length: kali }, (_, i) => { const u = (g ? (i - (n - 1) / 2) * GATE.pitch : 0) + (r() - 0.5) * 0.5, di = (k: number): Pt => (b.alongX ? [x + u, z + b.out * k] : [x + b.out * k, z + u]); return { pts: [di(-4), di(d)], wanita: wanita(x, z), masjid: true } })
  })
}
/** gerbang pagar: dari luar pagar, lewat tengah celahnya, sampai 7 m di dalam */
function gerbangPagar(r: () => number): Ujung[] {
  return FENCE_GATES.flatMap((g) => {
    // arah ke luar: tegak lurus ruas pagarnya (di tenggara pagarnya menyerong)
    const [p, q] = PLAZA_RING.map((a, i): [Pt, Pt] => [a, PLAZA_RING[(i + 1) % PLAZA_RING.length]]).reduce((m, e) => (jarakRuas(g.x, g.z, ...e) < jarakRuas(g.x, g.z, ...m) ? e : m)), L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L, nz = (p[0] - q[0]) / L
    const sisi = inPlaza(g.x + nx * 3, g.z + nz * 3) ? -1 : 1, a = nx * sisi, b = nz * sisi, luar = g.z > 120 ? 20 : g.x > 190 && g.x < 300 && g.z > -119 ? 14 : 3.4
    return Array.from({ length: g.half > 7 ? 3 : 2 }, () => { const t = (r() - 0.5) * Math.max(0, g.half * 2 - 6.6), di = (k: number): Pt => [g.x + a * k - b * t, g.z + b * k + a * t]; return { pts: [di(luar), di(-7)] } })
  })
}
/** pintu bangunan layanan: lorong di muka utara dan selatannya */
const pintuLayanan = (): Ujung[] => SERVICES.flatMap((v) => [-1, 1].flatMap((s) => [-1, 1].map((k): Ujung => { const x = v.x + (k * 3.4 * v.w) / 15; return { pts: [[x, v.z + s * (v.d / 2 + 0.5)], [x, v.z + s * (v.d / 2 + 4)]] } })))

/** simpul lajur jalan di antara payung (kisi 13 m tanpa letak tiangnya) dan sambungannya */
function jaringan(h: Petak) {
  const L = 13, x0 = 18.8 - 27 * L, z0 = 1 - 33 * L, n = 52, m = 43, buka = new Uint8Array(n * m), sam: number[][] = Array.from({ length: n * m }, () => []), p = (k: number): Pt => [x0 + (k % n) * L, z0 + Math.floor(k / n) * L]
  for (let k = 0; k < n * m; k++) buka[k] = h.isi(...p(k)) ? 0 : 1
  for (let k = 0; k < n * m; k++) for (const q of [(k + 1) % n ? k + 1 : -1, k + n]) if (buka[k] && q >= 0 && q < n * m && buka[q] && h.lurus(p(k), p(q))) { sam[k].push(q); sam[q].push(k) }
  const dekat = (a: Pt) => { let best = -1, bd = 40; for (let k = 0; k < n * m; k++) { if (!buka[k] || !sam[k].length) continue; const q = p(k), d = Math.sqrt((q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2); if (d < bd && h.lurus(a, q)) { bd = d; best = k } } return best }
  /** rute dari a ke b: lebar-dahulu di simpul, lalu belokan yang tidak perlu dibuang */
  return (a: Pt, b: Pt): Pt[] | null => {
    if (h.lurus(a, b)) return [a, b]
    const s = dekat(a), t = dekat(b); if (s < 0 || t < 0) return null
    const dari = new Int32Array(n * m).fill(-1), antre = [s]; dari[s] = s
    for (let i = 0; i < antre.length && dari[t] < 0; i++) for (const q of sam[antre[i]]) if (dari[q] < 0) { dari[q] = antre[i]; antre.push(q) }
    if (dari[t] < 0) return null
    const R: Pt[] = [b]; for (let k = t; ; k = dari[k]) { R.push(p(k)); if (k === s) break } R.push(a); R.reverse()
    const out: Pt[] = [a]; for (let i = 0; i < R.length - 1;) { let j = R.length - 1; while (j > i + 1 && !h.lurus(R[i], R[j])) j--; out.push(R[j]); i = j }
    return out
  }
}
function berjalan(r: () => number, h: Petak): Warga[] {
  const rute = jaringan(h), M = pintuMasjid(r), F = gerbangPagar(r), L = pintuLayanan(), out: Warga[] = []
  const ujung = (u: Ujung) => u.pts[u.pts.length - 1]
  /** salah satu dari `k` ujung yang terdekat dari a */
  const dekat = (a: Pt, daftar: Ujung[], k: number) => daftar.map((u) => ({ u, d: (ujung(u)[0] - a[0]) ** 2 + (ujung(u)[1] - a[1]) ** 2 })).sort((p, q) => p.d - q.d)[Math.floor(r() * Math.min(k, daftar.length))].u
  const jalan = (A: Ujung, B: Ujung, rombong: number) => {
    const t = rute(ujung(A), ujung(B)); if (!t) return
    const pts = [A.pts[0], ...t, B.pts[0]], len = pathOf(pts, 1, 0, 0).len
    if (len < 25) return
    for (let i = 0; i < rombong; i++) {
      const kelas: Kelas = A.wanita || B.wanita ? 'wanita' : A.masjid || B.masjid ? 'pria' : r() < 0.44 ? 'wanita' : 'pria', u = r(), v = 0.75 + r() * 0.55, s0 = r() * 2, side = 0.15 + r() * 0.2, kawan = r() < 0.45
      // berdua: yang kedua di sampingnya, sedikit di belakang
      for (let k = 0; k < (kawan ? 2 : 1); k++) out.push({ kelas, u, npc: { role: 'gerbang', bob: r() * 6, path: pathOf(pts, v, s0 - (k * 0.5) / len, side + k * 0.72) } })
    }
  }
  for (const f of F) jalan(f, dekat(ujung(f), M, 9), 6)
  for (const m of M) { jalan(m, dekat(ujung(m), F, 14), 6); jalan(m, dekat(ujung(m), L, 10), 3) }
  F.forEach((f, i) => { if (i % 2) jalan(f, F[Math.floor(r() * F.length)], 6); else jalan(f, dekat(ujung(f), L, 4), 4) })
  // petugas kebersihan menyusuri pelataran
  for (let i = 0; i < 24; i++) { const a = F[Math.floor(r() * F.length)], t = rute(ujung(a), ujung(L[Math.floor(r() * L.length)])); if (t && t.length > 1) out.push({ kelas: 'petugas', u: 0.3, npc: { role: 'kebersihan', bob: r() * 6, path: pathOf(t, 0.6, r() * 2, 0.2) } }) }
  return out
}
/** semua halangan bagi yang berjalan, termasuk orang yang duduk dan berdiri */
function halangan(D: Warga[], U: ReturnType<typeof plazaUmbrellas>): Petak {
  const h = new Petak()
  for (const { a, b } of fenceRuns()) h.ruas(a, b, 2.2)
  for (const { p, ry = 0 } of fenceLeaves()) h.ruas([p[0], p[2]], [p[0] + Math.cos(ry) * LEAF_W, p[2] - Math.sin(ry) * LEAF_W], 1.4)
  h.kotak({ x0: MQ.x0, x1: MQ.x1, z0: MQ.zNorth, z1: MQ.zWing }, 2); h.kotak({ x0: MQ.oldX0, x1: MQ.oldX1, z0: MQ.zWing, z1: MQ.zQibla }, 2); h.kotak(LOW_WALL, 1.6)
  for (const b of BORDES) { h.kotak(b.r, 1.6); if (b.landai) h.ruas(b.landai.dari, b.landai.ke, 2.2) }
  for (const v of SERVICES) h.kotak({ x0: v.x - v.w / 2, x1: v.x + v.w / 2, z0: v.z - v.d / 2, z1: v.z + v.d / 2 }, 2)
  for (const { p } of U) h.bulat(p[0], p[2], 3)
  for (const w of D) h.bulat(...w.npc.stand!.pos, 2.1)
  return h
}

let simpan: Warga[] | null = null
/** seluruh penghuni pelataran; disusun sekali */
export function pelataranNabawi(): Warga[] {
  if (simpan) return simpan
  const r = rng(20270102), U = plazaUmbrellas(), D = [...diam(r, U), ...jaga()]
  return (simpan = [...D, ...berjalan(r, halangan(D, U))])
}
/** pemain cukup dekat ke pelataran untuk melihat penghuninya */
export const dekatPelataran = (x: number, z: number, m = 110) => x > PLAZA.x0 - m && x < PLAZA.x1 + m && z > PLAZA.z0 - m && z < STRIP.z1 + m
/** tinggi lantai orang yang berjalan: naik tangga di depan gerbang masjid */
export const tinggiPelataran = lantaiNabawi
