import type { HotelDef, RoomRow } from '../logic/hotel'

// DATA SIMULASI. Nama tamu fiktif; nomor kamar, lantai dan tipe kamar hanya contoh untuk latihan,
// bukan data hotel mana pun dan bukan data jamaah Kloterin.id.
const row = (room: string, floor: number, type: RoomRow['type'], women: boolean | null, guests: string[]): RoomRow => ({ room, floor, type, women, guests })

export const HOTELS: Record<'zamzam' | 'madinah', HotelDef> = {
  zamzam: {
    id: 'zamzam', name: 'Hotel Tower Zamzam (simulasi)', lobby: 'zlobby', corridor: 'zkor', room: 'zroom',
    roomNo: '1207', floor: 12, type: 'quad', lobbyArrive: [8.5, -4], corridorArrive: [10.5, 0],
    mates: { pria: ['Pak Hasan', 'Pak Yusuf', 'Pak Rahmat'], wanita: ['Bu Aminah', 'Bu Salma', 'Bu Wati'] },
    others: [
      row('1205', 12, 'twin', false, ['Pak Darto', 'Pak Imron']),
      row('1206', 12, 'triple', true, ['Bu Nur', 'Bu Lilis', 'Bu Hana']),
      row('1208', 12, 'family', null, ['Pak Fajar', 'Bu Rina', 'Dimas', 'Sari']),
      row('1209', 12, 'quad', true, ['Bu Tuti', 'Bu Endah', 'Bu Maryam', 'Bu Ika']),
      row('1210', 12, 'twin', false, ['Pak Zaki', 'Pak Bayu']),
    ],
  },
  madinah: {
    id: 'madinah', name: 'Hotel Jamaah Madinah (fiktif)', lobby: 'city', corridor: 'koridor', room: 'kamar',
    roomNo: '512', floor: 5, type: 'twin', lobbyArrive: [-5, 242], corridorArrive: [10.5, 0],
    mates: { pria: ['Pak Hasan'], wanita: ['Bu Aminah'] },
    others: [
      row('510', 5, 'twin', false, ['Pak Yusuf', 'Pak Rahmat']),
      row('511', 5, 'triple', true, ['Bu Salma', 'Bu Wati', 'Bu Nur']),
      row('513', 5, 'family', null, ['Pak Fajar', 'Bu Rina', 'Dimas', 'Sari']),
      row('514', 5, 'twin', false, ['Pak Darto', 'Pak Imron']),
    ],
  },
}
/** hotel yang memiliki zona ini (lobi, koridor atau kamar); null bila zona bukan bagian hotel */
export function hotelOfZone(zone: string): HotelDef | null {
  return Object.values(HOTELS).find((h) => h.lobby === zone || h.corridor === zone || h.room === zone) ?? null
}
/** lantai tempat zona itu berada: koridor dan kamar di lantai kamar, selain itu lobi */
export const floorOfZone = (h: HotelDef, zone: string): number => (zone === h.corridor || zone === h.room ? h.floor : 0)
