import * as THREE from 'three'
import type { Bx } from '../../config/madinah'

const TILE_W = 16, TILE_H = 14

/** Gabungkan banyak balok bangunan menjadi dua geometri (dinding dan atap) agar cukup dua draw call per bagian kota. */
export function mergeBoxes(list: Bx[]) {
  const wp: number[] = [], wn: number[] = [], wu: number[] = [], wc: number[] = [], wi: number[] = []
  const rp: number[] = [], rc: number[] = [], ri: number[] = []
  const col = new THREE.Color()
  const quad = (p: number[][], n: number[], uw: number, uh: number) => {
    const base = wp.length / 3
    const uv = [[0, 0], [uw, 0], [uw, uh], [0, uh]]
    for (let k = 0; k < 4; k++) { wp.push(...p[k]); wn.push(...n); wu.push(...uv[k]); wc.push(col.r, col.g, col.b) }
    wi.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  for (const b of list) {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, h = b.h
    col.set(b.color)
    const uw = b.w / TILE_W, ud = b.d / TILE_W, uh = h / TILE_H
    quad([[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], [0, 0, 1], uw, uh)
    quad([[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]], [0, 0, -1], uw, uh)
    quad([[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]], [1, 0, 0], ud, uh)
    quad([[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], [-1, 0, 0], ud, uh)
    const rb = rp.length / 3
    rp.push(x0, h, z1, x1, h, z1, x1, h, z0, x0, h, z0)
    for (let k = 0; k < 4; k++) rc.push(col.r * 0.86, col.g * 0.86, col.b * 0.86)
    ri.push(rb, rb + 1, rb + 2, rb, rb + 2, rb + 3)
  }
  const walls = new THREE.BufferGeometry()
  walls.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3))
  walls.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3))
  walls.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2))
  walls.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3))
  walls.setIndex(wi)
  const roofs = new THREE.BufferGeometry()
  roofs.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3))
  roofs.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3))
  roofs.setIndex(ri)
  roofs.computeVertexNormals()
  return { walls, roofs }
}
