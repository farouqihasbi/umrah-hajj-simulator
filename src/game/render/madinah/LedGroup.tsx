'use client'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { playerPos } from '../../input/input'
import { GROUP, countNear, pushTrail, stepToward, trailPoint } from '../../logic/follow'
import { groundY } from '../../config/haram'
import type { Pt } from '../../logic/mission'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { NPC_BY_ID } from '../../data/npc'
import { makeLook, type Ctx } from '../people/look'
import { npcLook } from '../people/npcLook'

/**
 * Rombongan NPC yang dipimpin pemain (peran Tour Leader): tiap anggota mengikuti jejak langkah pemain dengan jarak
 * berurutan dan kecepatan jalan biasa, jadi tertinggal bila pemain berlari. Tanpa tabrakan.
 * Hitungan anggota yang dekat disalin ke store untuk HUD dan syarat langkah misi.
 */
/** `late` = satu anggota yang belum bergabung sampai langkah misi ke-`after` selesai; `ctx` menentukan busana (di Masjidil Haram pria berihram) */
/** `ids` = id NPC beridentitas (`data/npc.ts`) untuk tiap nama, supaya anggota tampil sama dengan di tempat lain */
export function LedGroup({ names, ids, late, ctx = 'city' }: { names: string[]; ids?: string[]; late?: { index: number; at: Pt; after: number }; ctx?: Ctx }) {
  const N = names.length, LATE = late?.index ?? -1
  const refs = useRef<(THREE.Group | null)[]>([])
  const speeds = useMemo(() => Array.from({ length: N }, () => ({ current: 0 })), [N])
  const looks = useMemo(() => names.map((name, i) => (ids?.[i] && NPC_BY_ID[ids[i]] ? npcLook(NPC_BY_ID[ids[i]], ctx === 'haram' ? 'ihram' : 'perjalanan') : makeLook(700 + i * 23, ctx, { female: name.startsWith('Bu') }))), [names, ids, ctx])
  const st = useRef<{ trail: Pt[]; pos: Pt[] } | null>(null)
  useFrame((_, rawDt) => {
    const g = useGame.getState(), dt = Math.min(rawDt, 0.1), leader: Pt = [playerPos.x, playerPos.z]
    const joined = !late || g.mission.done || g.mission.index > late.after
    if (!st.current) {
      // awal: lima jamaah berkumpul di belakang pemain; yang tertinggal menunggu di dekat resepsionis (kecuali rombongan sudah lengkap)
      st.current = { trail: [leader], pos: names.map((_, i): Pt => (i === LATE && !joined && late ? late.at : [leader[0] - 1.2 + (i % 3) * 1.2, leader[1] + 1.6 + Math.floor(i / 3) * 1.3])) }
    }
    const s = st.current
    if (g.screen === 'playing' && !g.talk) {
      s.trail = pushTrail(s.trail, leader)
      let k = 0
      for (let i = 0; i < N; i++) {
        if (i === LATE && !joined) { speeds[i].current = 0; continue }
        const side = (k % 2 ? 1 : -1) * 0.7, back = trailPoint(s.trail, GROUP.gap * (Math.floor(k / 2) + 1) + 0.6), ahead = trailPoint(s.trail, GROUP.gap * Math.floor(k / 2))
        const dx = ahead[0] - back[0], dz = ahead[1] - back[1], dl = Math.hypot(dx, dz) || 1
        const r = stepToward(s.pos[i], [back[0] - (dz / dl) * side, back[1] + (dx / dl) * side], GROUP.speed * dt)
        const el = refs.current[i]
        if (el && r.moving) el.rotation.y = Math.atan2(r.pos[0] - s.pos[i][0], r.pos[1] - s.pos[i][1])
        s.pos[i] = r.pos; speeds[i].current = r.moving ? 3 : 0
        k++
      }
    }
    for (let i = 0; i < N; i++) refs.current[i]?.position.set(s.pos[i][0], ctx === 'haram' ? groundY(...s.pos[i]) : 0, s.pos[i][1])
    const members = s.pos.filter((_, i) => joined || i !== LATE), near = countNear(members, leader)
    if (g.group.near !== near || g.group.total !== members.length) useGame.setState({ group: { near, total: members.length } })
  })
  return (
    <>
      {looks.map((L, i) => <group key={i} ref={(el) => { refs.current[i] = el }} position={[playerPos.x, playerPos.y, playerPos.z + 2]}><Character speed={speeds[i]} look={L} pose="Wait" /></group>)}
    </>
  )
}
