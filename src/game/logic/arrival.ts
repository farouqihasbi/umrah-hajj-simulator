// Logika kedatangan di bandara (tanpa rendering): label bagasi dan koper di sabuk.
export interface BeltBag { id: number; tag: number; color: string }
export const BAG_COLORS = ['#3f5a72', '#7a2f2f', '#2f6b46', '#1c1b19', '#8a6a48', '#5b3f7a']

/** nomor label bagasi empat angka */
export const newTag = (rnd: () => number = Math.random): number => 1000 + Math.floor(rnd() * 9000)

/**
 * Koper yang lewat di sabuk: tepat satu berlabel `tag`, sisanya pengecoh.
 * Sebagian pengecoh sengaja mirip (dua angka tertukar) supaya label benar-benar dibaca.
 */
export function makeBelt(tag: number, n = 6): BeltBag[] {
  const own = tag % n, used = new Set<number>([tag]), d = String(tag).split('')
  const swap = (i: number, j: number) => { const c = [...d]; [c[i], c[j]] = [c[j], c[i]]; return Number(c.join('')) }
  const near = [swap(2, 3), swap(1, 2), swap(0, 3)].filter((v) => v >= 1000)
  return Array.from({ length: n }, (_, i) => {
    if (i === own) return { id: i, tag, color: BAG_COLORS[i % BAG_COLORS.length] }
    let t = near.shift() ?? 1000 + ((tag * 7 + i * 1373) % 9000)
    while (used.has(t)) t = 1000 + ((t + 617) % 9000)
    used.add(t)
    return { id: i, tag: t, color: BAG_COLORS[i % BAG_COLORS.length] }
  })
}

/** pemain mengambil koper `id`; benar hanya bila labelnya cocok */
export const claim = (belt: BeltBag[], id: number, tag: number): 'ok' | 'wrong' => (belt.find((b) => b.id === id)?.tag === tag ? 'ok' : 'wrong')
