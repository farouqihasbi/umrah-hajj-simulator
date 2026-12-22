/**
 * Dimuat sebelum semua uji (lihat bunfig.toml). Store membaca localStorage sekali saat pertama kali dimuat,
 * jadi penyimpanan tiruan harus sudah ada sebelum berkas uji mana pun mengimpor store, apa pun urutan ujinya.
 */
const mem = new Map<string, string>()
;(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
}
