'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { gateNumbers } from './nabawiModules'

/** angka yang dipakai: Latin lalu Arab, masing-masing satu petak di gambar */
const CELLS = '0123456789٠١٢٣٤٥٦٧٨٩', CW = 48, CH = 64

/** gambar angka emas berbayang tipis; satu gambar untuk semua nomor */
function digitTexture() {
  const c = document.createElement('canvas'); c.width = CW * 10; c.height = CH * 2
  const g = c.getContext('2d')!; g.font = `bold ${CH * 0.86}px Arial, "Noto Sans Arabic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
  ;[...CELLS].forEach((d, i) => { const x = ((i % 10) + 0.5) * CW, y = (Math.floor(i / 10) + 0.53) * CH; g.fillStyle = '#6e4f1c'; g.fillText(d, x + 2, y + 2); g.fillStyle = '#d8b25a'; g.fillText(d, x, y) })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

/** nomor pintu dari angka emas di muka gerbang besar (letak dan isinya: `gateNumbers`), sekali gambar untuk semuanya */
export function GateNumbers({ night }: { night: boolean }) {
  const map = useMemo(digitTexture, [])
  const geo = useMemo(() => {
    const p: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = []
    for (const g of gateNumbers()) {
      const w = (g.h * CW) / CH, adv = w * 0.76, cs = [...g.t], rx = Math.cos(g.ry), rz = -Math.sin(g.ry)
      cs.forEach((d, i) => {
        const k = CELLS.indexOf(d), u = (i - (cs.length - 1) / 2) * adv, b = p.length / 3, cx = k % 10, cy = Math.floor(k / 10)
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const o = u + (sx * w) / 2; p.push(g.p[0] + rx * o, g.p[1] + (sy * g.h) / 2, g.p[2] + rz * o)
          uv.push((cx + (sx + 1) / 2) / 10, 1 - (cy + (1 - sy) / 2) / 2); nor.push(Math.sin(g.ry), 0, Math.cos(g.ry))
        }
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
      })
    }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); return o
  }, [])
  return <mesh geometry={geo}><meshStandardMaterial map={map} alphaTest={0.5} roughness={0.35} metalness={0.2} emissiveMap={map} emissive="#fff0d8" emissiveIntensity={night ? 0.6 : 0.15} userData={{ noBrick: true }} /></mesh>
}
