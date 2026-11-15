import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Pt } from '../../config/haram'

export const closedRuns = (poly: Pt[]): [Pt, Pt][] => poly.map((a, i) => [a, poly[(i + 1) % poly.length]])

/** dinding tegak di sepanjang ruas-ruas; tekstur diulang tiap `tileU` meter (dibulatkan agar lengkung utuh) dan `vRep` kali ke atas */
export function runsGeo(runs: [Pt, Pt][], y0: number, y1: number, tileU: number, vRep = 1) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  runs.forEach(([a, b], i) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / tileU)), k = i * 4
    pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1])
    uv.push(0, 0, n, 0, n, vRep, 0, vRep)
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** bidang datar berbentuk poligon (dengan lubang) pada ketinggian y; up = menghadap atas, selain itu menghadap bawah. UV = koordinat dunia */
export function capGeo(outer: Pt[], holes: Pt[][], y: number, up = true) {
  const s = up ? -1 : 1
  const shape = new THREE.Shape(outer.map(([x, z]) => new THREE.Vector2(x, s * z)))
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, s * z))))
  const g = new THREE.ShapeGeometry(shape)
  g.rotateX(up ? -Math.PI / 2 : Math.PI / 2)
  g.translate(0, y, 0)
  return g
}

/** letak dan putaran balok tabrakan untuk satu ruas dinding */
export function runBox([a, b]: [Pt, Pt]) {
  return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, half: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) }
}

const place = (g: THREE.BufferGeometry, a: Pt, ang: number, x = 0, y = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(-ang).setPosition(a[0] + Math.cos(ang) * x, y, a[1] + Math.sin(ang) * x))

/**
 * Deret lengkung sungguhan (bukan tekstur) di sepanjang ruas: tiap petak selebar ±`bay` m berupa dinding setebal `depth`
 * dengan bukaan lengkung setengah lingkaran, ditambah bingkai lengkung (untuk warna emas) dan titik gantung lentera.
 * Petak dibagi sama seperti `arcadeColumns`, jadi kaki lengkung jatuh tepat di tiang.
 */
export function archBays(runs: [Pt, Pt][], H: number, bay: number, depth = 1.3, pier = 0.75) {
  const walls: THREE.BufferGeometry[] = [], rings: THREE.BufferGeometry[] = [], lanterns: [number, number, number][] = []
  for (const [a, b] of runs) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / bay)), w = len / n, ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    const r = w / 2 - pier, sy = Math.min(H - r - 1.7, H * 0.6)
    const wall = new THREE.Shape()
    wall.moveTo(0, 0); wall.lineTo(pier, 0); wall.lineTo(pier, sy); wall.absarc(w / 2, sy, r, Math.PI, 0, true); wall.lineTo(w - pier, 0); wall.lineTo(w, 0); wall.lineTo(w, H); wall.lineTo(0, H); wall.closePath()
    const ring = new THREE.Shape()
    ring.moveTo(w / 2 - r - 0.5, sy); ring.absarc(w / 2, sy, r + 0.5, Math.PI, 0, true); ring.lineTo(w / 2 + r, sy); ring.absarc(w / 2, sy, r, 0, Math.PI, false); ring.closePath()
    const gw = new THREE.ExtrudeGeometry(wall, { depth, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -depth / 2)
    const gr = new THREE.ExtrudeGeometry(ring, { depth: depth + 0.3, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -(depth + 0.3) / 2)
    for (let k = 0; k < n; k++) {
      walls.push(place(gw.clone(), a, ang, k * w)); rings.push(place(gr.clone(), a, ang, k * w))
      lanterns.push([a[0] + Math.cos(ang) * (k + 0.5) * w, sy + r - 1.5, a[1] + Math.sin(ang) * (k + 0.5) * w])
    }
  }
  return { wall: mergeGeometries(walls), ring: mergeGeometries(rings), lanterns }
}

/** balok memanjang di sepanjang ruas (pagar atap, pita hias): tinggi y0..y1, tebal `t` */
export function railGeo(runs: [Pt, Pt][], y0: number, y1: number, t: number) {
  return mergeGeometries(runs.map(([a, b]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    return place(new THREE.BoxGeometry(len + t, y1 - y0, t).translate(len / 2, 0, 0), a, ang, 0, (y0 + y1) / 2)
  }))
}

/** titik berjarak ±`step` m di sepanjang ruas (tiang pagar, lampu) */
export function alongRuns(runs: [Pt, Pt][], step: number): Pt[] {
  const out: Pt[] = []
  for (const [a, b] of runs) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  }
  return out
}
