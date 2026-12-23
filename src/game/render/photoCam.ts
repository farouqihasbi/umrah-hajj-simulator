import type * as THREE from 'three'
/** alat uji: window.__kamera = [x, y, z, x tujuan, y tujuan, z tujuan] menggantikan kamera pemain (untuk tangkapan layar) */
export function photoCam(camera: THREE.Camera): boolean {
  const f = (window as unknown as { __kamera?: number[] }).__kamera
  if (!f) return false
  camera.position.set(f[0], f[1], f[2]); camera.lookAt(f[3], f[4], f[5]); return true
}
