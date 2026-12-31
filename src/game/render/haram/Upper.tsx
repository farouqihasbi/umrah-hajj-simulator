'use client'
import { useMemo } from 'react'
import { holesIn } from '../../config/haramStairs'
import * as THREE from 'three'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { RING_OUTER, RING_ROOF } from '../../config/haram'
import { tepiTeras } from '../../config/dindingMataf'
import { UPPER_Y } from '../../data/interior'
import { closedRuns, runBox } from './geo'
import { InstLod } from './InstLod'
import { HaramLift } from './Lift'
import { terraceEnds } from './modules'

/**
 * Lantai atas yang bisa dipijak: pelat teras di atas serambi Mataf (bentuk C), pagar di seluruh tepinya,
 * dan lift (render/haram/Lift.tsx). Tabrakan lantai memakai pelat setebal 0,6 m. Eskalator dalam ada di sayap Raja Fahd
 * (render/haram/InnerEscalators.tsx).
 */
export function HaramUpper() {
  const { slab, edges, rail } = useMemo(() => {
    const shape = new THREE.Shape(RING_ROOF.map(([x, z]) => new THREE.Vector2(x, -z)))
    // lubang tempat tangga muncul di teras
    for (const h of holesIn('teras')) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))))
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, UPPER_Y - 0.6, 0).toNonIndexed()
    // teras menjorok di atas Mataf sampai pagar tipisnya (gambarnya di dindingMatafGeo.ts)
    const jorok = tepiTeras(), datar = jorok.flatMap(({ a, b, A, B }) => [a, b, B, a, B, A].flatMap(([x, z]) => [x, UPPER_Y, z]))
    const v = new Float32Array([...g.attributes.position.array, ...datar]), idx = new Uint32Array(v.length / 3).map((_, i) => i)
    // tepi teras yang berimpit dengan deret lengkung lantai 2 dibiarkan terbuka (jalan masuk ke ruang shalat lantai 2)
    const onOuter = (p: [number, number]) => RING_OUTER.some((q) => q[0] === p[0] && q[1] === p[1])
    const runs = closedRuns(RING_ROOF).filter(([a, b]) => !(onOuter(a) && onOuter(b)) && !jorok.some((k) => k.a[0] === a[0] && k.a[1] === a[1] && k.b[0] === b[0] && k.b[1] === b[1])).concat(jorok.map(({ A, B }) => [A, B]))
    return { slab: [v, idx] as [Float32Array, Uint32Array], edges: runs.map(runBox), rail: terraceEnds() }
  }, [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider args={slab} />
        {edges.map((b, i) => <CuboidCollider key={i} args={[b.half, 1.1, 0.25]} position={[b.x, UPPER_Y + 1.1, b.z]} rotation={[0, b.ry, 0]} />)}
      </RigidBody>
      {/* pagar di tepi Mataf digambar DindingMataf (render/haram/DindingMataf.tsx); di sini hanya kedua ujung teras */}
      <InstLod name="pagar" items={rail} />
      <HaramLift landing />
      <HaramLift id="timur" landing />
      <HaramLift id="fahd" landing />
      {/* papan arah di lorong Gerbang Umrah digambar render/haram/Facilities.tsx bersama papan arah lainnya */}
    </>
  )
}
