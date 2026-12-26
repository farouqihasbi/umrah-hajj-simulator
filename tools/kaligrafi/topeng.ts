// Menulis kaligrafi kiswah: teks.json + LaylaThuluth.ttf (SIL OFL 1.1) -> out/<nama>.png (topeng putih, 3x ukuran `kotak`), dibaca tools/blender/kiswah.py.
//   bun tools/kaligrafi/topeng.ts            (memakai Google Chrome tanpa jendela, karena huruf Arab harus disambung oleh penyusun huruf)
// Teks disimpan apa adanya dari Tanzil; tanda waqaf tidak digambar, sama seperti di kiswah. Skrip berhenti bila ada huruf yang tidak ada di berkas hurufnya.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

type Teks = Record<string, { arab: string; kotak: [number, number]; baris: number }>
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
  const out: Record<string, string> = {}, S = 3, RAPAT = 92
  const c0 = document.createElement('canvas').getContext('2d')!; c0.direction = 'rtl'; c0.textAlign = 'center'; c0.font = '100px Layla'
  // lebar tinta, bukan lebar baris: ekor huruf bisa keluar dari lebar barisnya
  const ukur = (t: string) => { const m = c0.measureText(t), R = m.actualBoundingBoxRight, L = m.actualBoundingBoxLeft; return { width: L + R + 8, geser: (L - R) / 2, atas: m.actualBoundingBoxAscent + 4, bawah: m.actualBoundingBoxDescent + 4 } }
  // penjaga: kata yang tintanya jauh lebih sempit dari jumlah hurufnya berarti ada huruf yang hilang saat disambung
  const hilang = Object.entries(teks).flatMap(([k, t]) => t.arab.split(' ').filter((x) => ukur(x).width < 9 * x.replace(/[\u064b-\u0670]/g, '').length + 8).map((x) => `${k}: ${x} (${Math.round(ukur(x).width)})`))
  if (hilang.length) throw new Error('HURUF HILANG: ' + hilang.join(', '))
  for (const [nama, { arab, kotak, baris }] of Object.entries(teks)) {
    const W = kotak[0] * S, H = kotak[1] * S, w = arab.split(' ')
    // bagi kata ke `baris` baris selebar mungkin sama
    let best: string[] = [], lebar = Infinity
    const bagi = (i: number, sisa: number, l: string[]) => {
      if (sisa === 1) { const s = [...l, w.slice(i).join(' ')], m = Math.max(...s.map((x) => ukur(x).width)); if (m < lebar) { lebar = m; best = s } return }
      for (let j = i + 1; j <= w.length - sisa + 1; j++) { const x = w.slice(i, j).join(' '); if (ukur(x).width > lebar) break; bagi(j, sisa - 1, [...l, x]) }
    }
    bagi(0, Math.min(baris, w.length), [])
    const m = best.map(ukur), tinggi = m[0].atas + RAPAT * (best.length - 1) + m[m.length - 1].bawah
    // huruf setinggi kotak, dimampatkan mendatar paling banyak sampai 0,62 supaya tetap berbentuk Tsuluts
    const f = Math.min((H * 0.97) / tinggi, (W * 0.98) / lebar / 0.62), cv = document.createElement('canvas'); cv.width = W; cv.height = H
    const g = cv.getContext('2d')!; g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round'
    const y0 = (H - tinggi * f) / 2 + m[0].atas * f
    best.forEach((t, i) => {
      g.save(); g.translate(W / 2, y0 + i * RAPAT * f); g.scale(Math.min((W * 0.98) / m[i].width, f * 1.3), f)
      g.font = '100px Layla'; g.lineWidth = 3.6; g.fillText(t, m[i].geser, 0); g.strokeText(t, m[i].geser, 0); g.restore()
    })
    out[nama] = cv.toDataURL('image/png').split(',')[1]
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
