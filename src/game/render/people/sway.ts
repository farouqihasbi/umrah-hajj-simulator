/**
 * Ayunan kain saat berjalan, dihitung di shader dari fase langkah orangnya; dipakai tokoh (fabric.ts) dan kerumunan (Figures.tsx).
 * Kain bawah (izar, gamis, abaya) tertinggal di belakang kaki yang sedang maju, menggembung ke depan di sisi kaki yang menapak, dan berlipat-lipat yang merambat.
 * Kain atas (rida, kerudung) hanya berkibar sedikit di tepinya. Semua geseran mengarah ke luar badan, jadi kainnya tidak masuk ke kaki. Bentuknya PERKIRAAN, bukan simulasi kain.
 */
export type Drape = 'bawah' | 'atas'
const LOWER = new Set(['izar', 'robe_m', 'robe_f']), UPPER = /^(rida|hijab)/
export const drapeOf = (node: string): Drape | null => (LOWER.has(node) ? 'bawah' : UPPER.test(node) ? 'atas' : null)
/** simpangan terbesar (m) di tepi bawah kain pada langkah penuh: tertinggal karena laju, tertinggal karena ayunan kaki, dan tinggi lipatan */
export const SWAY = { bawah: { top: 0.92, hem: 0.08, drag: 0.028, leg: 0.036, fold: 0.01 }, atas: { top: 1.24, hem: 0.84, drag: 0.02, leg: 0.01, fold: 0.006 } } as const
const f = (v: number) => v.toFixed(4)
/**
 * `swayAt(p, n, w)`: p, n = titik dan arahnya pada pose diam (+z depan, +x kiri); w = (sinus, cosinus fase langkah) dikali besar langkah, sama dengan `aSwing.xy`.
 * Mengubah p dan n sekaligus supaya lipatannya ikut mendapat cahaya.
 */
export const swayGlsl = (d: Drape) => {
  const s = SWAY[d]
  return `void swayAt(inout vec3 p, inout vec3 n, vec2 w) {
  float k = length(w); if (k < .01 || p.y > ${f(s.top)}) return;
  float u = clamp((${f(s.top)} - p.y) / ${f(s.top - s.hem)}, 0., 1.), e = u * u * (1.6 - .6 * u), de = -(3.2 * u - 1.8 * u * u) / ${f(s.top - s.hem)};
  // sisi kiri mengikuti kaki kiri; lajunya sebanding dengan cosinus fase
  float side = smoothstep(-.09, .09, p.x) * 2. - 1., lag = -(${f(s.drag)} * k + ${f(s.leg)} * side * w.y), away = smoothstep(-.15, .55, n.z * sign(lag));
  float a = atan(p.x, p.z) * ${d === 'bawah' ? '6' : '9'}. + p.y * ${d === 'bawah' ? '7' : '16'}., r = length(p.xz), wave = sin(a) * w.y + cos(a) * w.x, slope = cos(a) * w.y - sin(a) * w.x;
  vec3 q = vec3(0., 0., lag * away * e) + vec3(n.x, 0., n.z) * ${f(s.fold)} * (wave + .8 * k) * e;
  n = normalize(n - vec3(p.z, 0., -p.x) / max(r, .05) * (${f(s.fold * (d === 'bawah' ? 6 : 9))} * slope * e / max(r, .05)) - vec3(0., 1., 0.) * (n.z * lag * away * de + ${f(s.fold)} * (${d === 'bawah' ? '7' : '16'}. * slope * e + (wave + .8 * k) * de)));
  p += q;
}
`
}
