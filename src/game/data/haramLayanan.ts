import { floor2Columns, hallColumns, toFahd, type Pt } from '../config/haram'
import { SAF_GAP, qiblaYaw } from '../config/haramPrayer'
import { BILIK, KURSI, LISTRIK, PANEL, RY_DEPAN, TITIK_KERETA, WUDU, bukaan, diBilik, type Bilik, type TitikKereta } from '../config/layananHaram'
import { KANOPI } from './haramAtap'
import { SEKAT, type Placed } from './haramInterior'
import { KARPET, rectGap, type Carpet } from './haramKarpet'
import { KERETA } from './haramPerlengkapan'

/** Isi ruang salat wanita, tempat wudu di atap, dan titik kereta listrik (config/layananHaram.ts). Susunannya perkiraan; tidak ada orang di dalamnya */
const taruh = (k: Bilik, u: number, v: number, ry = RY_DEPAN): Placed => { const [x, z] = diBilik(k, u, v); return { p: [x, k.y, z], ry } }
/** panel sekat keliling dengan satu bukaan di sisi depan, dan tabir di belakang bukaan supaya bagian dalamnya tidak terlihat dari luar */
export function sekatBilik(k: Bilik): Placed[] {
  const w = k.na * PANEL, d = k.nb * PANEL, s: [number, number, number] = [1, k.tinggi, 1], out: Placed[] = []
  for (let i = 0; i < k.na; i++) { const u = (i + 0.5) * PANEL - w / 2; if (Math.abs(u - bukaan(k)) > 0.1) out.push(taruh(k, u, 0)); out.push(taruh(k, u, d)) }
  for (let i = 0; i < k.nb; i++) for (const e of [-1, 1]) out.push(taruh(k, (e * w) / 2, (i + 0.5) * PANEL, RY_DEPAN + Math.PI / 2))
  out.push(taruh(k, bukaan(k), k.tabir))
  return out.map((q) => ({ ...q, s }))
}
/** bukaan yang tertutup bagi yang bukan peruntukannya */
export const pintuBilik = (k: Bilik): Placed => taruh(k, bukaan(k), 0)

/** tiang di dalam ruang (di atap tidak ada), dalam koordinat lokalnya */
export const tiangBilik = (k: Bilik): Pt[] => (k.lantai === 2 ? [] : k.lantai ? floor2Columns() : hallColumns()).map((p) => toFahd(...p)).map(([a, b]): Pt => [a - k.a, b - k.b + (k.nb * PANEL) / 2])
  .filter(([u, v]) => Math.abs(u) < (k.na * PANEL) / 2 && v > 0 && v < k.nb * PANEL)
/** kereta wadah Zamzam di dinding samping, deret kursi salat di belakang saf, dan rak mushaf di tiang */
export const zamzamBilik = (k: Bilik): Placed => taruh(k, -k.s * 6.85, 6.2, RY_DEPAN - (k.s * Math.PI) / 2)
export const kursiBilik = (k: Bilik): Placed[] => Array.from({ length: KURSI.n }, (_, i) => { const q = taruh(k, k.s * (2.7 + i * KURSI.jarak), 3.65); return { ...q, ry: qiblaYaw(q.p[0], q.p[2]) } })
export const rakBilik = (k: Bilik): Placed[] => tiangBilik(k).filter(([, v]) => v > 5).map(([u, v]) => taruh(k, u, v, RY_DEPAN + (k.s * Math.PI) / 2))

/** lembar karpet 3 m, satu deret per saf, semuanya tegak lurus arah Ka'bah; di antara kursi dan dinding depan, bebas dari tiang dan kereta wadah */
export function karpetBilik(k: Bilik): Carpet[] {
  // safnya digeser sampai lembar yang muat paling banyak
  return Array.from({ length: 14 }, (_, i) => susunKarpet(k, i / 10)).reduce((a, b) => (b.length > a.length ? b : a))
}
function susunKarpet(k: Bilik, geser: number): Carpet[] {
  const kolom = tiangBilik(k).map(([u, v]) => diBilik(k, u, v)), w = (k.na * PANEL) / 2, d = k.nb * PANEL, out: Carpet[] = []
  const lokal = (x: number, z: number): Pt => { const [a, b] = toFahd(x, z); return [a - k.a, b - k.b + d / 2] }
  const [cx, cz] = diBilik(k, 0, d / 2), r0 = Math.hypot(cx, cz), t0 = Math.atan2(-cz, cx), L = KARPET.short
  for (let row = -6; row <= 6; row++) {
    const r = r0 + geser + row * SAF_GAP
    for (let q = -w * 1.4; q < w * 1.4; ) {
      const t = t0 + (q + L / 2) / r, c = Math.cos(t), s = Math.sin(t), x = c * r, z = -s * r
      const muat = [-1, 1].every((e) => [-1, 1].every((f) => { const [u, v] = lokal(x - s * (e * L) / 2 + c * (f * KARPET.w) / 2, z - c * (e * L) / 2 - s * (f * KARPET.w) / 2); return u * k.s > -w + 1.3 && u * k.s < w - 0.25 && v > 4.05 && v < d - 0.25 }))
      if (!muat || kolom.some((p) => rectGap(x, z, t, L, p) < KARPET.col)) { q += 0.1; continue }
      out.push({ zone: k.id, row, len: L, p: [x, k.y, z], ry: t + Math.PI / 2 }); q += L + KARPET.gap
    }
  }
  return out
}

/** kereta listrik yang diparkir berjajar menghadap jalan, dan papan namanya di belakangnya */
export const keretaListrik = (t: TitikKereta): Placed[] => Array.from({ length: LISTRIK.n }, (_, i) => { const u = (i - (LISTRIK.n - 1) / 2) * LISTRIK.jarak; return { p: [t.pos[0] + Math.cos(t.ry) * u, 0, t.pos[1] - Math.sin(t.ry) * u], ry: t.ry } })
export const papanKereta = (t: TitikKereta): Placed => ({ p: [t.pos[0] - Math.sin(t.ry) * 1.1, 0, t.pos[1] - Math.cos(t.ry) * 1.1], ry: t.ry })
/** lebar papan nama titik kereta dan setengah jarak tiangnya */
export const PAPAN_KERETA = 3

/** benda padat sebagai kotak: `y` = lantai tempatnya berdiri, `h` = tingginya */
export interface KotakLayanan { x: number; y: number; z: number; ry: number; hw: number; hd: number; h: number }
const kotak = (q: Placed, hw: number, hd: number, h: number): KotakLayanan => ({ x: q.p[0], y: q.p[1], z: q.p[2], ry: q.ry ?? 0, hw, hd, h })
/** penaungan dan deret wudu di pusat bilik atap; penaungan memanjang searah deretnya */
export const wuduBilik = (k: Bilik): { deret: Placed; naungan: Placed } => ({ deret: taruh(k, 0, (k.nb * PANEL) / 2), naungan: taruh(k, 0, (k.nb * PANEL) / 2, RY_DEPAN + Math.PI / 2) })
export function benda(k: Bilik): KotakLayanan[] {
  const out = sekatBilik(k).map((q) => kotak(q, SEKAT.w / 2, SEKAT.d / 2 + 0.06, SEKAT.h * k.tinggi))
  if (k.lantai < 2) return [...out, kotak(zamzamBilik(k), KERETA.w / 2, KERETA.d / 2, KERETA.h), ...kursiBilik(k).map((q) => kotak(q, KURSI.w / 2, KURSI.d / 2, KURSI.h))]
  const v = (k.nb * PANEL) / 2
  return [...out, kotak(wuduBilik(k).deret, WUDU.w / 2 + 0.03, WUDU.d / 2, WUDU.h), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => kotak(taruh(k, i * KANOPI.pz, v + j * KANOPI.px), 0.15, 0.15, 3)))]
}
export const bendaKereta = (t: TitikKereta): KotakLayanan[] => [...keretaListrik(t).map((q) => kotak(q, LISTRIK.w / 2, LISTRIK.d / 2, LISTRIK.h)), kotak(papanKereta(t), PAPAN_KERETA / 2, 0.08, 3)]
/** semua benda padat layanan */
export const LAYANAN_SOLIDS: KotakLayanan[] = [...BILIK.flatMap(benda), ...TITIK_KERETA.flatMap(bendaKereta)]
