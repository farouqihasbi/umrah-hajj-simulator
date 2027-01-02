'use client'
import { HARAM_ACCESS, HARAM_NAV_OPEN } from '../data/haramAccess'
import { useMemo, useState } from 'react'
import { KA_EXT, MAIN_OUTER, MATAF_POLY, RING_OUTER, RING_ROOF, type Pt } from '../config/haram'
import { pelataranUtara } from '../config/kompleksUtara'
import { TOILET_UTARA } from '../config/pelataranUtara'
import { kutub } from '../config/perluasanDasar'
import { BASEMEN_POLY } from '../config/basemenFahd'
import { BASEMENT } from '../config/lantaiMataf'
import { PELAT_15 } from '../config/pintuMasaa'
import { mezanin } from '../config/fahd'
import { DENAH_UJUNG } from '../config/ujungSafa'
import { KAABA_CORNERS, MASAA, MASAA_ANGLE, MASAA_AT, fromMasaa, kaabaToWorld } from '../config/world'
import { HOTELS_NEAR } from '../config/abraj'
import { ABRAJ_PARTS } from '../data/abrajOsm'
import { FLOOR_NAME, HARAM_NAV, HOTEL_NODE, NAV_PLACES } from '../data/haramNav'
import { JENIS_HARAM, jenisHaram, urutHaram, type JenisHaram } from '../data/infoTempat'
import { guide } from '../logic/navgraph'
import { navFloor } from '../config/masaaUpper'
import { useGame } from '../state/store'

// denah: x timur ke kanan, z selatan ke bawah
const VB = { x0: -260, z0: -310, w: 420, h: 640 }
/** bingkai lebar sampai pelataran utara, dipakai bila pemain atau tujuannya di sana */
const VB_LUAS = { x0: -470, z0: -510, w: 660, h: 850 }
const pts = (p: Pt[]) => p.map(([x, z]) => `${x},${z}`).join(' ')
const byId = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
/** tapak Abraj Al-Bait dan hotel yang masuk bingkai peta */
const CITY_PTS = [...ABRAJ_PARTS, ...HOTELS_NEAR].filter((b) => b.y0 < 10 && b.p.some(([x, z]) => x > VB.x0 && x < VB.x0 + VB.w && z > VB.z0 && z < VB.z0 + VB.h)).map((b) => pts(b.p))
/** pelat mezanin yang bisa dipijak: Gerbang Raja Fahd dan Pintu 15 Mas'a */
const MEZ_PTS = [...([1, -1] as const).flatMap((s) => mezanin(s).polys), ...PELAT_15.map(([a, b, c, d]): Pt[] => [fromMasaa(a, c), fromMasaa(b, c), fromMasaa(b, d), fromMasaa(a, d)])].map(pts)
const KA_PTS = pts(KA_EXT), PELATARAN_PTS = pts(pelataranUtara())
const TOILET_PTS = TOILET_UTARA.map((q) => pts([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => kutub(q.r + j * q.hd, q.a, i * q.hw))))
const KAABA_PTS = pts(KAABA_CORNERS.map(([x, z]) => kaabaToWorld(x, z)))

/** peta dan pemilih tujuan Masjidil Haram: pilih lantai, cari tempat, mulai navigasi, atau kembali ke hotel */
export function HaramNavScreen() {
  const set = useGame((s) => s.set)
  const mm = useGame((s) => s.mm), floorNow = useGame((s) => navFloor(s.savedY))
  const hnav = useGame((s) => s.hnav), access = useGame((s) => s.navAccess)
  const [floor, setFloor] = useState<number>(floorNow)
  const [q, setQ] = useState(''), [jenis, setJenis] = useState<JenisHaram | null>(null)
  const cocok = NAV_PLACES.filter((p) => !jenis || jenisHaram(p) === jenis).filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()) || p.cat.toLowerCase().includes(q.trim().toLowerCase()))
  // begitu jenisnya dipilih, yang terdekat dari pemain di atas
  const list = jenis ? urutHaram(cocok, mm[0], mm[1], floorNow).map((u) => u.p) : cocok
  const route = useMemo(() => {
    if (!hnav) return null
    const r = guide(HARAM_NAV_OPEN, mm[0], mm[1], floorNow, hnav.to, { accessible: access })
    return r && !r.arrived ? r.guidance : null
  }, [hnav, access, mm, floorNow])
  const go = (to: string) => {
    const r = guide(HARAM_NAV_OPEN, mm[0], mm[1], floorNow, to, { accessible: access })
    if (!r) set({ navOpen: false, hnav: null, card: { title: 'Tidak ada rute', body: 'Belum ada jalur yang bisa dilalui ke tujuan itu dari posisi Anda dengan pengaturan rute sekarang.' } })
    else set({ navOpen: false, hnav: r.arrived ? null : { to }, card: r.arrived ? { title: 'Anda sudah di tujuan', body: NAV_PLACES.find((p) => p.id === to)?.name ?? '' } : null })
  }
  const jauh = (p?: readonly number[]) => !!p && (p[0] < VB.x0 || p[1] < VB.z0), V = jauh(mm) || jauh(hnav ? byId.get(hnav.to)?.pos : undefined) ? VB_LUAS : VB
  const seg = (ids: string[]) => ids.map((id) => byId.get(id)!).filter((n) => n.floor === floor)
  return (
    <div className="overlay book-overlay">
      <div className="panel map-panel">
        <div className="book-head">
          <h2>Peta Masjidil Haram</h2>
          <button className="btn primary" onClick={() => set({ navOpen: false })}>Tutup</button>
        </div>
        <div className="map-grid nav-grid">
          <svg className="map-svg" viewBox={`${V.x0} ${V.z0} ${V.w} ${V.h}`} role="img" aria-label={`Denah ${FLOOR_NAME[floor]} Masjidil Haram dengan posisi pemain dan tujuan`}>
            <rect x={V.x0} y={V.z0} width={V.w} height={V.h} fill="#eef2f0" />
            <polygon points={PELATARAN_PTS} fill="#fafcfb" stroke="#b9c7c1" strokeWidth={1} />
            <polygon points={KA_PTS} fill={floor <= 1 ? '#fafcfb' : '#e6e9e7'} stroke="#7f968e" strokeWidth={1.5} />
            {TOILET_PTS.map((p, i) => <polygon key={`t${i}`} points={p} fill="#cfd8d4" />)}
            {CITY_PTS.map((p, i) => <polygon key={i} points={p} fill="#cfd8d4" />)}
            <rect x={MASAA.x0} y={MASAA.marwahZ} width={MASAA.x1 - MASAA.x0} height={MASAA.safaZ - MASAA.marwahZ} transform={`translate(${MASAA_AT[0]} ${MASAA_AT[1]}) rotate(${(-MASAA_ANGLE * 180) / Math.PI})`} fill={floor === 1 ? '#e6e9e7' : '#e0efea'} stroke="#9fb3ac" />
            <polygon points={pts(DENAH_UJUNG)} fill="#cfd8d4" stroke="#7f968e" strokeWidth={1.5} />
            <polygon points={pts(MAIN_OUTER)} fill={floor === 0 ? '#fafcfb' : '#e6e9e7'} stroke="#7f968e" strokeWidth={1.5} />
            {floor === 1 && <polygon points={pts(RING_ROOF)} fill="#fafcfb" stroke="#0E4F45" strokeWidth={1.5} />}
            {floor === 3 && <polygon points={pts(MAIN_OUTER)} fill="#fafcfb" stroke="#0E4F45" strokeWidth={1.5} />}
            {floor === 3 && <polygon points={pts(RING_OUTER)} fill="#dfe6e3" stroke="#0E4F45" strokeWidth={1.5} />}
            {floor === 4 && [BASEMENT, BASEMEN_POLY].map((p, i) => <polygon key={i} points={pts(p)} fill="#fafcfb" stroke="#0E4F45" strokeWidth={1.5} />)}
            {floor === 5 && MEZ_PTS.map((p, i) => <polygon key={i} points={p} fill="#fafcfb" stroke="#0E4F45" strokeWidth={1.5} />)}
            <polygon points={pts(MATAF_POLY)} fill={floor === 4 ? '#ffffff' : '#dfe6e3'} stroke="#D4A646" strokeWidth={1.5} />
            <polygon points={KAABA_PTS} fill="#14231f" />
            {HARAM_NAV.edges.filter((e) => e.kind === 'walk').map((e) => { const a = byId.get(e.a)!, b = byId.get(e.b)!; return a.floor === floor ? <line key={`${e.a}-${e.b}`} x1={a.pos[0]} y1={a.pos[1]} x2={b.pos[0]} y2={b.pos[1]} stroke="#b9c7c1" strokeWidth={1.6} strokeDasharray="4 4" /> : null })}
            {route && seg(route.path).length > 0 && <polyline points={pts([...(floorNow === floor ? [[mm[0], mm[1]] as Pt] : []), ...seg(route.path).map((n) => n.pos)])} fill="none" stroke="#0E4F45" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
            {NAV_PLACES.map((p) => { const n = byId.get(p.id)!; return n.floor === floor ? <circle key={p.id} cx={n.pos[0]} cy={n.pos[1]} r={hnav?.to === p.id ? 9 : 6} fill={hnav?.to === p.id ? '#D4A646' : p.access ? '#1f6fd0' : '#0E4F45'} stroke="#fff" strokeWidth={2}><title>{p.access ? `${p.name} (akses kursi roda)` : p.name}</title></circle> : null })}
            {floorNow === floor && <g transform={`translate(${mm[0]} ${mm[1]})`}><circle r={9} fill="#e02b20" stroke="#fff" strokeWidth={3} /><title>Posisi Anda</title></g>}
          </svg>
          <div className="map-side">
            <div className="quality">
              <span className="label">Lantai · Anda di {FLOOR_NAME[floorNow].toLowerCase()}</span>
              <div className="seg wrap">{FLOOR_NAME.map((f, i) => <button key={f} className={floor === i ? 'on' : ''} aria-pressed={floor === i} onClick={() => setFloor(i)}>{f}</button>)}</div>
            </div>
            <button className="btn primary" onClick={() => go(HOTEL_NODE)}>Kembali ke hotel</button>
            {hnav && <button className="btn" onClick={() => set({ hnav: null })}>Batalkan navigasi{route ? ` (sisa ±${Math.round(route.remaining)} m)` : ''}</button>}
            <label className="cert-name">
              <span className="label">Cari tujuan</span>
              <input type="search" value={q} placeholder="mis. Safa, gerbang, lift" onChange={(e) => setQ(e.target.value)} />
            </label>
            <div className="jenis" role="group" aria-label="Jenis tempat">
              <button className={jenis === null ? 'on' : ''} aria-pressed={jenis === null} onClick={() => setJenis(null)}>Semua</button>
              {(Object.keys(JENIS_HARAM) as JenisHaram[]).map((j) => <button key={j} className={jenis === j ? 'on' : ''} aria-pressed={jenis === j} onClick={() => setJenis(j)}>{JENIS_HARAM[j].ikon} {JENIS_HARAM[j].nama}</button>)}
            </div>
            <div className="quality">
              <span className="label">Jenis rute</span>
              <div className="seg">
                <button className={!access ? 'on' : ''} aria-pressed={!access} onClick={() => set({ navAccess: false })}>Biasa</button>
                <button className={access ? 'on' : ''} aria-pressed={access} onClick={() => set({ navAccess: true })}>Tanpa eskalator dan tangga (lift; ramp sebagai alternatif)</button>
              </div>
            </div>
            <ul className="nav-list">
              {list.map((p) => (
                <li key={p.id}>
                  <button className="btn" onClick={() => go(p.id)}>{p.access ? '♿ ' : ''}{p.name}<small>{p.cat} · {FLOOR_NAME[byId.get(p.id)!.floor]}{p.note ? ` · ${p.note}` : ''}</small></button>
                </li>
              ))}
              {!list.length && <li className="note">Tidak ada tempat yang cocok dengan pencarian.</li>}
            </ul>
            <div className="quality">
              <span className="label">Zona yang dibuka di versi ini</span>
              <ul className="nav-list">
                {HARAM_ACCESS.map((z) => <li key={z.id} className="note">{z.open ? '✓' : '✕'} {z.name}{z.open ? ` · lewat ${z.via}` : ' · belum dibuka'}{z.note ? ` (${z.note})` : ''}</li>)}
              </ul>
            </div>
            <p className="note">Denah dan letak fasilitas mengikuti model permainan, bukan denah resmi. Titik merah: posisi Anda.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
