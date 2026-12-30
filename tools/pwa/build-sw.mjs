// Dijalankan sesudah `next build`: menulis out/sw.js dengan daftar berkas yang perlu disimpan di perangkat.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = join(import.meta.dirname, '../..'), out = join(root, 'out')
const jalan = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? jalan(join(d, f.name)) : [join(d, f.name)]))
const url = (p) => '/' + relative(out, p).replaceAll('\\', '/')
const semua = jalan(out).map(url)
const sidik = (p) => createHash('sha256').update(readFileSync(join(out, p))).digest('hex').slice(0, 10)

const kode = semua.filter((u) => u.startsWith('/_next/static/') && /\.(js|css)$/.test(u))
const huruf = semua.filter((u) => u.startsWith('/_next/static/') && u.endsWith('.woff2'))
const lain = semua.filter((u) => /^\/(assets\/brand|icons)\//.test(u) || u === '/manifest.webmanifest')
// hanya satu versi sulaman kiswah yang tampil (config/kaligrafi.ts), jadi versi lainnya tidak ikut diunduh ke perangkat
const lepas = readFileSync(join(root, 'src/game/config/kaligrafi.ts'), 'utf8').includes('KALIGRAFI_DIPERIKSA: boolean = true') ? /kiswah_kosong/ : /kiswah_(tulis|tenun)/
// gambar halaman pembuka dan sampul film bab tidak diperlukan untuk bermain, jadi tidak ikut disimpan untuk mode tanpa sinyal
const model = semua.filter((u) => !/^\/assets\/(beranda|bab)\//.test(u) && /^\/assets\/.*\.(glb|webp)$/.test(u) && !lepas.test(u)).map((u) => `${u}?v=${sidik(u)}`)
const inti = ['/', '/app', ...kode, ...huruf, ...lain]

const isi = readFileSync(join(root, 'tools/pwa/sw.js'), 'utf8')
  .replace('/*INTI*/[]', () => JSON.stringify(inti)).replace('/*MODEL*/[]', () => JSON.stringify(model))
// sidik kedua halaman membuat sw.js berubah setiap kali isi situs berubah
writeFileSync(join(out, 'sw.js'), `// ${sidik('index.html')} ${sidik('app.html')}\n${isi}`)
const mb = (l) => (l.reduce((n, u) => n + statSync(join(out, u === '/' ? 'index.html' : u === '/app' ? 'app.html' : u.split('?')[0])).size, 0) / 1e6).toFixed(1)
console.log(`sw.js: ${inti.length} berkas inti (${mb(inti)} MB), ${model.length} model (${mb(model)} MB)`)
