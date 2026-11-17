'use client'
import { useMemo } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { boardRows } from '../../data/haramBoard'
import { FACILITIES, FACILITY_SIZE, type Facility } from '../../data/haramFacilities'
import { Inst, Plaque, type InstItem } from '../madinah/parts'
import { boardTexture } from '../textures'

const WOOD = '#b98a52', WOOD_DARK = '#8c6238', CREAM = '#ecdfb8', WHITE = '#fbf9f3', GREEN = '#0A3A33', GREY = '#8f98a8', WATER = '#9cc4e0'
/** warna sampul mushaf dan sandal: polos, tanpa tulisan atau hiasan */
const COVERS = ['#1f6b4a', '#7a2e2e', '#23406e', '#8a6a2a'], SANDALS = ['#2b2f38', '#6b4a1f', '#3f5a72', '#7a7a7a']

/** titik lokal fasilitas (x sepanjang sisi depan, z ke depan) → titik dunia */
const world = (f: Facility, lx: number, lz: number): [number, number] => [f.pos[0] + lx * Math.cos(f.ry) + lz * Math.sin(f.ry), f.pos[1] - lx * Math.sin(f.ry) + lz * Math.cos(f.ry)]

function Board({ f }: { f: Facility }) {
  const tex = useMemo(() => boardTexture(boardRows(f).map((r) => [r.label.toUpperCase(), r.turn.toUpperCase()])), [f])
  const [x, z] = world(f, 0, 0.07)
  return <mesh position={[x, 2.6, z]} rotation={[0, f.ry, 0]}><planeGeometry args={[2.5, 1.46]} /><meshBasicMaterial map={tex} /></mesh>
}

/**
 * Fasilitas lantai dasar: rak sandal, rak mushaf, tempat minum Zamzam, dan papan arah (data/haramFacilities.ts).
 * Semua balok digambar dalam satu draw call dan semua tabung dalam satu draw call; yang berteks hanya papan arah, nomor rak,
 * dan papan nama Zamzam. Bentuknya gaya balok mainan dan letaknya penempatan simulasi.
 */
export function HaramFacilities() {
  const list = useMemo(() => FACILITIES.filter((f) => !f.drawn), [])
  const { boxes, tubes } = useMemo(() => {
    const boxes: InstItem[] = [], tubes: InstItem[] = []
    const box = (f: Facility, lx: number, y: number, lz: number, sx: number, sy: number, sz: number, c: string) => { const [x, z] = world(f, lx, lz); boxes.push({ p: [x, y, z], s: [sx, sy, sz], ry: f.ry, c }) }
    for (const f of list) {
      const { w, d, h } = FACILITY_SIZE[f.kind]
      if (f.kind === 'shoes' || f.kind === 'quran') {
        const shelves = f.kind === 'shoes' ? [0.1, 0.58, 1.06, 1.54] : [0.16, 0.66, 1.16, 1.66]
        box(f, 0, h / 2, -d / 2 + 0.04, w, h, 0.08, WOOD_DARK)
        for (const s of [-1, 1]) box(f, s * (w / 2 - 0.04), h / 2, 0, 0.08, h, d, WOOD)
        for (const y of shelves) box(f, 0, y, 0, w, 0.06, d, WOOD)
        // isi rak: deret mushaf bersampul polos, atau pasangan sandal
        shelves.slice(0, 3).forEach((y, row) => {
          if (f.kind === 'quran') for (let k = 0; k < 8; k++) box(f, -w / 2 + 0.2 + k * 0.158, y + 0.2, 0, 0.13, 0.34, 0.28, COVERS[(k * 3 + row) % COVERS.length])
          else for (let k = 0; k < 5; k++) for (const s of [-1, 1]) box(f, -w / 2 + 0.45 + k * 0.68 + s * 0.11 + (row % 2) * 0.2, y + 0.07, 0.05, 0.15, 0.08, 0.36, SANDALS[(k + row * 2) % SANDALS.length])
        })
        // papan nomor rak sandal
        if (f.kind === 'shoes') { box(f, 0, 2.05, -d / 2 + 0.06, 1.7, 0.56, 0.1, GREEN); for (const s of [-1, 1]) box(f, s * 0.7, 1.72, -d / 2 + 0.06, 0.08, 0.26, 0.08, WOOD_DARK) }
      } else if (f.kind === 'zamzam') {
        box(f, 0, h / 2, 0, w, h, d, CREAM)
        box(f, 0, h + 0.03, 0, w + 0.1, 0.06, d + 0.1, WHITE)
        for (const lx of [-1.1, 0, 1.1]) {
          const [x, z] = world(f, lx, -0.08)
          tubes.push({ p: [x, h + 0.51, z], s: [0.36, 0.9, 0.36], c: WATER }, { p: [x, h + 1, z], s: [0.38, 0.08, 0.38], c: WHITE })
          box(f, lx, h + 0.3, 0.32, 0.08, 0.08, 0.14, GREY)
          // tumpukan gelas di sebelah tiap tabung
          const [cx, cz] = world(f, lx + 0.5, 0.2)
          tubes.push({ p: [cx, h + 0.24, cz], s: [0.055, 0.36, 0.055], c: WHITE })
        }
        // tempat gelas bekas, dan papan nama di belakang
        box(f, w / 2 + 0.45, 0.4, 0, 0.55, 0.8, 0.55, GREY)
        for (const s of [-1, 1]) box(f, s * 1.2, 1.55, -d / 2 + 0.05, 0.1, 3.1, 0.1, WHITE)
        box(f, 0, 2.6, -d / 2 + 0.05, 2.6, 1.15, 0.1, GREEN)
      } else if (f.kind === 'rest') {
        // bangku: dudukan kayu di atas dua kaki batu, dan karpet kecil di depannya
        box(f, 0, h - 0.04, 0, w, 0.08, d, WOOD)
        for (const s of [-1, 1]) box(f, s * (w / 2 - 0.25), (h - 0.08) / 2, 0, 0.3, h - 0.08, d - 0.1, CREAM)
        box(f, 0, 0.015, 0.75, w + 0.4, 0.03, 0.9, GREEN)
      } else if (f.kind === 'wudhu') {
        // deret keran di dinding rendah, dengan bangku duduk kecil dan saluran air di depannya
        box(f, 0, h / 2, -0.15, w, h, 0.5, CREAM)
        box(f, 0, h + 0.03, -0.15, w + 0.1, 0.06, 0.6, WHITE)
        box(f, 0, 0.04, 0.3, w, 0.08, 0.4, GREY)
        for (const lx of [-1.5, -0.5, 0.5, 1.5]) { box(f, lx, 0.85, 0.14, 0.08, 0.08, 0.2, GREY); box(f, lx, 0.2, 0.75, 0.42, 0.4, 0.42, WHITE) }
        for (const s of [-1, 1]) box(f, s * (w / 2 - 0.1), 1.6, -0.3, 0.12, 3.2, 0.12, WHITE)
        box(f, 0, 2.75, -0.3, 3, 0.9, 0.1, GREEN)
      } else if (f.kind === 'toilet' || f.kind === 'pray') {
        for (const s of [-1, 1]) box(f, s * (w / 2 - 0.08), h / 2, 0, 0.16, h, 0.16, WHITE)
        box(f, 0, 2.6, 0, w, 1.1, 0.1, GREEN)
      } else {
        for (const s of [-1, 1]) box(f, s * (w / 2 - 0.08), h / 2, 0, 0.16, h, 0.16, WHITE)
        box(f, 0, 2.6, 0, w, 1.56, 0.1, GREEN)
      }
    }
    return { boxes, tubes }
  }, [list])
  return (
    <>
      <Inst items={boxes} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial roughness={0.55} userData={{ noBrick: true }} /></Inst>
      <Inst items={tubes} shadow={false}><cylinderGeometry args={[1, 1, 1, 14]} /><meshStandardMaterial roughness={0.3} metalness={0.2} userData={{ noBrick: true }} /></Inst>
      {list.map((f) => {
        const { d } = FACILITY_SIZE[f.kind]
        if (f.kind === 'board') return <Board key={f.id} f={f} />
        if (f.kind === 'shoes') { const [x, z] = world(f, 0, -d / 2 + 0.12); return <Plaque key={f.id} lines={[`RAK ${f.code}`]} position={[x, 2.05, z]} ry={f.ry} width={1.6} /> }
        if (f.kind === 'zamzam') { const [x, z] = world(f, 0, -d / 2 + 0.11); return <Plaque key={f.id} lines={['ZAMZAM', 'زمزم']} position={[x, 2.6, z]} ry={f.ry} width={2.4} /> }
        if (f.kind === 'wudhu') { const [x, z] = world(f, 0, -0.24); return <Plaque key={f.id} lines={['TEMPAT WUDHU']} position={[x, 2.75, z]} ry={f.ry} width={2.8} /> }
        if (f.kind === 'toilet') { const [x, z] = world(f, 0, 0.06); return <Plaque key={f.id} lines={['TOILET']} position={[x, 2.6, z]} ry={f.ry} width={2.4} /> }
        if (f.kind === 'pray') { const [x, z] = world(f, 0, 0.06); return <Plaque key={f.id} lines={['AREA SHALAT', 'مصلى']} position={[x, 2.6, z]} ry={f.ry} width={2.6} /> }
        return null
      })}
      <RigidBody type="fixed" colliders={false}>
        {list.filter((f) => f.kind !== 'rest').map((f) => {
          // bangku istirahat tanpa tabrakan supaya pemain bisa duduk di atasnya; tempat minum: tabrakan ikut menutup tabung air dan tempat gelas bekas, supaya kamera tidak masuk ke dalam tabung
          const { w, d, h } = FACILITY_SIZE[f.kind], extra = f.kind === 'zamzam' ? 0.5 : 0, ch = f.kind === 'zamzam' ? 2.1 : h, [x, z] = world(f, extra / 2, 0)
          return <CuboidCollider key={f.id} args={[(w + extra) / 2, ch / 2, d / 2]} position={[x, ch / 2, z]} rotation={[0, f.ry, 0]} />
        })}
      </RigidBody>
    </>
  )
}
