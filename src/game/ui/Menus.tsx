'use client'
import { TIMES, TIME_INFO } from '../config/timeOfDay'
import { teksJam } from '../logic/matahari'
import { ikutJamSaudi } from '../logic/suasana'
import { INTERIOR_NEXT } from '../data/interior'
import { CATEGORIES, DUA_LIST } from '../data/duas'
import { KB } from '../data/kb'
import { stepsFor } from '../data/madinahMission'
import { ArrivalSummary } from './ArrivalUi'
import { CertificateCard } from './Certificate'
import { ShoppingSummary } from './ShopUi'
import { MiqatSummary } from './Miqat'
import { ChapterDone } from './Journey'
import { AdzanPicker } from './Adzan'
import { VoicePicker } from './Subtitle'
import { LearnPicker, NextAfterTawaf, RunSummary } from './Learn'
import { DuaSource } from './Review'
import { OfflineNote } from './Offline'
import { DeviceNote } from './Spec'
import { isThrifty } from '../logic/device'
import { texQuality } from '../render/hemat'
import { belumLengkap, langkahKini } from '../logic/langkah'
import { stepView } from '../logic/mission'
import { CHAPTERS } from '../logic/journey'
import { EXPLORER_PLACES, JAMAAH_MISSIONS, MISSION_GROUPS, MW_MISSIONS, TL_MISSIONS, canPlay, roleDef, summary } from '../logic/roles'
import { PHASE_LABEL, QUALITY, isArrival, useGame, type Mode, type Quality } from '../state/store'

const RESUME_NAME: Record<string, string> = { ziarahMd: 'ziarah sejarah Madinah', ziarahMk: 'ziarah sejarah Makkah', kereta: 'perjalanan kereta ke Madinah', tibaJed: 'kedatangan di Jeddah', tibaMed: 'kedatangan di Madinah', interior: 'eksplorasi interior Masjidil Haram', jelajah: 'menjelajahi Masjidil Haram', hari1: 'hari pertama di Madinah', haji: 'latihan manasik haji', quba: 'ziarah Masjid Quba', belanja: 'belanja oleh-oleh', zamzam: 'misi Tower Zamzam', miqat: 'misi miqat Bir Ali', keMakkah: 'perjalanan bus ke Makkah', nabawi: 'kunjungan Masjid Nabawi', madinah: 'ziarah Madinah', tlQuba: 'memimpin rombongan', mwHaram: 'sesi bimbingan' }

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** ringkasan karakter di menu utama dengan tombol ke layar Buat Karakter */
function CharacterRow() {
  const gender = useGame((s) => s.gender)
  const name = useGame((s) => s.avatar.name)
  const set = useGame((s) => s.set)
  return (
    <button className="btn" onClick={() => set({ charOpen: true })}>Karakter: {name.trim() || (gender === 'wanita' ? 'wanita' : 'pria')}<small className="done-note">ubah tampilan dan busana</small></button>
  )
}
/** kepekaan kamera dan ukuran teks */
function ComfortPicker() {
  const sens = useGame((s) => s.sens), textSize = useGame((s) => s.textSize), joySide = useGame((s) => s.joySide), sepi = useGame((s) => s.sepi)
  const set = useGame((s) => s.set)
  return (
    <>
      <div className="quality">
        <span className="label">Kepekaan kamera</span>
        <div className="seg">{([[0.6, 'Pelan'], [1, 'Sedang'], [1.5, 'Cepat']] as [number, string][]).map(([v, t]) => <button key={v} className={sens === v ? 'on' : ''} aria-pressed={sens === v} onClick={() => set({ sens: v })}>{t}</button>)}</div>
      </div>
      <div className="quality">
        <span className="label">Ukuran teks</span>
        <div className="seg">{([[1, 'Normal'], [1.15, 'Besar'], [1.3, 'Lebih besar']] as [number, string][]).map(([v, t]) => <button key={v} className={textSize === v ? 'on' : ''} aria-pressed={textSize === v} onClick={() => set({ textSize: v })}>{t}</button>)}</div>
      </div>
      <div className="quality" data-atur="jempol">
        <span className="label">Berjalan dengan jempol (HP)</span>
        <div className="seg">{([['kiri', 'Kiri'], ['kanan', 'Kanan']] as const).map(([v, t]) => <button key={v} className={joySide === v ? 'on' : ''} aria-pressed={joySide === v} onClick={() => set({ joySide: v })}>{t}</button>)}</div>
      </div>
      <div className="quality" data-atur="ramai">
        <span className="label">Jamaah lain</span>
        <div className="seg">{([[false, 'Ramai'], [true, 'Sepi']] as [boolean, string][]).map(([v, t]) => <button key={t} className={sepi === v ? 'on' : ''} aria-pressed={sepi === v} onClick={() => set({ sepi: v })}>{t}</button>)}</div>
        <p className="note">Pilih Sepi bila gambar tersendat atau ingin lebih tenang.</p>
      </div>
    </>
  )
}
/** jadwal: urutan langkah misi yang sedang dijalani, dengan tanda selesai */
function Schedule() {
  const mode = useGame((s) => s.mode), index = useGame((s) => s.mission.index), done = useGame((s) => s.mission.done), phase = useGame((s) => s.phase)
  const female = useGame((s) => s.gender === 'wanita')
  const steps = stepsFor(mode)
  const rows: [string, 'done' | 'cur' | 'next'][] = steps
    ? steps.map((st, i) => [stepView(st, female).text, done || i < index ? 'done' : i === index ? 'cur' : 'next'])
    : mode === 'umrah' || mode === 'sai'
      ? (Object.keys(PHASE_LABEL) as (keyof typeof PHASE_LABEL)[]).filter((p) => p !== 'done' && (mode === 'umrah' || p === 'toSafa' || p === 'sai' || p === 'tahallul')).map((p, i, a) => [PHASE_LABEL[p], phase === 'done' || a.indexOf(phase as typeof p) > i ? 'done' : p === phase ? 'cur' : 'next'])
      : []
  if (!rows.length) return <p className="note">Mode jelajah bebas: tidak ada jadwal wajib.</p>
  return (
    <div className="quality">
      <span className="label">Jadwal dan urutan misi</span>
      <ol className="schedule">{rows.map(([t, st], i) => <li key={i} className={st} aria-current={st === 'cur' ? 'step' : undefined}>{t}</li>)}</ol>
    </div>
  )
}

function QualityPicker() {
  const quality = useGame((s) => s.quality), auto = useGame((s) => s.qualityAuto), cap = useGame((s) => s.cap30)
  const set = useGame((s) => s.set)
  return (
    <div className="quality">
      <span className="label">Kualitas grafis</span>
      <div className="seg" style={{ flexWrap: 'wrap' }}>
        {(Object.keys(QUALITY) as Quality[]).map((k) => (
          <button key={k} className={k === quality ? 'on' : ''} onClick={() => set({ quality: k, qualityAuto: false })}>{QUALITY[k].label}</button>
        ))}
      </div>
      <label className="row check"><span><input type="checkbox" checked={auto} onChange={(e) => set({ qualityAuto: e.target.checked })} /> Turunkan otomatis bila tersendat</span></label>
      <label className="row check"><span><input type="checkbox" data-hemat checked={cap} onChange={(e) => set({ cap30: e.target.checked })} /> Batasi 30 gambar per detik supaya HP tidak cepat panas</span></label>
      {!isThrifty(quality) && isThrifty(texQuality()) && <p className="note">Gambar permukaan yang lebih tajam dipakai setelah halaman ini dibuka ulang.</p>}
    </div>
  )
}

export function MainMenu() {
  const newGame = useGame((s) => s.newGame)
  const resume = useGame((s) => s.resume)
  const set = useGame((s) => s.set)
  const hasSave = useGame((s) => s.hasSave())
  const phase = useGame((s) => s.phase)
  const mode = useGame((s) => s.mode)
  const mStep = useGame((s) => s.mission.index)
  const cert = useGame((s) => s.cert)
  const role = useGame((s) => s.role), progress = useGame((s) => s.progress), explore = useGame((s) => s.explore)
  const sum = summary(progress, role), done = progress[role]
  const journeyDone = useGame((s) => s.journey.done.length)
  const learnedN = useGame((s) => KB.filter((t) => s.learned.includes(t.id)).length)
  const canResume = hasSave && canPlay(role, mode)
  const missionButton = (m: { mode: string; label: string }) => {
    const [title, ...route] = m.label.split(': '), ok = done.includes(m.mode)
    return <button key={m.mode} className="btn" onClick={() => newGame(m.mode as Mode)}>{ok ? '✓ ' : ''}{title}{(route.length > 0 || ok) && <small className="done-note">{route.join(': ')}{ok ? `${route.length ? ' · ' : ''}sudah diselesaikan` : ''}</small>}</button>
  }
  return (
    <div className="overlay">
      <div className="panel menu">
        <img className="brand-logo" src="/assets/brand/kloterin.svg" alt="kloterin" width={632} height={150} />
        <p className="eyebrow">Umrah di Makkah · Ziarah di Madinah</p>
        <h1>Umrah &amp; Hajj Simulator 3D</h1>
        <p className="lead">Latihan manasik umrah di Masjidil Haram, lalu ziarah ke Masjid Nabawi dan tempat bersejarah di Madinah.</p>
        <DeviceNote />
        <div className="menu-start">
          {canResume && <button className="btn primary big" onClick={resume}><small>Lanjutkan</small>{stepsFor(mode) ? `${cap(RESUME_NAME[mode] ?? 'misi')} (langkah ${mStep + 1}/${stepsFor(mode)?.length})` : mode === 'umrah' || mode === 'sai' ? `${mode === 'sai' ? "Latihan sa'i" : 'Umrah'} (tahap: ${PHASE_LABEL[phase]})` : 'Jelajah dari posisi terakhir'}</button>}
          {role === 'jamaah' && <button className={`btn big${canResume ? '' : ' primary'}`} onClick={() => set({ journeyOpen: true })}><small>{canResume ? 'Cerita lengkap' : 'Mulai di sini'}</small>Perjalanan umrah lengkap<small>{journeyDone ? `${journeyDone} dari ${CHAPTERS.length} bab selesai` : `${CHAPTERS.length} bab: Madinah → Bir Ali → Makkah`}</small></button>}
          {role === 'jamaah' && <button className="btn big" onClick={() => set({ learnOpen: true })}><small>Belajar tata cara</small>Umrah utuh: miqat sampai tahallul<small>Belajar, Latihan, atau Jelajah</small></button>}
          {role === 'manager' && <button className="btn primary big" onClick={() => set({ mgrOpen: true })}><small>Mulai di sini</small>Buka dasbor operasional<small>Paket, jamaah contoh, rooming list, manifest bus, petugas, jadwal</small></button>}
        </div>
        {role === 'jamaah' && (
          <section className="menu-groups" aria-label="Pilih misi">
            <span className="label">Atau pilih satu misi</span>
            {MISSION_GROUPS.map((gr) => (
              <details key={gr.id} name="misi" className="fold">
                <summary><span>{gr.title}<small>{gr.hint}</small></span><i>{gr.modes.filter((k) => done.includes(k)).length}/{gr.modes.length}</i></summary>
                <div className="menu-list">{gr.modes.map((k) => { const m = JAMAAH_MISSIONS.find((x) => x.mode === k)!; return missionButton(m) })}</div>
              </details>
            ))}
          </section>
        )}
        {(role === 'tourleader' || role === 'mutawwif') && <div className="menu-list">{(role === 'mutawwif' ? MW_MISSIONS : TL_MISSIONS).map(missionButton)}</div>}
        {role === 'explorer' && (
          <div className="menu-list">
            {EXPLORER_PLACES.map((p) => <button key={p.id} className="btn" onClick={() => explore(p.id)}>{done.includes(p.id) ? '✓ ' : ''}{p.label}{done.includes(p.id) && <small className="done-note">sudah dikunjungi</small>}</button>)}
          </div>
        )}
        <div className="menu-tiles">
          <button className="btn" onClick={() => set({ bookOpen: true })}>Buku doa</button>
          <button className="btn" onClick={() => set({ guideOpen: 'umum' })}>Panduan pria dan wanita<small className="done-note">termasuk keadaan haid</small></button>
          <button className="btn" data-lapor-buka onClick={() => set({ reportOpen: true })}>Lapor masalah</button>
          <button className="btn" data-spek onClick={() => set({ specOpen: true })}>Spesifikasi HP<small className="done-note">syarat dan cara supaya lancar</small></button>
          {role === 'jamaah' && <button className="btn" onClick={() => set({ practiceOpen: true })}>Latihan manasik<small className="done-note">{learnedN} dari {KB.length} topik</small></button>}
          {role === 'jamaah' && <button className="btn" onClick={() => set({ journalOpen: true })}>Jurnal perjalanan</button>}
          {role === 'jamaah' && <button className="btn" disabled={!cert} onClick={() => set({ certOpen: true })}>Sertifikat manasik{!cert && <small className="done-note">selesaikan misi umrah dulu</small>}</button>}
        </div>
        <div className="menu-tiles">
          <button className="btn" onClick={() => set({ roleOpen: true })}>Peran: {roleDef(role).name}<small className="done-note">{sum.done} dari {sum.total} {role === 'explorer' ? 'tempat dikunjungi' : role === 'manager' ? 'tugas selesai' : 'misi selesai'}</small></button>
          <CharacterRow />
        </div>
        <OfflineNote />
        <p className="note"><a data-beranda href="/?beranda=1">Tentang simulator ini</a></p>
        <details className="fold">
          <summary><span>Pengaturan dan cara bermain<small>Grafis, kamera, ukuran teks, suara</small></span></summary>
        <QualityPicker />
        <ComfortPicker />
        <VoicePicker />
        <AdzanPicker />
        <ul className="help">
          <li><b>Komputer:</b> WASD / panah untuk jalan, Shift lari, seret mouse untuk memutar kamera, roda mouse zoom, E interaksi, B buku doa, C ganti kamera (orang ketiga atau pertama), M peta, I tas, J jadwal, T tanya pembimbing, Esc jeda.</li>
          <li><b>HP:</b> sentuh sisi kiri layar untuk joystick, geser sisi kanan untuk memutar kamera, cubit untuk zoom.</li>
        </ul>
        </details>
        <p className="note">Alat belajar, bukan pengganti ibadah atau bimbingan pembimbing manasik. Materi doa dan hukum belum ditinjau pembimbing manasik. Bangunan adalah pendekatan, bukan replika resmi. Denah: © kontributor <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>. Gerakan shalat diadaptasi dari <a href="https://sketchfab.com/3d-models/muslim-prayer-islam-salah-eb0f80a7278243b4988b159fc957bbd5" target="_blank" rel="noreferrer">&quot;MUSLIM PRAYER ISLAM SALAH&quot;</a> karya sameka, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
      </div>
    </div>
  )
}

/** pilihan waktu: suasana saja (cahaya, lampu, kepadatan jamaah), bukan jadwal shalat */
function TimePicker() {
  const tod = useGame((s) => s.tod)
  const bisa = useGame((s) => ikutJamSaudi(s.mode)), auto = useGame((s) => s.todAuto) && bisa, jam = useGame((s) => s.jam)
  const set = useGame((s) => s.set)
  return (
    <div className="quality">
      <span className="label">Waktu (suasana)</span>
      <div className="seg" style={{ flexWrap: 'wrap' }}>
        {bisa && <button className={auto ? 'on' : ''} aria-pressed={auto} onClick={() => set({ todAuto: true })}>🕋 Ikuti waktu Arab Saudi</button>}
        {TIMES.map((t) => <button key={t} className={!auto && t === tod ? 'on' : ''} aria-pressed={!auto && t === tod} onClick={() => set({ tod: t, todAuto: false })}>{TIME_INFO[t].icon} {TIME_INFO[t].label}</button>)}
      </div>
      <p className="note">{auto ? `Di Arab Saudi sekarang pukul ${teksJam(new Date(jam ?? Date.now()))} (${TIME_INFO[tod].label}); terang dan gelapnya mengikuti matahari di Makkah. ` : ''}Mengubah cahaya, lampu masjid, dan kepadatan jamaah. Ini perkiraan suasana, bukan jadwal shalat.</p>
    </div>
  )
}

export function PauseMenu() {
  const unpause = useGame((s) => s.unpause)
  const toMenu = useGame((s) => s.toMenu)
  const set = useGame((s) => s.set)
  const back = useGame((s) => s.backToCheckpoint)
  // titik kembali ada pada misi berlangkah dan tahap umrah; jelajah bebas tidak punya
  const canBack = useGame((s) => (stepsFor(s.mode) ? !s.mission.done : s.phase !== 'done'))
  // di Mode Latihan urutan langkah harus diingat sendiri, jadi daftarnya tidak ditawarkan
  const steps = useGame((s) => langkahKini(s.mode, s.phase) !== null && s.run.learn === 'belajar')
  const learnable = useGame((s) => s.run.flow || s.mode === 'umrah' || s.mode === 'sai')
  return (
    <div className="overlay">
      <div className="panel">
        <h2>Jeda</h2>
        <p className="lead">Progres tersimpan otomatis di perangkat ini.</p>
        <div className="menu-list">
          <button className="btn primary" onClick={unpause}>Lanjut</button>
          {canBack && <button className="btn" data-back onClick={back}>Kembali ke titik terakhir<small>Putaran, lintasan, dan langkah yang sudah selesai tidak hilang</small></button>}
          {steps && <button className="btn" data-langkah-buka onClick={() => set({ stepsOpen: true })}>Langkah umrah<small>Bacaan dan alasannya, atau langsung ke satu langkah</small></button>}
          <button className="btn" onClick={() => set({ guideOpen: 'umum' })}>Panduan pria dan wanita</button>
          <button className="btn" data-lapor-buka onClick={() => set({ reportOpen: true })}>Lapor masalah</button>
          <button className="btn" onClick={() => set({ journalOpen: true })}>Jurnal perjalanan</button>
          <button className="btn" onClick={toMenu}>Simpan &amp; ke menu utama</button>
        </div>
        {learnable && <LearnPicker />}
        <Schedule />
        <TimePicker />
        <QualityPicker />
        <ComfortPicker />
        <VoicePicker />
        <AdzanPicker />
      </div>
    </div>
  )
}

export function TawafDoneScreen() {
  const next = useGame((s) => s.continueAfterTawaf)
  const practice = useGame((s) => s.run.learn === 'latihan')
  if (practice) return (
    <div className="overlay">
      <div className="panel learn">
        <p className="eyebrow">Tawaf tujuh putaran lengkap</p>
        <h2>Apa langkah berikutnya?</h2>
        <NextAfterTawaf next={next} />
      </div>
    </div>
  )
  return (
    <div className="overlay">
      <div className="panel">
        <p className="eyebrow">Tahap selesai</p>
        <h2>Tawaf tujuh putaran selesai</h2>
        <p className="lead">Alhamdulillah. Selanjutnya shalat dua rakaat di belakang Maqam Ibrahim, minum air Zamzam, lalu menuju Bukit Safa untuk sa&apos;i.</p>
        <div className="menu-list">
          <button className="btn primary" onClick={next}>Lanjut ke Maqam Ibrahim</button>
        </div>
      </div>
    </div>
  )
}

/** Mode Belajar dengan langkah yang dilompati: ditutup jujur, tanpa sertifikat */
function UmrahSebagian({ kurang }: { kurang: string }) {
  const newGame = useGame((s) => s.newGame), toMenu = useGame((s) => s.toMenu), pindah = useGame((s) => s.pindahTahap), tawaf = useGame((s) => s.tawaf.done)
  return (
    <div className="overlay">
      <div className="panel" data-screen="sebagian">
        <p className="eyebrow">Latihan selesai sebagian</p>
        <h2>Belum lengkap: {kurang}</h2>
        <p className="lead">Anda melompati langkah tadi, jadi latihan ini belum dicatat selesai dan sertifikat belum terbit. Kerjakan bagian yang kurang untuk melengkapinya.</p>
        <RunSummary />
        <div className="menu-list">
          <button className="btn primary" onClick={() => pindah(tawaf ? 'sai' : 'tawaf')}>Lengkapi {kurang}</button>
          <button className="btn" onClick={() => newGame('umrah')}>Ulangi umrah dari awal</button>
          <button className="btn" onClick={toMenu}>Menu utama</button>
        </div>
      </div>
    </div>
  )
}

export function CompleteScreen() {
  const newGame = useGame((s) => s.newGame)
  const toMenu = useGame((s) => s.toMenu)
  const set = useGame((s) => s.set)
  const mode = useGame((s) => s.mode)
  const travelTo = useGame((s) => s.travelTo)
  const cert = useGame((s) => s.cert)
  const inJourney = useGame((s) => s.journey.active)
  const kurang = useGame((s) => belumLengkap(s.tawaf, s.sai).map((x) => (x === 'tawaf' ? 'tawaf' : "sa'i")).join(' dan '))
  const skipped = useGame((s) => s.skipped)
  // dalam perjalanan berbab, tiap bab (kecuali umrah yang punya layar sertifikat) ditutup dengan layar bab
  if (inJourney && mode !== 'umrah') return <ChapterDone />
  if (mode === 'belanja') return <ShoppingSummary />
  if (mode === 'miqat') return <MiqatSummary />
  if (mode === 'zamzam') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Check-in, istirahat dan belanja di Tower Zamzam selesai</h2>
          <p className="lead">Anda check-in di resepsionis, menerima kartu kamar, naik lift ke lantai kamar, menyimpan koper, beristirahat, membeli kurma di mal, lalu menyimpannya di koper.</p>
          <p className="note">Interior hotel dan mal adalah rancangan interpretatif. Rooming list, nomor kamar, harga dan uang di misi ini simulasi.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => set({ mode: 'makkahFree', screen: 'playing' })}>Lanjut menjelajah dari kamar</button>
            <button className="btn" onClick={() => newGame('belanja')}>Lanjut: belanja oleh-oleh sebelum pulang</button>
            <button className="btn" onClick={() => newGame('zamzam')}>Ulangi misi</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'ziarahMd') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Ziarah sejarah Madinah selesai</h2>
          <p className="lead">Dipandu mutawwif, Anda mengunjungi Baqi', Masjid Qiblatain dengan dua arah kiblatnya, dan kawasan Khandaq dengan penanda garis parit.</p>
          <p className="note">Ini wisata sejarah, bukan bagian dari ibadah umrah. Papan, penanda kiblat dan garis parit adalah alat bantu di permainan; parit yang asli sudah tidak tersisa. Semua isi sejarah belum ditinjau pembimbing manasik.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => newGame('madinah')}>Lanjut: ziarah Madinah bersama rombongan</button>
            <button className="btn" onClick={() => newGame('ziarahMd')}>Ulangi misi</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'ziarahMk') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Ziarah sejarah Makkah selesai</h2>
          <p className="lead">Anda mengunjungi Jabal Nur dan Gua Hira, tempat wahyu pertama turun, lalu Jabal Tsur dan Gua Tsur, tempat Nabi ﷺ dan Abu Bakar berlindung di awal hijrah.</p>
          <p className="note">Ini ziarah sejarah, bukan bagian dari rangkaian ibadah umrah atau haji. Bentuk bukit, jalur daki dan gua adalah rancangan interpretatif berskala kecil; jarak dan lama pendakian adalah perkiraan. Isi sejarah belum ditinjau pembimbing.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => set({ mode: 'makkahFree', screen: 'playing' })}>Lanjut menjelajah Makkah</button>
            <button className="btn" onClick={() => newGame('ziarahMk')}>Ulangi misi</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'kereta') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Perjalanan kereta Makkah → Madinah selesai</h2>
          <p className="lead">Anda mengambil tiket, melewati gerbang tiket, menunggu panggilan naik, mencari peron dan kursi yang benar, lalu turun di stasiun Madinah.</p>
          <p className="note">Tata ruang stasiun dan gerbong adalah rancangan interpretatif. Tiket, nomor peron, gerbong dan kursi adalah contoh; jarak dan lama perjalanan adalah perkiraan. Jadwal dan harga tiket tidak dimodelkan.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => newGame('nabawi')}>Lanjut: Masjid Nabawi</button>
            <button className="btn" onClick={() => newGame('kereta')}>Ulangi misi</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (isArrival(mode)) return <ArrivalSummary />
  if (mode === 'quba') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Ziarah Masjid Quba selesai</h2>
          <p className="lead">Anda sudah berangkat dari hotel, tiba di Masjid Quba, mengikuti simulasi shalat dua rakaat, dan membaca sejarah serta keutamaannya.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => { set({ mode: 'madinahFree', screen: 'playing' }); travelTo('city') }}>Kembali ke Masjid Nabawi dengan bus</button>
            <button className="btn" onClick={() => set({ mode: 'madinahFree', screen: 'playing' })}>Lanjut menjelajah dari sini</button>
            <button className="btn" onClick={() => set({ infoId: 'quba' })}>Baca lagi sejarah &amp; keutamaan</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'mwHaram') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Sesi bimbingan selesai</p>
          <h2>Rombongan sudah mengenal titik-titik di sekitar Ka&apos;bah</h2>
          <p className="lead">Anda memimpin rombongan searah tawaf, menunggu semua berkumpul di tiap titik, dan menyampaikan penjelasan di enam titik.</p>
          <p className="note">Penjelasan di simulator ini ringkas dan belum ditinjau pembimbing manasik. Materi lengkap dan dalilnya disampaikan oleh pembimbing rombongan yang sebenarnya.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => newGame('mwHaram')}>Ulangi sesi</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'tlQuba') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Tugas Tour Leader selesai</p>
          <h2>Rombongan tiba lengkap di Masjid Quba</h2>
          <p className="lead">Anda memberi briefing, memeriksa kehadiran, menjemput jamaah yang tertinggal, memimpin rombongan ke halte, melakukan boarding, dan menyerahkan sesi kepada mutawwif.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => newGame('tlQuba')}>Ulangi tugas</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'jelajah') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Menjelajahi Masjidil Haram selesai</h2>
          <p className="lead">Anda berjalan kaki dari hotel, masuk lewat Gerbang Raja Abdulaziz, menelusuri lorong ke Mataf, menyelesaikan tawaf tujuh putaran dan sa&apos;i tujuh lintasan, bertahallul, lalu kembali ke hotel.</p>
          <p className="note">Bangunan dan letak fasilitas adalah model simulasi, bukan replika resmi. Penjelasan ibadah di sini ringkas dan belum ditinjau pembimbing manasik.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => newGame('jelajah')}>Ulangi misi</button>
            <button className="btn" onClick={() => newGame('interior')}>Eksplorasi interior (lantai atas)</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'interior') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">{skipped ? 'Eksplorasi dilewati' : 'Tutorial selesai'}</p>
          <h2>{skipped ? 'Langsung berlatih manasik' : 'Eksplorasi interior selesai'}</h2>
          <p className="lead">{skipped
            ? 'Anda melewati eksplorasi interior. Eksplorasi ini belum tercatat selesai dan bisa dimainkan kapan saja dari daftar misi.'
            : 'Anda masuk lewat Gerbang Umrah, naik eskalator ke lantai atas, melihat Ka\u2019bah dari balkon, turun kembali, keluar ke pelataran Mataf, dan menemui mutawwif.'}</p>
          <p className="note">Pilih latihan berikutnya. Simulasi ini alat belajar dan tidak menggantikan ibadah nyata maupun bimbingan pembimbing manasik.</p>
          <div className="menu-list" data-next="interior">
            {INTERIOR_NEXT.map((n, i) => <button key={n.mode} className={i ? 'btn' : 'btn primary'} onClick={() => newGame(n.mode)}>{n.label}</button>)}
            <button className="btn" onClick={() => set({ mode: 'makkahFree', screen: 'playing' })}>Lanjut menjelajah dari sini</button>
            <button className="btn" onClick={() => newGame('interior')}>{skipped ? 'Mainkan eksplorasi dari awal' : 'Ulangi eksplorasi'}</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'hari1') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Hari pertama di Madinah selesai</h2>
          <p className="lead">Anda bangun di kamar hotel, turun lewat koridor dan lift, bertemu Tour Leader di lobi, mengikuti rombongan ke halte, naik bus ke Masjid Quba, mendengar penjelasan mutawwif, lalu kembali ke hotel.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => set({ mode: 'madinahFree', screen: 'playing' })}>Lanjut menjelajah Madinah dari sini</button>
            <button className="btn" onClick={() => newGame('nabawi')}>Lanjut: Masjid Nabawi</button>
            <button className="btn" onClick={() => newGame('hari1')}>Ulangi hari pertama</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'haji') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Latihan selesai</p>
          <h2>Latihan manasik haji selesai</h2>
          <p className="lead">Anda sudah menempuh urutannya: bermalam di Mina, wukuf di Arafah, mabit di Muzdalifah, melempar Jumrah Aqabah, lalu hari-hari Tasyriq dengan melempar tiga jumrah.</p>
          <p className="note">Ini latihan urutan dan tempat, bukan pengganti bimbingan manasik. Tawaf ifadhah dan sa&apos;i dilatih di menu &quot;Mulai umrah&quot;. Rincian hukum haji ikuti pembimbing Anda.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => newGame('haji')}>Ulangi latihan haji</button>
            <button className="btn" onClick={() => newGame('umrah')}>Latihan tawaf dan sa&apos;i</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'nabawi') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Kunjungan Masjid Nabawi selesai</h2>
          <p className="lead">Anda masuk halaman Masjid Nabawi, berjalan di bawah payung, mengunjungi Raudhah, mengucap salam kepada Rasulullah ﷺ, melihat Kubah Hijau, menuju Baqi&apos;, lalu kembali ke hotel.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => newGame('madinah')}>Lanjut: ziarah Madinah bersama rombongan</button>
            <button className="btn" onClick={() => newGame('madinahFree')}>Jelajah Madinah</button>
            <button className="btn" onClick={() => newGame('nabawi')}>Ulangi kunjungan</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'madinah') {
    return (
      <div className="overlay">
        <div className="panel">
          <p className="eyebrow">Misi selesai</p>
          <h2>Ziarah Madinah selesai</h2>
          <p className="lead">Anda berangkat bersama Tour Leader dan rombongan, naik bus ke Masjid Quba, mendengar penjelasan mutawwif, lalu berziarah ke Qiblatain, Khandaq dan Uhud, dan kembali ke hotel.</p>
          <div className="menu-list">
            <button className="btn primary" onClick={() => newGame('madinahFree')}>Jelajah Madinah</button>
            <button className="btn" onClick={() => newGame('madinah')}>Ulangi ziarah</button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
        </div>
      </div>
    )
  }
  if (mode === 'umrah' && kurang) return <UmrahSebagian kurang={kurang} />
  if (mode === 'umrah' && cert) {
    return (
      <div className="overlay">
        <div className="panel cert-panel">
          <p className="eyebrow">Seluruh rangkaian selesai</p>
          <h2>Umrah selesai — ini sertifikat Anda</h2>
          <p className="lead">Tawaf, shalat di belakang Maqam Ibrahim, Zamzam, sa&apos;i dan tahallul sudah Anda jalani. Semoga menjadi bekal umrah yang mabrur.</p>
          <CertificateCard />
          <RunSummary />
          <h3 className="cert-next">Sekarang Anda bebas jalan-jalan</h3>
          <div className="menu-list">
            <button className="btn" onClick={() => set({ screen: 'playing' })}>Jalan-jalan di Masjidil Haram<small>Lanjut dari tempat Anda berdiri, tanpa misi</small></button>
            <button className="btn" onClick={() => newGame('makkahFree')}>Jelajah Makkah<small>Masjidil Haram, Abraj Al-Bait Mall dan hotel</small></button>
            <button className="btn" onClick={() => set({ screen: 'intercity' })}>Lanjut ke Madinah<small>Masjid Nabawi dan tempat ziarah</small></button>
            <button className="btn" onClick={() => newGame('umrah')}>Ulangi umrah</button>
            <button className="btn" onClick={() => set({ screen: 'menu', learnOpen: true })}>Coba Mode Latihan<small>Miqat sampai tahallul tanpa petunjuk</small></button>
            <button className="btn" onClick={toMenu}>Menu utama</button>
          </div>
          <p className="note">Sertifikat tersimpan di perangkat ini dan bisa dibuka lagi dari menu utama. Ini tanda selesai latihan simulasi, bukan bukti ibadah.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="overlay">
      <div className="panel">
        <p className="eyebrow">Misi selesai</p>
        <h2>{mode === 'sai' ? "Latihan sa'i selesai" : 'Umrah selesai'}</h2>
        <p className="lead">
          {mode === 'sai'
            ? "Tujuh lintasan sa'i dan tahallul sudah Anda jalani."
            : "Ihram, tawaf, shalat di Maqam Ibrahim, sa'i dan tahallul sudah Anda jalani. Semoga menjadi umrah yang mabrur."}
        </p>
        <RunSummary />
        <div className="menu-list">
          <button className="btn primary" onClick={() => set({ screen: 'intercity' })}>Lanjut ke Madinah</button>
          <button className="btn" onClick={() => newGame('makkahFree')}>Jelajah Makkah, mal dan hotel</button>
          <button className="btn" onClick={() => newGame('umrah')}>Ulangi umrah</button>
          <button className="btn" onClick={toMenu}>Menu utama</button>
        </div>
      </div>
    </div>
  )
}

export function DuaBook() {
  const set = useGame((s) => s.set)
  return (
    <div className="overlay book-overlay">
      <div className="panel book">
        <div className="book-head">
          <h2>Buku doa</h2>
          <button className="btn primary" onClick={() => set({ bookOpen: false })}>Tutup</button>
        </div>
        <p className="note">Tiap bacaan memuat sumbernya. Tidak ada bacaan wajib khusus untuk tiap putaran tawaf atau lintasan sa&apos;i. Isi buku ini belum ditinjau pembimbing manasik.</p>
        {CATEGORIES.map((c) => (
          <section key={c.id}>
            <h3>{c.label}</h3>
            {DUA_LIST.filter((d) => d.category === c.id).map((d) => (
              <article key={d.id} className="entry">
                <span className="label">{d.title}{d.specific ? '' : ' · umum'}</span>
                <div className="arabic" dir="rtl" lang="ar">{d.arabic}</div>
                <div className="latin">{d.latin}</div>
                <div className="meaning">{d.meaning}</div>
                <DuaSource d={d} />
              </article>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
