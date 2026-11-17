'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { HOTELS } from '../../data/hotels'
import { stepsFor } from '../../data/madinahMission'
import { ROOMING, checkInRoom, enterLobby, nextRoom, roomingStage } from '../../logic/rooming'
import type { Pt } from '../../logic/mission'
import { useGame } from '../../state/store'
import { FAST } from './pace'
import { partyMove } from './PartyNpcs'

/** pintu lift di lobi tiap hotel: tujuan jamaah yang sudah menerima kartu kamar (penempatan simulasi) */
const LIFT: Record<string, Pt> = { zamzam: [11.5, -5.2], madinah: [-5, 243.5] }
/** jeda antar-kamar dan lama berjalan ke lift (detik) */
const GAP = 3, WALK = 3.2
/** alat uji `?kamar=2.5`: dua kamar pertama langsung check-in dan kamar berikutnya sudah setengah jalan ke lift */
const PRE = typeof window !== 'undefined' ? Number(new URLSearchParams(window.location.search).get('kamar')) || 0 : 0

/**
 * Check-in rombongan di hotel (V12 fase H; logika di `logic/rooming.ts`). Dipasang selama misi kedatangan hotel, di zona mana pun:
 * rombongan masuk lobi saat pemain sampai di resepsionis; setelah pemain check-in, tiap `GAP` detik penghuni satu kamar berjalan
 * ke lift lalu dicatat check-in dan berada di kamarnya. Bila pemain tidak di lobi, check-in tetap berjalan tanpa digambar.
 */
export function RoomingDriver() {
  const st = useRef({ wait: 0, ids: [] as string[], t: 0, pre: PRE })
  useFrame((_, dt) => {
    const g = useGame.getState(), cfg = ROOMING[g.mode], steps = stepsFor(g.mode)
    if (!cfg || !steps || g.screen !== 'playing' || g.travel) return
    const stage = roomingStage(steps.map((s) => s.id), g.mission.done ? null : g.mission.index, cfg.check)
    if (stage === 'luar') return
    const s = st.current, step = Math.min(dt, 0.1), inLobby = g.zone === HOTELS[cfg.hotel].lobby
    let party = enterLobby(g.party, cfg.hotel, cfg.at)
    if (stage === 'kamar') {
      for (; s.pre >= 1; s.pre--) party = checkInRoom(party, nextRoom(party, cfg.hotel))
      if (!s.ids.length) {
        s.wait += step
        if (s.wait >= (FAST ? 0.02 : GAP) || s.pre > 0) { s.ids = nextRoom(party, cfg.hotel); s.t = s.pre > 0 ? s.pre * WALK : 0; s.pre = 0; s.wait = 0 }
      } else if ((s.t += step) >= (FAST || !inLobby ? 0.02 : WALK)) { party = checkInRoom(party, s.ids); s.ids = []; s.t = 0 }
    }
    partyMove.ids = inLobby ? s.ids : []; partyMove.to = LIFT[cfg.hotel]; partyMove.u = Math.min(1, s.t / WALK)
    if (party !== g.party) useGame.setState({ party })
  })
  return null
}
