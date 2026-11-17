'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { NPC_BY_ID } from '../../data/npc'
import { playerPos } from '../../input/input'
import { nearestNpc, standing } from '../../logic/npcWorld'
import { useGame } from '../../state/store'
import { Figures, type FiguresHandle } from './Figures'
import { npcLook } from './npcLook'
import { Chair } from './Wheelchair'

/** catatan untuk uji main otomatis: jumlah NPC rombongan beridentitas yang sedang digambar, dan letak Tour Leader saat memimpin rombongan berjalan */
export const partyStats = { shown: 0, lead: null as [number, number] | null }
/** NPC yang sedang berjalan meninggalkan titik kumpul (mis. ke lift setelah check-in): siapa, ke mana, dan seberapa jauh (0–1). Diisi `RoomingDriver` */
export const partyMove = { ids: [] as string[], to: [0, 0] as [number, number], u: 0 }

/**
 * Rombongan NPC beridentitas yang berdiri di titik kumpul zona ini (V12 fase E; letak dari `logic/npcWorld.ts`).
 * Jamaah dan petugas digambar dengan model kerumunan ringan (instancing), tiap orang dengan tampilan dari identitasnya;
 * jamaah berkursi roda dan pendampingnya digambar sebagai pasangan kursi roda. Tanpa tabrakan.
 * NPC yang paling dekat dengan pemain dicatat di store (`nearNpc`) supaya HUD menampilkan sapaan dan kegiatannya.
 * `skip` = NPC yang sudah digambar oleh misi yang sedang berjalan (mis. Tour Leader di bab miqat).
 */
export function PartyNpcs({ zone, skip }: { zone: string; skip?: string[] }) {
  const party = useGame((s) => s.party)
  const list = useMemo(() => standing(party, zone).filter((n) => !skip?.includes(n.id)), [party, zone, skip])
  const solo = useMemo(() => list.filter((n) => !n.chair && !n.pushes), [list])
  const looks = useMemo(() => solo.map((n) => npcLook(NPC_BY_ID[n.id], party.npcs[n.id].clothing)), [solo, party])
  const rider = list.find((n) => n.chair), pusher = list.find((n) => n.pushes)
  const fig = useRef<FiguresHandle>(null), still = useRef(0), chair = useRef<THREE.Group>(null)
  const st = useRef({ last: null as FiguresHandle | null, warm: 0 })
  useEffect(() => { st.current.warm = 4; partyStats.shown = list.length; return () => { partyStats.shown = 0 } }, [list])
  useEffect(() => () => { useGame.setState({ nearNpc: null }) }, [])
  useFrame((state) => {
    const f = fig.current, s = st.current
    // model kerumunan dimuat belakangan: begitu siap (atau susunan berubah) semua orang ditempatkan ulang
    if (f && s.last !== f) { s.last = f; s.warm = 4 }
    const mv = partyMove, going = mv.ids.length > 0 && list.some((n) => mv.ids.includes(n.id))
    if (going) s.warm = 4
    if (f && s.warm > 0) {
      if (!going) s.warm--
      const ph = state.clock.elapsedTime * 5
      solo.forEach((n, i) => {
        if (going && mv.ids.includes(n.id)) f.set(i, n.x + (mv.to[0] - n.x) * mv.u, Math.abs(Math.sin(ph + i)) * 0.03, n.z + (mv.to[1] - n.z) * mv.u, Math.atan2(mv.to[0] - n.x, mv.to[1] - n.z), ph + i)
        else f.set(i, n.x, 0, n.z, n.ry, 0)
      })
      f.commit()
    }
    if (chair.current && rider) {
      const go = going && mv.ids.includes(rider.id), u = go ? mv.u : 0
      chair.current.position.set(rider.x + (mv.to[0] - rider.x) * u, 0, rider.z + (mv.to[1] - rider.z) * u)
      chair.current.rotation.y = go ? Math.atan2(mv.to[0] - rider.x, mv.to[1] - rider.z) : rider.ry
      still.current = go ? 3 : 0
    }
    const near = playerPos.y < 2 ? nearestNpc(list, playerPos.x, playerPos.z) : null
    if (useGame.getState().nearNpc !== near) useGame.setState({ nearNpc: near })
  })
  if (!list.length) return null
  return (
    <>
      {solo.length > 0 && <Figures key={solo.map((n) => n.id).join()} ref={fig} count={solo.length} ctx="city" looks={looks} />}
      {rider && (
        <group ref={chair} position={[rider.x, 0, rider.z]} rotation={[0, rider.ry, 0]}>
          <Chair walk={still} rider={npcLook(NPC_BY_ID[rider.id], party.npcs[rider.id].clothing)} pusher={pusher ? npcLook(NPC_BY_ID[pusher.id], party.npcs[pusher.id].clothing) : undefined} alone={!pusher} />
        </group>
      )}
    </>
  )
}
