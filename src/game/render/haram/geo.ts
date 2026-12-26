import * as THREE from 'three'
import { FAHD, FAHD_HALL, toFahd, type Pt } from '../../config/haram'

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

/**
 * bidang lantai atau plafon sayap Raja Fahd: UV-nya dihitung di kerangka sayap, supaya tekstur yang berulang tiap 9 satuan (pola satu petak
 * bangunan lama) tepat berulang tiap satu petak kisi 5 m sayap dan searah dengannya, dengan tiang di sudut petak
 */
export function fahdCapGeo(y: number, up = true, poly: Pt[] = FAHD_HALL) {
  const g = capGeo(poly, [], y, up), pos = g.getAttribute('position'), uv = g.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) { const [a, b] = toFahd(pos.getX(i), pos.getZ(i)); uv.setXY(i, (a / FAHD.step + 0.5) * 9, ((b - FAHD.row0) / FAHD.step) * 9) }
  uv.needsUpdate = true
  return g
}

/** letak dan putaran balok tabrakan untuk satu ruas dinding */
export function runBox([a, b]: [Pt, Pt]) {
  return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, half: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) }
}
