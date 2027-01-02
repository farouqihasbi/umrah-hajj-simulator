import * as THREE from 'three'
import { ARM_SWING, caneStep, strideLength } from './gait'

/**
 * Tangan yang menggenggam batang, untuk shader kerumunan (people/Figures.tsx): jamaah lanjut usia yang bertongkat.
 * Angkanya sama dengan `KEPAL`, `PALM_TONGKAT` dan `ELDER` di tools/blender/build_human.py; kesamaannya dengan klip karakter utama diuji (grasp.test.ts).
 */
export const GRASP = {
  /** tekuk pangkal jari bersama, lalu buku tengah tiap jari (radian) */
  jari: 1.252, telunjuk: 1.06, tengah: 1.22, manis: 0.91, kecil: 0.42,
  /** arah tulang telapak jempol dan jempol dari buku pangkalnya, saat santai lalu saat menggenggam: [depan, luar, atas] */
  jempol: [[25, -1, -32], [27, -22, -21]], ibu: [[19, 1, -49], [-27, -32, -30]],
  /** tekuk pergelangan saat berdiri bertongkat supaya kepalannya mendatar */
  palm: 0.45,
} as const
/** putaran kedua ruas jempol kanan, ruang model (x ke kiri badan, y atas, z depan): sumbu dan sudut */
export const THUMB = (() => {
  const v = ([d, l, a]: readonly number[]) => new THREE.Vector3(-l, a, d).normalize(), turn = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(a, b)
  const base = turn(v(GRASP.jempol[0]), v(GRASP.jempol[1])), tip = turn(v(GRASP.ibu[0]), v(GRASP.ibu[1]).applyQuaternion(base.clone().invert()))
  return [base, tip].map((q) => { const angle = 2 * Math.acos(Math.min(1, q.w)), k = Math.sin(angle / 2); return { axis: [q.x / k, q.y / k, q.z / k] as [number, number, number], angle } })
})()

/** lengan kanan yang bertongkat: condong badan, lengan atas dan siku saat berdiri; ujung tongkat pada pose diam model [atas, depan]; tinggi pusat ujungnya saat menapak dan tinggi angkatnya */
export const CANE = { lean: 0.22, arm: -0.3, elbow: -0.42, tip: [-0.0326, 0.0073], floor: 0.012, lift: 0.045 } as const
type YZ = readonly [number, number]
export interface ArmPivots { hip: YZ; shoulder: YZ; elbow: YZ; wrist: YZ }
const turnYZ = (p: YZ, c: YZ, a: number): YZ => { const y = p[0] - c[0], z = p[1] - c[1], k = Math.cos(a), s = Math.sin(a); return [c[0] + y * k - z * s, c[1] + y * s + z * k] }
/** letak ujung tongkat [atas, depan] untuk sudut lengan atas, siku dan pergelangan; rumusnya sama dengan shader */
export const caneTip = (r: ArmPivots, arm: number, elbow: number, palm: number): YZ =>
  turnYZ(turnYZ(turnYZ(turnYZ(CANE.tip, r.wrist, palm), r.elbow, elbow), r.shoulder, arm), r.hip, CANE.lean)
/**
 * Siku dan pergelangan kanan supaya ujung tongkat tepat di lantai: diam selama menapak, lalu diangkat dan dipindah ke depan bersama ayunan kaki kiri (`caneStep` di gait.ts).
 * `phase` = fase langkah (kaki kiri paling depan pada setengah pi); `k` = besar langkah, 0 = berdiri. Sama dengan `tancap` di build_human.py.
 */
export function caneArm(r: ArmPivots, phase: number, k: number): { elbow: number; palm: number } {
  const length = strideLength(k), step = caneStep(phase / (Math.PI * 2) - 0.25), arm = CANE.arm - ARM_SWING * k * Math.sin(phase)
  const z = caneTip(r, CANE.arm, CANE.elbow, GRASP.palm)[1] + length * step.fwd, y = CANE.floor + CANE.lift * Math.min(1, length / 0.5) * step.up
  let a: number = CANE.elbow, b: number = GRASP.palm
  for (let i = 0; i < 10; i++) {
    const e = caneTip(r, arm, a, b), da = caneTip(r, arm, a + 1e-4, b), db = caneTip(r, arm, a, b + 1e-4)
    const p = (da[0] - e[0]) / 1e-4, q = (db[0] - e[0]) / 1e-4, s = (da[1] - e[1]) / 1e-4, t = (db[1] - e[1]) / 1e-4, D = p * t - q * s, ey = y - e[0], ez = z - e[1]
    const step = (v: number) => Math.max(-0.2, Math.min(0.2, v)); a += step((ey * t - q * ez) / D); b += step((p * ez - s * ey) / D)
  }
  return { elbow: a, palm: b }
}
/** `caneArm` sepanjang satu langkah, dihitung sekali untuk tiap besar langkah lalu dibaca halus menurut fasenya */
export function caneWalk(r: ArmPivots, k: number, n = 64): (phase: number) => { elbow: number; palm: number } {
  const T = Array.from({ length: n }, (_, i) => caneArm(r, (i / n) * Math.PI * 2, k)), o = { elbow: 0, palm: 0 }
  return (phase) => {
    const u = (((phase / (Math.PI * 2)) % 1) + 1) % 1 * n, i = Math.floor(u) % n, f = u - Math.floor(u), a = T[i], b = T[(i + 1) % n]
    o.elbow = a.elbow + (b.elbow - a.elbow) * f; o.palm = a.palm + (b.palm - a.palm) * f; return o
  }
}
/** gagang kursi roda (tools/blender/build_tahap4.py): letak tengah karetnya dari pusat kursi, arahnya, dan jarak pendorong di belakang pusat kursi */
export const CHAIR_GRIP = { at: [0.245, 0.9245, -0.345], dir: [0, 0.275, 1], behind: 0.72 } as const
/** koper beroda yang ditarik miring di belakang kanan: letak rodanya dari tubuh, kemiringan, dan letak gagangnya [atas, depan] pada koper itu sendiri */
export const LUGGAGE = { x: -0.285, y: 0.05, z: -0.92, tilt: 0.66, grip: [1.035, 0.06] } as const
