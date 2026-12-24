import { BLACK_STONE, HIJR, KAABA, KAABA_SIDES, MAQAM, YAMANI, kaabaToWorld } from '../config/world'
import type { Pt } from '../logic/mission'

/**
 * Titik informasi edukatif di sekitar Ka'bah. Pemain yang mendekat mendapat tombol "Baca".
 * Teks ringkas dari keterangan yang umum diajarkan dalam manasik; tanpa lafaz doa dan tanpa dalil.
 * PERLU DITINJAU pembimbing manasik. Ukuran yang disebut adalah ukuran model (pendekatan), bukan data resmi.
 */
export interface InfoSpot { id: string; pos: Pt; label: string; title: string; body: string; dua?: string }
const out = (p: readonly [number, number], add: number): Pt => { const l = Math.hypot(p[0], p[1]); return [p[0] * (1 + add / l), p[1] * (1 + add / l)] }

export const HARAM_SPOTS: InfoSpot[] = [
  { id: 'hajar', pos: out(BLACK_STONE, 3.2), label: 'Hajar Aswad', title: 'Hajar Aswad',
    body: 'Batu hitam di sudut timur Ka\'bah, dalam bingkai perak. Tawaf dimulai dan diakhiri sejajar sudut ini. Saat padat, cukup memberi isyarat dari jauh; tidak perlu berdesakan atau menyakiti jamaah lain.', dua: 'istilam' },
  { id: 'pintu', pos: kaabaToWorld(KAABA.sizeX / 2 + 4.2, -1.5), label: 'Pintu Ka\'bah', title: 'Pintu Ka\'bah dan Multazam',
    body: 'Pintu Ka\'bah berada di dinding timur laut, sekitar dua meter di atas lantai Mataf. Bagian dinding antara pintu dan Hajar Aswad dikenal sebagai Multazam.' },
  { id: 'yamani', pos: out(YAMANI, 3.2), label: 'Rukun Yamani', title: 'Rukun Yamani',
    body: 'Sudut selatan Ka\'bah, satu sudut sebelum Hajar Aswad pada arah tawaf. Doa yang dibaca di antara kedua sudut ini ada di buku doa.', dua: 'yamani' },
  { id: 'hijr', pos: kaabaToWorld(0, -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness + 2.6)), label: 'Hijir Ismail', title: 'Hijir Ismail',
    body: 'Area setengah lingkaran di sisi barat laut Ka\'bah, dibatasi dinding rendah. Area ini termasuk bagian Ka\'bah, sehingga tawaf dilakukan di luar dindingnya dan tidak memotong lewat dalam. Di permainan, dinding ini tidak bisa ditembus.' },
  { id: 'maqam', pos: out(MAQAM, 2.6), label: 'Maqam Ibrahim', title: 'Maqam Ibrahim',
    body: 'Batu pijakan Nabi Ibrahim عليه السلام saat membangun Ka\'bah, kini berada dalam pelindung kaca dan logam. Setelah tawaf, jamaah shalat dua rakaat di belakangnya bila memungkinkan, atau di tempat lain di dalam masjid.', dua: 'maqam' },
  { id: 'kaabah', pos: kaabaToWorld(-(KAABA.sizeX / 2 + 4.2), 0), label: 'Ka\'bah', title: 'Ka\'bah',
    body: `Bangunan di tengah Masjidil Haram yang menjadi kiblat. Keempat dindingnya tidak sama panjang: di model ini ${[KAABA_SIDES.door, KAABA_SIDES.hijr, KAABA_SIDES.southwest, KAABA_SIDES.southeast].map((v) => v.toFixed(2).replace('.', ',')).join('; ')} m (dinding pintu, dinding Hijir, barat daya, tenggara), tingginya sekitar ${KAABA.height.toFixed(0)} m. Tawaf mengelilinginya tujuh putaran dengan Ka\'bah di sebelah kiri.` },
]
export const SPOT_R = 2.6
/** titik informasi terdekat dalam jangkauan, atau null */
export function spotNear(x: number, z: number): InfoSpot | null {
  let best: InfoSpot | null = null, bd = SPOT_R
  for (const s of HARAM_SPOTS) { const d = Math.hypot(s.pos[0] - x, s.pos[1] - z); if (d < bd) { bd = d; best = s } }
  return best
}
