// Peta lift, tangga dan eskalator Masjidil Haram dari dua sumber angka: titik OpenStreetMap (docs/peta/lift-tangga-osm.json)
// dan tata letak permainan (config/). Jalankan ulang sesudah tata letak berubah: bun tools/peta/lift_tangga.ts
import { FAHD_HALL, HH, KA_EXT, MAIN_OUTER, MATAF_POLY, RING_OUTER } from '../../src/game/config/haram'
import { ESC_BLOCKS, escFootprint } from '../../src/game/config/haramEscalators'
import { KAABA_CORNERS, MASAA, fromMasaa } from '../../src/game/config/world'
import { bordesLuar, mezanin } from '../../src/game/config/fahd'
import { escLanes, flights } from '../../src/game/data/haramVertikal'
import { LIFTS } from '../../src/game/logic/haramLift'
import osm from '../../docs/peta/lift-tangga-osm.json'

type P = readonly number[]
const WARNA = { lift: '#1f5fbf', eskalator: '#c2560c', tangga: '#1d7a4a' } as const
const pts = (p: readonly P[]) => p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')
const poly = (p: readonly P[], isi: string, garis = '#b9b19c') => `<polygon points="${pts(p)}" fill="${isi}" stroke="${garis}" vector-effect="non-scaling-stroke"/>`
const masaa = [[MASAA.x0, MASAA.marwahZ - 10], [MASAA.x1, MASAA.marwahZ - 10], [MASAA.x1, MASAA.safaZ + 10], [MASAA.x0, MASAA.safaZ + 10]].map(([x, z]) => fromMasaa(x, z))
const denah = [poly(KA_EXT, '#ece8dc'), poly(FAHD_HALL, '#f1ead6'), poly(MAIN_OUTER, '#f1ead6'), poly(RING_OUTER, '#e9e0c6'), poly(MATAF_POLY, '#ffffff'), poly(masaa, '#e6ecf3'),
  ...ESC_BLOCKS.map((k) => poly(escFootprint(k), '#f1ead6')), poly(KAABA_CORNERS as readonly P[], '#26221c', '#26221c')].join('\n')

/** isi satu bingkai; `m` = meter per satuan gambar, supaya tebal garis dan huruf sama di kedua bingkai */
function isi(m: number, tulisan: [number, number, string, string?][], nomor: [number, number, number][]) {
  const garis = (p: readonly P[], w: string, t: number, putus = '') => `<polyline points="${pts(p)}" fill="none" stroke="${w}" stroke-width="${t * m}"${putus ? ` stroke-dasharray="${putus.split(' ').map((v) => +v * m).join(' ')}"` : ''}/>`
  const petak = ([x, z]: P, r: number, gaya: string) => `<rect x="${x - r}" y="${z - r}" width="${2 * r}" height="${2 * r}" ${gaya}/>`
  return [denah,
    ...escLanes().map((l) => garis([l.foot, l.top], WARNA.eskalator, 5)),
    ...flights().filter((f) => f.steps).map((f) => garis([f.bottom, f.top], WARNA.tangga, 7)),
    ...([1, -1] as const).flatMap((s) => [...mezanin(s).polys, ...bordesLuar(s).polys]).map((p) => poly(p, '#cfe0d2', '#cfe0d2')),
    ...LIFTS.map((l) => petak(l.at, Math.max(1.5, 5 * m), `fill="${WARNA.lift}"`)),
    // titik peta di atasnya, bertepi gelap: jaraknya dari benda permainan terbaca langsung
    ...osm.benda.map((b) => b.jenis === 'lift' ? petak(b.titik[0], 5 * m, `fill="none" stroke="${WARNA.lift}" stroke-width="${2 * m}"`) : garis(b.titik, b.jenis === 'eskalator' ? '#7d3300' : '#0c4526', 1.8, '5 3')),
    ...tulisan.map(([x, z, t, a = 'middle']) => `<text x="${x}" y="${z}" font-size="${13 * m}" text-anchor="${a}" fill="#4a4436">${t}</text>`),
    ...nomor.map(([x, z, n]) => `<circle cx="${x}" cy="${z}" r="${10 * m}" fill="#fff" stroke="#26221c" stroke-width="${1.4 * m}"/><text x="${x}" y="${z + 4.4 * m}" font-size="${12.5 * m}" font-weight="700" text-anchor="middle" fill="#26221c">${n}</text>`)].join('\n')
}
const bingkai = (x: number, y: number, w: number, h: number, kotak: [number, number, number, number], isinya: string) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${kotak.join(' ')}">${isinya}</svg><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#8d8672"/>`
const skala = (x: number, y: number, m: number, px: number) => `<path d="M${x} ${y}h${m / px}" stroke="#26221c" stroke-width="3"/><text x="${x}" y="${y - 7}" font-size="13">${m} m</text>`

const A: [number, number, number, number] = [-390, -425, 620, 740], mA = A[2] / 820, hA = A[3] / mA, B: [number, number, number, number] = [-262, 60, 160, 150], mB = B[2] / 700, hB = B[3] / mB
const besar = isi(mA, [[0, 26, 'Ka\'bah'], [34, 52, 'Mataf'], [-190, -190, 'Perluasan Raja Abdullah'], [-150, 60, 'Perluasan Raja Fahd'], [186, -110, 'Mas\'a'], [140, 125, 'Safa'], [70, -300, 'Marwah']],
  [[-205, 160, 1], [-88, 214, 2], [-236, 2, 2], [-112, 14, 3], [182, 12, 4], [146, -292, 5], [-335, 262, 6], [-120, -410, 6], [-345, -205, 6], [-55, -262, 7], [-20, 122, 8]])
const dekat = isi(mB, [[-233, 158, 'Gerbang Raja Fahd (79)'], [-172, 118, 'lorong tengah'], [-195, 139.5, 'lift'], [-179, 162, 'eskalator', 'start'], [-190, 148, 'tangga', 'start'], [-214, 113, 'tangga', 'start'], [-222, 92, 'eskalator', 'start']], [])
const W = 1600, H = Math.round(hA) + 130, y2 = 90 + hB + 45, kx = 875
const ket = (y: number, gambar: string, t: string) => `<g transform="translate(${kx} ${y})">${gambar}<text x="62" y="5" font-size="15">${t}</text></g>`
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Arial, sans-serif" fill="#26221c">
<rect width="${W}" height="${H}" fill="#fbf9f3"/>
<text x="30" y="44" font-size="26" font-weight="700">Lift, tangga dan eskalator Masjidil Haram</text>
<text x="30" y="70" font-size="15">Bentuk penuh: sudah dibangun di permainan. Garis putus dan kotak kosong: titik di OpenStreetMap. Utara di atas.</text>
${bingkai(30, 90, 820, hA, A, besar)}
${bingkai(kx, 90, 700, hB, B, dekat)}
${skala(690, 90 + hA - 18, 100, mA)}${skala(kx + 15, 90 + hB - 18, 20, mB)}
${ket(y2, `<rect x="14" y="-9" width="18" height="18" fill="${WARNA.lift}"/>`, 'Lift di permainan')}
${ket(y2 + 30, `<path d="M0 0h46" stroke="${WARNA.eskalator}" stroke-width="7"/>`, 'Eskalator di permainan')}
${ket(y2 + 60, `<path d="M0 0h46" stroke="${WARNA.tangga}" stroke-width="9"/>`, 'Tangga di permainan')}
<g transform="translate(340 0)">${ket(y2, `<rect x="14" y="-9" width="18" height="18" fill="none" stroke="${WARNA.lift}" stroke-width="2.5"/>`, 'Lift di OpenStreetMap')}
${ket(y2 + 30, '<path d="M0 0h46" stroke="#7d3300" stroke-width="2" stroke-dasharray="5 3"/>', 'Eskalator di OpenStreetMap')}
${ket(y2 + 60, '<path d="M0 0h46" stroke="#0c4526" stroke-width="2" stroke-dasharray="5 3"/>', 'Tangga di OpenStreetMap')}</g>
<text x="${kx}" y="${y2 + 104}" font-size="14">Nomor dijelaskan di docs/PETA-LIFT-TANGGA.md. Tinggi lantai atas ${HH.ring.toLocaleString('id')} m.</text>
<text x="30" y="${H - 14}" font-size="13">© kontributor OpenStreetMap (ODbL). Alat belajar, bukan peta evakuasi atau petunjuk resmi.</text>
</svg>
`
await Bun.write(new URL('../../docs/peta/lift-tangga.svg', import.meta.url), svg)
console.log(W, H, (svg.length / 1024).toFixed(0) + ' KB')
