// Peta semua pintu bernomor Masjidil Haram (docs/peta/gerbang-osm.json, OpenStreetMap) di atas denah permainan: tingkat tiap pintu,
// dan mana yang sudah ada di permainan. Jalankan ulang sesudah gerbang berubah: bun tools/peta/gerbang.ts
import { FAHD_HALL, GATES, KA_EXT, MAIN_OUTER, MATAF_POLY, RING_OUTER } from '../../src/game/config/haram'
import { MEZ_DOORS } from '../../src/game/config/haramEscalators'
import { MEZ15, PINTU_TIMUR } from '../../src/game/config/pintuMasaa'
import { PINTU_SAYAP } from '../../src/game/config/pintuFahd'
import { PINTU_BAWAH } from '../../src/game/config/basemenFahd'
import { KAABA_CORNERS, MASAA, fromMasaa } from '../../src/game/config/world'
import osm from '../../docs/peta/gerbang-osm.json'

type P = readonly number[]
const TINGKAT: Record<string, [string, string]> = { '-1': ['#7b3fa0', 'lantai bawah (−1)'], '0': ['#1d7a4a', 'lantai dasar'], '0.5': ['#c2560c', 'mezanin'], '1': ['#1f5fbf', 'lantai satu'], '2': ['#0b7f8c', 'lantai dua'], '': ['#8b8474', 'tidak ditulis di peta'] }
const poly = (p: readonly P[], isi: string) => `<polygon points="${p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${isi}" stroke="#b9b19c" vector-effect="non-scaling-stroke"/>`
const masaa = [[MASAA.x0, MASAA.marwahZ - 10], [MASAA.x1, MASAA.marwahZ - 10], [MASAA.x1, MASAA.safaZ + 10], [MASAA.x0, MASAA.safaZ + 10]].map(([x, z]) => fromMasaa(x, z))
const denah = [poly(KA_EXT, '#ece8dc'), poly(FAHD_HALL, '#f1ead6'), poly(MAIN_OUTER, '#f1ead6'), poly(RING_OUTER, '#e9e0c6'), poly(FAHD_HALL, '#f6dfc0'), poly(MATAF_POLY, '#fff'), poly(masaa, '#e6ecf3'), poly(KAABA_CORNERS as readonly P[], '#26221c')].join('')
const ada: P[] = [...GATES.map((g) => g.pos), ...MEZ_DOORS]
/** pintu bernomor yang sudah dibangun; nomornya dicocokkan langsung, sebab letaknya bisa berselisih dari peta (docs/UKURAN.md) */
const NOMOR = new Set([...PINTU_TIMUR, ...PINTU_SAYAP, ...PINTU_BAWAH, MEZ15].map((p) => p.no)).add('16')
const dibangun = ([x, z]: P, no: string) => NOMOR.has(no) || ada.some(([a, b]) => Math.hypot(a - x, b - z) < 7)

function isi(m: number, huruf: number) {
  const pusat: P = [-40, -60]
  return denah + osm.pintu.map(({ no, titik, tingkat }) => {
    const [x, z] = titik, w = (TINGKAT[tingkat] ?? TINGKAT[''])[0], b = dibangun(titik, no), d = Math.hypot(x - pusat[0], z - pusat[1]), k = 13 * m
    return `<circle cx="${x}" cy="${z}" r="${5 * m}" fill="${b ? w : '#fff'}" stroke="${w}" stroke-width="${2.2 * m}"/><text x="${x + ((x - pusat[0]) / d) * k}" y="${z + ((z - pusat[1]) / d) * k + 3.5 * m}" font-size="${huruf * m}" text-anchor="middle" fill="${w}" font-weight="${b ? 700 : 500}">${no || 'S'}</text>`
  }).join('')
}
const bingkai = (x: number, y: number, w: number, h: number, k: number[], s: string) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${k.join(' ')}">${s}</svg><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#b9b19c"/>`
const A = [-395, -420, 580, 640], B = [-262, -30, 200, 235], hA = 860, wA = (A[2] / A[3]) * hA, wB = 700, hB = (B[3] / B[2]) * wB
const n = osm.pintu.filter((p) => dibangun(p.titik, p.no)).length
const ket = Object.values(TINGKAT).map(([w, t], i) => `<circle cx="${30 + (i % 6) * 215}" cy="${hA + 120}" r="6" fill="${w}"/><text x="${43 + (i % 6) * 215}" y="${hA + 125}" font-size="15">${t}</text>`).join('')
await Bun.write('docs/peta/gerbang.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1530 ${hA + 165}" font-family="Arial, sans-serif" fill="#26221c"><rect width="100%" height="100%" fill="#fffdf7"/>
<text x="20" y="38" font-size="26" font-weight="700">Pintu Masjidil Haram menurut peta, dan yang sudah ada di permainan</text>
<text x="20" y="66" font-size="15">Titik penuh = sudah ada di permainan (${n} dari ${osm.pintu.length}); titik kosong = belum. Kanan: sayap Raja Fahd (jingga muda) diperbesar. S = Bab As-Salam.</text>
${bingkai(20, 85, wA, hA, A, isi(A[2] / wA, 11))}${bingkai(wA + 40, 85, wB, hB, B, isi(B[2] / wB, 14))}${ket}
<text x="20" y="${hA + 152}" font-size="13" fill="#6b6454">© kontributor OpenStreetMap (ODbL). Denah: tata letak permainan. Nomor dan tingkat dicocokkan dengan peta UmrahCore; belum dicek di lapangan.</text></svg>\n`)
console.log(`${n} dari ${osm.pintu.length} pintu sudah ada`, osm.pintu.filter((p) => dibangun(p.titik, p.no)).map((p) => p.no || 'S').join(' '))
