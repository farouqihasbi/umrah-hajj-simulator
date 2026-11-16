// Membandingkan dua tangkapan layar: bun tools/browser-test/diff.mjs a.png b.png [x,y,lebar,tinggi]
// Kotak di argumen ketiga membatasi perbandingan ke satu daerah (misalnya tokoh pemain; kerumunan bergerak menurut jam nyata).
// Mencetak jumlah piksel yang berbeda (selisih kanal > 8), selisih terbesar, dan kotak pembatasnya.
import sharp from 'sharp'
const box = process.argv[4]?.split(',').map(Number)
const [a, b] = await Promise.all(process.argv.slice(2, 4).map((f) => (box ? sharp(f).extract({ left: box[0], top: box[1], width: box[2], height: box[3] }) : sharp(f)).removeAlpha().raw().toBuffer({ resolveWithObject: true })))
if (a.info.width !== b.info.width || a.info.height !== b.info.height) { console.log('ukuran berbeda'); process.exit(1) }
let n = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1
for (let i = 0; i < a.data.length; i += 3) {
  const d = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]))
  if (d > max) max = d
  if (d > 8) { n++; const p = i / 3, x = p % a.info.width, y = (p / a.info.width) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
}
console.log(`piksel berbeda: ${n} dari ${a.info.width * a.info.height}, selisih terbesar: ${max}` + (n ? `, kotak: ${x0},${y0}–${x1},${y1}` : ''))
