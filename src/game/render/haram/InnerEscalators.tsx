'use client'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { FAHD, FAHD_ESC } from '../../config/fahd'
import { ALL_ESC, INNER_WELL, innerAt, innerFoot, innerRails, type InnerEsc } from '../../config/haramEscalators'
import { EscSign } from './EscalatorBlocks'
import { RailWall } from './Inclines'

/** tinggi dinding sisi di atas anak tangga */
const TH = Math.PI / 6, T = 0.4, SISI = 1

function Group({ g }: { g: InnerEsc }) {
  const o = innerAt(g, innerFoot(g), g.b), w = 2 * INNER_WELL.half - 0.2, h = FAHD_ESC.rise, run = FAHD_ESC.run, len = Math.hypot(run, h)
  return (
    <>
      {/* kerangka lokal: +z = arah naik, jadi lajur naik selalu di x negatif (kanan arah naik) */}
      <group position={[o[0], g.y0, o[1]]} rotation={[0, (g.side * g.dir * Math.PI) / 2 - FAHD.ang, 0]}>
        {/* bidang miring: permukaan atasnya tepat dari kaki ke puncak, selebar bukaan supaya tidak ada celah untuk terperosok */}
        <CuboidCollider args={[w / 2, T / 2, len / 2]} position={[0, h / 2 - (T / 2) * Math.cos(TH), run / 2 + (T / 2) * Math.sin(TH)]} rotation={[-TH, 0, 0]} />
        {/* dinding sisi kedua lajur dan sekat di antaranya, setinggi pegangan: tanpa ini orang bisa jatuh dari samping */}
        {[-1, 0, 1].map((k) => <CuboidCollider key={k} args={[0.05, SISI / 2, len / 2]} position={[k * (FAHD_ESC.half + FAHD_ESC.lane / 2 + 0.05), h / 2 + (SISI / 2) * Math.cos(TH), run / 2 - (SISI / 2) * Math.sin(TH)]} rotation={[-TH, 0, 0]} />)}
        {/* penunjuk arah tiga bahasa: naik di kaki, turun di puncak */}
        <EscSign t={{ ar: 'صعود', en: 'UP', id: 'NAIK', arrow: 'lurus' }} position={[-FAHD_ESC.half, 3.3, 0.6]} ry={Math.PI} width={1.7} />
        <EscSign t={{ ar: 'نزول', en: 'DOWN', id: 'TURUN', arrow: 'lurus' }} position={[FAHD_ESC.half, h + 3, run - 0.6]} ry={0} width={1.7} />
      </group>
      {/* pagar di sekeliling bukaan pelat di puncaknya (sisi puncak terbuka) */}
      {g.dir > 0 && innerRails(g).map((r, k) => <RailWall key={k} r={r} y={g.y1} />)}
    </>
  )
}

/**
 * Eskalator dalam Perluasan Raja Fahd di kedua sisi Gerbang Raja Fahd (config/haramEscalators.ts `ALL_ESC`): dari lantai dasar ke mezanin, ke lantai atas, ke mezanin atas, sampai atap. Di sini
 * bidang tabrakan, pagar bukaan, dan papan arahnya; badan dan anak tangganya digambar Vertikal.tsx.
 */
export function HaramInnerEscalators() {
  return <RigidBody type="fixed" colliders={false}>{ALL_ESC.map((g) => <Group key={g.id} g={g} />)}</RigidBody>
}
