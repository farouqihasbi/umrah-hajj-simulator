'use client'
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { pelataranUtara } from '../../config/kompleksUtara'
import { LANTAI_SAMBUNG, TOILET_H, TOILET_UTARA, batasTepi, depanToilet, diLuarDunia, diPelataranUtara, padatPelataran } from '../../config/pelataranUtara'
import { crowdFor } from '../../config/timeOfDay'
import { crowdPose, lodEvery, sidestep, type CrowdPose } from '../../data/haramCrowd'
import { UT_SEEN, buildPelataran, utCount } from '../../data/pelataranJamaah'
import { playerPos } from '../../input/input'
import { QUALITY, useGame } from '../../state/store'
import { Plaque } from '../madinah/parts'
import { Figures, type FiguresHandle } from '../people/Figures'
import { FLOOR } from '../stoneStyle'
import { capGeo, runBox } from './geo'
import { utaraTampak } from './KompleksUtara'
import { ShowIf } from './MasaaUpper'
import { bendaPelataran, ryToilet } from './pelataranUtaraGeo'

/** jamaah pelataran utara; letak dan sikapnya fungsi murni dari waktu, seperti kerumunan utama */
function Jamaah() {
  const count = useGame((s) => utCount(crowdFor(QUALITY[s.quality].crowd, s.tod, s.sepi)))
  const fig = useRef<FiguresHandle>(null), npcs = useMemo(() => (count > 0 ? buildPelataran(count) : []), [count]), looks = useMemo(() => npcs.map((n) => n.look), [npcs])
  const st = useRef({ frame: 0, last: null as FiguresHandle | null, warm: 0, pose: { x: 0, z: 0, ry: 0, moving: false, y: 0 } as CrowdPose })
  useFrame((state) => {
    const f = fig.current, s = st.current
    if (!f) return
    if (s.last !== f) { s.last = f; s.warm = 4 }
    const all = s.warm > 0
    if (all) s.warm--
    s.frame++
    const t = state.clock.elapsedTime, cam = state.camera.position, P = s.pose
    for (let i = 0; i < npcs.length; i++) {
      crowdPose(npcs[i], t, P)
      const jauh = Math.hypot(P.x - cam.x, P.z - cam.z), every = all ? 1 : lodEvery(jauh)
      if ((s.frame + i) % every) continue
      if (jauh > UT_SEEN) { f.set(i, P.x, -60, P.z, P.ry, 0); continue }
      if (P.moving) sidestep(P, playerPos.x, playerPos.z, false)
      f.set(i, P.x, P.moving ? Math.abs(Math.sin(t * 5 + npcs[i].bob)) * 0.03 : 0, P.z, P.ry, P.moving && every === 1 ? t * 5 + npcs[i].bob : 0)
    }
    f.commit()
  })
  return count > 0 ? <Figures ref={fig} count={count} ctx="haram" batas looks={looks} /> : null
}
/** hanya terpasang selama pemain di pelataran ini */
function JamaahDekat() {
  const [dekat, setDekat] = useState(false)
  useFrame(() => { const v = playerPos.y < 8 && diPelataranUtara(playerPos.x, playerPos.z); if (v !== dekat) setDekat(v) })
  return dekat ? <Jamaah /> : null
}

/** isi pelataran utara: lantai di luar kotak dunia, bangunan toilet, tiang lampu, jamaah, dan batas jalannya */
export function PelataranUtara() {
  const g = useMemo(() => ({ benda: bendaPelataran(), padat: padatPelataran(), tepi: batasTepi().map(runBox), lantai: diLuarDunia(pelataranUtara()).map((p) => capGeo(p, [], 0)) }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.padat.map((p, i) => <CuboidCollider key={i} args={[p.hw, p.h / 2, p.hd]} position={[p.x, p.h / 2, p.z]} rotation={[0, p.ry, 0]} />)}
        {g.tepi.map((b, i) => <CuboidCollider key={`t${i}`} args={[b.half, 10, 0.5]} position={[b.x, 10, b.z]} rotation={[0, b.ry, 0]} />)}
        {LANTAI_SAMBUNG.map(([x0, x1, z0, z1], i) => <CuboidCollider key={`l${i}`} args={[(x1 - x0) / 2, 1, (z1 - z0) / 2]} position={[(x0 + x1) / 2, -1, (z0 + z1) / 2]} />)}
      </RigidBody>
      <ShowIf when={utaraTampak}>
        {g.lantai.map((q, i) => <mesh key={i} geometry={q} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'pelataran', sorot: 0.26 }} /></mesh>)}
        <mesh geometry={g.benda} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.6} userData={{ noBrick: true, sorot: 0.4 }} /></mesh>
        {TOILET_UTARA.map((q, i) => { const [x, z] = depanToilet(q, 0.1); return <Plaque key={i} lines={q.wanita ? ['TOILET WANITA', 'دورات مياه النساء'] : ['TOILET PRIA', 'دورات مياه الرجال']} position={[x, TOILET_H + 0.45, z]} ry={ryToilet(q)} width={3.6} /> })}
      </ShowIf>
      <JamaahDekat />
    </>
  )
}
