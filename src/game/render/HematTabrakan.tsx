'use client'
import { useEffect, useMemo, useRef } from 'react'
import type { Object3D } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import { perluSegar } from '../logic/tabrakan'

/** tidak ada yang bisa terlihat di dalamnya: hanya wadah dan penanda tabrakan */
const hanyaPenanda = (o: Object3D): boolean => (o.type === 'Object3D' || o.type === 'Group') && o.children.every(hanyaPenanda)

/**
 * Meringankan kerja prosesor untuk benda tabrakan, dipasang di dalam `<Physics>`:
 * 1. peta sinar tidak disusun ulang pada setiap gambar (logic/tabrakan.ts);
 * 2. ribuan penanda tabrakan yang tak terlihat dilewati saat menghitung posisi dan saat menggambar.
 */
export function HematTabrakan() {
  const { world, colliderStates, rigidBodyStates } = useRapier()
  const dilewati = useMemo(() => new WeakSet<Object3D>(), [])
  const scene = useThree((s) => s.scene)
  const t = useRef({ jumlah: -1, detik: 0, tanda: -1, tunggu: 0 })
  useEffect(() => {
    const peta = world.queryPipeline, asli = peta.update.bind(peta), s = t.current
    peta.update = (benda) => {
      s.detik += world.timestep
      const n = benda.len()
      if (!perluSegar(n, s.jumlah, s.detik)) return
      s.jumlah = n; s.detik = 0; asli(benda)
    }
    return () => { peta.update = asli }
  }, [world])
  // akar dunia tidak pernah bergeser; tanpa ini setiap benda di dalamnya dipaksa dihitung ulang pada setiap gambar
  useEffect(() => { scene.matrixAutoUpdate = false }, [scene])
  useFrame((_, dt) => {
    const s = t.current
    if ((s.tunggu -= dt) > 0) return
    s.tunggu = 1
    if (colliderStates.size !== s.tanda) {
      s.tanda = colliderStates.size
      // hanya penanda kosong; posisinya di dunia fisika sudah tersimpan sendiri, jadi matriksnya tidak perlu dihitung ulang
      colliderStates.forEach(({ object: o }) => { if (o.type === 'Object3D' && !o.children.length) { o.visible = false; o.matrixWorldAutoUpdate = false } })
    }
    // badan diam yang isinya penanda saja dilewati seluruhnya; diperiksa lagi tiap detik karena modelnya bisa menyusul diunduh
    rigidBodyStates.forEach(({ rigidBody, object: o }) => {
      const lewat = rigidBody.isFixed() && hanyaPenanda(o)
      if (lewat === dilewati.has(o)) return
      if (lewat) dilewati.add(o); else dilewati.delete(o)
      o.visible = !lewat; o.matrixWorldAutoUpdate = !lewat
    })
  })
  return null
}
