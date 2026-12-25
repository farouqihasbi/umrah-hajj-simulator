import * as THREE from 'three'
import { isThrifty, texScale } from '../logic/device'
import { useGame, type Quality } from '../state/store'
import { setStonePlain } from './stoneStyle'

/**
 * Penghematan memori dan beban gambar untuk HP.
 * Ukuran gambar permukaan ditentukan sekali saat dunia dimuat: menaikkan kualitas di tengah permainan tidak memuat ulang gambarnya
 * (menu menyarankan membuka ulang halaman).
 */
let start: Quality | null = null
export const texQuality = (): Quality => (start ??= useGame.getState().quality)
/** ketajaman permukaan yang dilihat miring; mahal di GPU HP */
export const texAniso = () => (isThrifty(texQuality()) ? 2 : 8)

function halved(src: CanvasImageSource, w: number, h: number, s: number) {
  const c = document.createElement('canvas')
  c.width = Math.round(w * s); c.height = Math.round(h * s)
  const g = c.getContext('2d')!
  g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height)
  return c
}
/** gambar yang dilukis di dalam permainan (papan nama, pola lantai) */
export function fitCanvas(c: HTMLCanvasElement) {
  const s = texScale(texQuality(), c.width, c.height)
  return s === 1 ? c : halved(c, c.width, c.height, s)
}
const seen = new WeakSet<object>()
/** gambar dari berkas model, dikecilkan sebelum dikirim ke GPU. `focus` = benda utama (Ka'bah): hanya dikecilkan di Sangat ringan */
export function fitTexture(t: THREE.Texture | null | undefined, focus = false) {
  if (!t) return
  t.anisotropy = texAniso()
  const q = texQuality(), img = t.image as { width: number; height: number; close?: () => void } | undefined
  if (!img?.width || seen.has(t.source) || (focus && q !== 'lite')) return
  seen.add(t.source)
  const s = texScale(q, img.width, img.height)
  if (s === 1) return
  t.image = halved(img as unknown as CanvasImageSource, img.width, img.height, s)
  t.needsUpdate = true
  img.close?.()
}

type Saved = Pick<THREE.MeshStandardMaterial, 'normalMap' | 'roughnessMap' | 'metalnessMap' | 'metalness'>
const plain = new Map<THREE.MeshStandardMaterial, Saved>()
const known = new WeakMap<THREE.MeshStandardMaterial, boolean>()
/** Sangat ringan: bahan tanpa gambar timbul dan kilap, dan batu tanpa urat. Dikembalikan bila kualitas dinaikkan */
export function fitMaterial(m: THREE.Material, lite: boolean) {
  const s = m as THREE.MeshStandardMaterial
  if (!s.isMeshStandardMaterial || (known.get(s) ?? false) === lite) return
  known.set(s, lite)
  if (lite) {
    if (s.normalMap || s.roughnessMap || s.metalnessMap) {
      plain.set(s, { normalMap: s.normalMap, roughnessMap: s.roughnessMap, metalnessMap: s.metalnessMap, metalness: s.metalness })
      // tanpa petanya, nilai logam berlaku untuk seluruh permukaan dan batu ikut jadi logam
      if (s.metalnessMap) s.metalness = 0
      s.normalMap = s.roughnessMap = s.metalnessMap = null
    }
  } else { const o = plain.get(s); if (o) { Object.assign(s, o); plain.delete(s) } }
  s.needsUpdate = true
}
export const setLite = (lite: boolean) => setStonePlain(lite)
