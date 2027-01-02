import LANGKAH from '../../data/langkah.json'

/**
 * Langkah kaki kerumunan: tumit mendarat, telapak rata, tumit terangkat, ujung kaki menolak, lalu kaki diayun. Sudutnya dihitung tools/blender/langkah.py (rumus yang sama dengan klip
 * tokoh) dan disimpan sebagai deret Fourier. Selama menapak telapaknya mundur secepat badannya maju, jadi tidak tergelincir; karena itu fase langkah dihitung dari jarak yang ditempuh.
 * `p` = bagian langkah kaki itu (0 = tumit mendarat); `k` = besar langkah (1 = langkah penuh 1,25 m, 0 = berdiri), semua sudut dikalikan `k`.
 */
const TAU = Math.PI * 2, { paha, lutut, telapak } = LANGKAH
/** bagian waktu satu kaki menapak */
export const STANCE = LANGKAH.tapak
/** ayunan lengan (radian) pada langkah penuh */
export const ARM_SWING = 0.42
const sum = (F: number[], p: number) => { let v = F[0]; for (let s = 1, i = 1; i < F.length; s++, i += 2) v += F[i] * Math.cos(TAU * p * s) + F[i + 1] * Math.sin(TAU * p * s); return v }
/** paha (+ ke depan), tekuk lutut, dan miring telapak (+ ujung kaki naik), radian */
export const legAngles = (p: number, k: number) => ({ thigh: sum(paha, p) * k, knee: Math.max(0, sum(lutut, p) * k), foot: sum(telapak, p) * k })
/** sendi dan telapak pada pose diam: [ke depan, atas] dari pinggul; sama dengan langkah.py */
const KNEE = [0.008, -0.41], SHIN = [-0.03, -0.39], SOLE = [[-0.046, -0.085], [0.14, -0.071], [0.207, -0.081]], REST = 0.885
/** letak tumit, pangkal jari, ujung kaki terhadap pinggul [ke depan, tinggi dari lantai] bila pinggulnya setinggi saat berdiri */
export function sole(p: number, k: number): [number, number][] {
  const { thigh: t, knee, foot: f } = legAngles(p, k), turn = (v: number[], a: number) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)]
  const a = turn(KNEE, t), b = turn(SHIN, t - knee)
  return SOLE.map((v) => { const c = turn(v, f); return [a[0] + b[0] + c[0], REST + a[1] + b[1] + c[1]] })
}
/** turunnya badan (m) supaya kaki yang paling rendah tepat di lantai; `phase` radian, kaki kiri paling depan pada setengah pi */
export function bodyDrop(phase: number, k: number): number {
  const p = phase / TAU - 0.25; let low = 9
  for (const q of [p, p + 0.5]) for (const v of sole(q, k)) low = Math.min(low, v[1])
  return low
}
/** panjang satu langkah ganda (m) untuk besar langkah `k` */
export const strideLength = (k: number) => LANGKAH.panjang * k
/** besar langkah untuk laju `v` (m/dtk): makin cepat makin panjang, paling besar `max` (kain panjang membatasi langkah), sepertiga lebih bila mengejar pemain */
export const strideFor = (v: number, max: number) => Math.min(max * (1 + 0.35 * Math.min(1, Math.max(0, v - 1.5))), Math.max(0.22, Math.sqrt(v / 1.25)))
/** paling banyak dua langkah ganda per detik: yang melaju lebih cepat dari itu tidak dipaksa berderap */
export const MAX_RATE = 2

/**
 * klip berjalan tokoh: laju (m/dtk) pada kecepatan putar 1 = panjang langkah ganda dibagi lama klipnya (build_human.py), dan besar langkahnya untuk ayunan kain.
 * Akhiran R = berkain panjang, F = jalan cepat (laju pemain)
 */
export const CLIP_PACE: Record<string, { v: number; k: number }> = {
  WalkL: { v: 0.66 / (32 / 30), k: 0.5 }, Push: { v: 1, k: 0.75 }, PushR: { v: 1, k: 0.7 }, Jog: { v: 2.5 / (16 / 30), k: 1.35 }, JogR: { v: 2.1 / (14 / 30), k: 1.25 },
  ...Object.fromEntries(['Walk', 'CarryBag', 'PullSuitcase'].flatMap((n) => [[n, { v: 1.25, k: 0.9 }], [n + 'R', { v: 1.15, k: 0.8 }], [n + 'F', { v: 1.65 / (16 / 30), k: 1.25 }], [n + 'RF', { v: 1.45 / 0.5, k: 1.15 }]])),
}
/** batas kecepatan putar klip: lebih cepat dari ini kakinya tampak berderap, jadi sisanya dibiarkan tergelincir */
const CLIP_RATE = { slow: 0.5, fast: 1.9, run: 1.35 }
export const clipRate = (name: string, v: number) => { const c = CLIP_PACE[name]; return c ? Math.max(CLIP_RATE.slow, Math.min(/^Jog|F$/.test(name) ? CLIP_RATE.run : CLIP_RATE.fast, v / c.v)) : 1 }
/** jalan biasa di bawah `brisk`, jalan cepat sampai `run`, di atasnya berlari kecil; `hold` menahan pilihan sebelumnya supaya tidak berganti-ganti di ambangnya */
export const PACE_STEP = { brisk: 1.9, run: 4, hold: 0.2 }
export function paceOf(v: number, before: 0 | 1 | 2): 0 | 1 | 2 {
  const { brisk, run, hold } = PACE_STEP
  return v > run + (before === 2 ? -hold : hold) ? 2 : v > brisk + (before >= 1 ? -hold : hold) ? 1 : 0
}

/** keadaan langkah satu orang, dimajukan menurut perpindahannya */
export interface Walk { x: number; z: number; t: number; v: number; k: number; phase: number }
export const newWalk = (phase = 0): Walk => ({ x: NaN, z: NaN, t: 0, v: 0, k: 0, phase })
/** `t` = waktu (detik); `size` = tinggi orangnya terhadap model; `walking` = boleh melangkah */
export function advance(w: Walk, x: number, z: number, t: number, walking: boolean, max: number, size = 1): Walk {
  const dt = t - w.t, d = Math.hypot(x - w.x, z - w.z); w.x = x; w.z = z
  if (!(dt > 0)) { if (dt < 0) w.t = t; return w }
  w.t = t
  // baru tampil, dipindahkan, atau lama tidak diperbarui: bukan langkah
  if (!(d < 1.2) || dt > 0.6) { w.v = 0; w.k = 0; return w }
  w.v += (d / dt - w.v) * Math.min(1, dt * 8)
  const goal = walking && w.v > 0.08 ? strideFor(w.v / size, max) : 0
  w.k += (goal - w.k) * Math.min(1, dt * 7); if (!goal && w.k < 0.02) w.k = 0
  if (w.k > 0) w.phase = (w.phase + TAU * Math.min(d / (strideLength(Math.max(w.k, goal)) * size), MAX_RATE * dt)) % TAU
  return w
}

const g = (v: number) => v.toFixed(4)
const series = (F: number[]) => `${g(F[0])}${[1, 2, 3, 4].map((s) => ` + ${g(F[s * 2 - 1])} * c${s} + ${g(F[s * 2])} * s${s}`).join('').replace(/\+ -/g, '- ')}`
/** rumus yang sama untuk shader: `legWalk(c, s)` -> (paha, lutut, miring telapak) pada langkah penuh; c, s = cosinus dan sinus bagian langkah kaki itu */
export const GAIT_GLSL = `vec3 legWalk(float c1, float s1) {
  float c2 = c1 * c1 - s1 * s1, s2 = 2. * c1 * s1, c3 = c2 * c1 - s2 * s1, s3 = s2 * c1 + c2 * s1, c4 = c2 * c2 - s2 * s2, s4 = 2. * c2 * s2;
  return vec3(${series(paha)}, max(0., ${series(lutut)}), ${series(telapak)});
}`

/** ujung tongkat sepanjang langkah kaki kiri `p`: letak ke depan (bagian dari panjang langkah) dan tinggi angkatnya (0-1). Menapak lalu mundur secepat telapak, kemudian diayun ke depan */
export const CANE_STANCE = 0.52
export function caneStep(p: number): { fwd: number; up: number } {
  const c = CANE_STANCE, q = (((p - 0.04) % 1) + 1) % 1
  if (q <= c) return { fwd: c / 2 - q, up: 0 }
  const u = (q - c) / (1 - c), m = -(1 - c)
  return { fwd: (2 * u ** 3 - 3 * u ** 2 + 1) * (-c / 2) + (u ** 3 - 2 * u ** 2 + u) * m + (3 * u ** 2 - 2 * u ** 3) * (c / 2) + (u ** 3 - u ** 2) * m, up: 16 * (u * (1 - u)) ** 2 }
}
