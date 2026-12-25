'use client'
import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Character } from '../render/Character'
import { BUILD_CHOICES, HAIR_CHOICES, HAIR_STYLES, HIJAB_STYLES, HIJAB_CHOICES, MEN_WEAR, SKIN_CHOICES, WOMEN_WEAR, playerLook, realSkin, type Avatar, type Look } from '../render/people/look'
import { useGame } from '../state/store'

/** karakter di atas alas putar; berputar pelan sendiri, atau mengikuti seretan pemain */
export function Turntable({ look, rot, drag, outfit, pose }: { look: Look; rot: { current: number }; drag: { current: boolean }; outfit?: 'staff'; pose?: 'RaiseFlag' | 'Talk' }) {
  const g = useRef<THREE.Group>(null)
  const still = useRef(0)
  useFrame((_, dt) => {
    if (!drag.current) rot.current += dt * 0.5
    if (g.current) g.current.rotation.y = rot.current
  })
  return (
    <>
      <hemisphereLight args={['#ffffff', '#dfe8e4', 1.5]} />
      <directionalLight position={[2, 4, 3]} intensity={2.2} />
      <directionalLight position={[-3, 2, -2]} intensity={0.8} />
      <mesh position={[0, -0.06, 0]}><cylinderGeometry args={[0.95, 1.05, 0.12, 40]} /><meshStandardMaterial color="#0E4F45" roughness={0.5} userData={{ noBrick: true }} /></mesh>
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.82, 0.9, 40]} /><meshStandardMaterial color="#D4A646" roughness={0.4} userData={{ noBrick: true }} /></mesh>
      <group ref={g}><Character speed={still} look={look} outfit={outfit} pose={pose} hero /></group>
    </>
  )
}

function Swatches({ label, value, options, onPick }: { label: string; value: string; options: [string, string][]; onPick: (v: string) => void }) {
  return (
    <div className="quality">
      <span className="label">{label}</span>
      <div className="swatches" role="radiogroup" aria-label={label}>
        {options.map(([v, name]) => (
          <button key={v || 'auto'} role="radio" aria-checked={value === v} aria-label={name} title={name} className={value === v ? 'sw on' : 'sw'} onClick={() => onPick(v)}>
            {v ? <i style={{ background: v }} /> : <i className="auto">A</i>}
          </button>
        ))}
      </div>
    </div>
  )
}
function Seg<T extends string | number | boolean>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="quality">
      <span className="label">{label}</span>
      <div className={options.length > 4 ? 'seg wrap' : 'seg'}>{options.map(([v, name]) => <button key={String(v)} className={value === v ? 'on' : ''} aria-pressed={value === v} onClick={() => onPick(v)}>{name}</button>)}</div>
    </div>
  )
}

/** layar Buat Karakter: pilihan tampilan dengan pratinjau yang bisa diputar 360 derajat */
export function CreateCharacter() {
  const gender = useGame((s) => s.gender), wear = useGame((s) => s.wear), bodyH = useGame((s) => s.bodyH), av = useGame((s) => s.avatar)
  const set = useGame((s) => s.set)
  const [ihram, setIhram] = useState(false)
  const rot = useRef(0.4), drag = useRef(false), lastX = useRef(0)
  const female = gender === 'wanita'
  const look = useMemo(() => playerLook(female, ihram ? 'IHRAM' : 'HOTEL', wear, bodyH, av), [female, ihram, wear, bodyH, av])
  const put = (p: Partial<Avatar>) => set({ avatar: { ...av, ...p } })
  return (
    <div className="overlay">
      <div className="panel char-panel">
        <div className="book-head">
          <h2>Buat karakter</h2>
          <button className="btn primary" onClick={() => set({ charOpen: false })}>Selesai</button>
        </div>
        <div className="char-grid">
          <div className="char-view">
            <div className="char-stage"
              onPointerDown={(e) => { drag.current = true; lastX.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }}
              onPointerMove={(e) => { if (drag.current) { rot.current += (e.clientX - lastX.current) * 0.012; lastX.current = e.clientX } }}
              onPointerUp={() => { drag.current = false }} onPointerCancel={() => { drag.current = false }}>
              <Canvas dpr={[1, 2]} camera={{ fov: 32, position: [0, 1.05, 4.1] }} onCreated={({ camera }) => camera.lookAt(0, 0.8, 0)}>
                <Turntable look={look} rot={rot} drag={drag} />
              </Canvas>
            </div>
            <div className="seg">
              <button aria-label="Putar ke kiri" onClick={() => { rot.current -= Math.PI / 4 }}>⟲ Putar</button>
              <button aria-label="Putar ke kanan" onClick={() => { rot.current += Math.PI / 4 }}>Putar ⟳</button>
            </div>
            <Seg label="Pratinjau busana" value={ihram} options={[[false, 'Perjalanan'], [true, 'Ihram']]} onPick={setIhram} />
            <p className="note">Seret karakter untuk memutarnya. Semua tokoh di permainan ini tanpa wajah.</p>
          </div>
          <div className="char-opts">
            <label className="cert-name">
              <span className="label">Nama jamaah</span>
              <input type="text" value={av.name} maxLength={48} placeholder="Nama Anda (dipakai di sertifikat)" autoComplete="name" onChange={(e) => put({ name: e.target.value })} />
            </label>
            <Seg label="Karakter" value={gender} options={[['pria', 'Pria'], ['wanita', 'Wanita']]} onPick={(v) => set({ gender: v })} />
            <Swatches label="Warna kulit" value={realSkin(av.skin)} options={SKIN_CHOICES} onPick={(v) => put({ skin: v })} />
            <Seg label="Tinggi badan" value={bodyH} options={[[0.95, '±160 cm'], [1, '±170 cm'], [1.05, '±178 cm']]} onPick={(v) => set({ bodyH: v })} />
            <Seg label="Bentuk badan" value={av.build} options={BUILD_CHOICES} onPick={(v) => put({ build: v })} />
            {female ? (
              <>
                <Seg label="Busana" value={wear} options={Object.entries(WOMEN_WEAR).map(([k, w]) => [k, w.name] as [string, string])} onPick={(v) => set({ wear: v })} />
                <Seg label="Model hijab" value={av.hijabStyle ?? 'sedang'} options={HIJAB_STYLES} onPick={(v) => put({ hijabStyle: v })} />
                <Swatches label="Warna hijab" value={av.hijab} options={HIJAB_CHOICES} onPick={(v) => put({ hijab: v })} />
              </>
            ) : (
              <>
                <Seg label="Model rambut" value={av.hairStyle ?? 'ikal'} options={HAIR_STYLES} onPick={(v) => put({ hairStyle: v })} />
                {(av.hairStyle ?? 'ikal') !== 'botak' && <Swatches label="Warna rambut" value={av.hair} options={HAIR_CHOICES} onPick={(v) => put({ hair: v })} />}
                <Seg label="Pakaian perjalanan" value={av.menWear} options={Object.entries(MEN_WEAR).map(([k, w]) => [k, w.name] as [string, string])} onPick={(v) => put({ menWear: v })} />
                <Seg label="Kopiah rajut" value={av.kopiah ?? true} options={[[true, 'Pakai'], [false, 'Tidak']]} onPick={(v) => put({ kopiah: v })} />
                <Seg label="Sabuk ihram" value={av.belt ?? true} options={[[true, 'Pakai'], [false, 'Tidak']]} onPick={(v) => put({ belt: v })} />
              </>
            )}
            <Seg label="Tas selempang" value={av.sling} options={[[true, 'Pakai'], [false, 'Tidak']]} onPick={(v) => put({ sling: v })} />
            <Seg label="Ransel" value={!!av.backpack} options={[[true, 'Pakai'], [false, 'Tidak']]} onPick={(v) => put({ backpack: v })} />
            <Seg label="Tas tangan kecil" value={!!av.handbag} options={[[true, 'Pakai'], [false, 'Tidak']]} onPick={(v) => put({ handbag: v })} />
            <Seg label="Kartu identitas jamaah" value={av.idCard} options={[[true, 'Pakai'], [false, 'Tidak']]} onPick={(v) => put({ idCard: v })} />
            <p className="note">Saat ihram, pria memakai dua lembar kain tanpa penutup kepala dan kartu identitas dilepas; wanita tetap berhijab dengan busana pilihannya. Kopiah dilepas sendiri saat ihram. Hukum memakai sabuk saat berihram: tanyakan kepada pembimbing (belum ditinjau). Koper muncul sendiri saat misi kedatangan di bandara.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
