'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { PINTU_SAYAP, depanPintu } from '../../config/pintuFahd'
import { AR, canvasTexture } from '../textures'
import { InstLod } from './InstLod'
import { kanopiMods, pintuMods } from './modules'

/** ukuran papan nomor (m), dan susunannya di satu gambar bersama: dua kolom */
const PAPAN = { w: 2.6, h: 0.46 }, KOLOM = 2, BARIS = Math.ceil(PINTU_SAYAP.length / KOLOM)
const angkaArab = (no: string) => no.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])

/** papan nomor semua pintu di satu tekstur: nomor Arab dan Indonesia, dan lambang kursi roda untuk pintu landai */
function papanTexture() {
  return canvasTexture(1024, BARIS * 90, (g, w, h) => {
    const cw = w / KOLOM, ch = h / BARIS
    g.textAlign = 'center'; g.textBaseline = 'middle'
    PINTU_SAYAP.forEach((p, i) => {
      g.save(); g.translate((i % KOLOM) * cw, Math.floor(i / KOLOM) * ch)
      g.fillStyle = '#0A3A33'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#D4A646'; g.lineWidth = 5; g.strokeRect(3, 3, cw - 6, ch - 6)
      const x0 = p.landai ? 74 : 0, bw = (cw - x0) / 2
      g.fillStyle = '#F3D48A'; g.font = `700 50px ${AR}`; g.fillText(`باب ${angkaArab(p.no)}`, x0 + bw * 1.5, ch / 2 + 2, bw - 24)
      g.fillStyle = '#FAFCFB'; g.font = "800 46px 'Plus Jakarta Sans','Segoe UI',sans-serif"; g.fillText(`Pintu ${p.no}`, x0 + bw * 0.5 + 6, ch / 2 + 2, bw - 20)
      if (p.landai) {
        g.fillStyle = '#1E63B8'; g.fillRect(14, 14, 62, ch - 28)
        g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'
        g.beginPath(); g.arc(41, 24, 4.5, 0, 7); g.fill()
        g.beginPath(); g.moveTo(41, 32); g.lineTo(42, 48); g.lineTo(56, 48); g.lineTo(62, 62); g.stroke()
        g.beginPath(); g.arc(42, 54, 14, 0.5, 4.2); g.stroke()
      }
      g.restore()
    })
  })
}
/** bidang papan: satu di luar dan satu di dalam tiap pintu; pintu masuk bangunan eskalator hanya di luar, di ambangnya */
function papanGeo() {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  PINTU_SAYAP.forEach((p, i) => {
    const u0 = (i % KOLOM) / KOLOM, v1 = 1 - Math.floor(i / KOLOM) / BARIS, y = p.jenis === 'depan' ? 6.72 : 4.6
    for (const s of p.jenis === 'depan' ? [1] : [1, -1]) {
      const [cx, cz] = depanPintu(p, s > 0 ? (p.jenis === 'depan' ? 0.34 : 0.5) : -0.24), ux = Math.cos(p.ry) * s * PAPAN.w / 2, uz = -Math.sin(p.ry) * s * PAPAN.w / 2, k = pos.length / 3
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(cx + ux * a, y + (PAPAN.h / 2) * b, cz + uz * a); uv.push(u0 + (a + 1) / 2 / KOLOM, v1 - (1 - b) / 2 / BARIS) }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  return g
}

/** pintu bernomor sayap Raja Fahd (config/pintuFahd.ts): modul pintu, kanopi genting hijau, dan papan nomornya. Lubang dinding dan tabrakannya di Building.tsx dan EscalatorBlocks.tsx */
export function HaramPintuSayap() {
  const mods = useMemo(() => ({ pintu: pintuMods(), kanopi: kanopiMods() }), []), geo = useMemo(papanGeo, []), tex = useMemo(papanTexture, [])
  return (
    <>
      <InstLod name="pintu5" items={mods.pintu} />
      <InstLod name="kanopi5" items={mods.kanopi} />
      <mesh geometry={geo}><meshBasicMaterial map={tex} /></mesh>
    </>
  )
}
