'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { balkonMenara } from '../../config/puncakGerbang'
import { gerbangMods } from './fasadModules'
import { InstLod } from './InstLod'
import { balkonHias, pagarCincin, puncakGerbang } from './puncakGerbangGeo'
import { puncakGerbangTexture } from './puncakGerbangTex'

const TINGKAT = [0, 1, 2] as const
/** satu gambar dan dua bahan (padat, dan pagar yang selanya tembus pandang) untuk semua hiasan puncak; dipakai bersama seumur permainan */
let _bahan: { padat: THREE.MeshStandardMaterial; pagar: THREE.MeshStandardMaterial } | null = null
function bahan() {
  if (!_bahan) { const map = puncakGerbangTexture(), padat = new THREE.MeshStandardMaterial({ map, roughness: 0.6 }), pagar = new THREE.MeshStandardMaterial({ map, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide }); padat.name = 'puncak_gerbang'; pagar.name = 'pagar_puncak'; for (const m of [padat, pagar]) m.userData = { noBrick: true, sorot: 0.42 }; _bahan = { padat, pagar } }
  return _bahan
}
/** pelataran berpagar di puncak keempat gerbang besar (bentuk: puncakGerbangGeo.ts; tabrakan badannya: data/haramAtap.ts) */
export function PuncakGerbang() {
  const g = useMemo(() => { const b = bahan(); return { items: gerbangMods(), bentuk: TINGKAT.map((l) => { const p = puncakGerbang(l); return [new THREE.Mesh(p.padat, b.padat), new THREE.Mesh(p.pagar, b.pagar)] }) } }, [])
  useEffect(() => () => { for (const m of g.bentuk.flat()) m.geometry.dispose() }, [g])
  return <InstLod name="pg_puncak" items={g.items} bentuk={g.bentuk} shadow />
}
/** hiasan balkon semua menara */
export function BalkonMenara() {
  const g = useMemo(() => ({ items: balkonMenara(), bentuk: TINGKAT.map((l) => [new THREE.Mesh(balkonHias(l), bahan().padat)]) }), [])
  useEffect(() => () => { for (const m of g.bentuk.flat()) m.geometry.dispose() }, [g])
  return <InstLod name="mn_balkon" items={g.items} bentuk={g.bentuk} />
}
/** pagar biru di tepi atap di atas Mataf */
export function PagarCincin() {
  const g = useMemo(pagarCincin, [])
  useEffect(() => () => { g.padat.dispose(); g.pagar.dispose() }, [g])
  return <><mesh geometry={g.padat} material={bahan().padat} receiveShadow /><mesh geometry={g.pagar} material={bahan().pagar} receiveShadow /></>
}
