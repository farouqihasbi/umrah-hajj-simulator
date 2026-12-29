// Menyusun docs/TINJAUAN.md dari data permainan: semua doa, hukum, urutan, dan penjelasan keagamaan yang dilihat pemain.
// Jalankan `bun run tinjauan` setiap kali materi berubah; uji tinjauan.test.ts gagal bila berkasnya tertinggal.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ADZAN, LAFAZ } from '../../src/game/data/adzan'
import { ARAHAN } from '../../src/game/data/arahan'
import { CATEGORIES, DUAS, DUA_LIST } from '../../src/game/data/duas'
import { FACILITIES } from '../../src/game/data/haramFacilities'
import { HARAM_SPOTS } from '../../src/game/data/haramInfo'
import { TALKS } from '../../src/game/data/hari1'
import { JELAJAH_STEPS } from '../../src/game/data/jelajah'
import { KB } from '../../src/game/data/kb'
import { KEDUDUKAN_LABEL, KESALAHAN, type Dalil } from '../../src/game/data/kesalahan'
import { LANDMARKS } from '../../src/game/data/landmarks'
import { stepsFor } from '../../src/game/data/madinahMission'
import { MIQAT_TALKS } from '../../src/game/data/miqat'
import { MW_TALKS } from '../../src/game/data/mw'
import { HAID, HAID_CASE, KEDUDUKAN_UMRAH, PANDUAN } from '../../src/game/data/panduan'
import { reviewText } from '../../src/game/data/review'
import { TL_TALKS } from '../../src/game/data/tl'
import { MK_SITES } from '../../src/game/data/ziarahMk'
import { NEXT_AFTER_TAWAF } from '../../src/game/logic/learn'

export const OUT = join(import.meta.dir, '../../docs/TINJAUAN.md')
export interface Item { kode: string; isi: string[]; sumber: string; status: string }
export interface Bagian { judul: string; ket: string; items: Item[] }
const BELUM = reviewText({ review: 'BELUM_DITINJAU' })
/** kalimat yang menyentuh ibadah, hukum, Nabi, atau sejarah Islam; langkah yang murni urusan perjalanan (kartu kamar, belanja) dilewati */
export const AGAMA = /ihram|tawaf|sa'i|tahallul|miqat|niat|doa|zikir|shalat|salam|wudhu|bersuci|suci|sunnah|sunah|wajib|rukun|dam\b|haid|talbiyah|haji|umrah|wukuf|mabit|jumrah|jamarat|kerikil|nafar|hadyu|kurban|mudik|ka'bah|hajar aswad|hijir|maqam|zamzam|safa|marwah|raudhah|makam|baqi|quba|uhud|kiblat|nabi|rasul|ﷺ|sahabat|hadis|hadits|qur|surah|ayat|ibadah|ziarah|syuhada|gua|masjid/i
/** misi ibadah dan ziarah selalu didaftar penuh; misi perjalanan hanya langkah yang menyentuh `AGAMA` */
const UTAMA: [string, string, string][] = [
  ['miqat', 'A-miqat', 'Persiapan miqat di Bir Ali'], ['jelajah', 'A-jelajah', 'Perjalanan kaki di Masjidil Haram'], ['interior', 'A-dalam', 'Pengenalan bagian dalam Masjidil Haram'], ['mwHaram', 'A-mutawwif', 'Mutawwif memimpin rombongan'],
  ['haji', 'A-haji', 'Haji'], ['nabawi', 'A-nabawi', 'Masjid Nabawi'], ['madinah', 'A-madinah', 'Ziarah Madinah'], ['quba', 'A-quba', 'Masjid Quba'], ['ziarahMd', 'A-ziarahmd', 'Ziarah sejarah Madinah'], ['ziarahMk', 'A-ziarahmk', 'Ziarah sejarah Makkah'],
]
const LAIN: [string, string][] = [['hari1', 'Hari pertama di Madinah'], ['tlQuba', 'Tour Leader ke Quba'], ['keMakkah', 'Perjalanan ke Makkah'], ['kereta', 'Kereta cepat'], ['zamzam', 'Tower Zamzam'], ['belanja', 'Belanja'], ['tibaJed', 'Tiba di Jeddah'], ['tibaMed', 'Tiba di Madinah']]

const dalil = (d: Dalil) => [d.arab, `*${d.latin}*`, `Artinya: ${d.arti}`]
const dua = (id?: string) => (id ? [`Doa yang ditampilkan: ${DUAS[id]?.title ?? id} (kode D-${id})`] : [])
type StepRow = NonNullable<ReturnType<typeof stepsFor>>[number]
const step = (awal: string, s: StepRow): Item => ({
  kode: `${awal}-${s.id}`, sumber: '-', status: BELUM,
  isi: [`**${s.text}**`, ...(s.card ? [`${s.card.title}: ${s.card.body}`, ...dua(s.card.dua)] : []), ...(s.female?.card || s.female?.text ? [`Untuk jamaah wanita: ${[s.female.text, s.female.card?.body].filter(Boolean).join('. ')}`] : [])],
})
const talks = (awal: string, t: typeof TALKS): Item[] => Object.entries(t).flatMap(([id, x]) => [
  { kode: `${awal}-${id}`, isi: [`**${x.name}**: ${x.open}`], sumber: '-', status: BELUM },
  ...x.options.map((o, i) => ({ kode: `${awal}-${id}-${i + 1}`, isi: [`**Tanya:** ${o.q}`, `**Jawab:** ${o.a}`], sumber: '-', status: BELUM })),
]).filter((x) => AGAMA.test(x.isi.join(' ')))

/** urutan umrah yang diterapkan permainan */
const URUTAN: [string, string][] = [
  ['ihram', 'Berihram di miqat: mandi atau bersuci, memakai pakaian ihram, lalu berniat umrah. Memakai kain saja belum berarti berihram.'],
  ['talbiyah', 'Membaca talbiyah sejak berihram dan mengulanginya di perjalanan.'],
  ['mulai', 'Tawaf dimulai sejajar Hajar Aswad, berlawanan arah jarum jam, Ka\'bah di sebelah kiri.'],
  ['tujuh', 'Tawaf tujuh putaran penuh di luar Hijir Ismail. Satu putaran dihitung saat kembali sejajar Hajar Aswad.'],
  ['hijir', 'Putaran yang memotong lewat dalam Hijir Ismail tidak dihitung dan diulang dari garis Hajar Aswad. Putaran lain yang sudah lengkap tetap dihitung.'],
  ['maqam', 'Shalat dua rakaat di belakang Maqam Ibrahim, atau di tempat lain bila padat.'],
  ['zamzam', 'Minum air Zamzam.'],
  ['safa', 'Sa\'i dimulai dari Safa. Safa ke Marwah satu lintasan, Marwah ke Safa satu lintasan, tujuh lintasan, berakhir di Marwah.'],
  ['marwah', 'Berjalan lebih dulu dari Marwah ke Safa tidak dihitung; hitungan pertama dimulai saat berangkat dari Safa.'],
  ['tahallul', 'Tahallul setelah sa\'i selesai: mencukur atau memendekkan rambut. Setelah itu larangan ihram berakhir.'],
]
/** butir yang paling perlu diputuskan pembimbing; penyusun tidak memilihkan jawabannya */
export const TANYA: [string, string][] = [
  ['D-niat', 'Lafaz niat mana yang dipakai rombongan Bapak/Ibu? Apakah lafaz di simulator sudah sesuai?'],
  ['S-hijir', 'Bila satu putaran memotong lewat Hijir Ismail, simulator meminta putaran itu saja yang diulang. Apakah ini yang diajarkan, atau ada ketentuan lain?'],
  ['S-mulaiMarwah', 'Bila sa\'i dimulai dari Marwah, simulator tidak menghitung lintasan pertama itu. Apakah sudah tepat?'],
  ['S-lewatMaqam', 'Shalat dua rakaat setelah tawaf ditulis sunnah menurut mazhab Syafi\'i, dengan catatan pendapat lain. Apakah penjelasannya cukup?'],
  ['H-1', 'Susunan rukun dan wajib umrah mengikuti mazhab Syafi\'i. Apakah susunan ini yang dipakai?'],
  ['P-tahallul', 'Berapa ukuran memotong rambut yang diajarkan untuk pria dan wanita?'],
  ['HD-alur-4', 'Untuk jamaah haid yang jadwal pulangnya sudah dekat, simulator hanya menyuruh bertanya kepada pembimbing. Apakah perlu ditambah penjelasan?'],
  ['D-zamzam', 'Hadis Zamzam dinilai berbeda-beda derajatnya oleh para ulama. Apakah tetap ditampilkan, dan dengan keterangan apa?'],
  ['D-hijau', 'Bacaan di antara lampu hijau bersumber dari atsar sahabat, bukan hadis Nabi. Apakah tetap ditampilkan?'],
  ['D-ziarahnabi', 'Lafaz salam di depan makam Rasulullah ﷺ mana yang dipakai rombongan?'],
]

export function bagian(): Bagian[] {
  const K = KEDUDUKAN_UMRAH, sH = reviewText(HAID), sK = reviewText(K)
  const steps = UTAMA.map(([mode, awal, judul]) => ({ judul, items: ((mode === 'jelajah' ? JELAJAH_STEPS : stepsFor(mode)) ?? []).map((s) => step(awal, s)) }))
  // langkah yang sama dipakai di beberapa misi: cukup ditinjau sekali
  const lihat = new Set<string>()
  const baru = (x: Item) => { const k = x.isi.join('|'); if (lihat.has(k)) return false; lihat.add(k); return true }
  const ibadah: Item[] = [], hajiS: Item[] = [], ziarah: Item[] = []
  for (const [i, s] of steps.entries()) (i < 4 ? ibadah : i === 4 ? hajiS : ziarah).push(...s.items.filter(baru))
  const lain = LAIN.flatMap(([mode]) => (stepsFor(mode) ?? []).map((s) => step(`A-${mode.toLowerCase()}`, s))).filter((x) => AGAMA.test(x.isi.join(' ')) && baru(x))
  return [
    { judul: 'Urutan umrah', ket: 'Urutan dan cara menghitung yang diterapkan permainan. Isinya mengikat aturan permainan, jadi mohon diperiksa lebih dulu.',
      items: URUTAN.map(([id, t], i) => ({ kode: `U-${id}`, isi: [`${i + 1}. ${t}`], sumber: 'Lihat bagian kesalahan, panduan, dan doa', status: BELUM }))
        .concat({ kode: 'U-pilihan', isi: ['Pilihan sesudah tawaf di Mode Latihan:', ...NEXT_AFTER_TAWAF.map((n) => `${n.teks}: ${n.salah ? `dijelaskan sebagai keliru (S-${n.salah})` : 'benar'}`)], sumber: '-', status: BELUM }) },
    { judul: 'Doa dan bacaan', ket: 'Semua bacaan di buku doa.', items: CATEGORIES.flatMap((c) => DUA_LIST.filter((d) => d.category === c.id).map((d) => ({
      kode: `D-${d.id}`, isi: [`**${d.title}** (${c.label})`, d.arabic, `*${d.latin}*`, `Artinya: ${d.meaning}`, d.specific ? 'Ditampilkan sebagai bacaan khusus tempat atau waktu ini' : 'Ditampilkan sebagai lafaz atau zikir umum'], sumber: d.source, status: reviewText(d) }))) },
    { judul: 'Adzan', ket: 'Lafaz dan jawaban yang tampil saat adzan berkumandang. Suara rekamannya juga perlu didengarkan pembimbing.', items: [
      ...LAFAZ.map((l, i) => ({ kode: `AZ-${i + 1}`, isi: [`${l.kali} kali${l.hanya ? ', hanya Subuh' : ''}`, l.arab, `*${l.latin}*`, `Artinya: ${l.arti}`, ...(l.jawab ? [`Jawaban: ${l.jawab.arab}`, `*${l.jawab.latin}*`, `Artinya: ${l.jawab.arti}`] : [])], sumber: l.jawab ? `${ADZAN.sumber}; jawaban: ${ADZAN.sumberJawab}` : ADZAN.sumber, status: reviewText(ADZAN) })),
      { kode: 'AZ-jawab', isi: [`**Cara menjawab**: ${ADZAN.menjawab}`], sumber: ADZAN.sumberJawab, status: reviewText(ADZAN) }, { kode: 'AZ-pendapat', isi: [`**Perbedaan pendapat**: ${ADZAN.pendapat}`], sumber: ADZAN.sumber, status: reviewText(ADZAN) }, { kode: 'AZ-catatan', isi: [ADZAN.catatan], sumber: '-', status: reviewText(ADZAN) },
    ] },
    { judul: 'Rukun, wajib, dan sunnah umrah', ket: 'Ditampilkan di layar "Panduan pria dan wanita".', items: [
      ['Rukun', K.rukun.join('; ')], ['Wajib', K.wajib.join('; ')], ['Sunnah', K.sunnah.join('; ')], ['Akibat bila tertinggal', K.akibat.join(' ')], ['Perbedaan pendapat', K.pendapat],
    ].map(([a, b], i) => ({ kode: `H-${i + 1}`, isi: [`**${a}**: ${b}`], sumber: K.sumber, status: sK })) },
    { judul: 'Kesalahan dan cara memperbaikinya', ket: 'Muncul saat pemain keliru.', items: KESALAHAN.map((k) => ({
      kode: `S-${k.id}`, isi: [`**${k.judul}**`, k.keliru, `Kedudukan: ${KEDUDUKAN_LABEL[k.kedudukan]}. ${k.akibat}`, `Cara memperbaiki: ${k.perbaikan}`, ...(k.pendapat ? [`Perbedaan pendapat: ${k.pendapat}`] : []), ...dalil(k.dalil)],
      sumber: `${k.dalil.sumber}. Rujukan: ${k.rujukan}`, status: reviewText(k) }))
      .concat(Object.entries(ARAHAN).map(([id, a]) => ({ kode: `R-${id}`, isi: [`**${a.title}**: ${a.body}`], sumber: `Lihat ${a.terkait}`, status: BELUM }))) },
    { judul: 'Panduan pria dan wanita', ket: '', items: PANDUAN.map((p) => ({ kode: `P-${p.id}`, isi: [`**${p.tahap}**`, `Pria: ${p.pria}`, `Wanita: ${p.wanita}`], sumber: p.sumber, status: reviewText(p) })) },
    { judul: 'Haid dan nifas', ket: 'Penjelasan umum; keadaan pribadi selalu diarahkan kepada pembimbing.', items: [
      { kode: 'HD-boleh', isi: [`**Tetap boleh**: ${HAID.boleh.join('; ')}`], sumber: HAID.dalil.map((d) => d.sumber).join('; '), status: sH },
      { kode: 'HD-tidak', isi: [`**Ditunda sampai suci**: ${HAID.tidak.join('; ')}`], sumber: HAID.dalil[0].sumber, status: sH },
      ...HAID.alur.map((a, i) => ({ kode: `HD-alur-${i + 1}`, isi: [`**${a.bila}**: ${a.lakukan}`], sumber: '-', status: sH })),
      ...HAID.dalil.map((d, i) => ({ kode: `HD-dalil-${i + 1}`, isi: dalil(d), sumber: d.sumber, status: sH })),
      { kode: 'HD-pendapat', isi: [`**Perbedaan pendapat**: ${HAID.pendapat}`], sumber: '-', status: sH },
      { kode: 'HD-latihan', isi: [`**Latihan**: ${HAID_CASE.cerita}`, ...HAID_CASE.pilihan.map((p) => `${p.teks}: ${p.benar ? 'benar' : 'belum tepat'}.${p.jawab ? ` ${p.jawab}` : ' (penjelasan S-haid)'}`), HAID_CASE.lanjut], sumber: '-', status: sH },
    ] },
    { judul: 'Penjelasan pembimbing di permainan', ket: 'Dipakai pendamping, mutawwif, tanya jawab, dan soal latihan. Kunci jawaban soal diambil dari kalimat di bagian ini.', items: KB.flatMap((t) => {
      const status = reviewText(t), sumber = [...new Set(t.duas.map((d) => DUAS[d].source))].join('; ') || '-'
      return [
        { kode: `M-${t.id}`, isi: [`**${t.topic}**: ${t.summary}`], sumber, status },
        ...t.points.map((p, i) => ({ kode: `M-${t.id}-${i + 1}`, isi: [p], sumber: '-', status })),
        ...t.qa.map((q) => ({ kode: `T-${q.id}`, isi: [`**Tanya:** ${q.q}`, `**Jawab:** ${q.a}`], sumber: '-', status })),
      ]
    }) },
    { judul: 'Langkah umrah dan pengenalan Masjidil Haram', ket: 'Teks langkah, kartu, titik informasi, dan jawaban mutawwif.', items: [
      ...ibadah, ...HARAM_SPOTS.map((s) => ({ kode: `I-${s.id}`, isi: [`**${s.title}**: ${s.body}`, ...dua(s.dua)], sumber: '-', status: BELUM })),
      // titik informasi zona interior (data/haramFacilities.ts): nama tempat, fungsi dan adabnya
      ...FACILITIES.filter((f) => f.info).map((f) => ({ kode: `F-${f.id}`, isi: [`**${f.name}**: ${f.info!.fungsi}`, `Adab: ${f.info!.adab}`, ...dua(f.info!.dua)], sumber: '-', status: BELUM })), ...talks('J-miqat', MIQAT_TALKS), ...talks('J-mutawwif', MW_TALKS)] },
    { judul: 'Haji', ket: 'Alur haji baru dilengkapi di Tahap 4, jadi bagian ini boleh ditinjau belakangan.', items: hajiS },
    { judul: 'Madinah, ziarah, dan sejarah', ket: 'Kisah hanya ditampilkan sebagai narasi. Terjemahan Arab dan Inggris teks sejarah perlu diperiksa bersama teks Indonesianya.', items: [
      ...ziarah,
      ...MK_SITES.flatMap((s) => [{ kode: `Z-${s.zone}`, isi: [`**${s.name}**: ${s.board}`], sumber: '-', status: BELUM }, { kode: `Z-${s.zone}-gua`, isi: [`**${s.cave}**: ${s.atCave}`], sumber: '-', status: BELUM }]),
      ...LANDMARKS.filter((l) => AGAMA.test(l.desc) || l.sections).flatMap((l) => [
        { kode: `L-${l.id}`, isi: [`**${l.name}**: ${l.desc}`], sumber: '-', status: BELUM },
        ...(l.sections ?? []).map((s, i) => ({ kode: `L-${l.id}-${i + 1}`, isi: [`**${s.title.id}**: ${s.body.id}`, s.body.ar, s.body.en], sumber: 'Disebut di dalam teks', status: BELUM })),
      ]),
      ...talks('J-hari1', TALKS), ...talks('J-tl', TL_TALKS)] },
    { judul: 'Kalimat ibadah di misi perjalanan', ket: 'Hanya langkah yang menyebut ibadah atau tempat ibadah.', items: lain },
  ]
}

const sel = (s: string) => s.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|').trim()
export function tinjauan(): string {
  const b = bagian(), semua = b.flatMap((x) => x.items), selesai = semua.filter((x) => x.status !== BELUM).length
  return `# Daftar tinjauan pembimbing manasik

Berkas ini disusun otomatis dari data permainan dengan \`bun run tinjauan\`. Jangan mengubah tabelnya langsung: jawaban pembimbing dicatat di data, lalu berkas ini dibuat ulang.

**${semua.length} butir, ${selesai} sudah ditinjau.** Selama belum ditinjau, permainan menampilkan label "${BELUM}".

## Cara mengisi

1. Mulai dari "Pertanyaan utama", lalu bagian 1 sampai 6. Itu inti ibadah umrah. Bagian lain boleh menyusul.
2. Pada tiap butir, beri tanda di kolom **Benar** atau **Perlu diubah**. Tulis perbaikan, sumber, atau pendapat yang dipakai di kolom **Catatan**.
3. Tulis nama peninjau dan tanggal di bawah ini. Cukup sebut kodenya bila menjawab lewat pesan, misalnya "D-niat perlu diubah: …".
4. Status di permainan hanya diubah pemilik proyek berdasarkan jawaban ini.

Nama peninjau: ______________________  Tanggal: ______________

Sumber ditulis sebagaimana tercatat di permainan. Nomor hadis dan kutipan belum dicocokkan ulang dengan kitabnya, jadi mohon ikut diperiksa. Tanda "-" berarti sumber belum dicantumkan.

## Pertanyaan utama

| Kode | Pertanyaan | Jawaban |
|---|---|---|
${TANYA.map(([k, t]) => `| ${k} | ${sel(t)} | |`).join('\n')}

${b.map((x, i) => `## ${i + 1}. ${x.judul}

${x.ket ? `${x.ket}\n\n` : ''}| Kode | Materi | Sumber | Status | Benar | Perlu diubah | Catatan |
|---|---|---|---|---|---|---|
${x.items.map((t) => `| ${t.kode} | ${t.isi.map(sel).join('<br>')} | ${sel(t.sumber)} | ${t.status} | ☐ | ☐ | |`).join('\n')}`).join('\n\n')}
`
}

if (import.meta.main) {
  const t = tinjauan(), lama = existsSync(OUT) ? readFileSync(OUT, 'utf8') : ''
  writeFileSync(OUT, t)
  console.log(lama === t ? 'docs/TINJAUAN.md sudah sesuai' : `docs/TINJAUAN.md ditulis: ${bagian().map((b) => `${b.judul} ${b.items.length}`).join(', ')}`)
}
