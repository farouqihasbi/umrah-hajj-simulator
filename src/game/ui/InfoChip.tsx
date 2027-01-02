'use client'
import { navFloor } from '../config/masaaUpper'
import { FLOOR_NAME, NAV_PLACES } from '../data/haramNav'
import { JENIS, JENIS_HARAM, TEMPAT_MD, dekatHaram, dekatMd, jenisHaram } from '../data/infoTempat'
import { useGame, isMadinah } from '../state/store'

/** baris informasi di kartu atas: nama tempat di dekat pemain (ditekan untuk membaca keterangannya), atau ajakan membuka peta tempat */
export function InfoChip() {
  const set = useGame((s) => s.set), kota = useGame((s) => isMadinah(s.mode) && s.zone === 'city'), haram = useGame((s) => !isMadinah(s.mode) || s.zone === 'makkah')
  const id = useGame((s) => (kota ? (s.mm[1] < 700 ? dekatMd(s.mm[0], s.mm[1])?.id ?? '' : null) : haram ? dekatHaram(s.mm[0], s.mm[1], navFloor(s.savedY))?.id ?? '' : null))
  const lantai = useGame((s) => navFloor(s.savedY))
  if (id === null) return null
  const t = kota ? TEMPAT_MD.find((q) => q.id === id) : undefined, p = haram && !kota ? NAV_PLACES.find((q) => q.id === id) : undefined
  if (t) return <button className="info-chip" data-dekat={t.id} onClick={() => set({ card: { title: t.nama, body: `${t.isi}\n${t.catatan}` } })}><i>{JENIS[t.jenis].ikon}</i><span>Di dekat Anda: <b>{t.nama}</b></span><u>Baca</u></button>
  if (p) { const j = jenisHaram(p); return <button className="info-chip" data-dekat={p.id} onClick={() => set({ card: { title: p.name, body: `${p.cat} · ${FLOOR_NAME[lantai]}.${p.access ? ' Bisa dipakai pengguna kursi roda.' : ''}${p.note ? `\nCatatan: ${p.note}.` : ''}` } })}><i>{j ? JENIS_HARAM[j].ikon : '📍'}</i><span>Di dekat Anda: <b>{p.name}</b></span><u>Baca</u></button> }
  return <button className="info-chip cari" onClick={() => set(kota ? { mapOpen: true } : { navOpen: true })}><i>ℹ️</i><span>{kota ? 'Cari toilet, gerbang, perpustakaan, Raudhah, hotel' : 'Cari toilet, Zamzam, gerbang, lift'}</span></button>
}
