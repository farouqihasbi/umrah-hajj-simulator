'use client'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { FAHD, FAHD_ESC } from '../../config/haram'
import { INNER_ESC, INNER_FOOT, INNER_WELL, innerAt, innerRails, type InnerEsc } from '../../config/haramEscalators'
import { UPPER_H } from '../../config/haramStairs'
import { EscSign } from './EscalatorBlocks'
import { RailWall } from './Inclines'

const TH = Math.PI / 6, T = 0.4

function Group({ g }: { g: InnerEsc }) {
  const o = innerAt(g, INNER_FOOT, FAHD_ESC.b[g.side]), w = 2 * INNER_WELL.half - 0.2, len = Math.hypot(FAHD_ESC.run, UPPER_H)
  return (
    <>
      {/* kerangka lokal: +z = arah naik (menjauhi gerbang), jadi lajur naik selalu di x negatif (kanan arah naik) */}
      <group position={[o[0], 0, o[1]]} rotation={[0, (g.side * Math.PI) / 2 - FAHD.ang, 0]}>
        {/* bidang miring: permukaan atasnya tepat dari kaki (0) ke puncak (lantai atas), selebar bukaan supaya tidak ada celah untuk terperosok */}
        <CuboidCollider args={[w / 2, T / 2, len / 2]} position={[0, UPPER_H / 2 - (T / 2) * Math.cos(TH), FAHD_ESC.run / 2 + (T / 2) * Math.sin(TH)]} rotation={[-TH, 0, 0]} />
        {/* penunjuk arah tiga bahasa: naik di lantai dasar, turun di lantai atas */}
        <EscSign t={{ ar: 'صعود', en: 'UP', id: 'NAIK', arrow: 'lurus' }} position={[-FAHD_ESC.half, 4.4, 2.2]} ry={Math.PI} width={1.7} />
        <EscSign t={{ ar: 'نزول', en: 'DOWN', id: 'TURUN', arrow: 'lurus' }} position={[FAHD_ESC.half, UPPER_H + 3.4, FAHD_ESC.run - 1.2]} ry={0} width={1.7} />
      </group>
      {/* pagar di sekeliling bukaan lantai atas (sisi puncak terbuka) */}
      {innerRails(g).map((r, k) => <RailWall key={k} r={r} y={UPPER_H} />)}
    </>
  )
}

/**
 * Dua kelompok eskalator dalam Perluasan Raja Fahd, di kedua sisi Gerbang Raja Fahd (config/haramEscalators.ts `INNER_ESC`): bidang tabrakan, pagar
 * bukaan, dan papan arahnya. Badan dan anak tangganya digambar Vertikal.tsx.
 */
export function HaramInnerEscalators() {
  return <RigidBody type="fixed" colliders={false}>{INNER_ESC.map((g) => <Group key={g.id} g={g} />)}</RigidBody>
}
