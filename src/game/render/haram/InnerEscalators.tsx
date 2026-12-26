'use client'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { FAHD, FAHD_ESC } from '../../config/haram'
import { INNER_ESC, INNER_FOOT, INNER_WELL, ROOF_ESC, innerAt, innerRails, innerRun, type InnerEsc } from '../../config/haramEscalators'
import { EscSign } from './EscalatorBlocks'
import { RailWall } from './Inclines'

const TH = Math.PI / 6, T = 0.4

function Group({ g }: { g: InnerEsc }) {
  const o = innerAt(g, INNER_FOOT, FAHD_ESC.b[g.side]), w = 2 * INNER_WELL.half - 0.2, h = g.y1 - g.y0, run = innerRun(g), len = Math.hypot(run, h)
  return (
    <>
      {/* kerangka lokal: +z = arah naik (menjauhi gerbang), jadi lajur naik selalu di x negatif (kanan arah naik) */}
      <group position={[o[0], g.y0, o[1]]} rotation={[0, (g.side * Math.PI) / 2 - FAHD.ang, 0]}>
        {/* bidang miring: permukaan atasnya tepat dari kaki ke puncak, selebar bukaan supaya tidak ada celah untuk terperosok */}
        <CuboidCollider args={[w / 2, T / 2, len / 2]} position={[0, h / 2 - (T / 2) * Math.cos(TH), run / 2 + (T / 2) * Math.sin(TH)]} rotation={[-TH, 0, 0]} />
        {/* penunjuk arah tiga bahasa: naik di kaki, turun di puncak */}
        <EscSign t={{ ar: 'صعود', en: 'UP', id: 'NAIK', arrow: 'lurus' }} position={[-FAHD_ESC.half, 4.4, 2.2]} ry={Math.PI} width={1.7} />
        <EscSign t={{ ar: 'نزول', en: 'DOWN', id: 'TURUN', arrow: 'lurus' }} position={[FAHD_ESC.half, h + (g.y0 ? 2.5 : 3.4), run - 1.2]} ry={0} width={1.7} />
      </group>
      {/* pagar di sekeliling bukaan pelat di puncaknya (sisi puncak terbuka) */}
      {innerRails(g).map((r, k) => <RailWall key={k} r={r} y={g.y1} />)}
    </>
  )
}

/**
 * Dua kelompok eskalator dalam Perluasan Raja Fahd, di kedua sisi Gerbang Raja Fahd (config/haramEscalators.ts `INNER_ESC`), dan dua kelompok ke atap di atasnya (`ROOF_ESC`): bidang tabrakan, pagar
 * bukaan, dan papan arahnya. Badan dan anak tangganya digambar Vertikal.tsx.
 */
export function HaramInnerEscalators() {
  return <RigidBody type="fixed" colliders={false}>{[...INNER_ESC, ...ROOF_ESC].map((g) => <Group key={g.id} g={g} />)}</RigidBody>
}
