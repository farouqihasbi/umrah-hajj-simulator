'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { NPC_BY_ID } from '../../data/npc'
import { playerPos } from '../../input/input'
import { nearestNpc, standing } from '../../logic/npcWorld'
import { useGame } from '../../state/store'
import { Figures, type FiguresHandle } from './Figures'
import { npcLook } from './npcLook'
import { Chair } from './Wheelchair'

/** catatan untuk uji main otomatis: jumlah NPC rombongan beridentitas yang sedang digambar, dan letak Tour Leader saat memimpin rombongan berjalan */
export const partyStats = { shown: 0, lead: null as [number, number] | null }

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
  const fig = useRef<FiguresHandle>(null), still = useRef(0)
  const st = useRef({ last: null as FiguresHandle | null, warm: 0 })
  useEffect(() => { st.current.warm = 4; partyStats.shown = list.length; return () => { partyStats.shown = 0 } }, [list])
  useEffect(() => () => { useGame.setState({ nearNpc: null }) }, [])
  useFrame(() => {
    const f = fig.current, s = st.current
    // model kerumunan dimuat belakangan: begitu siap (atau susunan berubah) semua orang ditempatkan ulang
    if (f && s.last !== f) { s.last = f; s.warm = 4 }
    if (f && s.warm > 0) {
      s.warm--
      solo.forEach((n, i) => f.set(i, n.x, 0, n.z, n.ry, 0))
      f.commit()
    }
    const near = playerPos.y < 2 ? nearestNpc(list, playerPos.x, playerPos.z) : null
    if (useGame.getState().nearNpc !== near) useGame.setState({ nearNpc: near })
  })
  if (!list.length) return null
  return (
    <>
      {solo.length > 0 && <Figures key={solo.map((n) => n.id).join()} ref={fig} count={solo.length} ctx="city" looks={looks} />}
      {rider && (
        <group position={[rider.x, 0, rider.z]} rotation={[0, rider.ry, 0]}>
          <Chair walk={still} rider={npcLook(NPC_BY_ID[rider.id], party.npcs[rider.id].clothing)} pusher={pusher ? npcLook(NPC_BY_ID[pusher.id], party.npcs[pusher.id].clothing) : undefined} alone={!pusher} />
        </group>
      )}
    </>
  )
}
