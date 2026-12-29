'use client'
import { bagikan, MisiPapan } from './Misi'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { KEDUDUKAN_LABEL, KESALAHAN_BY_ID, kesalahanSpoken, type Dalil, type Kesalahan } from '../data/kesalahan'
import { HAID, HAID_CASE, KEDUDUKAN_UMRAH, PANDUAN } from '../data/panduan'
import { LEARN_LABEL, NEXT_AFTER_TAWAF, mandiri, mistakeRows, type LearnMode } from '../logic/learn'
import { hasilGame } from '../logic/score'
import { AUTOPILOT } from '../render/Player'
import { useGame } from '../state/store'
import { ReviewTag } from './Review'
import { say, stopSpeaking } from './voice'

function DalilBlock({ d }: { d: Dalil }) {
  return (
    <div className="card dalil">
      <div className="arabic" dir="rtl" lang="ar">{d.arab}</div>
      <div className="latin">{d.latin}</div>
      <div className="meaning">{d.arti}</div>
      <div className="source">Sumber: {d.sumber}</div>
    </div>
  )
}

/** isi penjelasan satu kesalahan: apa yang keliru, kedudukannya, cara memperbaiki, perbedaan pendapat, dalil, status peninjauan */
function MistakeBody({ k }: { k: Kesalahan }) {
  return (
    <>
      <dl className="mistake">
        <dt>Yang keliru</dt><dd>{k.keliru}</dd>
        <dt>Kedudukannya</dt><dd><span className={`rank ${k.kedudukan}`}>{KEDUDUKAN_LABEL[k.kedudukan]}</span> {k.akibat}</dd>
        <dt>Cara memperbaiki</dt><dd>{k.perbaikan}</dd>
        {k.pendapat && <><dt>Perbedaan pendapat ulama</dt><dd>{k.pendapat}</dd></>}
      </dl>
      <details className="fold"><summary><span>Dalil dan rujukan</span></summary><div><DalilBlock d={k.dalil} /><p className="source">Rujukan: {k.rujukan}</p></div></details>
      <p className="note"><ReviewTag of={k} /> · penjelasan umum untuk belajar, bukan fatwa.</p>
    </>
  )
}

/** layar penjelasan kesalahan; permainan berhenti sebentar sampai ditutup */
export function MistakeScreen() {
  const id = useGame((s) => s.mistake), voice = useGame((s) => s.voice), set = useGame((s) => s.set)
  const k = id ? KESALAHAN_BY_ID[id] : null
  useEffect(() => {
    if (!k) return
    if (AUTOPILOT) { set({ mistake: null }); return }
    if (!voice) return
    say('Mutawwif', kesalahanSpoken(k), { caption: false })
    return stopSpeaking
  }, [k, voice, set])
  // fokus ke panel tanpa menggulung, supaya penjelasan dibaca dari atas
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => panel.current?.focus({ preventScroll: true }), [])
  if (!k) return null
  const close = () => { stopSpeaking(); set({ mistake: null }) }
  return (
    <div className="overlay on-top">
      <div className="panel learn" ref={panel} tabIndex={-1} role="alertdialog" aria-label={k.judul} data-mistake={k.id}>
        <p className="eyebrow">Mari diperbaiki</p>
        <h2>{k.judul}</h2>
        <MistakeBody k={k} />
        <div className="menu-list two">
          <button className="btn primary big" onClick={close}>Saya mengerti, lanjut</button>
          <button className="btn" onClick={() => say('Mutawwif', kesalahanSpoken(k), { caption: false })}>🔊 Dengarkan penjelasan</button>
        </div>
      </div>
    </div>
  )
}

/** perbedaan pokok pria dan wanita yang ditampilkan sebelum mulai */
const BEDA = PANDUAN.filter((r) => ['pakaian', 'ramal', 'tahallul'].includes(r.id))
/** pilihan cara belajar umrah utuh: Belajar (dipandu), Latihan (tanpa petunjuk), Jelajah (bebas) */
export function LearnMenu() {
  const start = useGame((s) => s.startUmrah), explore = useGame((s) => s.explore), set = useGame((s) => s.set), best = useGame((s) => s.best), female = useGame((s) => s.gender === 'wanita')
  const [haid, setHaid] = useState(false), [misi, setMisi] = useState(false)
  if (misi) return <MisiPapan onBack={() => setMisi(false)} />
  return (
    <div className="overlay">
      <div className="panel learn" role="dialog" aria-label="Pilih cara belajar umrah">
        <p className="eyebrow">Miqat → bus ke Makkah → tawaf → sa&apos;i → tahallul</p>
        <h2>Umrah utuh</h2>
        <p className="lead">Dimainkan bersambung tanpa kembali ke menu. Pilih caranya:</p>
        <div className="menu-list">
          <button className="btn primary big" onClick={() => start('belajar', haid)}>Belajar<small>Dipandu langkah demi langkah: penanda tujuan, hitungan putaran, doa, dan suara pembimbing</small></button>
          <button className="btn big" onClick={() => start('latihan', haid)}>Manasik<small>Seperti praktik sebenarnya, tanpa petunjuk. Hitung sendiri putaran Anda; bila keliru, dijelaskan cara memperbaikinya</small></button>
          <button className="btn big" data-mode="game" onClick={() => start('game', haid)}>Game<small>Tantangan tanpa petunjuk dengan skor, bintang, dan lencana{best > 0 ? ` · skor terbaik ${best}` : ''}</small></button>
          <button className="btn big" onClick={() => explore('haram')}>Jelajah<small>Bebas berjalan di Masjidil Haram. Boleh mencoba tawaf atau sa&apos;i kapan saja</small></button>
        </div>
        <button className="btn" data-buka="misi" onClick={() => setMisi(true)}>Misi, lencana, dan main bareng rombongan</button>
        <div className="quality" data-pilih="jamaah">
          <span className="label">Sebagai jamaah</span>
          <div className="seg">{([['pria', 'Pria'], ['wanita', 'Wanita']] as const).map(([v, t]) => <button key={v} className={female === (v === 'wanita') ? 'on' : ''} aria-pressed={female === (v === 'wanita')} onClick={() => { set({ gender: v }); setHaid(false) }}>{t}</button>)}</div>
          <ul className="plain">{BEDA.map((r) => <li key={r.id}>{female ? r.wanita : r.pria}</li>)}</ul>
          <p className="source">Dari panduan pria dan wanita · <ReviewTag of={BEDA[0]} /></p>
        </div>
        {female && <label className="row check"><span><input type="checkbox" checked={haid} onChange={(e) => setHaid(e.target.checked)} /> Sertakan latihan keadaan haid sebelum tawaf</span></label>}
        <div className="menu-tiles">
          <button className="btn" onClick={() => set({ guideOpen: 'umum' })}>Panduan pria dan wanita</button>
          <button className="btn" onClick={() => set({ learnOpen: false })}>Kembali</button>
        </div>
        <p className="note">Ini alat belajar tata cara, bukan pengganti ibadah atau bimbingan pembimbing. Materi hukum dan doanya belum ditinjau pembimbing manasik.</p>
      </div>
    </div>
  )
}

const List = ({ items }: { items: string[] }) => <ul className="plain">{items.map((t) => <li key={t}>{t}</li>)}</ul>

/** latihan memilih tindakan saat haid sebelum tawaf */
function HaidCase({ done }: { done?: ReactNode }) {
  // dibaca dari panduan: penjelasan tampil, tetapi tidak dicatat sebagai kesalahan permainan
  const err = useGame((s) => s.err), set = useGame((s) => s.set)
  const [pick, setPick] = useState<string | null>(null)
  const p = HAID_CASE.pilihan.find((x) => x.id === pick)
  return (
    <>
      <p className="lead">{HAID_CASE.cerita}</p>
      <div className="menu-list" role="group" aria-label="Pilihan tindakan">
        {HAID_CASE.pilihan.map((x) => <button key={x.id} data-pilih={x.id} className={`btn option${pick === x.id ? (x.benar ? ' right' : ' wrong') : ''}`} aria-pressed={pick === x.id} disabled={!!p?.benar && pick !== x.id} onClick={() => { setPick(x.id); if (x.id === 'tawaf') { if (done) err('haid'); else set({ mistake: 'haid' }) } }}>{x.teks}</button>)}
      </div>
      {p && p.jawab && <div className="card" aria-live="polite"><span className="label">{p.benar ? 'Tepat' : 'Belum tepat'}</span><div className="meaning">{p.jawab}</div><div className="source"><ReviewTag of={HAID} /></div></div>}
      {p?.benar && done}
    </>
  )
}
/** alur utuh: keadaan haid di antara tiba di Makkah dan umrah */
export function HaidScreen() {
  const next = useGame((s) => s.flowNext), set = useGame((s) => s.set)
  useEffect(() => { if (AUTOPILOT) next() }, [next])
  return (
    <div className="overlay">
      <div className="panel learn" data-screen="haid">
        <p className="eyebrow">Latihan mengambil keputusan</p>
        <h2>Haid sebelum tawaf</h2>
        <HaidCase done={<><p className="lead">{HAID_CASE.lanjut}</p><div className="menu-list"><button className="btn primary big" onClick={next}>Lanjut ke Masjidil Haram</button></div></>} />
        <div className="menu-tiles"><button className="btn" onClick={() => set({ guideOpen: 'haid' })}>Baca panduan haid</button></div>
        <p className="note">{HAID.tanya}</p>
      </div>
    </div>
  )
}

/** panduan umrah untuk pria dan wanita, kedudukan amalan, dan keadaan haid */
export function PanduanScreen() {
  const open = useGame((s) => s.guideOpen), set = useGame((s) => s.set), female = useGame((s) => s.gender === 'wanita')
  const [tab, setTab] = useState<'pria' | 'wanita' | 'haid' | 'hukum'>(open === 'haid' ? 'haid' : female ? 'wanita' : 'pria')
  const K = KEDUDUKAN_UMRAH
  return (
    <div className="overlay book-overlay on-top guide">
      <div className="panel book learn" role="dialog" aria-label="Panduan umrah pria dan wanita" data-tab={tab}>
        <div className="book-head"><h2>Panduan umrah</h2><button className="btn primary" onClick={() => set({ guideOpen: null })}>Tutup</button></div>
        <div className="seg wrap" role="group" aria-label="Bagian panduan">
          {([['pria', 'Pria'], ['wanita', 'Wanita'], ['haid', 'Haid & nifas'], ['hukum', 'Rukun & wajib']] as const).map(([v, t]) => <button key={v} className={tab === v ? 'on' : ''} aria-pressed={tab === v} onClick={() => setTab(v)}>{t}</button>)}
        </div>
        {(tab === 'pria' || tab === 'wanita') && PANDUAN.map((r) => (
          <article key={r.id} className="entry"><span className="label">{r.tahap}</span><p>{r[tab]}</p><div className="source">Sumber: {r.sumber} · <ReviewTag of={r} /></div></article>
        ))}
        {tab === 'haid' && (
          <>
            <article className="entry"><span className="label">Tetap boleh</span><List items={HAID.boleh} /></article>
            <article className="entry"><span className="label">Ditunda sampai suci</span><List items={HAID.tidak} /></article>
            {HAID.alur.map((a) => <article key={a.bila} className="entry"><span className="label">{a.bila}</span><p>{a.lakukan}</p></article>)}
            {HAID.dalil.map((d) => <DalilBlock key={d.sumber} d={d} />)}
            <article className="entry"><span className="label">Perbedaan pendapat ulama</span><p>{HAID.pendapat}</p><div className="source"><ReviewTag of={HAID} /></div></article>
            <h3>Coba latihan</h3>
            <HaidCase />
            <p className="note">{HAID.tanya}</p>
          </>
        )}
        {tab === 'hukum' && (
          <>
            <article className="entry"><span className="label">Rukun umrah</span><List items={K.rukun} /></article>
            <article className="entry"><span className="label">Wajib umrah</span><List items={K.wajib} /></article>
            <article className="entry"><span className="label">Sunnah umrah</span><List items={K.sunnah} /></article>
            <article className="entry"><span className="label">Bila tertinggal</span><List items={K.akibat} /></article>
            <article className="entry"><span className="label">Perbedaan pendapat ulama</span><p>{K.pendapat}</p><div className="source">Sumber: {K.sumber} · <ReviewTag of={K} /></div></article>
          </>
        )}
      </div>
    </div>
  )
}

/** Mode Latihan: pertanyaan "apa langkah berikutnya?" sesudah tawaf */
export function NextAfterTawaf({ next }: { next: () => void }) {
  const err = useGame((s) => s.err)
  return (
    <div className="menu-list" role="group" aria-label="Langkah berikutnya">
      {NEXT_AFTER_TAWAF.map((n) => <button key={n.id} className="btn" data-next={n.id} onClick={() => (n.salah ? err(n.salah) : next())}>{n.teks}</button>)}
    </div>
  )
}

/** hasil Mode Game */
function GameScore() {
  const run = useGame((s) => s.run), best = useGame((s) => s.best), skipped = useGame((s) => s.skipped), h = hasilGame(run)
  if (skipped) return null
  return (
    <div className="card" data-skor={h.skor} data-bintang={h.bintang}>
      <span className="label">Skor latihan</span>
      <b>{'★'.repeat(h.bintang)}{'☆'.repeat(3 - h.bintang)} {h.skor}</b>
      {h.lencana.length > 0 && <div className="meaning">Lencana: {h.lencana.join(', ')}</div>}
      <button className="btn" onClick={() => bagikan(h.skor, h.bintang)}>Bagikan ke rombongan</button>
      <div className="source">Skor terbaik: {Math.max(best, h.skor)}. Ini skor latihan di simulator, bukan nilai atau pahala ibadah.</div>
    </div>
  )
}

/** ringkasan akhir: tata cara yang perlu diulang dan petunjuk yang dibuka; bukan nilai ibadah */
export function RunSummary() {
  const run = useGame((s) => s.run), rows = mistakeRows(run)
  return (
    <section className="run-summary" aria-label="Catatan latihan" data-mistakes={rows.length}>
      {run.learn === 'game' && <GameScore />}
      <h3>{rows.length ? 'Tata cara yang perlu diulang' : 'Catatan latihan'}</h3>
      {!rows.length && <p className="lead">Tidak ada kesalahan tata cara yang tercatat.</p>}
      {rows.map((k) => <details key={k.id} className="fold"><summary><span>{k.judul}<small>{KEDUDUKAN_LABEL[k.kedudukan]}</small></span><i>{k.n}×</i></summary><div><MistakeBody k={k} /></div></details>)}
      <p className="note">{LEARN_LABEL[run.learn]}{mandiri(run.learn) ? ` · petunjuk dibuka ${run.hints}×` : ''}. Catatan ini hanya mengukur pemahaman tata cara, bukan nilai atau sahnya ibadah.</p>
    </section>
  )
}

/** ganti cara belajar dari layar jeda */
export function LearnPicker() {
  const learn = useGame((s) => s.run.learn), setLearn = useGame((s) => s.setLearn)
  return (
    <div className="quality">
      <span className="label">Cara belajar</span>
      <div className="seg">{(['belajar', 'latihan', 'game'] as LearnMode[]).map((m) => <button key={m} className={learn === m ? 'on' : ''} aria-pressed={learn === m} onClick={() => setLearn(m)}>{LEARN_LABEL[m]}</button>)}</div>
    </div>
  )
}

/** lama petunjuk tampil di Mode Latihan (detik) */
const HINT_MS = 15000
/** menutup petunjuk sementara Mode Latihan setelah waktunya habis */
export function useHintTimer() {
  const on = useGame((s) => s.hintOn), set = useGame((s) => s.set)
  useEffect(() => {
    if (!on) return
    const id = setTimeout(() => set({ hintOn: false }), HINT_MS)
    return () => clearTimeout(id)
  }, [on, set])
}
