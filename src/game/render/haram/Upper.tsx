'use client'
import { useMemo } from 'react'
import { holesIn } from '../../config/haramStairs'
import * as THREE from 'three'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { RING_OUTER, RING_ROOF } from '../../config/haram'
import { RIDES } from '../../config/mall'
import { INTERIOR, UPPER_Y } from '../../data/interior'
import { Escalator } from '../makkah/Mall'
import { Plaque } from '../madinah/parts'
import { closedRuns, railGeo, runBox } from './geo'

const WHITE = '#fbf9f3', GOLD = '#D4A646'

/**
 * Lantai atas yang bisa dipijak: pelat teras di atas serambi Mataf (bentuk C), pagar di seluruh tepinya,
 * dua eskalator, poros lift, dan papan petunjuk. Tabrakan lantai memakai pelat setebal 0,6 m.
 */
export function HaramUpper() {
  const { slab, edges, rail } = useMemo(() => {
    const shape = new THREE.Shape(RING_ROOF.map(([x, z]) => new THREE.Vector2(x, -z)))
    // lubang tempat tangga muncul di teras
    for (const h of holesIn('teras')) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))))
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, UPPER_Y - 0.6, 0).toNonIndexed()
    const v = new Float32Array(g.attributes.position.array), idx = new Uint32Array(v.length / 3).map((_, i) => i)
    // tepi teras yang berimpit dengan deret lengkung lantai 2 dibiarkan terbuka (jalan masuk ke ruang shalat lantai 2)
    const onOuter = (p: [number, number]) => RING_OUTER.some((q) => q[0] === p[0] && q[1] === p[1])
    const runs = closedRuns(RING_ROOF).filter(([a, b]) => !(onOuter(a) && onOuter(b)))
    return { slab: [v, idx] as [Float32Array, Uint32Array], edges: runs.map(runBox), rail: railGeo(runs, UPPER_Y, UPPER_Y + 0.95, 0.45) }
  }, [])
  const [lx, lz] = INTERIOR.lift, H = UPPER_Y + 3.2
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider args={slab} />
        {edges.map((b, i) => <CuboidCollider key={i} args={[b.half, 1.1, 0.25]} position={[b.x, UPPER_Y + 1.1, b.z]} rotation={[0, b.ry, 0]} />)}
        <CuboidCollider args={[1.5, H / 2, 1.5]} position={[lx, H / 2, lz]} />
      </RigidBody>
      <mesh geometry={rail}><meshStandardMaterial color={WHITE} roughness={0.4} /></mesh>
      {RIDES.filter((r) => r.zone === 'makkah').map((r, i) => <Escalator key={i} from={r.from} to={r.to} />)}
      {/* bukaan eskalator di lantai teras */}
      <mesh position={[(INTERIOR.up.top[0] + INTERIOR.down.top[0]) / 2, UPPER_Y + 0.03, -4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[4.6, 11]} /><meshStandardMaterial color="#2b2f33" roughness={0.9} userData={{ noBrick: true }} /></mesh>
      <Plaque lines={['ESKALATOR NAIK']} position={[INTERIOR.up.bottom[0] + 1.25, 3.2, INTERIOR.up.bottom[1] + 2.2]} ry={0} width={3.4} />
      <Plaque lines={['ESKALATOR TURUN']} position={[INTERIOR.down.top[0], UPPER_Y + 2.6, INTERIOR.down.top[1] - 3.2]} ry={Math.PI} width={3.4} />
      {/* poros lift: kabin putih dengan pintu logam di kedua lantai */}
      <mesh position={[lx, H / 2, lz]} castShadow><boxGeometry args={[3, H, 3]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>
      <mesh position={[lx, H + 0.2, lz]}><boxGeometry args={[3.3, 0.4, 3.3]} /><meshStandardMaterial color={GOLD} roughness={0.4} /></mesh>
      {[0, UPPER_Y].map((y) => (
        <group key={y}>
          <mesh position={[lx + 1.52, y + 1.2, lz]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.7, 2.3]} /><meshStandardMaterial color="#aeb3b8" roughness={0.35} userData={{ noBrick: true }} /></mesh>
          <Plaque lines={['LIFT']} position={[lx + 1.53, y + 2.75, lz]} ry={Math.PI / 2} width={1.5} />
        </group>
      ))}
      {/* papan petunjuk arah di lorong Gerbang Umrah */}
      <mesh position={[INTERIOR.board[0], 1.2, INTERIOR.board[1]]}><boxGeometry args={[0.25, 2.4, 0.25]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh>
      <Plaque lines={['LURUS: MATAF']} position={[INTERIOR.board[0], 3.3, INTERIOR.board[1] + 0.15]} ry={0} width={4.4} />
      <Plaque lines={['KANAN: ESKALATOR · LIFT']} position={[INTERIOR.board[0], 2.5, INTERIOR.board[1] + 0.15]} ry={0} width={4.4} />
    </>
  )
}
