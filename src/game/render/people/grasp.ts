/**
 * Tangan yang menggenggam batang, untuk shader kerumunan (people/Figures.tsx): jamaah lanjut usia yang bertongkat.
 * Angkanya sama dengan `KEPAL` dan `PALM_TONGKAT` di tools/blender/build_human.py; kesamaannya dengan klip `IdleL` karakter utama diuji (grasp.test.ts).
 */
export const GRASP = {
  /** tekuk pangkal jari, buku tengah, dan buku tengah kelingking (radian) */
  jari: 1.49, ruas: 0.84, kecil: 0.95,
  /** arah jempol saat santai dan saat menggenggam: [depan, luar, atas] */
  jempol: { dari: [0.044, 0, -0.081], ke: [0.45, -0.69, -0.5] },
  /** tekuk pergelangan supaya kepalannya mendatar di gagang tongkat */
  palm: 0.3,
} as const
/** sumbu dan sudut putaran jempol kanan, ruang model (x ke kiri badan, y atas, z depan) */
export function thumbTurn(): { axis: [number, number, number]; angle: number } {
  const v = ([d, l, a]: readonly number[]) => { const n = Math.hypot(d, l, a); return [-l / n, a / n, d / n] }
  const a = v(GRASP.jempol.dari), b = v(GRASP.jempol.ke), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n = Math.hypot(c[0], c[1], c[2])
  return { axis: [c[0] / n, c[1] / n, c[2] / n], angle: Math.atan2(n, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) }
}
/** gagang kursi roda (tools/blender/build_tahap4.py): letak tengah karetnya dari pusat kursi, arahnya, dan jarak pendorong di belakang pusat kursi */
export const CHAIR_GRIP = { at: [0.245, 0.9245, -0.345], dir: [0, 0.275, 1], behind: 0.72 } as const
/** koper beroda yang ditarik miring di belakang kanan: letak rodanya dari tubuh, kemiringan, dan letak gagangnya [atas, depan] pada koper itu sendiri */
export const LUGGAGE = { x: -0.285, y: 0.05, z: -0.92, tilt: 0.66, grip: [1.035, 0.06] } as const
