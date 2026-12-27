/**
 * Penghalang lembut di saf yang sedang dipakai shalat (permintaan pemilik proyek 2026-11-17): pemain tidak boleh berjalan menembus
 * jamaah yang shalat atau melintas tepat di depannya. Bukan dinding: pemain yang masuk ke daerah seorang jamaah didorong pelan keluar
 * lewat sisi terdekat, sehingga ia memutar lewat belakang saf atau lewat ujung saf.
 * Daerah seorang jamaah (sumbu lokal: depan = arah Ka'bah): selebar badan ditambah kelonggaran, sedikit di belakang tumit, dan sampai
 * tempat sujud di depannya. Fungsi murni supaya bisa diuji tanpa mesin 3D.
 */
export interface Worshipper { x: number; z: number; /** lantai tempat ia salat: kosong = lantai dasar, 1 = lantai atas */ lantai?: number; /** arah hadap (ke Ka'bah) */ ry: number; /** ada jamaah lain rapat di kiri / kanan: pemain tidak didorong ke sana */ left?: boolean; right?: boolean }
/** setengah lebar daerah, jarak di belakang tumit, dan jarak di depan (sampai lewat tempat sujud), meter */
export const BARRIER = { side: 0.8, back: 0.7, front: 1.7 } as const
/** dua jamaah dianggap rapat (tidak bisa dilewati di antaranya) bila berjarak kurang dari ini di saf yang sama */
export const BARRIER_NEIGHBOUR = 2 * BARRIER.side + 0.5

const local = (w: Worshipper, x: number, z: number): [number, number] => { const dx = x - w.x, dz = z - w.z, s = Math.sin(w.ry), c = Math.cos(w.ry); return [dx * c - dz * s, dx * s + dz * c] }
/** tandai jamaah yang punya tetangga rapat di kiri atau kanannya */
export function linkWorshippers(list: Worshipper[]): Worshipper[] {
  return list.map((w) => {
    let left = false, right = false
    for (const o of list) if (o !== w) { const [lx, lz] = local(w, o.x, o.z); if (Math.abs(lz) < 0.9 && Math.abs(lx) < BARRIER_NEIGHBOUR) { if (lx < 0) left = true; else right = true } }
    return { ...w, left, right }
  })
}
export interface Push { /** arah dorongan (vektor satuan) */ nx: number; nz: number; /** seberapa dalam pemain masuk (meter) */ depth: number }
/** dorongan keluar untuk pemain di (x, z) di lantai itu, atau null bila ia tidak berada di daerah jamaah mana pun */
export function barrierPush(x: number, z: number, list: Worshipper[], lantai = 0): Push | null {
  let best: Push | null = null
  for (const w of list) {
    if ((w.lantai ?? 0) !== lantai || Math.abs(x - w.x) > 3 || Math.abs(z - w.z) > 3) continue
    const [lx, lz] = local(w, x, z)
    if (Math.abs(lx) >= BARRIER.side || lz <= -BARRIER.back || lz >= BARRIER.front) continue
    const s = Math.sin(w.ry), c = Math.cos(w.ry)
    // jalan keluar: belakang, depan, kiri, kanan (kiri/kanan hanya bila tidak ada jamaah rapat di sana)
    const exits: [number, number, number][] = [[lz + BARRIER.back, -s, -c], [BARRIER.front - lz, s, c]]
    if (!w.left) exits.push([BARRIER.side + lx, -c, s])
    if (!w.right) exits.push([BARRIER.side - lx, c, -s])
    const e = exits.reduce((a, b) => (b[0] < a[0] ? b : a))
    if (!best || e[0] > best.depth) best = { nx: e[1], nz: e[2], depth: e[0] }
  }
  return best
}
/**
 * Kecepatan pemain setelah penghalang: gerak yang menuju ke dalam daerah dibuang, lalu ditambah dorongan keluar yang membesar
 * dengan kedalaman (paling cepat `max` m/detik), jadi pemain tidak tersangkut dan tidak terlempar.
 */
export function applyBarrier(vx: number, vz: number, p: Push, max = 3.2): [number, number] {
  const into = vx * p.nx + vz * p.nz
  if (into < 0) { vx -= into * p.nx; vz -= into * p.nz }
  const out = Math.min(max, 1.2 + p.depth * 5)
  return [vx + p.nx * out, vz + p.nz * out]
}
/** jamaah zona shalat yang sedang digambar; diisi kerumunan (render/Crowd.tsx), dibaca pemain (render/Player.tsx) */
export const prayRig = { list: [] as Worshipper[] }
const sources = new Map<string, Worshipper[]>()
/** ganti jamaah dari satu kerumunan di satu lantai (`id`); daftar kosong = kerumunan itu dilepas */
export function setWorshippers(id: string, list: Worshipper[]): void {
  if (list.length) sources.set(id, linkWorshippers(list)); else sources.delete(id)
  prayRig.list = [...sources.values()].flat()
}
