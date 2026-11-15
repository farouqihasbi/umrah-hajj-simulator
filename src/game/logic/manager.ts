/**
 * Peran Travel Manager: pengelolaan rombongan SIMULASI. Semua fungsi murni dan hanya bekerja pada data contoh;
 * tidak ada koneksi ke Kloterin.id dan tidak ada data jamaah sungguhan.
 */
export interface Pilgrim { id: number; name: string; /** L = laki-laki, P = perempuan */ sex: 'L' | 'P'; /** nomor keluarga; 0 = berangkat sendiri */ family: number }
export type RoomType = 'Keluarga' | 'Pria' | 'Wanita'
export interface Room { no: number; type: RoomType; members: Pilgrim[] }
export interface Bus { no: number; members: Pilgrim[]; seats: number }

const byFamily = (list: Pilgrim[]): Pilgrim[][] => {
  const fam = new Map<number, Pilgrim[]>(), solo: Pilgrim[][] = []
  for (const p of list) { if (p.family === 0) solo.push([p]); else fam.set(p.family, [...(fam.get(p.family) ?? []), p]) }
  return [...fam.values(), ...solo]
}

/**
 * Rooming list: satu keluarga (pria dan wanita, paling banyak `capacity` orang) mendapat kamar keluarga;
 * selain itu kamar dipisah pria dan wanita, dan anggota keluarga yang sejenis diusahakan sekamar.
 * Tidak pernah mencampur pria dan wanita yang bukan satu keluarga.
 */
export function roomingList(pilgrims: Pilgrim[], capacity: number): Room[] {
  const cap = Math.max(1, Math.floor(capacity)), rooms: Room[] = [], rest: Pilgrim[][] = []
  for (const g of byFamily(pilgrims)) {
    const mixed = g.some((p) => p.sex === 'L') && g.some((p) => p.sex === 'P')
    if (mixed && g.length <= cap) rooms.push({ no: 0, type: 'Keluarga', members: g })
    else for (const sex of ['L', 'P'] as const) { const part = g.filter((p) => p.sex === sex); if (part.length) rest.push(part) }
  }
  for (const sex of ['L', 'P'] as const) {
    const open: Pilgrim[][] = []
    // kelompok besar lebih dulu supaya anggota keluarga sejenis tetap sekamar
    for (const g of rest.filter((x) => x[0].sex === sex).sort((a, b) => b.length - a.length)) {
      let chunk = [...g]
      while (chunk.length) {
        const fit = open.find((r) => r.length + Math.min(chunk.length, cap) <= cap)
        const take = chunk.slice(0, cap)
        if (fit && take.length <= cap - fit.length) fit.push(...take); else open.push([...take])
        chunk = chunk.slice(take.length)
      }
    }
    for (const r of open) rooms.push({ no: 0, type: sex === 'L' ? 'Pria' : 'Wanita', members: r })
  }
  return rooms.map((r, i) => ({ ...r, no: i + 1 }))
}

/** manifest bus: keluarga tidak dipisah bila muat; yang tidak mendapat kursi dikembalikan di `left` */
export function busManifest(pilgrims: Pilgrim[], buses: number, seats: number): { buses: Bus[]; left: Pilgrim[] } {
  const out: Bus[] = Array.from({ length: Math.max(0, Math.floor(buses)) }, (_, i) => ({ no: i + 1, members: [], seats: Math.max(0, Math.floor(seats)) })), left: Pilgrim[] = []
  for (const g of byFamily(pilgrims)) {
    const whole = out.find((b) => b.seats - b.members.length >= g.length)
    if (whole) { whole.members.push(...g); continue }
    for (const p of g) { const b = out.find((x) => x.seats - x.members.length >= 1); if (b) b.members.push(p); else left.push(p) }
  }
  return { buses: out, left }
}

/** pemeriksaan rooming list: daftar masalah (kosong = sah) */
export function roomingProblems(pilgrims: Pilgrim[], rooms: Room[], capacity: number): string[] {
  const bad: string[] = [], seen = new Map<number, number>()
  for (const r of rooms) {
    if (r.members.length > capacity) bad.push(`Kamar ${r.no} melebihi kapasitas`)
    const mixed = r.members.some((p) => p.sex === 'L') && r.members.some((p) => p.sex === 'P')
    if (mixed && (r.members[0].family === 0 || r.members.some((p) => p.family !== r.members[0].family))) bad.push(`Kamar ${r.no} mencampur pria dan wanita bukan sekeluarga`)
    for (const p of r.members) seen.set(p.id, (seen.get(p.id) ?? 0) + 1)
  }
  for (const p of pilgrims) { const n = seen.get(p.id) ?? 0; if (n !== 1) bad.push(`${p.name} ${n === 0 ? 'belum mendapat kamar' : 'tercatat di lebih dari satu kamar'}`) }
  return bad
}

/** tugas pengelolaan yang dicatat sebagai progres peran */
export const MANAGER_TASKS: { id: string; label: string }[] = [
  { id: 'paket', label: 'Menyusun paket perjalanan simulasi' },
  { id: 'rooming', label: 'Menerbitkan rooming list' },
  { id: 'manifest', label: 'Menerbitkan manifest bus' },
  { id: 'petugas', label: 'Menugaskan Tour Leader dan mutawwif' },
  { id: 'jadwal', label: 'Mengesahkan jadwal perjalanan' },
]
