import { BAQI, BUS_STOP, ESCALATORS, FENCE_GATES, GATE_SIGNS, HOME, HOME_DOOR, MQ, MUWAJAHAH_Z, NABAWI_DOORS_F, NABAWI_WOMEN, NAMED, NAMED_SIZE, RAWDAH, SERVICES, bigGateAt, type Pt } from '../config/madinah'
import { ZAMZAM } from '../render/madinah/nabawiModules'
import { FACILITIES } from './haramFacilities'
import { HARAM_NAV, NAV_PLACES, type NavPlace } from './haramNav'
import { HOTSPOTS, RAUDHAH_INFO } from './madinahMission'

/**
 * Informasi tempat di sekitar pemain: toilet, gerbang, perpustakaan, Raudhah, Zamzam, hotel, dan lain-lain.
 * Nomor, nama dan letaknya dari tata letak permainan (sebagian besar OpenStreetMap, lihat docs/ARSITEKTUR-NABAWI.md); jaraknya dihitung, bukan data resmi.
 * Tidak ada teks hukum atau doa baru di sini; keterangan Raudhah memakai teks misi yang sudah ada (belum ditinjau pembimbing).
 */
export type JenisTempat = 'toilet' | 'gerbang' | 'pagar' | 'raudhah' | 'ibadah' | 'zamzam' | 'pustaka' | 'hotel' | 'makan' | 'bus' | 'ziarah'
export const JENIS: Record<JenisTempat, { nama: string; ikon: string; warna: string }> = {
  toilet: { nama: 'Toilet & wudu', ikon: '🚻', warna: '#1f6fd0' }, gerbang: { nama: 'Gerbang masjid', ikon: '🕌', warna: '#0E4F45' }, pagar: { nama: 'Gerbang halaman', ikon: '🚪', warna: '#6b7f78' },
  raudhah: { nama: 'Raudhah', ikon: '🌿', warna: '#2f9a55' }, ibadah: { nama: 'Area salat', ikon: '🧎', warna: '#7a2630' }, zamzam: { nama: 'Air Zamzam', ikon: '💧', warna: '#1b8fb0' },
  pustaka: { nama: 'Perpustakaan', ikon: '📚', warna: '#8a5a1c' }, hotel: { nama: 'Hotel', ikon: '🏨', warna: '#3f5a72' }, makan: { nama: 'Makan & belanja', ikon: '🛍️', warna: '#b0552d' },
  bus: { nama: 'Bus', ikon: '🚌', warna: '#5b4aa8' }, ziarah: { nama: 'Ziarah', ikon: '📍', warna: '#c9a227' },
}
export interface Tempat {
  id: string; nama: string; jenis: JenisTempat
  /** letak di peta, dan titik berjalan kaki ke sana (di depan pintunya) */ letak: Pt; pos: Pt
  /** sedekat ini (m, dari `letak`) tempatnya disebut "di dekat Anda" */ dekat: number
  isi: string
  /** asal keterangan dan batasnya */ catatan: string
}
const jarak = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** pembulatan jarak yang dibaca orang: 5 m di bawah 50 m, selebihnya 10 m */
export const bulat = (d: number) => (d < 50 ? Math.max(5, Math.round(d / 5) * 5) : Math.round(d / 10) * 10)
/** sisi masjid tempat titik itu berada (kiblat di selatan) */
export function sisi([x, z]: Pt): string {
  const ns = z < MQ.zNorth ? 'utara' : z > MQ.zWing ? 'selatan' : '', bt = x < MQ.x0 ? 'barat' : x > MQ.x1 - 16 ? 'timur' : ''
  if (!ns) return bt || 'dalam'
  // sudut: jauh ke samping sekaligus jauh ke utara atau selatan
  if (!bt || (z > MQ.zNorth - 20 && z < MQ.zWing + 1)) return ns
  return ns === 'utara' ? (bt === 'barat' ? 'barat laut' : 'timur laut') : bt === 'barat' ? 'barat daya' : 'tenggara'
}
const PAGAR: Tempat[] = FENCE_GATES.map((g) => {
  const p: Pt = [g.x, g.z], hotel = NAMED.filter((n) => n.kind === 'hotel').map((n) => ({ n, d: jarak(p, [n.x, n.z]) })).filter((h) => h.d < 190).sort((a, b) => a.d - b.d).slice(0, 3)
  return { id: `pagar-${g.n}`, nama: `Gerbang halaman ${g.n}`, jenis: 'pagar', letak: p, pos: p, dekat: g.half + 5,
    isi: `Pintu pagar pelataran di sisi ${sisi(p)}. ${hotel.length ? `Hotel terdekat dari sini: ${hotel.map((h) => `${h.n.name} (±${bulat(h.d)} m)`).join(', ')}. ` : ''}Ingat nomornya supaya mudah pulang ke hotel atau bertemu rombongan.`,
    catatan: 'Nomor dan letak dari peta terbuka.' }
})
const pagarDekat = (p: Pt) => PAGAR.map((g) => ({ g, d: jarak(p, g.letak) })).sort((a, b) => a.d - b.d)[0]
const TOILET: Tempat[] = SERVICES.map((v) => {
  const p: Pt = [v.x, v.z], q = pagarDekat(p), ke = v.z < (MQ.zNorth + MQ.zQibla) / 2 ? 1 : -1
  return { id: `toilet-${v.n}`, nama: `Toilet dan tempat wudu ${v.n}`, jenis: 'toilet', letak: p, pos: [v.x, v.z + ke * (v.d / 2 + 2.5)], dekat: 20,
    isi: `Bangunan layanan nomor ${v.n} di pelataran ${sisi(p)}: toilet dan tempat wudu. Gerbang halaman terdekat: ${q.g.nama.replace('Gerbang halaman ', '')} (±${bulat(q.d)} m). Lihat papan pria atau wanita sebelum masuk, dan ingat nomornya supaya mudah kembali ke rombongan.`,
    catatan: 'Nomor dan letak dari peta terbuka. Bagian dalamnya belum bisa dimasuki di permainan ini.' }
})
/** keterangan tambahan gerbang masjid: yang paling dekat dari gerbang itu */
const DEKAT_GERBANG: Record<string, string> = {
  'As-Salam': 'Di permainan ini jalur menuju Raudhah dan tempat mengucap salam kepada Rasulullah ﷺ dimulai dari gerbang ini.',
  "Al-Baqi'": "Jalur keluar sesudah mengucap salam, searah menuju pemakaman Baqi'.",
  'Al-Aqiq': 'Perpustakaan di atap barat dicapai lewat eskalator di dekat gerbang ini.',
}
const GERBANG: Tempat[] = GATE_SIGNS.map((g) => {
  const [no, ...n] = g.text.split(' · '), nama = n.filter((t) => !/^pintu wanita$/.test(t)).join(' · '), p: Pt = [g.x, g.z], besar = !!bigGateAt(g.x, g.z), d = besar ? 14 : 5
  const pos: Pt = Math.abs(g.z - MQ.zNorth) < 0.1 ? [g.x, g.z - d] : Math.abs(g.z - MQ.zWing) < 0.1 ? [g.x, g.z + d] : [g.x + (g.x < (MQ.x0 + MQ.x1) / 2 ? -d : d), g.z]
  return { id: `gerbang-${no}`, nama: `Gerbang ${no}${nama ? ` ${nama}` : ''}`, jenis: 'gerbang', letak: p, pos, dekat: besar ? 19 : 8,
    isi: `Gerbang masjid nomor ${no} di sisi ${sisi(pos)}${g.women ? ', menuju area salat wanita' : ''}. ${DEKAT_GERBANG[nama] ?? ''}${DEKAT_GERBANG[nama] ? ' ' : ''}Ingat nomor gerbang tempat Anda masuk, karena pintu masjid banyak dan bentuknya mirip.`,
    catatan: 'Nomor dan letak dari peta terbuka. Di lokasi, pembagian pintu pria dan wanita diatur petugas dan bisa berubah.' }
})
const gerbang = (kata: string) => GERBANG.find((g) => g.nama.includes(kata))!
/** titik di depan bangunan `p` (setengah ukuran hx, hz) yang menghadap masjid */
const depan = ([x, z]: Pt, hx: number, hz: number): Pt => (z > 126 ? [x, z - hz - 4] : z < -418 ? [x, z + hz + 4] : x < -330 ? [x + hx + 4, z] : [x - hx - 4, z])
const HOTEL: Tempat[] = [
  { id: 'hotel-jamaah', nama: 'Hotel Jamaah (hotel Anda)', jenis: 'hotel', letak: [(HOME.x0 + HOME.x1) / 2, (HOME.z0 + HOME.z1) / 2], pos: [HOME_DOOR.x, HOME.z0 - 6], dekat: 30,
    isi: 'Tempat Anda menginap: lobi, lift, dan kamar. Dari masjid, keluar lewat Gerbang halaman 369 lalu menyeberang di zebra cross.', catatan: 'Hotel ini fiktif.' },
  ...NAMED.filter((n) => n.kind === 'hotel').map((n): Tempat => { const p: Pt = [n.x, n.z], q = pagarDekat(p); return { id: `hotel-${n.name}`, nama: n.name, jenis: 'hotel', letak: p, pos: depan(p, NAMED_SIZE.hotel[0] / 2, NAMED_SIZE.hotel[1] / 2), dekat: 27,
    isi: `Hotel di sisi ${sisi(p)} masjid, ±${bulat(q.d)} m dari ${q.g.nama}.`, catatan: 'Nama dan letak dari peta terbuka; bentuk gedungnya disederhanakan. Bukan iklan atau rekomendasi.' } }),
]
const TOKO = ['Toko Kurma', 'Minimarket', 'Rumah Makan Indonesia', 'Toko oleh-oleh dan sajadah']
const MAKAN: Tempat[] = HOTSPOTS.filter((h) => h.zone === 'city' && h.action.type === 'shop' && h.pos[1] < 300).map((h, i) => ({ id: h.id, nama: TOKO[i], jenis: 'makan', letak: h.pos as Pt, pos: h.pos as Pt, dekat: 9,
  isi: 'Di tepi jalan deret hotel selatan. Mendekatlah ke etalasenya untuk berbelanja.', catatan: 'Toko ini penempatan simulasi.' }))
const MASUK = gerbang('As-Salam')
/** semua tempat di sekitar Masjid Nabawi */
export const TEMPAT_MD: Tempat[] = [
  { id: 'raudhah', nama: 'Raudhah', jenis: 'raudhah', letak: [(RAWDAH.x0 + RAWDAH.x1) / 2, (RAWDAH.z0 + RAWDAH.z1) / 2], pos: MASUK.pos, dekat: 15, isi: `${RAUDHAH_INFO} Di permainan ini masuklah lewat ${MASUK.nama}.`, catatan: 'Keterangan ini belum ditinjau pembimbing.' },
  { id: 'muwajahah', nama: 'Muwajahah (tempat mengucap salam)', jenis: 'raudhah', letak: [RAWDAH.x1 + 8, MUWAJAHAH_Z], pos: MASUK.pos, dekat: 6, isi: `Lorong di depan makam Rasulullah ﷺ, di sisi kiblatnya. Arusnya searah: masuk lewat ${MASUK.nama}, keluar lewat ${gerbang("Al-Baqi'").nama}. Suara dipelankan dan terus berjalan supaya tidak menghalangi orang di belakang.`, catatan: 'Keterangan ini belum ditinjau pembimbing; arus di lokasi diatur petugas.' },
  { id: 'perpustakaan', nama: 'Perpustakaan Masjid Nabawi', jenis: 'pustaka', letak: ESCALATORS[0].c, pos: gerbang('Al-Aqiq').pos, dekat: 16,
    isi: 'Berada di bagian barat atap masjid dan dicapai lewat eskalator nomor 10, di dekat Gerbang 10–11. Ada ruang baca pria, wanita dan anak, bagian naskah kuno, serta perpustakaan suara. Jam bukanya bisa berubah; tanyakan kepada petugas. Di permainan ini atapnya belum bisa didatangi.',
    catatan: 'Dari Saudipedia dan Wikipedia bahasa Arab (dibaca 2027-01-02); letak eskalatornya dari peta terbuka.' },
  ...NABAWI_WOMEN.map((r, i): Tempat => ({ id: `wanita-${i}`, nama: `Area salat wanita ${i ? 'timur laut' : 'barat laut'}`, jenis: 'ibadah', letak: NABAWI_DOORS_F[i], pos: gerbang(i ? '24–26' : '12–14').pos, dekat: 9, isi: `Area salat wanita di dalam masjid, dibatasi sekat. Masuk lewat ${gerbang(i ? '24–26' : '12–14').nama}.`, catatan: 'Penataan simulasi. Di lokasi areanya diatur petugas dan bisa berubah.' })),
  { id: 'pria', nama: 'Area salat pria', jenis: 'ibadah', letak: [3.2, -120], pos: gerbang('Hijrah').pos, dekat: 9, isi: `Ruang salat pria di bagian depan, di belakang imam. Dari selatan masuk lewat ${gerbang('Hijrah').nama}.`, catatan: 'Penataan simulasi. Di lokasi areanya diatur petugas dan bisa berubah.' },
  ...ZAMZAM.map((p, i): Tempat => ({ id: `zamzam-${i}`, nama: `Air Zamzam ${i + 1}`, jenis: 'zamzam', letak: p, pos: p, dekat: 5, isi: 'Wadah air Zamzam di dalam masjid. Ambil secukupnya, pakai gelas bersih, buang gelas bekas ke tempatnya, dan jaga lantai tetap kering.', catatan: 'Letaknya penempatan simulasi.' })),
  ...TOILET, ...GERBANG, ...PAGAR, ...HOTEL, ...MAKAN,
  { id: 'halte', nama: 'Halte bus ziarah', jenis: 'bus', letak: BUS_STOP, pos: BUS_STOP, dekat: 12, isi: 'Bus ke Masjid Quba, Masjid Qiblatain, Khandaq, dan Uhud. Mendekatlah ke bus untuk memilih tujuan.', catatan: 'Letaknya penempatan simulasi.' },
  { id: 'baqi', nama: "Pemakaman Baqi'", jenis: 'ziarah', letak: [BAQI.x0, 6], pos: [364, 6], dekat: 22, isi: `Pemakaman utama Madinah di timur masjid. Dari pelataran keluar lewat ${pagarDekat([197, 0]).g.nama}. Di permainan ini dikunjungi sampai pintunya.`, catatan: 'Letak dari peta terbuka. Jam dan aturan masuknya ditentukan petugas.' },
  ...NAMED.filter((n) => n.kind === 'masjid').map((n): Tempat => { const p: Pt = [n.x, n.z]; return { id: `masjid-${n.name}`, nama: n.name, jenis: 'ziarah', letak: p, pos: depan(p, NAMED_SIZE.masjid[0] / 2, NAMED_SIZE.masjid[1] / 2), dekat: 22, isi: `Masjid di sisi ${sisi(p)} Masjid Nabawi, ±${bulat(pagarDekat(p).d)} m dari ${pagarDekat(p).g.nama}.`, catatan: 'Letak dari peta terbuka; bentuknya disederhanakan.' } }),
]
/** tempat yang disebut "di dekat Anda": yang paling dekat menurut ukuran tempatnya; yang kecil (Zamzam, Raudhah) menang atas bangunan besar di sekitarnya */
export function dekatMd(x: number, z: number): Tempat | null {
  let best: Tempat | null = null, bd = 1
  for (const t of TEMPAT_MD) { const d = Math.hypot(t.letak[0] - x, t.letak[1] - z) / t.dekat; if (d < bd) { bd = d; best = t } }
  return best
}
export const tempatDi = (p: readonly number[] | null) => (p ? TEMPAT_MD.find((t) => t.pos[0] === p[0] && t.pos[1] === p[1]) ?? null : null)
export interface Terurut { t: Tempat; d: number }
/** daftar untuk peta: menurut jenis dan kata yang dicari, dari yang terdekat. Tanpa jenis dan tanpa kata: satu yang terdekat dari tiap jenis */
export function daftarMd(x: number, z: number, jenis: JenisTempat | null, kata = ''): Terurut[] {
  const k = kata.trim().toLowerCase(), cocok = (t: Tempat) => !k || `${t.nama} ${JENIS[t.jenis].nama} ${t.isi}`.toLowerCase().includes(k)
  const L = TEMPAT_MD.filter((t) => (!jenis || t.jenis === jenis) && cocok(t)).map((t) => ({ t, d: jarak(t.pos, [x, z]) })).sort((a, b) => a.d - b.d)
  // yang namanya sendiri memuat kata itu didahulukan
  if (k) return L.sort((a, b) => Number(b.t.nama.toLowerCase().includes(k)) - Number(a.t.nama.toLowerCase().includes(k)) || a.d - b.d)
  if (jenis) return L
  const sudah = new Set<JenisTempat>(); return L.filter(({ t }) => !sudah.has(t.jenis) && !!sudah.add(t.jenis))
}

// ---------- Masjidil Haram: memakai tujuan peta yang sudah ada (data/haramNav.ts) ----------
export type JenisHaram = 'toilet' | 'zamzam' | 'gerbang' | 'lift' | 'duduk' | 'ibadah'
export const JENIS_HARAM: Record<JenisHaram, { nama: string; ikon: string }> = { toilet: { nama: 'Toilet & wudu', ikon: '🚻' }, zamzam: { nama: 'Air Zamzam', ikon: '💧' }, gerbang: { nama: 'Gerbang', ikon: '🕌' }, lift: { nama: 'Lift & eskalator', ikon: '🛗' }, duduk: { nama: 'Tempat duduk', ikon: '🪑' }, ibadah: { nama: 'Ibadah', ikon: '🧎' } }
const FAS = new Map(FACILITIES.filter((f) => f.node).map((f) => [f.node, f.kind])), SIMPUL = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
export function jenisHaram(p: NavPlace): JenisHaram | null {
  const f = FAS.get(p.id)
  if (f === 'toilet' || f === 'wudhu' || /wud[hu]+|toilet/i.test(p.name)) return 'toilet'
  if (f === 'zamzam' || /zamzam|air minum/i.test(p.name)) return 'zamzam'
  if (f === 'rest') return 'duduk'
  if (p.cat === 'Gerbang') return 'gerbang'
  if (p.cat === 'Akses lantai' && /lift|eskalator/i.test(p.name)) return 'lift'
  return p.cat === 'Ibadah' ? 'ibadah' : null
}
/** tujuan peta dari yang terdekat; beda lantai dihitung 60 m lebih jauh */
export function urutHaram(list: NavPlace[], x: number, z: number, lantai: number): { p: NavPlace; d: number }[] {
  return list.map((p) => { const n = SIMPUL.get(p.id)!; return { p, d: jarak(n.pos as Pt, [x, z]) + (n.floor === lantai ? 0 : 60) } }).sort((a, b) => a.d - b.d)
}
/** tempat Masjidil Haram di dekat pemain, di lantai yang sama */
export function dekatHaram(x: number, z: number, lantai: number): NavPlace | null {
  let best: NavPlace | null = null, bd = 13
  for (const p of NAV_PLACES) { const n = SIMPUL.get(p.id)!; if (n.floor !== lantai) continue; const d = jarak(n.pos as Pt, [x, z]); if (d < bd) { bd = d; best = p } }
  return best
}
