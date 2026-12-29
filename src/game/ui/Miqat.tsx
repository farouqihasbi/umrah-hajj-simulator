'use client'
import { useState } from 'react'
import { DUAS } from '../data/duas'
import { MIQAT_STEPS } from '../data/miqat'
import { IHRAM_LABEL, IHRAM_ORDER, clothedForIhram, inIhram } from '../logic/ihram'
import { useGame } from '../state/store'
import { DuaSource } from './Review'
import { mandiri } from '../logic/learn'

/** satu bacaan dari buku doa: Arab, cara baca, arti, rujukan (teks diambil dari data/duas.ts, tidak ditulis ulang di sini) */
function Reading({ id }: { id: 'niat' | 'talbiyah' }) {
  const d = DUAS[id]
  return (
    <div className="card dua-inline">
      <span className="label">{d.title}</span>
      <div className="arabic" dir="rtl" lang="ar">{d.arabic}</div>
      <div className="latin">{d.latin}</div>
      <div className="meaning">{d.meaning}</div>
      <DuaSource d={d} />
    </div>
  )
}

/**
 * Panduan miqat di Bir Ali: persiapan (busana) dan langkah niat (status ritual) dipisah.
 * Memakai kain ihram tidak mengubah status ihram; status berubah hanya lewat tombol langkah niat.
 */
export function MiqatScreen() {
  const ihram = useGame((s) => s.ihram), female = useGame((s) => s.gender === 'wanita'), prep = useGame((s) => s.prepIhram)
  const guided = useGame((s) => s.mode === 'miqat'), step = useGame((s) => s.mission.index)
  const ihramDo = useGame((s) => s.ihramDo), set = useGame((s) => s.set)
  const [clean, setClean] = useState(false)
  // Mode Latihan: pemain memilih sendiri apa yang memulai ihram, sebelum lafaz niat ditampilkan
  const practice = useGame((s) => mandiri(s.run.learn) && !s.hintOn), err = useGame((s) => s.err)
  const [knows, setKnows] = useState(false)
  const clothed = clothedForIhram(female, prep)
  // langkah niat dibuka setelah briefing mutawwif
  const briefed = step > MIQAT_STEPS.findIndex((s) => s.id === 'mqmutawwif')
  const at = IHRAM_ORDER.indexOf(ihram)
  const close = () => set({ miqatOpen: false })
  return (
    <div className="overlay book-overlay">
      <div className="panel book miqat" role="dialog" aria-label="Panduan miqat" data-ihram={ihram}>
        <div className="book-head"><h2>Panduan miqat · Bir Ali</h2><button className="btn primary" onClick={close}>Tutup</button></div>
        <div className="card ritual-line"><span className="label">Status ihram</span><b>{IHRAM_LABEL[ihram]}</b>
          <div className="source">Status ini terpisah dari busana. Berganti pakaian, naik bus, atau masuk hotel tidak mengubahnya.</div></div>

        {!guided && <p className="lead">Langkah persiapan dan niat disimulasikan di misi &quot;Persiapan miqat di Bir Ali&quot; (peran Jamaah). Di sini Anda bisa membaca bacaannya.</p>}

        {guided && at < IHRAM_ORDER.indexOf('READY_FOR_IHRAM') && (
          <>
            <h3>1. Persiapan</h3>
            <label className="row check"><span><input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} /> Bersuci dan membersihkan diri di fasilitas Bir Ali (dianjurkan)</span></label>
            <div className="row"><span>{female ? 'Busana longgar dan hijab: sudah dikenakan' : clothed ? 'Dua lembar kain ihram: sudah dikenakan' : 'Dua lembar kain ihram: belum dikenakan'}</span>
              {!female && !clothed && <button className="btn" onClick={() => { set({ prepIhram: true }); ihramDo('startPrep') }}>Kenakan kain ihram</button>}</div>
            <p className="note">Kain ihram boleh dikenakan sejak di hotel atau di sini. Memakainya belum berarti berihram.</p>
            <div className="menu-list">
              <button className="btn primary" disabled={!clothed} onClick={() => { ihramDo('startPrep'); ihramDo('ready'); close() }}>Persiapan selesai</button>
            </div>
          </>
        )}

        {guided && ihram === 'READY_FOR_IHRAM' && (
          <>
            <h3>2. Niat umrah di miqat</h3>
            {!briefed
              ? <p className="lead">Anda siap berniat, tetapi belum berihram. Temui mutawwif di halaman dalam masjid untuk mendengar penjelasannya, lalu buka panduan ini lagi.</p>
              : practice && !knows ? (
                <>
                  <p className="lead">Pakaian sudah siap dan rombongan akan berangkat. Apa yang harus Anda lakukan supaya mulai berihram?</p>
                  <div className="menu-list" role="group" aria-label="Pilihan di miqat">
                    <button className="btn" onClick={() => err('miqat')}>{female ? 'Tidak ada lagi: busana ihram sudah dikenakan' : 'Tidak ada lagi: kain ihram sudah dikenakan'}</button>
                    <button className="btn" onClick={() => err('miqat')}>Langsung naik bus, niatnya nanti di Makkah</button>
                    <button className="btn" data-right onClick={() => setKnows(true)}>Berniat umrah di dalam hati dan mengucapkan lafaznya di sini</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="lead">Ihram dimulai dengan niat di dalam hati untuk masuk ibadah umrah. Lafaz berikut diucapkan bersama niat itu.</p>
                  <Reading id="niat" />
                  <div className="menu-list">
                    <button className="btn primary" onClick={() => ihramDo('niat')}>Saya berniat umrah (simulasi)</button>
                  </div>
                  <p className="note">Tombol ini hanya menandai langkah di simulasi untuk belajar urutan. Niat yang sesungguhnya Anda lakukan sendiri saat beribadah, dengan bimbingan pembimbing manasik.</p>
                </>
              )}
          </>
        )}

        {(inIhram(ihram) || !guided) && (
          <>
            {guided && <p className="lead">Anda sudah berihram (simulasi). Talbiyah dibaca sejak berihram dan diulang selama perjalanan.</p>}
            {!guided && <Reading id="niat" />}
            <Reading id="talbiyah" />
            <p className="note">Audio talbiyah belum tersedia: menunggu rekaman yang sah dipakai dan sudah ditinjau. Teks di atas berasal dari buku doa permainan dan belum ditinjau pembimbing manasik.</p>
          </>
        )}
      </div>
    </div>
  )
}

/** layar akhir misi miqat */
export function MiqatSummary() {
  const ihram = useGame((s) => s.ihram)
  const newGame = useGame((s) => s.newGame), toMenu = useGame((s) => s.toMenu), go = useGame((s) => s.continueToMakkah)
  return (
    <div className="overlay">
      <div className="panel">
        <p className="eyebrow">Misi selesai</p>
        <h2>Persiapan miqat di Bir Ali selesai</h2>
        <p className="lead">Anda berangkat dari hotel Madinah, singgah di Dzul Hulaifah, bersiap, mendengar briefing mutawwif, menyelesaikan langkah niat umrah, lalu kembali ke bus.</p>
        <div className="card"><span className="label">Status ihram</span><b>{IHRAM_LABEL[ihram]}</b></div>
        <p className="note">Perjalanan darat Bir Ali → Makkah belum dimodelkan; tombol di bawah langsung ke depan hotel di Makkah dengan status ihram tetap. Penjelasan miqat di misi ini ringkas dan belum ditinjau pembimbing manasik.</p>
        <div className="menu-list">
          <button className="btn primary" onClick={go}>Lanjut: tiba di Makkah dan check-in hotel (masih berihram)</button>
          <button className="btn" onClick={() => newGame('umrah')}>Lanjut: mulai umrah (tawaf dan sa&apos;i)</button>
          <button className="btn" onClick={() => newGame('miqat')}>Ulangi misi</button>
          <button className="btn" onClick={toMenu}>Menu utama</button>
        </div>
      </div>
    </div>
  )
}
