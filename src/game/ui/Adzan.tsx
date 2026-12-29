'use client'
import { useEffect } from 'react'
import { ADZAN, SUARA_ADZAN, VOLUME_ADZAN, lafazUntuk } from '../data/adzan'
import { DUAS } from '../data/duas'
import { NAMA_KOTA, NAMA_SALAT, adzanBerikut, adzanSaat, kotaAdzan, kunciAdzan, type Azan } from '../logic/adzan'
import { ikutJamSaudi, jamUji } from '../logic/suasana'
import { isMadinah, useGame } from '../state/store'
import { DuaSource, ReviewTag } from './Review'
import { stopSpeaking } from './voice'

/** satu pemutar untuk seluruh permainan; berkasnya baru diunduh saat adzan pertama diputar */
let suara: HTMLAudioElement | null = null
/** adzan yang sudah berkumandang selama halaman terbuka */
const sudah = new Set<string>()
let tutup: ReturnType<typeof setTimeout> | undefined

const ubah = (f: (a: Azan) => Azan | null) => { const a = useGame.getState().azan; if (a) useGame.setState({ azan: f(a) }) }
function putar() {
  suara?.play().then(() => ubah((a) => ({ ...a, tahan: false }))).catch((e: Error) => {
    // jeda dan pergantian berkas juga menolak janji play(); hanya larangan putar otomatis yang perlu sentuhan pemain
    if (e.name === 'NotAllowedError') ubah((a) => ({ ...a, tahan: true }))
  })
}
export function mulaiAdzan(a: Azan) {
  clearTimeout(tutup); stopSpeaking()
  if (!suara) {
    suara = new Audio(); suara.preload = 'none'
    suara.onended = () => { ubah((x) => (x.contoh ? null : { ...x, selesai: true })); tutup = setTimeout(() => ubah((x) => (x.selesai ? null : x)), 40000) }
    suara.onerror = () => { ubah((x) => ({ ...x, gagal: true })); tutup = setTimeout(hentiAdzan, 40000) }
  }
  suara.src = SUARA_ADZAN[a.salat]; suara.volume = useGame.getState().azanVol
  useGame.setState({ azan: a }); putar()
}
export function hentiAdzan() { clearTimeout(tutup); suara?.pause(); useGame.setState({ azan: null }) }

const saatIni = () => { const kini = new Date(); return jamUji(new URLSearchParams(window.location.search).get('jam'), kini) ?? kini }

/** menunggu waktu adzan dan memutar rekamannya; tidak menggambar apa pun */
export function AdzanSuara({ aktif }: { aktif: boolean }) {
  const mode = useGame((s) => s.mode), zone = useGame((s) => s.zone), auto = useGame((s) => s.todAuto), vol = useGame((s) => s.azanVol), main = useGame((s) => s.screen === 'playing'), azan = useGame((s) => s.azan)
  const kota = aktif && auto ? kotaAdzan(mode, zone, isMadinah(mode)) : null
  useEffect(() => {
    if (!kota || !main || !vol) return
    const cek = () => {
      const d = saatIni(), s = adzanSaat(d, kota); if (!s || document.hidden) return
      const k = kunciAdzan(d, kota, s); if (sudah.has(k)) return
      sudah.add(k); mulaiAdzan({ salat: s, kota })
    }
    cek(); const id = setInterval(cek, 5000); return () => clearInterval(id)
  }, [kota, main, vol])
  useEffect(() => { if (suara) suara.volume = vol; if (!vol && useGame.getState().azan) hentiAdzan() }, [vol])
  // berhenti sementara saat permainan dijeda atau layar disembunyikan; berakhir bila pemain masuk gedung atau pindah kota
  const berjalan = !!azan && !azan.selesai && !azan.gagal, contoh = !!azan?.contoh, tempat = azan?.kota
  useEffect(() => {
    if (!berjalan) return
    if (!contoh && tempat !== kota) { hentiAdzan(); return }
    const atur = () => { if (document.hidden || (!contoh && !main)) suara?.pause(); else if (suara?.paused) putar() }
    atur(); document.addEventListener('visibilitychange', atur); return () => document.removeEventListener('visibilitychange', atur)
  }, [berjalan, contoh, tempat, kota, main])
  return null
}

/** pemberitahuan kecil di HUD selama adzan dan sesaat sesudahnya */
export function AdzanTanda() {
  const a = useGame((s) => s.azan), set = useGame((s) => s.set)
  if (!a) return null
  return (
    <div className="subtitle azan" role="status" data-azan={a.salat} data-selesai={a.selesai ? 1 : 0} data-tahan={a.tahan ? 1 : 0}>
      <b>{a.contoh ? 'Contoh suara adzan' : a.selesai ? `Adzan ${NAMA_SALAT[a.salat]} selesai` : `Adzan ${NAMA_SALAT[a.salat]}, ${NAMA_KOTA[a.kota]}`}</b>
      <div className="azan-tombol">
        {a.tahan && <button className="mini-btn" onClick={putar}>Ketuk untuk mendengar</button>}
        <button className="mini-btn" onClick={() => set({ azanOpen: true })}>{a.selesai ? 'Doa sesudah adzan' : a.gagal ? 'Suara tidak bisa dimuat. Baca lafaznya' : 'Lafaz dan jawabannya'}</button>
        <button className="mini-btn" onClick={hentiAdzan}>{a.selesai || a.gagal ? 'Tutup' : 'Hentikan suara'}</button>
      </div>
    </div>
  )
}

/** lafaz adzan, jawabannya, dan doa sesudahnya */
export function AdzanLayar() {
  const a = useGame((s) => s.azan), set = useGame((s) => s.set), d = DUAS['sesudah-azan']
  return (
    <div className="overlay book-overlay on-top guide">
      <div className="panel book learn" role="dialog" aria-label="Lafaz adzan">
        <div className="book-head"><h2>Adzan{a ? ` ${NAMA_SALAT[a.salat]}` : ''}</h2><button className="btn primary" onClick={() => set({ azanOpen: false })}>Tutup</button></div>
        <p className="note">{ADZAN.catatan}</p>
        {lafazUntuk(a?.salat ?? 'subuh').map((l, i) => (
          <article key={i} className="entry">
            <span className="label">{l.kali} kali{l.hanya ? ', hanya pada adzan Subuh' : ''}</span>
            <div className="arabic" dir="rtl" lang="ar">{l.arab}</div><div className="latin">{l.latin}</div><p>{l.arti}</p>
            {l.jawab && <><span className="label">Jawabannya</span><div className="arabic" dir="rtl" lang="ar">{l.jawab.arab}</div><div className="latin">{l.jawab.latin}</div><p>{l.jawab.arti}</p></>}
          </article>
        ))}
        <article className="entry"><span className="label">Cara menjawab</span><p>{ADZAN.menjawab}</p><div className="source">Sumber: {ADZAN.sumberJawab} · <ReviewTag of={ADZAN} /></div></article>
        <article className="entry"><span className="label">{d.title}</span><div className="arabic" dir="rtl" lang="ar">{d.arabic}</div><div className="latin">{d.latin}</div><p>{d.meaning}</p><DuaSource d={d} /></article>
        <article className="entry"><span className="label">Perbedaan pendapat ulama</span><p>{ADZAN.pendapat}</p><div className="source">Sumber lafaz: {ADZAN.sumber} · <ReviewTag of={ADZAN} /></div></article>
      </div>
    </div>
  )
}

const jamTeks = (j: number) => { const m = Math.round(j * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}` }
/** pengaturan suara adzan (menu utama dan layar jeda) */
export function AdzanPicker() {
  const vol = useGame((s) => s.azanVol), a = useGame((s) => s.azan), mode = useGame((s) => s.mode), zone = useGame((s) => s.zone), auto = useGame((s) => s.todAuto), set = useGame((s) => s.set)
  const kota = kotaAdzan(mode, zone, isMadinah(mode)) ?? 'makkah', n = adzanBerikut(saatIni(), kota)
  return (
    <div className="quality">
      <span className="label">Suara adzan</span>
      <div className="seg" role="group" aria-label="Volume suara adzan">
        {VOLUME_ADZAN.map(([v, t]) => <button key={v} className={vol === v ? 'on' : ''} aria-pressed={vol === v} onClick={() => set({ azanVol: v })}>{t}</button>)}
      </div>
      <div className="seg">
        <button disabled={!vol} onClick={() => (a ? hentiAdzan() : mulaiAdzan({ salat: 'zuhur', kota, contoh: true }))}>{a ? 'Hentikan adzan' : 'Dengarkan contoh'}</button>
        <button onClick={() => set({ azanOpen: true })}>Baca lafaz adzan</button>
      </div>
      {a?.gagal && <p className="note">Suara adzan tidak bisa dimuat. Periksa sambungan internet.</p>}
      <p className="note">{ikutJamSaudi(mode) ? `Adzan berikutnya di ${NAMA_KOTA[kota]}: ${NAMA_SALAT[n.salat]}, sekitar pukul ${jamTeks(n.jam)} waktu Arab Saudi (hasil perhitungan, bukan jadwal resmi).${auto ? '' : ' Pilih "Ikuti waktu Arab Saudi" supaya adzannya terdengar.'}` : 'Latihan ini memakai waktu cerita, jadi adzannya tidak berkumandang sendiri.'}</p>
    </div>
  )
}
