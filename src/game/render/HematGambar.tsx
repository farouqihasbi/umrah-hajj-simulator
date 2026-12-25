'use client'
import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { tooSmall } from '../logic/device'
import { useGame } from '../state/store'
import { fitMaterial } from './hemat'

const EVERY = 0.25
/** tokoh ber-rangka: bola pembungkus tetap (termasuk bendera dan koper), karena kotak aslinya berubah mengikuti gerakan */
const FIGURE = { r: 2.2, y: 1.2 }

/**
 * Benda yang tampak terlalu kecil dan tokoh di luar pandangan tidak digambar. Memakai `layers`, bukan `visible`, supaya tidak
 * bertabrakan dengan bagian permainan yang memang menyembunyikan dan menampilkan benda. Fisika dan logika tidak terpengaruh.
 */
export function HematGambar() {
  const t = useMemo(() => ({ wait: 0, figures: [] as THREE.SkinnedMesh[], f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(), v: new THREE.Vector3() }), [])
  useFrame(({ scene, camera }, dt) => {
    const q = useGame.getState().quality, c = camera.position
    if ((t.wait -= dt) <= 0) {
      t.wait = EVERY; t.figures.length = 0
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        for (const x of Array.isArray(m.material) ? m.material : [m.material]) fitMaterial(x, q === 'lite')
        if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) return
        if ((m as THREE.SkinnedMesh).isSkinnedMesh) { if (!m.castShadow) t.figures.push(m as THREE.SkinnedMesh); return }
        // penanda tujuan, jejak navigasi dan lampu: selalu digambar
        const mat = m.material as THREE.MeshBasicMaterial
        if (mat.isMeshBasicMaterial && !mat.map) return
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
        const b = m.geometry.boundingSphere!
        const r = b.radius * m.matrixWorld.getMaxScaleOnAxis(), d = t.v.copy(b.center).applyMatrix4(m.matrixWorld).distanceTo(c) - r
        if (tooSmall(r, d, q, m.layers.isEnabled(0))) m.layers.disable(0); else m.layers.enable(0)
      })
    }
    // tiap frame, supaya tokoh sudah ada saat kamera berputar ke arahnya
    camera.updateMatrixWorld()
    t.f.setFromProjectionMatrix(t.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const m of t.figures) {
      t.s.center.setFromMatrixPosition(m.matrixWorld); t.s.center.y += FIGURE.y; t.s.radius = FIGURE.r
      if (t.f.intersectsSphere(t.s) && !tooSmall(FIGURE.r / 2, t.s.center.distanceTo(c), q, m.layers.isEnabled(0))) m.layers.enable(0); else m.layers.disable(0)
    }
  })
  return null
}
