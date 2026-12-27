import type { Pt } from '../config/haram'
import { MEN_ROWS, SAF_GAP, WOMEN_FROM, inSector, sectorHalf } from '../config/haramPrayer'
import { kaColumns } from '../config/perluasan'
import { KA_LIFT, KA_Y, kaRy, kutub, terhadap } from '../config/perluasanDasar'
import { KA_SALAT, KA_SALAT_ATAS, KA_SECTORS, KA_SECTORS_ATAS } from '../config/perluasanSalat'
import { distSeg } from '../config/haram'
import { FACILITIES } from './haramFacilities'
import { SEKAT, SIGN, facGap, layScreens, type HangSign, type Placed } from './haramInterior'
import { layCarpets, type Carpet } from './haramKarpet'
import { HARAM_NAV } from './haramNav'
import { KERETA } from './haramPerlengkapan'
import { zoneSlots, type PraySlot } from './haramPrayer'
import { kaBlocked } from './perluasan'

/**
 * Isi ruang salat Perluasan Raja Abdullah: karpet, sekat, rak mushaf, wadah Zamzam, papan, dan tempat di saf. Letak dan jumlahnya PENATAAN SIMULASI.
 * Semua fungsi menerima lantai: 0 lantai dasar (bila kosong), 1 lantai atas.
 */
export type Lantai = 0 | 1
/** hasil `f` untuk tiap lantai, dihitung sekali saat pertama dipakai */
function perLantai<T>(f: (l: Lantai) => T) { const v: Partial<Record<Lantai, T>> = {}; return (l: Lantai = 0): T => (v[l] ??= f(l)) }
const COLS = kaColumns(), AT = COLS.map((c) => c.p)
const SEKTOR = [KA_SECTORS, KA_SECTORS_ATAS] as const, SALAT = [KA_SALAT, KA_SALAT_ATAS] as const, Y = [0, KA_Y.upper] as const
const naik = <T extends Placed>(list: T[], l: Lantai): T[] => (l ? list.map((q) => ({ ...q, p: [q.p[0], q.p[1] + Y[l], q.p[2]] })) : list)
/** ruas yang dilalui orang di gedung ini, tiap lantai */
export const kaWalks = perLantai((l): [Pt, Pt][] => HARAM_NAV.edges.flatMap((e) => {
  const a = HARAM_NAV.nodes.find((n) => n.id === e.a), b = HARAM_NAV.nodes.find((n) => n.id === e.b), far = (p: Pt) => Math.hypot(...p) > 200 && p[1] < 0
  return a && b && (a.floor ?? 0) === l && (b.floor ?? 0) === l && far(a.pos as Pt) && far(b.pos as Pt) ? [[a.pos as Pt, b.pos as Pt] as [Pt, Pt]] : []
}))
const walkGap = (x: number, z: number, l: Lantai) => Math.min(...kaWalks(l).map(([a, b]) => distSeg(x, z, a, b)))
/** jarak bebas: alas pilar selebar 1,82 m; tempat salat dari pilar, jalur orang, fasilitas dan lift */
const GAP = { carpet: 0.98, screen: 1.2, col: 1.5, walk: 2.5, fac: 1.5, lift: 6 } as const

export const kaCarpets = perLantai((l): Carpet[] => naik(layCarpets(SEKTOR[l], AT, GAP.carpet), l))
export const kaPrayOk = (x: number, z: number, l: Lantai = 0) => !kaBlocked(x, z, l) && AT.every(([a, b]) => Math.hypot(a - x, b - z) >= GAP.col) && walkGap(x, z, l) >= GAP.walk && facGap(x, z, l) >= GAP.fac && Math.hypot(x - KA_LIFT.stand[0], z - KA_LIFT.stand[1]) >= GAP.lift
/** dua dari tiga orang mengisi saf terdepan yang masih kosong dari tengah; yang ketiga memilih tempat lain di area itu, supaya orangnya tidak menumpuk di satu titik */
function campur(list: PraySlot[]): PraySlot[] {
  const sisa = [...list], out: PraySlot[] = []
  for (let i = 0; sisa.length; i++) out.push(...sisa.splice(i % 3 === 2 ? (i * 37) % sisa.length : 0, 1))
  return out
}
/** tempat di saf: berselang-seling antararea dan antara saf pria dan wanita (satu dari tiga wanita) */
export const kaSlots = perLantai((l): PraySlot[] => {
  const ok = (x: number, z: number) => kaPrayOk(x, z, l), z = SEKTOR[l].map((s) => ({ men: campur(zoneSlots(s, false, ok, kaCarpets(l))), women: campur(zoneSlots(s, true, ok, kaCarpets(l))) })), out: PraySlot[] = [], most = Math.max(...z.flatMap((q) => [q.men.length, q.women.length]))
  for (let i = 0; i < most; i++) for (const q of z) for (const p of [q.men[2 * i], q.men[2 * i + 1], q.women[i]]) if (p) out.push(p)
  return out
})
/** sekat kisi di antara saf pria dan saf wanita */
export const kaScreens = perLantai((l): Placed[] => naik(layScreens(SEKTOR[l], AT, GAP.screen, (x, z) => walkGap(x, z, l) > GAP.walk && !kaBlocked(x, z, l)), l))

/** rak mushaf di semua pilar sekitar area karpet, di muka yang membelakangi Ka'bah. Modulnya dibuat untuk tiang 0,9 m; pilar di sini 1,5 m, jadi digeser keluar 0,3 m */
export const kaRacks = perLantai((l): Placed[] => naik(COLS.filter(({ p }) => SEKTOR[l].some((s) => inSector(s, ...p, 4))).map(({ p, ry }) => { const q = ry + Math.PI; return { p: [p[0] + Math.sin(q) * 0.3, 0, p[1] + Math.cos(q) * 0.3], ry: q } }), l))

/** ukuran yang harus bebas di sekitar wadah Zamzam */
const cartOk = ({ p: [x, , z], ry = 0 }: Placed, l: Lantai) => [-1, -0.5, 0, 0.5, 1].every((t) => {
  const px = x + (Math.cos(ry) * t * KERETA.w) / 2, pz = z - (Math.sin(ry) * t * KERETA.w) / 2
  return !kaBlocked(px, pz, l) && facGap(px, pz, l) > 1.6 && walkGap(px, pz, l) > GAP.walk && SEKTOR[l].every((s) => !inSector(s, px, pz, 0.8))
})
/** deret wadah Zamzam: di antara pilar tepi lorong kehormatan (lantai dasar saja), menghadap ke lorong; dan di kedua tepi tiap area karpet, menghadap safnya */
export const kaCarts = perLantai((l): Placed[] => {
  const nave = (l ? [] : [228, 238, 278, 338, 348, 358]).flatMap((r) => ([-1, 1] as const).map((s): Placed => { const [x, z] = kutub(r, 0, s * 10.6); return { p: [x, 0, z], ry: kaRy(0) + (s * Math.PI) / 2 } }))
  const edge = SEKTOR[l].flatMap((s) => [3.5, WOMEN_FROM + 1.5].flatMap((row) => ([-1, 1] as const).map((e): Placed => {
    const r = s.r0 + row * SAF_GAP, a = s.side * SALAT[l].a + e * ((sectorHalf(s) * 180) / Math.PI + ((2.2 / r) * 180) / Math.PI), [x, z] = kutub(r, a)
    return { p: [x, 0, z], ry: kaRy(a) + (e * Math.PI) / 2 }
  })))
  return naik([...nave, ...edge].filter((c) => cartOk(c, l)), l)
})

/** papan gantung tiga bahasa di samping saf pria dan di samping saf wanita tiap area: di lantai dasar di tepi lorong kehormatan, terbaca dari tengah lorong; di lantai atas di tepi areanya, terbaca dari jalur orang */
export const kaSigns = perLantai((l): HangSign[] => SEKTOR[l].flatMap((s) => ([['pria', (MEN_ROWS - 1) / 2], ['wanita', (WOMEN_FROM + s.rows - 1) / 2]] as const).map(([untuk, row]): HangSign => {
  const r = s.r0 + row * SAF_GAP, a = l ? s.side * SALAT[l].a : 0, [x, z] = kutub(r, a, l ? -s.side * (sectorHalf(s) * r + 2.6) : s.side * 16.5)
  return { id: `${untuk}_${s.id}`, p: [x, Y[l] + SIGN.y, z], ry: kaRy(a) + (s.side * Math.PI) / 2,
    front: untuk === 'pria' ? { ar: 'مصلى الرجال', en: "Men's Prayer Area", id: 'Area Salat Pria', arrow: 'lurus' } : { ar: 'مصلى النساء', en: "Women's Prayer Area", id: 'Area Salat Wanita', arrow: 'lurus' } }
})))

/** benda padat sebagai kotak berputar: sekat dan wadah Zamzam */
export interface KotakIsi { x: number; z: number; ry: number; hw: number; hd: number; h: number }
const kotak = (hw: number, hd: number, h: number) => ({ p, ry = 0 }: Placed): KotakIsi => ({ x: p[0], z: p[2], ry, hw, hd, h })
const padat = (l: Lantai): KotakIsi[] => [...kaScreens(l).map(kotak(SEKAT.w / 2, SEKAT.d / 2 + 0.06, SEKAT.h)), ...kaCarts(l).map(kotak(KERETA.w / 2, KERETA.d / 2, KERETA.h))]
export const KA_ISI_SOLIDS = padat(0), KA_ISI_SOLIDS_ATAS = padat(1)
/** tempat berdiri di depan tempat minum Zamzam gedung ini di lantai itu, menghadap mejanya */
export const kaDrinkers = (l: Lantai = 0): { pos: Pt; ry: number }[] => FACILITIES.filter((f) => f.utara && f.kind === 'zamzam' && (f.lantai ?? 0) === l).flatMap((f) => [-1.1, 0.9].map((u) => {
  const c = Math.cos(f.ry), s = Math.sin(f.ry), d = 1.05
  return { pos: [f.pos[0] + c * u + s * d, f.pos[1] - s * u + c * d] as Pt, ry: f.ry + Math.PI }
}))
/** sudut dan jarak sebuah titik dari poros, untuk uji */
export const kaPolar = (x: number, z: number) => terhadap(0, x, z)
