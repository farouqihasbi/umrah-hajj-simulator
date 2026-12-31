import { BALKON, LEMARI_TINGGI, QB, QUBA_BAY, QUBA_BIG, QUBA_GATE, QUBA_LINES, QUBA_WALL, QUBA_WALLS, qrow, qubaPiers, qx, qz, solidRuns } from '../../config/madinah'
import { GERBANG_SISI, GERBANG_UTARA, KUBAH_KECIL as KUBAH, LUAR, MENARA } from '../../config/qubaLuar'
import type { Mod, ModSpec } from '../haram/modules'
import type { QdName } from './qubaDalamGeo'

/**
 * Penataan modul Masjid Quba (public/assets/buildings/quba.glb): bentuk NURBS dari tools/rhino/interior.py, dirakit tools/blender/build_quba.py.
 * Muka luar, atap, kubah luar dan menara digambar terpisah (config/qubaLuar.ts, qubaLuarGeo.ts).
 * Data murni: dipakai tampilan, tabrakan, tes, dan susunan bake cahaya (tools/blender/quba_tata.ts).
 */
export type QubaModName = 'qb_tiang' | 'qb_lengkung' | 'qb_lengkung_besar' | 'qb_pita_besar' | 'qb_muka_besar' | 'qb_kubah_kecil' | 'qb_layar' | 'qb_kubah_besar' | 'qb_kubah_utama'
  | 'qb_gugus' | 'qb_jendela' | 'qb_lemari' | 'qb_relung' | 'qb_ukir_mimbar' | 'qb_gerbang' | 'qb_balkon'
export const QUBA_MODULES: Record<QubaModName, ModSpec> = {
  qb_tiang: { lod: [9, 30], r: 2.8, cy: 2.5, far: 130 }, qb_lengkung: { lod: [14, 38], r: 3.8, cy: 7.1, far: 160 }, qb_lengkung_besar: { lod: [24, 55], r: 6.9, cy: 8.2, far: 130 }, qb_pita_besar: { lod: [24, 55], r: 6.9, cy: 8.2, far: 130 }, qb_muka_besar: { lod: [24, 55], r: 8.3, cy: 8.6, far: 200 },
  qb_kubah_kecil: { lod: [14, 34], r: 4.4, cy: 8.1, far: 90 }, qb_layar: { lod: [14, 34], r: 4, cy: 7, far: 90 }, qb_kubah_besar: { lod: [26, 55], r: 9.6, cy: 11.5, far: 130 }, qb_kubah_utama: { lod: [30, 60], r: 12, cy: 14.5, far: 130 },
  qb_gugus: { lod: [30, 60], r: 3, cy: 4.9, far: 130 }, qb_jendela: { lod: [14, 40], r: 1.6, cy: 1.2, far: 160 }, qb_lemari: { lod: [10, 30], r: 2, cy: 1.35, far: 80 },
  // ukiran NURBS (tools/rhino/ukiran_quba.py): relung mihrab bermuqarnas, tritisan dan mahkota mimbar
  qb_relung: { lod: [14, 40], r: 3, cy: 2.5, far: 130 }, qb_ukir_mimbar: { lod: [12, 34], r: 3.6, cy: 3.9, far: 110 },
  // ukiran di muka luar (tools/rhino/ukiran_lain.py): relung bermuqarnas dan bertudung kerang di atas gerbang, dan konsol balkon menara (satuan: apotema pagar 1, tinggi 1)
  qb_gerbang: { lod: [28, 70], r: 2.9, cy: 7.8 }, qb_balkon: { lod: [48, 130], r: 1.25, cy: 0.5 },
}
/** isi ruang dalam yang digambar lewat kode (qubaDalamGeo.ts) */
export const QUBA_DALAM_MODULES: Record<QdName, ModSpec> = {
  qd_mimbar: { lod: [16, 45], r: 4.8, cy: 3.8, far: 120 }, qd_lampu: { lod: [11, 26], r: 6, cy: -5.2, far: 100 }, qd_lampu_rendah: { lod: [7, 18], r: 2.6, cy: -1, far: 60 }, qd_lemari: { lod: [12, 34], r: 2, cy: 1.65, far: 110 },
  qd_balkon: { lod: [30, 70], r: 2.8, cy: 5.9, far: 130 }, qd_kubah_besar: { lod: [24, 50], r: 6, cy: 15.5, far: 110 }, qd_kubah_utama: { lod: [28, 55], r: 6.2, cy: 21, far: 110 },
}
const at = (x: number, d: number, y = 0, ry = 0, s?: Mod['s']): Mod => ({ p: [qx(x), y, qz(d)], ry, ...(s && { s }) })
const Q = Math.PI / 2, W = QUBA_WALL, B = QUBA_BIG, L = QUBA_LINES
const two = (xs: readonly number[]) => xs.flatMap((x) => [-x, x])
/** ruas tiang di sisi ruang kubah besar: tengah dan jarak antartiangnya */
const SIDE = B.side.slice(1).map((d, i) => ({ d: (d + B.side[i]) / 2, len: d - B.side[i] }))
const NINE = [0, ...two([QUBA_BAY, 2 * QUBA_BAY, 3 * QUBA_BAY, 4 * QUBA_BAY])]
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i)
const mid = (k: number) => qrow(k + 0.5)
/** petak kisi kecil tanpa kubah di atap: [x, d, panjang petak pada arah d], langit-langitnya cekung di bawah atap datar */
const LAYAR: [number, number, number][] = [
  ...SIDE.filter((s) => s.len < 4).flatMap((s) => two([L[3] + QUBA_BAY / 2]).map((x): [number, number, number] => [x, s.d, s.len])),
  ...two([4 * QUBA_BAY]).map((x): [number, number, number] => [x, mid(0), QUBA_BAY]), ...two([3 * QUBA_BAY, 4 * QUBA_BAY]).map((x): [number, number, number] => [x, mid(5), QUBA_BAY]),
  ...range(8, 10).flatMap((k) => two([4 * QUBA_BAY]).map((x): [number, number, number] => [x, mid(k), QUBA_BAY])),
]
const clear = (len: number) => (len - 0.96) / (QUBA_BAY - 0.96)
/** jendela lengkung berkisi di muka dalam dinding luar, di tiap petak yang tidak berpintu */
const WINDOWS: [number, number, number][] = [
  ...[...SIDE.filter((s) => s.len > 4).map((s) => s.d), ...range(0, 10).filter((k) => k !== 5).map(mid)].flatMap((d) => [-1, 1].map((s): [number, number, number] => [s * W.x, d, s * Q])),
  ...NINE.filter((x) => x).map((x): [number, number, number] => [x, W.north, Math.PI]),
]
/** titik gantung lampu besar, dan puncak dalam kubahnya (batang disambung sampai ke sana) */
export const LAMP_Y = 16.2, LAMP_TOP = { besar: 17.9, utama: 23.9 }
export const QUBA_LAMPS = B.d.flatMap((d) => B.x.map((x) => ({ x, d, top: x === 0 && d === B.d[0] ? LAMP_TOP.utama : LAMP_TOP.besar })))

const RAMPING = 0.74
export function qubaMods(): Record<QubaModName, Mod[]> {
  const big = B.d.flatMap((d) => B.x.map((x) => ({ x, d, main: x === 0 && d === B.d[0] })))
  const face = W.qibla, ext = W.t / 2 + 0.01
  // lengkung yang menempel di dinding luar hanya digambar separuhnya ke dalam; muka luarnya rata
  const tepi = (x: number, d: number, ry: number, len = 1): Mod => { const u = Math.abs(d - qrow(10)) < 0.01, o = 0.255; return at(u ? x : x - Math.sign(x) * o, u ? d - o : d, 0, ry, [len, 1, 0.5]) }
  return {
    // tiang di dinding luar dipipihkan supaya kepalanya tidak menembus muka luar, dan yang di samping gerbang juga dirampingkan supaya tidak masuk ke relung pintunya
    qb_tiang: qubaPiers().map(([x, z]) => { const s = Math.abs(x - qx(0)) > 26, u = z < qz(92), gs = s && GERBANG_SISI.some((g) => Math.abs(qz(g.d) - z) < 3), gu = u && GERBANG_UTARA.some((c) => Math.abs(qx(c) - x) < 3); return { p: [x, 0, z], ...((s || u) && { s: [gu ? RAMPING : s ? 0.8 : 1, 1, gs ? RAMPING : u ? 0.8 : 1] }) } }),
    qb_lengkung: [
      ...[...B.side, ...range(2, 6).map(qrow)].flatMap((d) => two([4 * QUBA_BAY]).map((x) => at(x, d))), ...range(2, 6).flatMap((k) => two([3 * QUBA_BAY]).map((x) => at(x, qrow(k)))),
      ...[6, 7, 8, 9].flatMap((k) => NINE.map((x) => at(x, qrow(k)))),
      // tepi selatan halaman: di luar lengkung besar tinggal satu lengkung lebar dan dua lengkung serambi di tiap sisi
      ...two([(B.cluster[1] + L[2]) / 2]).map((x) => at(x, qrow(1), 0, 0, [(L[2] - B.cluster[1]) / QUBA_BAY, 1, 1])), ...two([3 * QUBA_BAY, 4 * QUBA_BAY]).map((x) => at(x, qrow(1))), ...NINE.map((x) => tepi(x, qrow(10), 0)),
      ...two([L[3]]).flatMap((x) => [...SIDE.map((s) => at(x, s.d, 0, Q, [s.len / QUBA_BAY, 1, 1])), ...range(0, 10).map((k) => at(x, mid(k), 0, Q))]),
      ...two([L[4]]).flatMap((x) => [...SIDE.map((s) => tepi(x, s.d, Q, s.len / QUBA_BAY)), ...range(0, 10).map((k) => tepi(x, mid(k), Q))]),
      ...two([L[2]]).flatMap((x) => range(1, 10).map((k) => at(x, mid(k), 0, Q))), ...two(L.slice(0, 2)).flatMap((x) => range(6, 10).map((k) => at(x, mid(k), 0, Q))),
    ],
    // lengkung tebal di antara kelompok tiang, pita tipisnya di dinding kiblat dan sisi timur barat, dan muka sampai ke atap di tepi serambi
    qb_lengkung_besar: [...B.d.flatMap((d) => two([7.19]).map((x) => at(x, d, 0, Q))), ...[18.2, 32.58].flatMap((d) => B.x.map((x) => at(x, d)))],
    qb_pita_besar: [...B.x.map((x) => at(x, B.side[0])), ...B.d.flatMap((d) => two([20.31]).map((x) => at(x, d, 0, Q)))], qb_muka_besar: [...B.x.map((x) => at(x, B.side[6] + 0.03)), at(0, qrow(1))],
    qb_gugus: [...[18.2, 32.58].flatMap((d) => [...two([7.19]).map((x) => at(x, d)), ...two([20.44]).map((x) => at(x, d, 0, 0, [0.37, 1, 1]))]), ...two([7.19]).map((x) => at(x, B.side[0], 0, 0, [1, 1, 0.37]))],
    qb_kubah_kecil: KUBAH.map(([x, d, len]) => at(x, d, 0, 0, [1, 1, clear(len)])), qb_layar: LAYAR.map(([x, d, len]) => at(x, d, 0, 0, [1, 1, clear(len)])),
    qb_kubah_besar: big.filter((b) => !b.main).map((b) => at(b.x, b.d)), qb_kubah_utama: big.filter((b) => b.main).map((b) => at(b.x, b.d)),
    qb_jendela: WINDOWS.map(([x, d, ry]) => at(x - Math.sin(ry) * ext, d + Math.cos(ry) * ext, 5, ry + Math.PI)),
    qb_lemari: [...two([10.6, 13.1, 15.6, 18.1]).map((x) => at(x, face + 0.28, 0, Math.PI)), ...[8.05, 13.98, 22.42, 28.36].flatMap((d) => [-1, 1].map((s) => at(s * 25.6, d, 0, -s * Q)))],
    qb_relung: [{ p: DINDING_KIBLAT.p, ry: Math.PI }], qb_ukir_mimbar: [MIMBAR],
    qb_gerbang: [...GERBANG_SISI.flatMap((g) => [-1, 1].map((s) => at(s * LUAR.x, g.d, 0, s * Q))), ...GERBANG_UTARA.map((x) => at(x, LUAR.utara, 0, Math.PI))],
    qb_balkon: MENARA.flatMap(([x, z]) => LUAR.menara.balkon.map((b): Mod => ({ p: [x, b.y, z], s: [b.a, b.h, b.a] }))),
  }
}
/** letak dinding kiblat berhias dan jarak bidang kaligrafi di kedua lengkung sampingnya */
const MIMBAR = at(-3.75, W.qibla + 0.1, 0, Math.PI)
export const DINDING_KIBLAT = { p: [qx(0), 0, qz(QUBA_WALL.qibla + 0.02)] as [number, number, number], sisi: B.x[2] }
export function qubaDalamMods(): Record<QdName, Mod[]> {
  const big = B.d.flatMap((d) => B.x.map((x) => ({ x, d, main: x === 0 && d === B.d[0] }))), petak = two([QUBA_BAY, 2 * QUBA_BAY, 3 * QUBA_BAY, 4 * QUBA_BAY])
  return {
    // mimbar menghadap jamaah di utara, di sebelah kanan (barat) mihrab
    qd_mimbar: [MIMBAR],
    qd_lampu: [...QUBA_LAMPS.map((l) => at(l.x, l.d, LAMP_Y)), ...KUBAH.map(([x, d]) => at(x, d, 11, 0, [0.38, 0.38, 0.38]))],
    qd_lampu_rendah: [7.5, 8.5, 9.5].flatMap((k) => petak.map((x) => at(x, qrow(k), BALKON.y0 - 0.02, 0, [0.5, 0.5, 0.5]))),
    qd_lemari: LEMARI_TINGGI.map(([x, d, ry]) => at(x, d, 0, ry)),
    // pagar balkon menghadap halaman di selatan
    qd_balkon: [0, ...petak].map((x) => at(x, BALKON.d0)),
    qd_kubah_besar: big.filter((b) => !b.main).map((b) => at(b.x, b.d)), qd_kubah_utama: big.filter((b) => b.main).map((b) => at(b.x, b.d)),
  }
}
export interface Slab { x: number; z: number; w: number; d: number; y0: number; y1: number; c: 'granit' | 'plester' | 'putih' }
/** dinding sisi dalam, langit-langit datar, dan balok polos sebagai kotak; `c` bahannya */
export function qubaSlabs(): Slab[] {
  const out: Slab[] = [], T = W.t / 2, G = QUBA_GATE.half
  const box = (x0: number, x1: number, d0: number, d1: number, y0: number, y1: number, c: Slab['c']) => out.push({ x: qx((x0 + x1) / 2), z: qz((d0 + d1) / 2), w: x1 - x0, d: d1 - d0, y0, y1, c })
  const cx = qx(0), cz = qz(0)
  for (const s of QUBA_WALLS) {
    const runs = [...solidRuns(s, QUBA_GATE.half).map((r) => ({ ...r, y: 0 })), ...s.gates.map((g) => (s.a[1] === s.b[1] ? { a: [g - G, s.a[1]], b: [g + G, s.a[1]], y: LUAR.gerbang.ambang } : { a: [s.a[0], g - G], b: [s.a[0], g + G], y: LUAR.gerbang.ambang }))]
    for (const r of runs) {
      const x0 = Math.min(r.a[0], r.b[0]) - cx, x1 = Math.max(r.a[0], r.b[0]) - cx, d0 = cz - Math.max(r.a[1], r.b[1]), d1 = cz - Math.min(r.a[1], r.b[1]), along = x1 > x0
      const inn = along ? (d0 > 40 ? -1 : 1) : x0 > 0 ? -1 : 1 // arah ke dalam bangunan
      const half = (o: number, y0: number, y1: number, c: Slab['c']) => { const e = o * inn > 0; if (along) box(x0 - T, x1 + T, e ? d0 : d0 - T, e ? d0 + T : d0, y0, y1, c); else box(e ? x0 : x0 - T, e ? x0 + T : x0, d0, d1, y0, y1, c) }
      if (r.y < W.dado) half(1, r.y, W.dado, 'granit')
      half(1, Math.max(r.y, W.dado), W.h, 'plester')
    }
  }
  // dinding kiblat; di bawah lengkung tengahnya dipasang dinding mihrab (qubaDalamGeo.ts), jadi di sana hanya sisa atasnya
  const [q0, q1] = [W.qibla - W.qiblaT, W.qibla]
  for (const [a, b] of [[-W.x, -5.4], [5.4, W.x]]) { box(a, b, q0, q1, 0, W.dado, 'granit'); box(a, b, q0, q1, W.dado, 12, 'plester') }
  box(-5.4, 5.4, q0, q1 - 0.5, 6.6, 12, 'plester')
  // dinding di balik lengkung sisi ruang besar, dan dinding di atas arkade halaman
  for (const s of [-1, 1]) {
    box(s > 0 ? 20.6 : -20.8, s > 0 ? 20.8 : -20.6, q0, 34.35, 9.3, 12, 'plester')
    box(s * L[3] - 0.48, s * L[3] + 0.48, qrow(0), qrow(1), 9.4, 11.8, 'plester'); box(s * L[2] - 0.48, s * L[2] + 0.48, qrow(1), qrow(6), 9.4, 10.9, 'plester')
  }
  box(-L[2] - 0.48, L[2] + 0.48, qrow(6) - 0.48, qrow(6) + 0.48, 9.4, 10.9, 'plester'); 
  for (const s of [-1, 1]) {
    const k = (a: number, b: number, y0: number, y1: number, t = 0.48, c: Slab['c'] = 'plester') => box(Math.min(s * a, s * b), Math.max(s * a, s * b), qrow(1) - t, qrow(1) + t, y0, y1, c)
    // di atas lengkung samping, sela pasangan tiang di atas lemarinya, dan balok polos di atas tiap kepala tiang
    k(B.cluster[1], L[3] + 0.48, 9.4, 11.8); k(7.18, B.cluster[1] + 0.48, 6.3, 11.8); for (const x of B.cluster) k(x - 0.53, x + 0.53, 4.9, 6.5, 0.53, 'putih')
  }
  // langit-langit datar serambi antara ruang besar dan halaman, dengan balok di garis tiang
  box(-L[3], L[3], qrow(0), qrow(1), 11.6, 11.8, 'plester'); for (const x of two([7.19, L[2]])) box(x - 0.25, x + 0.25, qrow(0), qrow(1), 11.15, 11.6, 'plester')
  // atap datar: ruang layanan di balik dinding kiblat, petak tanpa kubah, dan sela di antara kubah besar
  box(-W.x, W.x, W.south, q0, 10.5, 10.7, 'putih')
  for (const [x, d, len] of LAYAR) box(x - 2.92, x + 2.92, d - len / 2, d + len / 2, 10.7, 10.9, 'putih')
  for (const x of [-7.19, 7.19]) box(x - 0.6, x + 0.6, 4.4, 34.35, 12, 12.29, 'putih')
  for (const [a, b] of [[17.6, 18.8], [31.98, 34.35]]) box(-20.98, 20.98, a, b, 12, 12.28, 'putih')
  return out
}
/** lantai balkon di sisi utara, dan balok polos di antara kepala tiang di bawahnya */
export function balkonSlabs(): Slab[] {
  const { d0, d1, x: X, y0, y1 } = BALKON, box = (x0: number, x1: number, a: number, b: number, h0: number, h1: number): Slab => ({ x: qx((x0 + x1) / 2), z: qz((a + b) / 2), w: x1 - x0, d: b - a, y0: h0, y1: h1, c: 'putih' })
  return [box(-X, X, d0, d1, y0, y1), ...[7, 8, 9].map((k) => box(-X, X, Math.max(d0, qrow(k) - 0.3), qrow(k) + 0.3, y0 - 0.17, y0)), ...two(L.slice(0, 4)).map((x) => box(x - 0.3, x + 0.3, d0, d1, y0 - 0.17, y0))]
}
/** kawat tipis dari timur ke barat di atas halaman, tempat tenda peneduh digeser; tendanya terbuka seperti pada gambar acuan */
export const KAWAT = { y: 10.2, d: range(0, 11).map((i) => qrow(1) + 1.6 + i * 2.6), panjang: 2 * L[2] - 0.96 }
export { QB }
