import type { HotelDef } from '../logic/hotel'

// DATA SIMULASI. Nomor kamar, lantai dan tipe kamar hanya contoh untuk latihan, bukan data hotel mana pun.
// Penghuni kamar berasal dari rombongan NPC fiktif (`logic/rooming.ts`), bukan data jamaah Kloterin.id.

export const HOTELS: Record<'zamzam' | 'madinah', HotelDef> = {
  zamzam: {
    id: 'zamzam', name: 'Hotel Tower Zamzam (simulasi)', lobby: 'zlobby', corridor: 'zkor', room: 'zroom',
    roomNo: '1207', floor: 12, type: 'quad', lobbyArrive: [8.5, -4], corridorArrive: [10.5, 0],
  },
  madinah: {
    id: 'madinah', name: 'Hotel Jamaah Madinah (fiktif)', lobby: 'city', corridor: 'koridor', room: 'kamar',
    roomNo: '512', floor: 5, type: 'twin', lobbyArrive: [-5, 242], corridorArrive: [10.5, 0],
  },
}
/** hotel yang memiliki zona ini (lobi, koridor atau kamar); null bila zona bukan bagian hotel */
export function hotelOfZone(zone: string): HotelDef | null {
  return Object.values(HOTELS).find((h) => h.lobby === zone || h.corridor === zone || h.room === zone) ?? null
}
/** lantai tempat zona itu berada: koridor dan kamar di lantai kamar, selain itu lobi */
export const floorOfZone = (h: HotelDef, zone: string): number => (zone === h.corridor || zone === h.room ? h.floor : 0)
