'use client'
import { useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ROLES, summary, type RoleId } from '../logic/roles'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK, playerLook, type Look } from '../render/people/look'
import { useGame } from '../state/store'
import { Turntable } from './CreateCharacter'

/** halaman pemilihan role: lima role dengan pratinjau karakter yang bisa diputar; role yang belum dibuat ditandai jelas */
export function RoleSelect() {
  const role = useGame((s) => s.role), progress = useGame((s) => s.progress)
  const gender = useGame((s) => s.gender), wear = useGame((s) => s.wear), bodyH = useGame((s) => s.bodyH), av = useGame((s) => s.avatar)
  const set = useGame((s) => s.set)
  const [sel, setSel] = useState<RoleId>(role)
  const rot = useRef(0.4), drag = useRef(false), lastX = useRef(0)
  const def = ROLES.find((r) => r.id === sel)!
  const view = useMemo((): { look: Look; outfit?: 'staff'; pose?: 'RaiseFlag' | 'Talk' } => {
    const female = gender === 'wanita'
    if (sel === 'jamaah') return { look: playerLook(female, 'IHRAM', wear, bodyH, av) }
    if (sel === 'explorer') return { look: playerLook(female, 'HOTEL', wear, bodyH, av) }
    if (sel === 'tourleader') return { look: TOURLEADER_LOOK, outfit: 'staff', pose: 'RaiseFlag' }
    if (sel === 'mutawwif') return { look: MUTAWWIF_LOOK, pose: 'Talk' }
    return { look: { ...TOURLEADER_LOOK, sling: false }, outfit: 'staff' }
  }, [sel, gender, wear, bodyH, av])
  const sum = summary(progress, sel)
  return (
    <div className="overlay">
      <div className="panel char-panel">
        <div className="book-head">
          <h2>Pilih peran</h2>
          <button className="btn" onClick={() => set({ roleOpen: false })}>Kembali</button>
        </div>
        <div className="char-grid">
          <div className="char-view">
            <div className="char-stage"
              onPointerDown={(e) => { drag.current = true; lastX.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }}
              onPointerMove={(e) => { if (drag.current) { rot.current += (e.clientX - lastX.current) * 0.012; lastX.current = e.clientX } }}
              onPointerUp={() => { drag.current = false }} onPointerCancel={() => { drag.current = false }}>
              <Canvas dpr={[1, 2]} camera={{ fov: 32, position: [0, 1.05, 4.1] }} onCreated={({ camera }) => camera.lookAt(0, 0.8, 0)}>
                <Turntable key={sel} look={view.look} rot={rot} drag={drag} outfit={view.outfit} pose={view.pose} />
              </Canvas>
            </div>
            <h3 className="role-name">{def.name}</h3>
            <p className="lead">{def.tagline}</p>
            {def.available
              ? <p className="note">{sel === 'explorer' ? `Tempat dikunjungi: ${sum.done} dari ${sum.total}.` : sel === 'manager' ? `Tugas selesai: ${sum.done} dari ${sum.total}.` : `Misi selesai: ${sum.done} dari ${sum.total}.`} Progres tiap peran dicatat terpisah.</p>
              : <p className="note">Peran ini belum dibuat. Yang tampil baru karakternya.</p>}
            <button className="btn primary" disabled={!def.available} onClick={() => set({ role: sel, roleOpen: false })}>{def.available ? (sel === role ? `Lanjut sebagai ${def.name}` : `Main sebagai ${def.name}`) : 'Belum tersedia'}</button>
          </div>
          <div className="char-opts" role="radiogroup" aria-label="Peran">
            {ROLES.map((r) => (
              <button key={r.id} role="radio" aria-checked={sel === r.id} className={sel === r.id ? 'btn role-card on' : 'btn role-card'} onClick={() => setSel(r.id)}>
                {r.name}{r.id === role ? ' · peran Anda sekarang' : ''}{!r.available ? ' · tahap berikutnya' : ''}
                <small>{r.tagline}</small>
              </button>
            ))}
            <p className="note">Peran hanya mengatur pengalaman bermain di simulator ini. Peran tidak terhubung dengan akun atau hak akses Kloterin.id, dan tidak memuat data jamaah sungguhan.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
