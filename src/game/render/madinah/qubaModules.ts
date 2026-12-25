import { QB, QUBA_BAY, QUBA_BIG, QUBA_GATE, QUBA_LINES, QUBA_WALL, QUBA_WALLS, qrow, qubaPiers, qx, qz, solidRuns } from '../../config/madinah'
import type { Mod, ModSpec } from '../haram/modules'

/**
 * Penataan modul Masjid Quba (public/assets/buildings/quba.glb): bentuk NURBS dari tools/rhino/interior.py, dirakit tools/blender/build_quba.py.
 * Data murni: dipakai tampilan, tabrakan, tes, dan susunan bake cahaya (tools/blender/quba_tata.ts).
 */
export type QubaModName = 'qb_tiang' | 'qb_lengkung' | 'qb_lengkung_besar' | 'qb_pita_besar' | 'qb_muka_besar' | 'qb_kubah_kecil' | 'qb_layar' | 'qb_kubah_besar' | 'qb_kubah_utama' | 'qb_atap_kecil' | 'qb_atap_besar' | 'qb_atap_utama'
  | 'qb_mihrab' | 'qb_mimbar' | 'qb_lampu' | 'qb_mahkota' | 'qb_tenda' | 'qb_gugus' | 'qb_jendela' | 'qb_lemari' | 'qb_papan' | 'qb_medali'
export const QUBA_MODULES: Record<QubaModName, ModSpec> = {
  qb_tiang: { lod: [12, 30], r: 2.8, cy: 2.5, far: 130 }, qb_lengkung: { lod: [14, 38], r: 3.8, cy: 7.1, far: 160 }, qb_lengkung_besar: { lod: [24, 55], r: 6.9, cy: 8.2, far: 130 }, qb_pita_besar: { lod: [24, 55], r: 6.9, cy: 8.2, far: 130 }, qb_muka_besar: { lod: [24, 55], r: 8.3, cy: 8.6, far: 200 },
  qb_kubah_kecil: { lod: [14, 34], r: 4.4, cy: 8.1, far: 90 }, qb_layar: { lod: [14, 34], r: 4, cy: 7, far: 90 }, qb_kubah_besar: { lod: [26, 55], r: 9.6, cy: 11.5, far: 130 }, qb_kubah_utama: { lod: [30, 60], r: 12, cy: 14.5, far: 130 },
  qb_atap_kecil: { lod: [45, 130], r: 4.6, cy: 11.5 }, qb_atap_besar: { lod: [70, 180], r: 10.4, cy: 16.5 }, qb_atap_utama: { lod: [70, 180], r: 11.8, cy: 19 },
  qb_mihrab: { lod: [16, 45], r: 4.1, cy: 3.2, far: 120 }, qb_mimbar: { lod: [14, 40], r: 4.6, cy: 3.3, far: 120 }, qb_lampu: { lod: [14, 34], r: 5.6, cy: -5.3, far: 100 }, qb_mahkota: { lod: [22, 60], r: 1.7, cy: 0.6, far: 260 }, qb_tenda: { lod: [30, 80], r: 14.6, cy: 9.6 },
  qb_gugus: { lod: [30, 60], r: 3, cy: 4.9, far: 130 }, qb_jendela: { lod: [14, 40], r: 1.6, cy: 1.2, far: 160 }, qb_lemari: { lod: [10, 30], r: 2, cy: 1.35, far: 80 }, qb_papan: { lod: [14, 40], r: 1.7, cy: 0, far: 80 }, qb_medali: { lod: [14, 40], r: 0.9, cy: 0, far: 80 },
}
const at = (x: number, d: number, y = 0, ry = 0, s?: Mod['s']): Mod => ({ p: [qx(x), y, qz(d)], ry, ...(s && { s }) })
const Q = Math.PI / 2, W = QUBA_WALL, B = QUBA_BIG, L = QUBA_LINES
const two = (xs: readonly number[]) => xs.flatMap((x) => [-x, x])
/** ruas tiang di sisi ruang kubah besar: tengah dan jarak antartiangnya */
const SIDE = B.side.slice(1).map((d, i) => ({ d: (d + B.side[i]) / 2, len: d - B.side[i] }))
const NINE = [0, ...two([QUBA_BAY, 2 * QUBA_BAY, 3 * QUBA_BAY, 4 * QUBA_BAY])]
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i)
const mid = (k: number) => qrow(k + 0.5)
/** petak kisi kecil: [x, d, panjang petak pada arah d]. `kubah` berkubah di atap, `layar` hanya langit-langit cekung di bawah atap datar */
const KUBAH: [number, number, number][] = [
  ...SIDE.filter((s) => s.len > 4).flatMap((s) => two([L[3] + QUBA_BAY / 2]).map((x): [number, number, number] => [x, s.d, s.len])),
  ...two([4 * QUBA_BAY]).map((x): [number, number, number] => [x, mid(0), QUBA_BAY]),
  ...range(1, 6).flatMap((k) => two([3 * QUBA_BAY, 4 * QUBA_BAY]).map((x): [number, number, number] => [x, mid(k), QUBA_BAY])),
  ...range(6, 8).flatMap((k) => NINE.map((x): [number, number, number] => [x, mid(k), QUBA_BAY])),
]
const LAYAR: [number, number, number][] = [
  ...SIDE.filter((s) => s.len < 4).flatMap((s) => two([L[3] + QUBA_BAY / 2]).map((x): [number, number, number] => [x, s.d, s.len])),
  ...range(8, 10).flatMap((k) => NINE.map((x): [number, number, number] => [x, mid(k), QUBA_BAY])),
]
const clear = (len: number) => (len - 0.96) / (QUBA_BAY - 0.96)
/** jendela lengkung berkisi di dinding luar, di tiap petak yang tidak berpintu; dipasang di muka dalam dan muka luar */
const WINDOWS: [number, number, number][] = [
  ...[...SIDE.filter((s) => s.len > 4).map((s) => s.d), ...range(0, 10).filter((k) => k !== 5).map(mid)].flatMap((d) => [-1, 1].map((s): [number, number, number] => [s * W.x, d, s * Q])),
  ...NINE.filter((x) => x).map((x): [number, number, number] => [x, W.north, Math.PI]),
]
const CRESTS: { a: [number, number]; b: [number, number]; y: number }[] = [
  { a: [-W.x, W.south], b: [W.x, W.south], y: W.h }, { a: [-W.x, W.north], b: [W.x, W.north], y: W.h }, ...[-W.x, W.x].map((x) => ({ a: [x, W.south] as [number, number], b: [x, W.north] as [number, number], y: W.h })),
  { a: [-L[2], qrow(6)], b: [L[2], qrow(6)], y: 10.9 }, { a: [-L[2], qrow(1)], b: [L[2], qrow(1)], y: 11.8 }, ...[-L[2], L[2]].map((x) => ({ a: [x, qrow(1)] as [number, number], b: [x, qrow(6)] as [number, number], y: 10.9 })),
]
/** titik gantung lampu besar, dan puncak dalam kubahnya (batang disambung sampai ke sana) */
export const LAMP_Y = 16.2, LAMP_TOP = { besar: 17.9, utama: 23.9 }
export const QUBA_LAMPS = B.d.flatMap((d) => B.x.map((x) => ({ x, d, top: x === 0 && d === B.d[0] ? LAMP_TOP.utama : LAMP_TOP.besar })))

export function qubaMods(): Record<QubaModName, Mod[]> {
  const big = B.d.flatMap((d) => B.x.map((x) => ({ x, d, main: x === 0 && d === B.d[0] })))
  const face = W.qibla, ext = W.t / 2 + 0.01
  return {
    qb_tiang: qubaPiers().map(([x, z]) => ({ p: [x, 0, z] })),
    qb_lengkung: [
      ...[...B.side, ...range(2, 6).map(qrow)].flatMap((d) => two([4 * QUBA_BAY]).map((x) => at(x, d))), ...range(2, 6).flatMap((k) => two([3 * QUBA_BAY]).map((x) => at(x, qrow(k)))),
      ...[1, 6, 7, 8, 9, 10].flatMap((k) => NINE.map((x) => at(x, qrow(k)))),
      ...two(L.slice(3)).flatMap((x) => [...SIDE.map((s) => at(x, s.d, 0, Q, [s.len / QUBA_BAY, 1, 1])), ...range(0, 10).map((k) => at(x, mid(k), 0, Q))]),
      ...two([L[2]]).flatMap((x) => range(1, 10).map((k) => at(x, mid(k), 0, Q))), ...two(L.slice(0, 2)).flatMap((x) => range(6, 10).map((k) => at(x, mid(k), 0, Q))),
    ],
    // lengkung tebal di antara kelompok tiang, pita tipisnya di dinding kiblat dan sisi timur barat, dan muka sampai ke atap di tepi serambi
    qb_lengkung_besar: [...B.d.flatMap((d) => two([7.19]).map((x) => at(x, d, 0, Q))), ...[18.2, 32.58].flatMap((d) => B.x.map((x) => at(x, d)))],
    qb_pita_besar: [...B.x.map((x) => at(x, B.side[0])), ...B.d.flatMap((d) => two([20.31]).map((x) => at(x, d, 0, Q)))], qb_muka_besar: B.x.map((x) => at(x, B.side[6] + 0.03)),
    qb_gugus: [...[18.2, 32.58].flatMap((d) => [...two([7.19]).map((x) => at(x, d)), ...two([20.44]).map((x) => at(x, d, 0, 0, [0.37, 1, 1]))]), ...two([7.19]).map((x) => at(x, B.side[0], 0, 0, [1, 1, 0.37]))],
    qb_kubah_kecil: KUBAH.map(([x, d, len]) => at(x, d, 0, 0, [1, 1, clear(len)])), qb_layar: LAYAR.map(([x, d, len]) => at(x, d, 0, 0, [1, 1, clear(len)])),
    qb_kubah_besar: big.filter((b) => !b.main).map((b) => at(b.x, b.d)), qb_kubah_utama: big.filter((b) => b.main).map((b) => at(b.x, b.d)),
    qb_atap_kecil: KUBAH.map(([x, d, len]) => at(x, d, 0, 0, [1, 1, len / QUBA_BAY])), qb_atap_besar: big.filter((b) => !b.main).map((b) => at(b.x, b.d)), qb_atap_utama: big.filter((b) => b.main).map((b) => at(b.x, b.d)),
    // menghadap jamaah di utara; mimbar di sebelah kanan (barat) mihrab
    qb_mihrab: [at(0, face, 0, Math.PI)], qb_mimbar: [at(-3.75, face + 0.1, 0, Math.PI)],
    qb_lampu: [...QUBA_LAMPS.map((l) => at(l.x, l.d, LAMP_Y)), ...KUBAH.map(([x, d]) => at(x, d, 11, 0, [0.38, 0.38, 0.38]))],
    qb_mahkota: CRESTS.flatMap(({ a, b, y }) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 2.92); return range(0, n).map((i) => { const t = (i + 0.5) / n; return at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y, a[1] === b[1] ? 0 : Q, [len / n / 2.92, 1, 1]) }) }),
    qb_tenda: range(0, 10).map((i) => at(0, qrow(1) + 1.46 + i * 2.92)),
    qb_jendela: WINDOWS.flatMap(([x, d, ry]) => [1, -1].map((s) => at(x + Math.sin(ry) * ext * s, d - Math.cos(ry) * ext * s, 5, s > 0 ? ry : ry + Math.PI))),
    qb_lemari: [...two([10.6, 13.1, 15.6, 18.1]).map((x) => at(x, face + 0.28, 0, Math.PI)), ...[8.05, 13.98, 22.42, 28.36].flatMap((d) => [-1, 1].map((s) => at(s * 25.6, d, 0, -s * Q)))],
    // bidang kaligrafi: kosong bertanda "perlu aset kaligrafi" sampai berkasnya diperiksa pemilik proyek
    qb_papan: [at(0, face + 0.02, 7.3, Math.PI, [1.25, 1.25, 1]), ...two([14.38]).map((x) => at(x, face + 0.02, 6.4, Math.PI, [1.25, 1.25, 1]))], qb_medali: [...two([2.5]).map((x) => at(x, face + 0.02, 8.6, Math.PI)), ...two([14.38]).map((x) => at(x, face + 0.02, 8.1, Math.PI, [1.3, 1.3, 1]))],
  }
}
export interface Slab { x: number; z: number; w: number; d: number; y0: number; y1: number; c: 'granit' | 'batu' | 'plester' | 'putih' }
/** dinding, atap datar, dan balok polos sebagai kotak; `c` bahannya. Bukaan pintu dibentuk modul lengkung */
export function qubaSlabs(): Slab[] {
  const out: Slab[] = [], T = W.t / 2
  const box = (x0: number, x1: number, d0: number, d1: number, y0: number, y1: number, c: Slab['c']) => out.push({ x: qx((x0 + x1) / 2), z: qz((d0 + d1) / 2), w: x1 - x0, d: d1 - d0, y0, y1, c })
  const cx = qx(0), cz = qz(0)
  for (const s of QUBA_WALLS) {
    const runs = [...solidRuns(s, QUBA_GATE.half).map((r) => ({ ...r, y: 0 })), ...s.gates.map((g) => (s.a[1] === s.b[1] ? { a: [g - 2.4, s.a[1]], b: [g + 2.4, s.a[1]], y: 7.9 } : { a: [s.a[0], g - 2.4], b: [s.a[0], g + 2.4], y: 7.9 }))]
    for (const r of runs) {
      const x0 = Math.min(r.a[0], r.b[0]) - cx, x1 = Math.max(r.a[0], r.b[0]) - cx, d0 = cz - Math.max(r.a[1], r.b[1]), d1 = cz - Math.min(r.a[1], r.b[1]), along = x1 > x0
      const inn = along ? (d0 > 40 ? -1 : 1) : x0 > 0 ? -1 : 1 // arah ke dalam bangunan
      const half = (o: number, y0: number, y1: number, c: Slab['c']) => { const e = o * inn > 0; if (along) box(x0 - T, x1 + T, e ? d0 : d0 - T, e ? d0 + T : d0, y0, y1, c); else box(e ? x0 : x0 - T, e ? x0 + T : x0, d0, d1, y0, y1, c) }
      if (r.y < W.dado) half(1, r.y, W.dado, 'granit')
      half(1, Math.max(r.y, W.dado), W.h, 'plester')
      if (r.y < W.base) half(-1, r.y, W.base, 'batu')
      half(-1, Math.max(r.y, W.base), W.h, 'putih')
    }
  }
  // dinding kiblat dengan lubang mihrab
  const [q0, q1] = [W.qibla - W.qiblaT, W.qibla]
  for (const [a, b] of [[-W.x, -2.1], [2.1, W.x]]) { box(a, b, q0, q1, 0, W.dado, 'granit'); box(a, b, q0, q1, W.dado, 12, 'plester') }
  box(-2.1, 2.1, q0, q1, 6.25, 12, 'plester')
  // dinding di balik lengkung sisi ruang besar, dan dinding di atas arkade halaman
  for (const s of [-1, 1]) {
    box(s > 0 ? 20.6 : -20.8, s > 0 ? 20.8 : -20.6, q0, 34.35, 9.3, 12, 'plester')
    box(s * L[3] - 0.48, s * L[3] + 0.48, qrow(0), qrow(1), 9.4, 11.8, 'plester'); box(s * L[2] - 0.48, s * L[2] + 0.48, qrow(1), qrow(6), 9.4, 10.9, 'plester')
  }
  box(-L[2] - 0.48, L[2] + 0.48, qrow(6) - 0.48, qrow(6) + 0.48, 9.4, 10.9, 'plester'); box(-L[3] - 0.48, L[3] + 0.48, qrow(1) - 0.48, qrow(1) + 0.48, 9.4, 11.8, 'plester')
  // langit-langit datar serambi antara ruang besar dan halaman, dengan balok di garis tiang
  box(-L[3], L[3], qrow(0), qrow(1), 11.6, 11.8, 'plester'); for (const x of two(L.slice(0, 3))) box(x - 0.25, x + 0.25, qrow(0), qrow(1), 11.15, 11.6, 'plester')
  // atap datar: ruang layanan di balik dinding kiblat, petak tanpa kubah, dan sela di antara kubah besar
  box(-W.x, W.x, W.south, q0, 10.5, 10.7, 'putih'); box(-W.x, W.x, qrow(8), W.north, 10.7, 10.9, 'putih')
  for (const [x, d, len] of LAYAR.slice(0, 4)) box(x - 2.92, x + 2.92, d - len / 2, d + len / 2, 10.7, 10.9, 'putih')
  for (const x of [-7.19, 7.19]) box(x - 0.6, x + 0.6, 4.4, 34.35, 12, 12.29, 'putih')
  for (const [a, b] of [[17.6, 18.8], [31.98, 34.35]]) box(-20.98, 20.98, a, b, 12, 12.28, 'putih')
  return out
}
export { QB }
