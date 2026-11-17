// Sistem hotel umum (tanpa rendering): tipe kamar, pemeriksa rooming list, kartu kamar dan lift.
// Rooming list dan check-in pemain sejak V12 fase H berasal dari rombongan beridentitas (`logic/rooming.ts`).
// dipakai oleh semua hotel (Tower Zamzam di Makkah, hotel jamaah di Madinah).
// Semua nama tamu, nomor kamar dan lantai adalah DATA SIMULASI, bukan data hotel atau jamaah sungguhan.
export type RoomType = 'twin' | 'triple' | 'quad' | 'family'
export const ROOM_BEDS: Record<RoomType, number> = { twin: 2, triple: 3, quad: 4, family: 4 }
export const ROOM_LABEL: Record<RoomType, string> = { twin: 'Twin (2 tempat tidur)', triple: 'Triple (3 tempat tidur)', quad: 'Quad (4 tempat tidur)', family: 'Keluarga (4 tempat tidur)' }

export interface HotelDef {
  id: string
  name: string
  /** zona lobi, koridor lantai kamar, dan kamar */
  lobby: string; corridor: string; room: string
  /** kamar pemain: nomor, lantai, tipe */
  roomNo: string; floor: number; type: RoomType
  /** titik muncul saat keluar lift di lobi dan di koridor */
  lobbyArrive: [number, number]; corridorArrive: [number, number]
}
/** satu baris rooming list; `women` = kamar wanita, null = kamar keluarga */
export interface RoomRow { room: string; floor: number; type: RoomType; guests: string[]; women: boolean | null; mine?: boolean }
export interface Stay { hotel: string; room: string; floor: number; type: RoomType; mates: string[] }

/** masalah pada rooming list: kamar melebihi kapasitas atau nomor kamar ganda */
export function roomingIssues(rows: RoomRow[]): string[] {
  const out: string[] = [], seen = new Set<string>()
  for (const r of rows) {
    if (r.guests.length > ROOM_BEDS[r.type]) out.push(`Kamar ${r.room} melebihi kapasitas`)
    if (seen.has(r.room)) out.push(`Nomor kamar ${r.room} ganda`)
    seen.add(r.room)
  }
  return out
}
/** kartu kamar hanya berlaku di hotel tempat pemain check-in */
export const hasAccess = (h: HotelDef, stay: Stay | null): boolean => !!stay && stay.hotel === h.id

export interface LiftFloor { floor: number; label: string; enabled: boolean; here: boolean; note: string }
/** tombol lantai di panel lift. `at` = lantai tempat pemain berada (0 = lobi) */
export function liftFloors(h: HotelDef, stay: Stay | null, at: number): LiftFloor[] {
  const ok = hasAccess(h, stay)
  const row = (floor: number, enabled: boolean, note: string): LiftFloor => ({ floor, label: floor === 0 ? 'L · Lobi' : `Lantai ${floor}`, enabled: enabled && floor !== at, here: floor === at, note: floor === at ? 'Anda di sini' : note })
  return [
    row(h.floor + 1, false, 'Kartu Anda tidak membuka lantai ini'),
    row(h.floor, ok, ok ? `Lantai kamar Anda (${h.roomNo})` : 'Perlu kartu kamar: check-in dulu di resepsionis'),
    row(h.floor - 1, false, 'Kartu Anda tidak membuka lantai ini'),
    row(0, true, 'Resepsionis, restoran, pintu keluar'),
  ]
}
/** angka lantai yang tampil di penunjuk lift selama perjalanan (t dari 0 sampai 1) */
export function liftIndicator(from: number, to: number, t: number): string {
  const f = Math.round(from + (to - from) * Math.max(0, Math.min(1, t)))
  return f === 0 ? 'L' : String(f)
}
