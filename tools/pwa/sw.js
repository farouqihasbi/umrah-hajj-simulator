// Service worker: membuat simulator tetap terbuka saat sinyal lemah atau hilang.
// Templat ini diisi `tools/pwa/build-sw.mjs` sesudah `next build`; hasilnya out/sw.js. Jangan ubah out/sw.js langsung.
/** berkas yang wajib ada supaya permainan bisa dibuka */
const INTI = /*INTI*/[]
/** model 3D dan huruf: disimpan sesudah permainan terbuka, lewat pesan "simpan" */
const MODEL = /*MODEL*/[]
const CACHE = 'manasik-v1'
/** halaman pembuka dan permainan */
const HALAMAN = ['/', '/app']
/** sinyal lemah: halaman dari jaringan ditunggu paling lama sekian milidetik, lalu memakai simpanan */
const TUNGGU = 3000

const ada = async (c, url) => !!(await c.match(url))
async function simpan(c, url, cache) {
  const r = await fetch(url, cache ? { cache } : undefined)
  if (!r.ok || r.redirected) throw new Error(`${url}: ${r.status}`)
  await c.put(url, r)
}
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE)
  await Promise.all(INTI.filter((u) => !HALAMAN.includes(u)).map(async (u) => { if (!u.startsWith('/_next/static/') || !(await ada(c, u))) await simpan(c, u) }))
  // halaman disimpan paling akhir: ia hanya boleh menunjuk ke berkas yang sudah tersimpan
  for (const u of HALAMAN) await simpan(c, u, 'reload')
})()))
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE), pakai = new Set([...INTI, ...MODEL].map((u) => new URL(u, self.location.origin).href))
  for (const k of await c.keys()) if (!pakai.has(k.url)) await c.delete(k)
  await self.clients.claim()
})()))
let jalan = null
self.addEventListener('message', (e) => {
  if (e.data !== 'simpan' && e.data !== 'status') return
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), semua = [...INTI, ...MODEL]
    const kabar = async () => {
      let n = 0
      for (const u of semua) if (await ada(c, u)) n++
      for (const w of await self.clients.matchAll({ includeUncontrolled: true })) w.postMessage({ jenis: 'simpanan', n, dari: semua.length })
    }
    if (e.data === 'simpan') {
      // satu per satu, supaya tidak merebut sinyal dari permainan
      jalan ??= (async () => { for (const u of MODEL) if (!(await ada(c, u))) { try { await simpan(c, u); await kabar() } catch { /* dicoba lagi pada kunjungan berikutnya */ } } })().finally(() => { jalan = null })
      await jalan
    }
    await kabar()
  })())
})
self.addEventListener('fetch', (e) => {
  const { request: r } = e, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== self.location.origin || r.headers.has('range')) return
  if (r.mode === 'navigate') {
    if (!HALAMAN.includes(u.pathname)) return
    // jaringan dulu supaya versi baru langsung terpakai; simpanan bila jaringan gagal atau terlalu lama
    e.respondWith((async () => {
      const c = await caches.open(CACHE), jaringan = fetch(r)
      jaringan.catch(() => {})
      const lama = await c.match(u.pathname)
      if (!lama) return jaringan
      const waktu = new Promise((ok) => setTimeout(() => ok(null), TUNGGU))
      const h = await Promise.race([jaringan.catch(() => null), waktu])
      return h && h.status < 500 ? h : lama
    })())
    return
  }
  // alamat yang memuat sidik isinya tidak pernah berubah: simpanan dulu
  if (u.pathname.startsWith('/_next/static/') || u.searchParams.has('v')) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), s = await c.match(r.url)
      if (s) return s
      const h = await fetch(r)
      if (h.ok) e.waitUntil(c.put(r.url, h.clone()))
      return h
    })())
    return
  }
  // logo, ikon, manifes: jaringan dulu, simpanan bila gagal
  if (INTI.includes(u.pathname)) e.respondWith(fetch(r).catch(async () => (await (await caches.open(CACHE)).match(u.pathname)) ?? Response.error()))
})
