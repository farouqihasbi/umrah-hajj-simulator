'use client'
import { useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { HAIR_STYLES, HIJAB_CHOICES, HIJAB_STYLES, MEN_WEAR, WOMEN_WEAR, clothingState, playerLook, type Avatar } from '../render/people/look'
import { MAX_PRESETS, outfitRule, presetToApply, ritualOf, savePreset, visualState, type OutfitPreset } from '../logic/outfit'
import { useGame } from '../state/store'
import { Turntable } from './CreateCharacter'

type Cat = 'busana' | 'kepala' | 'aksesori' | 'set'

/**
 * Lemari pakaian di kamar hotel. Hanya mengubah BUSANA; status ihram tidak pernah diubah dari sini
 * (dimulai lewat tahap niat di miqat dan berakhir lewat tahallul).
 */
export function Wardrobe() {
  const gender = useGame((s) => s.gender), wear = useGame((s) => s.wear), bodyH = useGame((s) => s.bodyH), av = useGame((s) => s.avatar)
  const prep = useGame((s) => s.prepIhram), presets = useGame((s) => s.presets), set = useGame((s) => s.set)
  const ritual = useGame((s) => ritualOf(s.mode, s.phase, s.ihram)), base = useGame((s) => clothingState(s.mode, s.phase))
  const [cat, setCat] = useState<Cat>('busana'), [name, setName] = useState('')
  const rot = useRef(0.4), drag = useRef(false), lastX = useRef(0)
  const female = gender === 'wanita', rule = outfitRule(female, ritual)
  const shown = visualState(female, ritual, prep, base)
  const look = useMemo(() => playerLook(female, shown, wear, bodyH, av), [female, shown, wear, bodyH, av])
  const put = (p: Partial<Avatar>) => set({ avatar: { ...av, ...p } })
  const current = (n: string): OutfitPreset => ({ name: n, wear, menWear: av.menWear, hijab: av.hijab, hijabStyle: av.hijabStyle ?? 'sedang', hairStyle: av.hairStyle ?? 'ikal', sling: av.sling, idCard: av.idCard, prepIhram: prep })
  const apply = (p0: OutfitPreset) => {
    const p = presetToApply(p0, female, ritual)
    set({ wear: p.wear, prepIhram: p.prepIhram, avatar: { ...av, menWear: p.menWear, hijab: p.hijab, hijabStyle: p.hijabStyle, hairStyle: p.hairStyle, sling: p.sling, idCard: p.idCard } })
  }
  const cats: [Cat, string][] = [['busana', female ? 'Abaya & gamis' : 'Ihram & pakaian'], ['kepala', female ? 'Hijab' : 'Rambut'], ['aksesori', 'Tas & aksesori'], ['set', 'Set tersimpan']]
  const opt = (on: boolean) => (on ? 'on' : '')
  return (
    <div className="overlay">
      <div className="panel char-panel" data-ritual={ritual} data-shown={shown}>
        <div className="book-head">
          <h2>Lemari pakaian</h2>
          <button className="btn primary" onClick={() => set({ wardOpen: false })}>Simpan &amp; tutup</button>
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
            <p className="ritual-state">Status ihram: <b>{ritual === 'IHRAM' ? 'sedang berihram' : 'tidak berihram'}</b></p>
            <p className="note">{rule.note}</p>
          </div>
          <div className="char-opts">
            <div className="seg wrap" role="tablist" aria-label="Kategori">
              {cats.map(([k, n]) => <button key={k} role="tab" aria-selected={cat === k} className={opt(cat === k)} onClick={() => setCat(k)}>{n}</button>)}
            </div>

            {cat === 'busana' && !female && (
              <>
                <div className="quality">
                  <span className="label">Kain ihram (dua lembar)</span>
                  {rule.lockIhram
                    ? <div className="seg"><button className="on" disabled>Dipakai sampai tahallul</button></div>
                    : <div className="seg"><button className={opt(prep)} aria-pressed={prep} onClick={() => set({ prepIhram: true })}>Kenakan (persiapan)</button><button className={opt(!prep)} aria-pressed={!prep} onClick={() => set({ prepIhram: false })}>Simpan di lemari</button></div>}
                </div>
                <div className="quality">
                  <span className="label">Pakaian perjalanan{rule.lockIhram || prep ? ' (dipakai setelah kain ihram dilepas)' : ''}</span>
                  <div className="seg wrap">{Object.entries(MEN_WEAR).map(([k, w]) => <button key={k} className={opt(av.menWear === k)} aria-pressed={av.menWear === k} onClick={() => put({ menWear: k })}>{w.name}</button>)}</div>
                </div>
                <p className="note">Alas kaki: sandal dipakai bersama kain ihram dan gamis.</p>
              </>
            )}
            {cat === 'busana' && female && (
              <div className="quality">
                <span className="label">Abaya &amp; gamis</span>
                <div className="seg wrap">{Object.entries(WOMEN_WEAR).map(([k, w]) => <button key={k} className={opt(wear === k)} aria-pressed={wear === k} onClick={() => set({ wear: k })}>{w.name}</button>)}</div>
              </div>
            )}

            {cat === 'kepala' && female && (
              <>
                <div className="quality"><span className="label">Model hijab</span>
                  <div className="seg wrap">{HIJAB_STYLES.map(([k, n]) => <button key={k} className={opt((av.hijabStyle ?? 'sedang') === k)} onClick={() => put({ hijabStyle: k })}>{n}</button>)}</div></div>
                <div className="quality"><span className="label">Warna hijab</span>
                  <div className="swatches" role="radiogroup" aria-label="Warna hijab">
                    {HIJAB_CHOICES.map(([v, n]) => <button key={v || 'auto'} role="radio" aria-checked={av.hijab === v} aria-label={n} title={n} className={av.hijab === v ? 'sw on' : 'sw'} onClick={() => put({ hijab: v })}>{v ? <i style={{ background: v }} /> : <i className="auto">A</i>}</button>)}
                  </div></div>
                <p className="note">Hijab selalu dipakai; rambut tidak pernah terlihat.</p>
              </>
            )}
            {cat === 'kepala' && !female && (
              <>
                <div className="quality"><span className="label">Model rambut</span>
                  <div className="seg wrap">{HAIR_STYLES.map(([k, n]) => <button key={k} className={opt((av.hairStyle ?? 'ikal') === k)} onClick={() => put({ hairStyle: k })}>{n}</button>)}</div></div>
                <div className="quality"><span className="label">Kopiah rajut</span>
                  <div className="seg"><button className={opt(av.kopiah ?? true)} aria-pressed={av.kopiah ?? true} onClick={() => put({ kopiah: true })}>Pakai</button><button className={opt(!(av.kopiah ?? true))} aria-pressed={!(av.kopiah ?? true)} onClick={() => put({ kopiah: false })}>Tidak</button></div></div>
                <p className="note">Kopiah dipakai bersama gamis, koko, atau kemeja. Saat memakai kain ihram, pria tidak berpenutup kepala, jadi kopiah dilepas sendiri.</p>
              </>
            )}

            {cat === 'aksesori' && (
              <>
                <div className="quality"><span className="label">Tas selempang</span>
                  <div className="seg"><button className={opt(av.sling)} onClick={() => put({ sling: true })}>Pakai</button><button className={opt(!av.sling)} onClick={() => put({ sling: false })}>Tidak</button></div></div>
                <div className="quality"><span className="label">Ransel</span>
                  <div className="seg"><button className={opt(!!av.backpack)} onClick={() => put({ backpack: true })}>Pakai</button><button className={opt(!av.backpack)} onClick={() => put({ backpack: false })}>Tidak</button></div></div>
                <div className="quality"><span className="label">Tas tangan kecil</span>
                  <div className="seg"><button className={opt(!!av.handbag)} onClick={() => put({ handbag: true })}>Pakai</button><button className={opt(!av.handbag)} onClick={() => put({ handbag: false })}>Tidak</button></div></div>
                <div className="quality"><span className="label">Kartu identitas jamaah</span>
                  <div className="seg"><button className={opt(av.idCard)} onClick={() => put({ idCard: true })}>Pakai</button><button className={opt(!av.idCard)} onClick={() => put({ idCard: false })}>Tidak</button></div></div>
                {!female && <>
                  <div className="quality"><span className="label">Sabuk ihram</span>
                    <div className="seg"><button className={opt(av.belt ?? true)} aria-pressed={av.belt ?? true} onClick={() => put({ belt: true })}>Pakai</button><button className={opt(!(av.belt ?? true))} aria-pressed={!(av.belt ?? true)} onClick={() => put({ belt: false })}>Tidak</button></div></div>
                  <p className="note">Hukum memakai sabuk saat berihram: tanyakan kepada pembimbing Anda. Keterangan ini belum ditinjau.</p>
                </>}
                <p className="note">Kartu identitas tidak ditampilkan saat memakai kain ihram. Koper dibuka dari koper di kamar ini. Tas belanja dan dokumen perjalanan muncul di tangan saat dibawa.</p>
              </>
            )}

            {cat === 'set' && (
              <>
                <label className="cert-name">
                  <span className="label">Simpan busana sekarang sebagai set (maks. {MAX_PRESETS})</span>
                  <input type="text" value={name} maxLength={24} placeholder="Nama set, mis. Ziarah" onChange={(e) => setName(e.target.value)} />
                </label>
                <button className="btn" onClick={() => { set({ presets: savePreset(presets, current(name)) }); setName('') }}>Simpan set</button>
                {presets.length === 0 && <p className="note">Belum ada set tersimpan.</p>}
                <ul className="preset-list">
                  {presets.map((p) => (
                    <li key={p.name}>
                      <span>{p.name}</span>
                      <button className="chip" onClick={() => apply(p)}>Pakai</button>
                      <button className="chip" aria-label={`Hapus set ${p.name}`} onClick={() => set({ presets: presets.filter((x) => x.name !== p.name) })}>Hapus</button>
                    </li>
                  ))}
                </ul>
                <p className="note">Set hanya menyimpan busana. Memakai set tidak mengubah status ihram.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
