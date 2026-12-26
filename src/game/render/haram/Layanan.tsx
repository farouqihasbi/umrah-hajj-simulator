'use client'
import { Suspense, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { levelAt } from '../../config/fahd'
import type { Pt } from '../../config/haram'
import { BILIK, PANEL, TITIK_KERETA, diBilik, type Bilik } from '../../config/layananHaram'
import { LAYANAN_SOLIDS, PAPAN_KERETA, karpetBilik, keretaListrik, kursiBilik, papanKereta, pintuBilik, rakBilik, sekatBilik, wuduBilik, zamzamBilik } from '../../data/haramLayanan'
import type { Placed } from '../../data/haramInterior'
import { playerPos } from '../../input/input'
import { useGame } from '../../state/store'
import { Inst, Plaque, type InstItem } from '../madinah/parts'
import { InstLod } from './InstLod'
import { Woven } from './PrayerZones'

const PUTIH = '#fbf9f3', HIJAU = '#0A3A33'

/** isinya baru dipasang (dan berkasnya baru diunduh) saat pemain di lantai yang sama dan lebih dekat dari `r` meter */
function Dekat({ at, lantai, r, children }: { at: Pt; lantai: number; r: number; children: ReactNode }) {
  const [on, setOn] = useState(false), t = useRef(0)
  useFrame((_, dt) => {
    t.current -= dt; if (t.current > 0) return
    t.current = 0.3
    const v = levelAt(playerPos.y) === lantai && Math.hypot(playerPos.x - at[0], playerPos.z - at[1]) < r
    if (v !== on) setOn(v)
  })
  return on ? <Suspense fallback={null}>{children}</Suspense> : null
}

/** papan nama di atas dua tiang, terbaca dari depan (+z lokal) */
function Papan({ at, w, teks }: { at: Placed; w: number; teks: string[] }) {
  const { p: [x, y, z], ry = 0 } = at, c = Math.cos(ry), s = Math.sin(ry), h = (w * 224) / 512
  const items = useMemo((): InstItem[] => [...[-1, 1].map((e): InstItem => ({ p: [x + c * e * (w / 2 + 0.05), y + (2.4 + h) / 2, z - s * e * (w / 2 + 0.05)], s: [0.1, 2.4 + h, 0.1], ry, c: PUTIH })), { p: [x, y + 2.4 + h / 2, z], s: [w, h, 0.08], ry, c: HIJAU }], [x, y, z, w, h, c, s, ry])
  return (
    <>
      <Inst items={items} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial roughness={0.55} userData={{ noBrick: true }} /></Inst>
      <Plaque lines={teks} position={[x + s * 0.05, y + 2.4 + h / 2, z + c * 0.05]} ry={ry} width={w - 0.1} />
    </>
  )
}

function IsiBilik({ k }: { k: Bilik }) {
  const g = useMemo(() => (k.lantai === 2 ? { sekat: sekatBilik(k), wudu: wuduBilik(k) } : { sekat: sekatBilik(k), ruang: { karpet: karpetBilik(k), rak: rakBilik(k), kursi: kursiBilik(k), zamzam: [zamzamBilik(k)] } }), [k])
  return (
    <>
      <InstLod name="ih_sekat" items={g.sekat} />
      <Papan at={pintuBilik(k)} w={PANEL - 0.2} teks={k.papan} />
      {g.wudu && <><InstLod name="at_wudu" items={[g.wudu.deret]} shadow /><InstLod name="at_kanopi" items={[g.wudu.naungan]} shadow /></>}
      {g.ruang && <><Woven long={[]} short={g.ruang.karpet} /><InstLod name="pl_rak" items={g.ruang.rak} /><InstLod name="at_kursi" items={g.ruang.kursi} /><InstLod name="pl_kereta" items={g.ruang.zamzam} /></>}
    </>
  )
}

/**
 * Ruang salat wanita di Pintu 88 dan 65, tempat wudu di atap, dan lima titik kereta listrik (config/layananHaram.ts, data/haramLayanan.ts).
 * Bukaan tiap ruang tertutup bagi yang bukan peruntukannya; keterangannya dibaca di depan bukaan (data/haramFacilities.ts).
 */
export function HaramLayanan() {
  const gender = useGame((s) => s.gender)
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {LAYANAN_SOLIDS.map((b, i) => <CuboidCollider key={i} args={[b.hw, b.h / 2, b.hd]} position={[b.x, b.y + b.h / 2, b.z]} rotation={[0, b.ry, 0]} />)}
      </RigidBody>
      {BILIK.filter((k) => k.untuk !== gender).map((k) => { const { p, ry = 0 } = pintuBilik(k); return <RigidBody key={k.id} type="fixed" colliders={false}><CuboidCollider args={[PANEL / 2, 1.2, 0.1]} position={[p[0], p[1] + 1.2, p[2]]} rotation={[0, ry, 0]} /></RigidBody> })}
      {BILIK.map((k) => <Dekat key={k.id} at={diBilik(k, 0, (k.nb * PANEL) / 2)} lantai={k.lantai} r={k.lantai === 2 ? 130 : 70}><IsiBilik k={k} /></Dekat>)}
      {TITIK_KERETA.map((t) => <Dekat key={t.id} at={t.pos} lantai={0} r={80}><InstLod name="at_listrik" items={keretaListrik(t)} shadow /><Papan at={papanKereta(t)} w={PAPAN_KERETA - 0.1} teks={['KERETA LISTRIK', 'عربات كهربائية']} /></Dekat>)}
    </>
  )
}
