// Menulis kaligrafi kiswah: teks.json + LaylaThuluth.ttf (SIL OFL 1.1) -> out/<nama>.png (topeng putih, 3x ukuran `kotak`), dibaca tools/blender/kiswah.py.
//   bun tools/kaligrafi/topeng.ts            (memakai Google Chrome tanpa jendela, karena huruf Arab harus disambung oleh penyusun huruf)
// Teks disimpan apa adanya dari Tanzil; tanda waqaf tidak digambar, sama seperti di kiswah. Skrip berhenti bila ada huruf yang tidak ada di berkas hurufnya.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

type Teks = Record<string, { arab: string; kotak: [number, number]; baris: number; cincin?: number }>
const D = import.meta.dir, teks: Teks = JSON.parse(readFileSync(join(D, 'teks.json'), 'utf8'))
const font = readFileSync(join(D, 'LaylaThuluth.ttf')), bersih = (t: string) => t.replace(/[\u06d6-\u06ed]/g, '').replace(/\s+/g, ' ').trim()
  .replace(/\u0644\u0644\u0647(?![\u064b-\u0652])/g, '\u0644\u0644\u0651\u064e\u0647')      // berkas huruf ini menghilangkan lafaz Allah yang tanpa harakat: beri syaddah dan fathah

/** semua kode huruf yang ada di berkas huruf (tabel cmap format 4) */
function huruf(b: Buffer) {
  const n = b.readUInt16BE(4), ada = new Set<number>(); let c = 0
  for (let i = 0; i < n; i++) if (b.toString('latin1', 12 + i * 16, 16 + i * 16) === 'cmap') c = b.readUInt32BE(20 + i * 16)
  for (let i = 0; i < b.readUInt16BE(c + 2); i++) {
    const s = c + b.readUInt32BE(c + 8 + i * 8); if (b.readUInt16BE(s) !== 4) continue
    const k = b.readUInt16BE(s + 6)
    for (let j = 0; j < k; j += 2) { const ujung = b.readUInt16BE(s + 14 + j), awal = b.readUInt16BE(s + 16 + k + j); for (let q = awal; q <= ujung && q < 0xffff; q++) ada.add(q) }
  }
  return ada
}
const ada = huruf(font), kurang = Object.entries(teks).flatMap(([k, t]) => [...bersih(t.arab)].filter((c) => !ada.has(c.codePointAt(0)!)).map((c) => `${k}: U+${c.codePointAt(0)!.toString(16)}`))
if (kurang.length) { console.error('HURUF TIDAK ADA:', kurang.join(', ')); process.exit(1) }

/** dijalankan di dalam Chrome */
async function tulis(teks: Teks) {
  await document.fonts.load('100px Layla', 'الله')
  const out: Record<string, string> = {}, S = 3
  const c0 = document.createElement('canvas').getContext('2d')!; c0.direction = 'rtl'; c0.textAlign = 'center'; c0.font = '100px Layla'
  // lebar tinta, bukan lebar baris: ekor huruf bisa keluar dari lebar barisnya
  const ukur = (t: string) => { const m = c0.measureText(t), R = m.actualBoundingBoxRight, L = m.actualBoundingBoxLeft; return { width: L + R + 8, geser: (L - R) / 2, atas: m.actualBoundingBoxAscent + 4, bawah: m.actualBoundingBoxDescent + 4 } }
  // penjaga: kata yang tintanya jauh lebih sempit dari jumlah hurufnya berarti ada huruf yang hilang saat disambung
  const hilang = Object.entries(teks).flatMap(([k, t]) => t.arab.split(' ').filter((x) => ukur(x).width < 9 * x.replace(/[\u064b-\u0670]/g, '').length + 8).map((x) => `${k}: ${x} (${Math.round(ukur(x).width)})`))
  if (hilang.length) throw new Error('HURUF HILANG: ' + hilang.join(', '))
  // tinta tiap kata pada huruf F piksel, ditebalkan `jeda` piksel; asal kotaknya di ujung kanan garis dasar
  const F = 48, jeda = 1.6, papan = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.direction = 'rtl'; g.textAlign = 'right'; g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round'; return g }
  const tinta = (t: string) => {
    const m = c0.measureText(t), k = F / 100, kr = c0.measureText(t).actualBoundingBoxRight, kl = m.actualBoundingBoxLeft
    const w = Math.ceil((kr + kl + 8) * k) + 6, up = Math.ceil((m.actualBoundingBoxAscent + 4) * k) + 3, h = up + Math.ceil((m.actualBoundingBoxDescent + 4) * k) + 3
    const g = papan(w, h); g.textAlign = 'center'; g.translate(w / 2 + ((kl - kr) / 2) * k, up); g.scale(k, k); g.font = '100px Layla'; g.lineWidth = 3.6 + (2 * jeda) / k; g.fillText(t, 0, 0); g.strokeText(t, 0, 0)
    const d = g.getImageData(0, 0, w, h).data, isi = new Uint8Array(w * h); for (let i = 0; i < isi.length; i++) isi[i] = d[i * 4 + 3] > 90 ? 1 : 0
    return { t, w, h, up, isi, geser: (kl - kr) / 2 }
  }
  type Kata = ReturnType<typeof tinta>
  /**
   * `n` baris yang dibaca biasa: kanan ke kiri, atas ke bawah. Kata dibagi supaya baris terpanjang sependek mungkin, tiap baris diratakan dengan jarak antarkata,
   * dan tiap baris diturunkan sampai tintanya (termasuk harakat) tidak menyentuh baris di atasnya. Kata tidak ditumpuk zigzag seperti Tsuluts jali,
   * karena urutan ayatnya bisa salah dibaca.
   */
  const susun = (kata: Kata[], n: number) => {
    const sela = F * 0.2, lebar = (q: Kata[]) => q.reduce((p, x) => p + x.w, 0) + sela * (q.length - 1); let best: Kata[][] = [], w = Infinity
    const bagi = (sisa: Kata[], m: number, l: Kata[][]) => {
      if (m === 1) { const q = [...l, sisa], p = Math.max(...q.map(lebar)); if (p < w) { w = p; best = q } return }
      for (let j = 1; j <= sisa.length - m + 1 && lebar(sisa.slice(0, j)) < w; j++) bagi(sisa.slice(j), m - 1, [...l, sisa.slice(0, j)])
    }
    bagi(kata, n, []); w = Math.ceil(w)
    const letak: { x: number; y: number }[] = [], T = Math.ceil(F * 3 * n), g = new Uint8Array(w * T); let atas = 0, h = 0
    best.forEach((q, i) => {
      const longgar = q.length > 1 ? Math.min((w - lebar(q)) / (q.length - 1), F * 0.7) : 0, up = Math.max(...q.map((k) => k.up)); let x = w - (w - lebar(q) - longgar * (q.length - 1)) / 2
      const p = q.map((k) => { x -= k.w; const at = Math.max(0, Math.round(x)); x -= sela + longgar; return { k, x: at, d: up - k.up } })
      const kena = (y: number) => p.some(({ k, x: px, d }) => { for (let r = 0; r < k.h; r++) for (let c = 0; c < k.w; c++) if (k.isi[r * k.w + c] && g[(y + d + r) * w + px + c]) return true; return false })
      let y = i ? atas + Math.round(F * 0.6) : 0; while (kena(y)) y++
      p.forEach(({ k, x: px, d }) => { for (let r = 0; r < k.h; r++) for (let c = 0; c < k.w; c++) if (k.isi[r * k.w + c]) g[(y + d + r) * w + px + c] = 1; letak.push({ x: px, y: y + d }); h = Math.max(h, y + d + k.h) })
      atas = y
    })
    return { letak, w, h }
  }
  for (const [nama, { arab, kotak, baris, cincin }] of Object.entries(teks)) {
    const W = kotak[0] * S, H = kotak[1] * S, kata = arab.split(' ').map(tinta), g = papan(W, H); g.textAlign = 'center'; g.font = '100px Layla'; g.lineWidth = 3.6
    const gores = (k: Kata) => { g.fillText(k.t, k.geser, 0); g.strokeText(k.t, k.geser, 0) }
    if (cincin) {
      // melingkar: tiap kata tetap utuh dan hanya diputar, kepala huruf ke luar, mulai dari atas berlawanan arah jarum jam
      const naik = Math.max(...kata.map((k) => k.up)), turun = Math.max(...kata.map((k) => k.h - k.up)), sela = F * 0.16, pita = (W / 2) * (1 - cincin), jumlah = kata.reduce((q, k) => q + k.w + sela, 0)
      const f = Math.min(pita / (naik + turun), (2 * Math.PI * (W / 2)) / (jumlah + 2 * Math.PI * naik * 0.8)), r = W / 2 - naik * f, lingkar = 2 * Math.PI * (r + naik * f * 0.2), sisa = (lingkar / f - jumlah) / kata.length
      let u = 0
      for (const k of kata) { const q = -((u + (k.w + sela + sisa) / 2) * f * 2 * Math.PI) / lingkar; g.save(); g.translate(W / 2, H / 2); g.rotate(q); g.translate(0, -r); g.scale((f * F) / 100, (f * F) / 100); gores(k); g.restore(); u += k.w + sela + sisa }
    } else {
      let best = { f: 0, s: susun(kata, 1) }
      for (let n = 1; n <= Math.min(baris, kata.length); n++) { const s = susun(kata, n), f = Math.min(W / s.w / 0.88, H / s.h); if (f > best.f) best = { f, s } }
      // huruf hanya boleh dilebarkan atau dimampatkan sedikit supaya bidangnya terisi
      const { f, s } = best, fx = Math.min(f * 1.22, W / s.w), kx = (W - s.w * fx) / 2, ky = (H - s.h * f) / 2
      kata.forEach((k, i) => { const p = s.letak[i]; g.save(); g.translate(kx + (p.x + k.w / 2) * fx, ky + (p.y + k.up) * f); g.scale((fx * F) / 100, (f * F) / 100); gores(k); g.restore() })
    }
    out[nama] = g.canvas.toDataURL('image/png').split(',')[1]
  }
  return out
}

const prof = mkdtempSync(join(tmpdir(), 'topeng-')), port = 9700 + Math.floor(Math.random() * 200)
const isi = Object.fromEntries(Object.entries(teks).map(([k, t]) => [k, { ...t, arab: bersih(t.arab) }]))
writeFileSync(join(prof, 'hal.html'), `<meta charset="utf8"><style>@font-face{font-family:Layla;src:url(data:font/ttf;base64,${font.toString('base64')})}</style><script>window.kerja=()=>(${tulis})(${JSON.stringify(isi)})</script>`)
const chrome = Bun.spawn([process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', `file:///${join(prof, 'hal.html').replaceAll('\\', '/')}`], { stdout: 'ignore', stderr: 'ignore' })
try {
  let url = ''
  for (let i = 0; i < 60 && !url; i++) { await Bun.sleep(300); url = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x: { url: string }) => x.url.includes('hal.html'))?.webSocketDebuggerUrl ?? '').catch(() => '') }
  await Bun.sleep(1500)                                      // halaman selesai dimuat dulu; sambungan yang dibuat saat berpindah halaman terputus
  const ws = new WebSocket(url); await new Promise((r) => (ws.onopen = r))
  const hasil: Record<string, string> = await new Promise((ok, gagal) => {
    ws.onmessage = (e) => { const d = JSON.parse(String(e.data)), r = d.result; if (!r || r.exceptionDetails) gagal(new Error(JSON.stringify(d))); else ok(r.result.value) }
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: '(async () => { while (!window.kerja) await new Promise((r) => setTimeout(r, 50)); return kerja() })()', awaitPromise: true, returnByValue: true } }))
  })
  mkdirSync(join(D, 'out'), { recursive: true })
  for (const [k, v] of Object.entries(hasil)) writeFileSync(join(D, 'out', `${k}.png`), Buffer.from(v, 'base64'))
  console.log(Object.keys(hasil).length, 'topeng ditulis')
} finally { chrome.kill() }
