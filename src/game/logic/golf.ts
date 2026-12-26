/** kereta golf di lajur tawaf atap: letaknya di sepanjang lajur (meter), semuanya searah */
export const CART = { /** m/detik (perkiraan: sedikit lebih cepat dari jalan kaki) */ v: 2, /** jarak antarpusat yang dijaga ke kereta di depan dan ke orang */ headway: 8, /** setengah lebar lajur yang dianggap terhalang orang */ side: 2.2 } as const

/** satu langkah waktu: tiap kereta maju kecuali kereta di depannya, atau orang yang berada di lajur pada `person`, lebih dekat dari `headway` */
export function cartStep(s: number[], dt: number, len: number, person: number | null): number[] {
  const ahead = (a: number, b: number) => (((b - a) % len) + len) % len
  return s.map((a, i) => (s.some((b, j) => j !== i && ahead(a, b) < CART.headway) || (person !== null && ahead(a, person) < CART.headway) ? a : (a + CART.v * dt) % len))
}
