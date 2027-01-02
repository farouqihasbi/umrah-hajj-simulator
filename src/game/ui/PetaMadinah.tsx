'use client'
import { useMemo, useState } from 'react'
import { AVENUE, AVENUE_LENGTH, BAQI, HOME, M_WORLD, MQ, NAMED, NAMED_SIZE, PLAZA, PLAZA_RING, QB, QUBA_PLAZA, ROADS, SERVICES } from '../config/madinah'
import { JENIS, TEMPAT_MD, bulat, daftarMd, dekatMd, type JenisTempat } from '../data/infoTempat'
import { LANDMARKS } from '../data/landmarks'
import { WALK_MIN } from '../data/madinahMission'
import { useGame } from '../state/store'

const CAT_COLOR: Record<string, string> = { Shalat: '#2f9a55', Ziarah: '#c9a227', Akomodasi: '#3f5a72', Transportasi: '#2f6fd0' }

/** bingkai peta sekitar Masjid Nabawi: pelataran, deret hotel, dan Baqi' */
const VN = { x0: -560, z0: -600, w: 1120, h: 1010 }
const LIMA = 8
/** peta sekitar Masjid Nabawi: toilet, gerbang, perpustakaan, Raudhah, hotel dan lain-lain, dari yang terdekat, dengan keterangan dan penunjuk arah */
function PetaNabawi() {
  const mode = useGame((s) => s.mode), mm = useGame((s) => s.mm), zone = useGame((s) => s.zone), set = useGame((s) => s.set), teleport = useGame((s) => s.teleport)
  // pemain di luar kota (kamar hotel): jarak dihitung dari pintu hotelnya
  const di: [number, number] = zone === 'city' ? [mm[0], mm[1]] : [HOME.x0 + 25, HOME.z0]
  const [jenis, setJenis] = useState<JenisTempat | null>(null), [kata, setKata] = useState(''), [semua, setSemua] = useState(false)
  const L = useMemo(() => daftarMd(di[0], di[1], jenis, kata), [di[0], di[1], jenis, kata]) // eslint-disable-line react-hooks/exhaustive-deps
  const [pilih, setPilih] = useState<string | null>(() => (zone === 'city' ? dekatMd(di[0], di[1])?.id ?? null : null))
  const t = TEMPAT_MD.find((q) => q.id === pilih) ?? null, tampil = semua || jenis === null ? L : L.slice(0, LIMA)
  const ganti = (j: JenisTempat | null) => { setJenis(j); setSemua(false); setPilih(j ? daftarMd(di[0], di[1], j)[0].t.id : null) }
  const tanda = jenis || kata ? L.slice(0, 80) : L
  return (
    <div className="map-grid nav-grid info-tempat">
      <svg viewBox={`${VN.x0} ${VN.z0} ${VN.w} ${VN.h}`} className="map-svg" role="img" aria-label="Peta sekitar Masjid Nabawi dengan posisi Anda dan tempat yang dipilih">
        <rect x={VN.x0} y={VN.z0} width={VN.w} height={VN.h} fill="#d9d0b6" />
        {ROADS.map((r) => <rect key={r.name} x={r.r.x0} y={r.r.z0} width={r.r.x1 - r.r.x0} height={r.r.z1 - r.r.z0} fill="#8d9096" />)}
        <rect x={PLAZA.x0} y={126} width={PLAZA.x1 - PLAZA.x0} height={54} fill="#efe9da" /><rect x={197} y={-110} width={PLAZA.x1 - 197} height={236} fill="#efe9da" />
        <polygon points={PLAZA_RING.map((p) => p.join(',')).join(' ')} fill="#fbf8ef" stroke="#8a8266" strokeWidth={4} />
        <rect x={BAQI.x0} y={BAQI.z0} width={BAQI.x1 - BAQI.x0} height={BAQI.z1 - BAQI.z0} fill="#b9a67e" />
        <rect x={MQ.x0} y={MQ.zNorth} width={MQ.x1 - MQ.x0} height={MQ.zWing - MQ.zNorth} fill="#d8c48d" stroke="#8a6a2c" strokeWidth={3} />
        <rect x={MQ.oldX0} y={MQ.zWing} width={MQ.oldX1 - MQ.oldX0} height={MQ.zQibla - MQ.zWing} fill="#cdb372" stroke="#8a6a2c" strokeWidth={3} />
        {SERVICES.map((v) => <rect key={v.n} x={v.x - v.w / 2} y={v.z - v.d / 2} width={v.w} height={v.d} fill="#9fb0bd" />)}
        {NAMED.map((n) => { const [w, d] = NAMED_SIZE[n.kind]; return <rect key={n.name} x={n.x - w / 2} y={n.z - d / 2} width={w} height={d} fill="#a99f88" /> })}
        <rect x={HOME.x0} y={HOME.z0} width={HOME.x1 - HOME.x0} height={HOME.z1 - HOME.z0} fill="#c9a227" />
        {tanda.filter(({ t: q }) => q.id !== pilih).map(({ t: q }) => <circle key={q.id} cx={q.letak[0]} cy={q.letak[1]} r={jenis || kata ? 11 : 14} fill={JENIS[q.jenis].warna} stroke="#fff" strokeWidth={4} style={{ cursor: 'pointer' }} onClick={() => setPilih(q.id)}><title>{q.nama}</title></circle>)}
        {t && <g><line x1={di[0]} y1={di[1]} x2={t.letak[0]} y2={t.letak[1]} stroke="#0E4F45" strokeWidth={5} strokeDasharray="14 10" /><circle cx={t.letak[0]} cy={t.letak[1]} r={22} fill={JENIS[t.jenis].warna} stroke="#F3D48A" strokeWidth={8} /></g>}
        {zone === 'city' && <circle cx={di[0]} cy={di[1]} r={15} fill="#e02b20" stroke="#fff" strokeWidth={5}><title>Posisi Anda</title></circle>}
        <text x={VN.x0 + 24} y={VN.z0 + 52} fontSize={40} fontWeight={800} fill="#0A3A33">U ↑</text>
      </svg>
      <div className="map-side">
        <label className="cert-name"><span className="label">Cari tempat</span>
          <input type="search" value={kata} placeholder="mis. toilet, perpustakaan, Raudhah, 309" onChange={(e) => { setKata(e.target.value); setSemua(false) }} />
        </label>
        <div className="jenis" role="group" aria-label="Jenis tempat">
          <button className={jenis === null ? 'on' : ''} aria-pressed={jenis === null} onClick={() => ganti(null)}>⭐ Terdekat</button>
          {(Object.keys(JENIS) as JenisTempat[]).map((j) => <button key={j} className={jenis === j ? 'on' : ''} aria-pressed={jenis === j} onClick={() => ganti(j)}>{JENIS[j].ikon} {JENIS[j].nama}</button>)}
        </div>
        {t && (
          <div className="card map-detail" data-tempat={t.id}>
            <span className="label">{JENIS[t.jenis].ikon} {JENIS[t.jenis].nama}{zone === 'city' ? ` · ±${bulat(Math.hypot(t.pos[0] - di[0], t.pos[1] - di[1]))} m dari Anda` : ''}</span>
            <b>{t.nama}</b>
            <div className="meaning">{t.isi}</div>
            <div className="source">{t.catatan}</div>
            <div className="map-actions">
              {zone === 'city' && <button className="btn primary" onClick={() => set({ nav: t.pos, mapOpen: false })}>Tunjukkan arah</button>}
              {mode === 'madinahFree' && <button className="btn" onClick={() => teleport('city', t.pos)}>Langsung ke sana</button>}
            </div>
          </div>
        )}
        <ul className="nav-list">
          {tampil.map(({ t: q, d }) => <li key={q.id}><button className={q.id === pilih ? 'btn on' : 'btn'} aria-pressed={q.id === pilih} onClick={() => setPilih(q.id)}>{JENIS[q.jenis].ikon} {q.nama}<small>{JENIS[q.jenis].nama} · ±{bulat(d)} m</small></button></li>)}
          {!L.length && <li className="note">Tidak ada tempat yang cocok. Coba kata lain, misalnya “toilet” atau “gerbang”.</li>}
        </ul>
        {tampil.length < L.length && <button className="btn" onClick={() => setSemua(true)}>Tampilkan semua ({L.length})</button>}
        <p className="note">Bila terpisah dari rombongan: tetap tenang, baca nomor gerbang atau toilet terdekat, lalu hubungi ketua rombongan dan sebutkan nomor itu, atau tanyakan kepada petugas.</p>
      </div>
    </div>
  )
}

/** Peta Madinah: sekitar Masjid Nabawi, atau seluruh kota sampai Masjid Quba */
export function MapScreen() {
  const set = useGame((s) => s.set), jauh = useGame((s) => s.zone === 'city' && s.mm[1] > 700), [kota, setKota] = useState(jauh)
  return (
    <div className="overlay book-overlay">
      <div className="panel map-panel">
        <div className="book-head"><h2>Peta Madinah</h2><button className="btn primary" onClick={() => set({ mapOpen: false })}>Tutup</button></div>
        <div className="seg peta-pilih">
          <button className={kota ? '' : 'on'} aria-pressed={!kota} onClick={() => setKota(false)}>Sekitar Masjid Nabawi</button>
          <button className={kota ? 'on' : ''} aria-pressed={kota} onClick={() => setKota(true)}>Seluruh Madinah</button>
        </div>
        {kota ? <PetaKota /> : <PetaNabawi />}
      </div>
    </div>
  )
}

/** seluruh kota: semua landmark dengan penanda, keterangan, navigasi dan (di mode jelajah) fast travel */
function PetaKota() {
  const mode = useGame((s) => s.mode)
  const zone = useGame((s) => s.zone)
  const mm = useGame((s) => s.mm)
  const set = useGame((s) => s.set)
  const teleport = useGame((s) => s.teleport)
  const [sel, setSel] = useState('quba')
  const lm = LANDMARKS.find((l) => l.id === sel) ?? LANDMARKS[0]
  const W = M_WORLD, pad = 60, vb = `${W.x0 - pad} ${W.z0 - pad} ${W.x1 - W.x0 + pad * 2} ${W.z1 - W.z0 + pad * 2}`
  const free = mode === 'madinahFree'
  return (
    <>
        <div className="map-grid">
          <svg viewBox={vb} className="map-svg" role="img" aria-label="Peta kawasan Masjid Nabawi sampai Masjid Quba">
            <rect x={W.x0 - pad} y={W.z0 - pad} width={W.x1 - W.x0 + pad * 2} height={W.z1 - W.z0 + pad * 2} fill="#cbbf9f" />
            {ROADS.map((r) => <rect key={r.name} x={r.r.x0} y={r.r.z0} width={r.r.x1 - r.r.x0} height={r.r.z1 - r.r.z0} fill="#5a5d64" />)}
            <polyline points={AVENUE.map((p) => p.join(',')).join(' ')} fill="none" stroke="#b98e6a" strokeWidth={26} strokeLinejoin="round" />
            <rect x={PLAZA.x0} y={126} width={PLAZA.x1 - PLAZA.x0} height={54} fill="#e6dfcd" /><rect x={197} y={-110} width={PLAZA.x1 - 197} height={236} fill="#e6dfcd" />
            <polygon points={PLAZA_RING.map((p) => p.join(',')).join(' ')} fill="#f1ebdc" />
            <rect x={MQ.x0} y={MQ.zNorth} width={MQ.x1 - MQ.x0} height={MQ.zWing - MQ.zNorth} fill="#c2a868" />
            <rect x={BAQI.x0} y={BAQI.z0} width={BAQI.x1 - BAQI.x0} height={BAQI.z1 - BAQI.z0} fill="#b39f78" />
            <rect x={QUBA_PLAZA.x0} y={QUBA_PLAZA.z0} width={QUBA_PLAZA.x1 - QUBA_PLAZA.x0} height={QUBA_PLAZA.z1 - QUBA_PLAZA.z0} fill="#f1ebdc" />
            <rect x={QB.x0} y={QB.z0} width={QB.x1 - QB.x0} height={QB.z1 - QB.z0} fill="#c2a868" />
            {LANDMARKS.map((l) => (
              <g key={l.id} onClick={() => setSel(l.id)} style={{ cursor: 'pointer' }}>
                <circle cx={l.map[0]} cy={l.map[1]} r={l.id === sel ? 62 : 44} fill={CAT_COLOR[l.category]} stroke="#fff" strokeWidth={12} strokeDasharray={l.offMap ? '24 16' : undefined} />
              </g>
            ))}
            {zone === 'city' && <circle cx={mm[0]} cy={mm[1]} r={34} fill="#e02b20" stroke="#fff" strokeWidth={10} />}
          </svg>
          <div className="map-side">
            <div className="map-list">
              {LANDMARKS.map((l) => (
                <button key={l.id} className={l.id === sel ? 'btn primary' : 'btn'} onClick={() => setSel(l.id)}>
                  <i className="swatch" style={{ background: CAT_COLOR[l.category] }} />{l.name}<small>{l.category}{l.offMap ? ' · di luar peta, naik bus' : ''}</small>
                </button>
              ))}
            </div>
            <div className="card map-detail">
              <span className="label">{lm.category}</span>
              <b>{lm.name}</b>
              <div className="meaning">{lm.desc}</div>
              {lm.id === 'avenue' && <div className="meaning">Panjang jalur di peta ini {AVENUE_LENGTH.toLocaleString('id-ID')} m (dihitung dari garis OpenStreetMap), kira-kira {WALK_MIN} menit berjalan dengan langkah biasa.</div>}
              <div className="map-actions">
                {lm.sections && <button className="btn" onClick={() => set({ infoId: lm.id })}>Sejarah &amp; keutamaan</button>}
                {lm.zone === 'city' && zone === 'city' && <button className="btn" onClick={() => set({ nav: lm.pos, mapOpen: false })}>Navigasi ke sini</button>}
                {free && <button className="btn" onClick={() => teleport(lm.zone, lm.pos)}>Langsung ke sana</button>}
              </div>
              {lm.offMap && <div className="source">Letak penanda bergaris putus-putus hanya menunjukkan arah, bukan jarak.</div>}
              {!free && <div className="source">Pindah seketika hanya tersedia di mode Jelajah Madinah.</div>}
            </div>
          </div>
        </div>
        <p className="note">Titik merah adalah posisi Anda. Garis cokelat adalah Quba Avenue, jalur pedestrian dari Masjid Nabawi ke Masjid Quba.</p>
    </>
  )
}
