import { AISLES, FAHD, FAHD_ESC, FAHD_HALL, FAHD_NAVE_END, GATES, HH, MAIN_OUTER, MATAF_POLY, RING, RING_ROOF, RING_SIDES, distPoly, distSeg, fromFahd, hallCells, inFahd, inPoly, toFahd, underRoof, upperWingCells, type HallCol, type Pt } from '../config/haram'
import { INNER_ESC, INNER_FOOT, innerAt, roofWells } from '../config/haramEscalators'
import { MEN_ROWS, PRAYER_SECTORS, SAF_GAP, WOMEN_FROM, sectorAngle, sectorHalf, type PrayerSector } from '../config/haramPrayer'
import { zoneOf, type ZoneId } from '../config/haramZones'
import { MASAA, MASAA_ANGLE, MASAA_MID_X, ROUTE_TO_SAFA, fromMasaa, toMasaa } from '../config/world'
import { DECOR, hallLamps, nearIncline, nearLift, nearRide } from './haramDecor'
import { FACILITIES, FACILITY_SIZE } from './haramFacilities'
import { INTERIOR, UPPER_Y } from './interior'
import { HARAM_NAV } from './haramNav'
import { SAI_END_OPEN, WHEEL_HALF } from './saiCrowd'

/**
 * Penataan modul interior Masjidil Haram (public/assets/buildings/interior_haram.glb; bentuknya dari tools/rhino/interior.py dan
 * tools/blender/build_interior_haram.py). Data murni tanpa React supaya bisa diuji. Semua modul diulang dengan instancing dan
 * dikelompokkan per zona (config/haramZones.ts).
 * LETAK, JUMLAH DAN UKURANNYA PENATAAN SIMULASI menurut foto rujukan (referensi/interior/SUMBER.md, docs/UKURAN.md), bukan denah resmi.
 */
/** `g`: kisi asal benda (0 = bangunan lama, deret sejajar sisi cincin; 1 = sayap Raja Fahd, bentang 5 m), menentukan modul yang dipakai */
export interface Placed { p: [number, number, number]; ry?: number; s?: [number, number, number]; g?: 0 | 1 }
/** bentang lengkungan dan petak plafon tiap kisi (bangunan lama: jarak antarderet; sepanjang sisi cincin sedikit berbeda, lihat RING_SIDES) */
export const SPAN = [RING.row, FAHD.step] as const
/** putaran modul sayap Raja Fahd yang membentang ke arah baris (i) dan ke arah kolom (j) */
const RY1 = [-FAHD.ang, Math.PI / 2 - FAHD.ang] as const
/** putaran modul di sebuah tiang: di bangunan lama mengikuti sisi cincinnya */
export const ryOf = (c: HallCol, dir: 0 | 1) => (c.g ? RY1[dir] : -RING_SIDES[c.k!].ang + (dir ? Math.PI / 2 : 0))
const span = (a: HallCol, b: HallCol) => Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1])
const CELLS = hallCells(), COLS = CELLS.map((c) => c.p)
const ck = (g: number, i: number, j: number) => `${g}:${i}:${j}`
const mid = (...c: HallCol[]): Pt => [c.reduce((t, k) => t + k.p[0], 0) / c.length, c.reduce((t, k) => t + k.p[1], 0) / c.length]
/** benda tinggi (tangga, ramp, eskalator, lift) yang tidak boleh dilintasi lengkungan atau plafon berpanel */
export const tall = (x: number, z: number) => nearIncline(x, z, 2) || nearRide(x, z, DECOR.clear) || nearLift(x, z, 4.5)

export interface HallArch extends Placed { g: 0 | 1; /** kedua tiang penumpunya */ ends: [HallCol, HallCol]; /** 0 = ke arah baris, 1 = ke arah kolom */ dir: 0 | 1; /** balok datar, bukan lengkungan */ balok?: boolean }
/**
 * lengkungan di antara dua tiang yang bersebelahan di kisinya, pada ketinggian `y`. Bangunan lama: sejajar deret selalu lengkungan; ke arah Ka'bah berselang-seling dengan balok
 * datar cokelat, seperti di foto haram-00 dan haram-01 (petak mana yang berbalok tidak diketahui: PERKIRAAN)
 */
function archesOf(cells: HallCol[], y: number): HallArch[] {
  const at = new Map(cells.filter((c) => c.g).map((c) => [ck(c.g, c.i, c.j), c])), here = new Set(cells), out: HallArch[] = []
  for (const c of cells) for (const dir of [0, 1] as const) {
    // sayap: tetangga di kisinya; bangunan lama: tetangga di deretnya atau di deret berikutnya (bentangnya tidak selalu sama, jadi modulnya diskalakan)
    const n = c.g ? at.get(ck(c.g, c.i + 1 - dir, c.j + dir)) : c.nx?.[dir]
    if (!n || !here.has(n)) continue
    const [x, z] = mid(c, n)
    if (tall(x, z)) continue
    out.push(c.g ? { p: [x, y, z], ry: RY1[dir], g: 1, ends: [c, n], dir }
      : { p: [x, y, z], ry: -Math.atan2(n.p[1] - c.p[1], n.p[0] - c.p[0]), s: [span(c, n) / DECOR.grid, 1, 1], g: 0, ends: [c, n], dir, balok: dir === 1 && c.j % 2 !== 0 })
  }
  return out
}
/** kapital di awal lengkung, pada tiap tiang yang menumpu sedikitnya satu lengkungan */
function capitalsOf(cells: HallCol[], arches: HallArch[], y: number): Placed[] {
  const used = new Set<HallCol>()
  for (const { ends } of arches) for (const c of ends) used.add(c)
  return cells.filter((c) => used.has(c)).map((c) => ({ p: [c.p[0], y, c.p[1]], ry: ryOf(c, 0), g: c.g }))
}
export interface Coffer extends Placed { /** nomor tiang di awal petaknya */ bay: [number, number] }
/** plafon berpanel di tengah petak yang keempat sisinya berlengkung atau berbalok */
function coffersOf(cells: HallCol[], arches: HallArch[], y: number): Coffer[] {
  const at = new Map(cells.map((c) => [ck(c.g, c.i, c.j), c]))
  const id = new Map(cells.map((c, n) => [c, n])), arch = new Set(arches.map(({ ends: [c], dir }) => `${id.get(c)}:${dir}`)), has = (c: HallCol | undefined, dir: number) => !!c && arch.has(`${id.get(c)}:${dir}`)
  const out: Coffer[] = []
  for (const c of cells) {
    // bangunan lama: hanya petak siku (keempat tiangnya tiang biasa di sisi cincin yang sama); petak miring di garis bagi dibiarkan polos
    const e = c.g ? at.get(ck(c.g, c.i + 1, c.j)) : c.nx?.[0], s2 = c.g ? at.get(ck(c.g, c.i, c.j + 1)) : c.nx?.[1], d = c.g ? at.get(ck(c.g, c.i + 1, c.j + 1)) : e?.nx?.[1]
    if (!e || !s2 || !d || !has(c, 0) || !has(c, 1) || !has(s2, 0) || !has(e, 1)) continue
    if (!c.g && (s2.nx?.[0] !== d || [c, e, s2, d].some((q) => q.m || q.k !== c.k))) continue
    const [x, z] = mid(c, e, s2, d)
    if (!tall(x, z)) out.push(c.g ? { p: [x, y, z], ry: RY1[0], g: 1, bay: [c.i, c.j] } : { p: [x, y, z], ry: ryOf(c, 0), bay: [c.i, c.j], s: [span(c, e) / DECOR.grid, 1, span(c, s2) / DECOR.grid], g: 0 })
  }
  return out
}
let ARCHES: HallArch[] | null = null
/** lengkungan riwaq di antara dua tiang ruang salat yang bersebelahan (bangunan lama: ±5 m, modul 5,03 m yang diskalakan; sayap Raja Fahd: 5 m), termasuk balok datar bangunan lama */
export const hallArches = (): HallArch[] => (ARCHES ??= archesOf(CELLS, 0))
export const hallCapitals = (): Placed[] => capitalsOf(CELLS, hallArches(), 0)
/**
 * Batang tiang ruang salat, berputar searah kisinya. `kotak`: tiang persegi marmer kelabu. Foto rujukan menunjukkan tiang bulat dan persegi berdampingan, dan
 * sumber menyebut keduanya (bulat 0,81 m, persegi 0,93 m) tanpa denah; di sini tiang di tepi susunan (kurang dari empat lengkungan) persegi: PENATAAN SIMULASI.
 */
export function hallShafts(): (Placed & { g: 0 | 1; kotak: boolean })[] {
  const n = new Map<HallCol, number>()
  for (const { ends } of hallArches()) for (const c of ends) n.set(c, (n.get(c) ?? 0) + 1)
  return CELLS.map((c) => ({ p: [c.p[0], 0, c.p[1]], ry: ryOf(c, 0), g: c.g, kotak: (n.get(c) ?? 0) < 4 }))
}
export const hallCoffers = (): Coffer[] => coffersOf(CELLS, hallArches(), 0)

// ---------- lantai atas sayap Raja Fahd: lengkungan kisi 5 m setinggi ruangnya, dan sisi dalam tiga kubah ----------
/**
 * Ukuran lantai atas sayap (tools/rhino/interior.json): tinggi ruang dari lantai atas ke plafon, tinggi awal lengkung `riwaq5a`,
 * garis tengah tiang, dan ukuran sisi dalam kubah (`kubah`, dinaikkan setinggi pendentif muqarnasnya: tools/rhino/ukiran_lain.py). Tinggi lantai dasar 9,80 dari Saudipedia; awal lengkung 5,3 = tinggi tiang lantai atas 4,70
 * (koran Al-Jazirah, docs/UKURAN.md) ditambah kapital 0,6; sisanya PERKIRAAN.
 */
export const ATAS = { h: DECOR.ceil2 - UPPER_Y, spring: 6.2, spring0: 5.9, domeDrum: 3, domeTop: 11.9, domeWindows: 32 } as const
let UP_ARCHES: HallArch[] | null = null
/** lengkungan lantai atas sayap: di antara tiang kisi 5 m yang bersebelahan; di petak kubah hanya tepi petaknya yang berlengkung */
export const upperArches = (): HallArch[] => (UP_ARCHES ??= archesOf(upperWingCells(), UPPER_Y))
/** kapital lantai atas: modul yang sama dengan lantai dasar, digeser ke tinggi awal lengkung lantai atas */
export const upperCapitals = (): Placed[] => capitalsOf(upperWingCells(), upperArches(), UPPER_Y + ATAS.spring - ATAS.spring0)
/** plafon berpanel lantai atas: modul bentang 5 m lantai dasar, digeser ke plafon lantai atas; petak kubah dan bukaan ke atap dibiarkan terbuka */
export const upperCoffers = (): Placed[] => coffersOf(upperWingCells(), upperArches(), DECOR.ceil2 - HH.ceil).filter(({ p }) => roofWells().every((w) => !inPoly(p[0], p[2], w) && distPoly(p[0], p[2], w) > 2.5))
/** sisi dalam tiga kubah: berdiri di tepi bukaan plafon lantai atas, searah kisi sayap */
export const domeShells = (): Placed[] => FAHD.domes.map(([a, b]) => { const [x, z] = fromFahd(a, b); return { p: [x, DECOR.ceil2, z], ry: -FAHD.ang } })

// ---------- lorong gerbang: lengkung besar berpilar dan lampu gantung ----------
/** ukuran modul lengkung lorong (tools/rhino/interior.json): bentang antar-as pilar, lebar pilar, tebal dinding */
export const LORONG = { span: 12.4, pier: 1.2, depth: 1.1, step: 18, first: 14 } as const
const SOLID = FACILITIES.filter((f) => !f.drawn)
/** jarak titik ke tapak fasilitas di lantai itu (0 bila di dalam) */
export function facGap(x: number, z: number, lantai = 0) {
  let best = Infinity
  for (const f of SOLID) {
    if ((f.lantai ?? 0) !== lantai) continue
    const { w, d } = FACILITY_SIZE[f.kind], dx = x - f.pos[0], dz = z - f.pos[1], lx = dx * Math.cos(f.ry) - dz * Math.sin(f.ry), lz = dx * Math.sin(f.ry) + dz * Math.cos(f.ry)
    best = Math.min(best, Math.hypot(Math.max(0, Math.abs(lx) - w / 2), Math.max(0, Math.abs(lz) - d / 2)), Math.hypot(x - f.stand[0], z - f.stand[1]) - 0.6)
  }
  return best
}
const colGap = (x: number, z: number) => Math.min(...COLS.map(([a, b]) => Math.hypot(a - x, b - z)))
export interface AisleArch extends Placed { /** pusat kedua pilarnya */ piers: [Pt, Pt] }
/**
 * lengkung besar melintang di lorong bebas tiang tiap gerbang, tiap ±18 m, hanya di tempat kedua pilarnya bebas dari tiang, fasilitas, tangga
 * dan tepi Mataf. Tidak dipasang di sayap Raja Fahd: di sana lorong tengahnya diapit deret tiang dan lengkungan kisi 5 m itu sendiri.
 */
export function aisleArches(): AisleArch[] {
  const out: AisleArch[] = [], off = (LORONG.span - LORONG.pier) / 2, lamps = hallLamps()
  for (const [a, b] of AISLES) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n: Pt = [-u[1], u[0]]
    let last = -Infinity
    for (let d = LORONG.first; d < len; d += 1) {
      if (d - last < LORONG.step) continue
      const c: Pt = [a[0] + u[0] * d, a[1] + u[1] * d], piers = [-1, 1].map((k): Pt => [c[0] + n[0] * off * k, c[1] + n[1] * off * k]) as [Pt, Pt]
      // lorong di bawah teras berlangit-langit sendiri yang lebih rendah (config/lorongMataf.ts)
      const ok = piers.every(([x, z]) => underRoof(x, z) && !inPoly(x, z, RING_ROOF) && distPoly(x, z, RING_ROOF) > 3.6 && distPoly(x, z, MATAF_POLY) > 9 && distPoly(x, z, MAIN_OUTER) > 4 && colGap(x, z) > 2.3 && facGap(x, z) > 1.6 && !tall(x, z))
        && distPoly(c[0], c[1], MATAF_POLY) > 9 && !tall(c[0], c[1])
      // lorong lain yang bersilangan tidak boleh tertutup pilar
      const cross = AISLES.some(([p, q]) => (p !== a || q !== b) && piers.some(([x, z]) => distSeg(x, z, p, q) < 3.2))
      // lentera ruang salat yang tergantung di garis lengkung akan menembus dindingnya
      if (!ok || cross || piers.some(([x, z]) => inFahd(x, z)) || lamps.some(([x, z]) => distSeg(x, z, piers[0], piers[1]) < 2.4)) continue
      out.push({ p: [c[0], 0, c[1]], ry: Math.atan2(-n[1], n[0]), piers }); last = d
    }
  }
  return out
}
/** lampu gantung besar di tengah lorong, di tengah antara dua lengkung lorong yang berurutan */
export function aisleLamps(): Placed[] {
  const arches = aisleArches(), out: Placed[] = []
  for (let i = 0; i + 1 < arches.length; i++) {
    const p = arches[i].p, q = arches[i + 1].p, d = Math.hypot(q[0] - p[0], q[2] - p[2])
    if (d > LORONG.step * 1.6) continue
    const x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2
    // kedua lengkung harus di ruas lorong yang sama (lorong Gerbang Raja Fahd berbelok di batas sayap)
    if (!tall(x, z) && colGap(x, z) > 3 && AISLES.some(([u, v]) => distSeg(x, z, u, v) < 0.01)) out.push({ p: [x, HH.ceil, z] })
  }
  // lorong tengah sayap Raja Fahd: lampu gantung besar tiap tiga petak (15 m), sebaris dengan lentera ruang salat di kiri-kanannya
  const nave = AISLES.find(([, b]) => b === FAHD_NAVE_END)
  if (nave) {
    const [a, b] = nave, b0 = toFahd(a[0], a[1])[1], b1 = toFahd(b[0], b[1])[1]
    for (let m = -6; m <= 3; m++) {
      const t = (FAHD.row0 + 1.5 * FAHD.step + m * DECOR.wingStep - b0) / (b1 - b0), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t
      if (t > 0 && t < 1 && inFahd(x, z) && distPoly(x, z, FAHD_HALL) > 8 && !tall(x, z) && colGap(x, z) > 3) out.push({ p: [x, HH.ceil, z] })
    }
  }
  return out
}

// ---------- pemisah area salat pria dan wanita ----------
/** ukuran satu sekat kisi (modul `ih_sekat`) */
export const SEKAT = { w: 2.4, h: 1.65, d: 0.1, gap: 0.12, /** jarak bebas sekat dari sumbu tiang */ col: 1.05 } as const
/** jari-jari garis sekat sebuah zona salat: di tengah saf kosong antara saf pria terakhir dan saf wanita pertama */
export const screenRadius = (s: PrayerSector) => s.r0 + ((MEN_ROWS - 1 + WOMEN_FROM) / 2) * SAF_GAP
/**
 * Sekat kisi kayu di antara saf pria (depan) dan saf wanita (belakang), menghadap Ka'bah. Sekat tidak menutup kedua ujung busur,
 * jadi orang tetap bisa berpindah lewat tepi zona, dan sekat yang akan menabrak tiang dilewati.
 */
export const prayerScreens = (): Placed[] => layScreens(PRAYER_SECTORS, COLS, SEKAT.col, (x, z) => facGap(x, z) >= 1.5)
export function layScreens(sectors: PrayerSector[], cols: Pt[], colGap: number, ok: (x: number, z: number) => boolean): Placed[] {
  const out: Placed[] = []
  for (const s of sectors) {
    const r = screenRadius(s), a0 = sectorAngle(s), span = 2 * sectorHalf(s) * r * 0.78, pitch = SEKAT.w + SEKAT.gap
    // sekat disusun dari satu ujung busur; di tempat yang terhalang tiang sekatnya digeser sedikit demi sedikit sampai muat
    for (let d = -span / 2 + SEKAT.w / 2; d <= span / 2 - SEKAT.w / 2; ) {
      const t = a0 + d / r, x = Math.cos(t) * r, z = -Math.sin(t) * r
      // sekat (panjang SEKAT.w) tidak boleh menyentuh alas tiang (lebar 1,5 m)
      const ux = Math.cos(t + Math.PI / 2) * SEKAT.w / 2, uz = -Math.sin(t + Math.PI / 2) * SEKAT.w / 2
      if (cols.some(([cx, cz]) => distSeg(cx, cz, [x - ux, z - uz], [x + ux, z + uz]) < colGap) || !ok(x, z)) { d += 0.3; continue }
      out.push({ p: [x, 0, z], ry: t + Math.PI / 2 }); d += pitch
    }
  }
  return out
}

// ---------- papan arah tiga bahasa (Arab, Inggris, Indonesia) ----------
export type Arrow = 'lurus' | 'kiri' | 'kanan'
export interface SignText { ar: string; en: string; id: string; arrow?: Arrow }
/** papan gantung dua muka: `front` terbaca dari arah +z lokal (setelah diputar `ry`), `back` dari arah sebaliknya */
export interface HangSign { id: string; p: [number, number, number]; ry: number; front: SignText; back?: SignText }
export const SIGN = { w: 3.6, h: 1, y: 5, yMasaa: 4.9 } as const
export const GATE_EN: Record<string, string> = {
  abdulaziz: 'King Abdulaziz Gate', ajyad3: 'Ajyad Gate', ajyad5: 'Ajyad Gate', fahd: 'King Fahd Gate', umrah: 'Umrah Gate',
  hudaybiyah: 'Al-Hudaybiyah Gate', quds: 'Al-Quds Gate', fath: 'Al-Fath Gate',
}
const gate = (id: string) => GATES.find((g) => g.id === id)!
function frame(id: string) {
  const g = gate(id).pos, l = Math.hypot(g[0], g[1]), u: Pt = [-g[0] / l, -g[1] / l], p: Pt = [-u[1], u[0]]
  return { l, u, p, at: (d: number, s: number): Pt => [g[0] + u[0] * d + p[0] * s, g[1] + u[1] * d + p[1] * s] }
}
/** putaran y supaya muka depan papan (+z lokal) menghadap arah `n` */
const facing = (n: Pt) => Math.atan2(n[0], n[1])
const MATAF_TXT: SignText = { ar: 'المطاف', en: 'Mataf', id: 'Mataf', arrow: 'lurus' }

export function hangSigns(): HangSign[] {
  const out: HangSign[] = []
  // tiap gerbang bangunan utama: orang yang masuk membaca arah Mataf, orang yang keluar membaca nama dan nomor gerbang
  for (const g of GATES.filter((q) => q.on === 'main' && !q.atas)) {
    const f = frame(g.id), [x, z] = f.at(9, 0), no = g.no ? ` ${g.no}` : ''
    out.push({ id: `gerbang_${g.id}`, p: [x, SIGN.y, z], ry: facing([-f.u[0], -f.u[1]]), front: MATAF_TXT,
      back: { ar: `خروج · ${g.ar}${no}`, en: `Exit · ${GATE_EN[g.id]}${no}`, id: `Keluar · ${g.name}${no}`, arrow: 'lurus' } })
  }
  // area salat: papan wanita lebih dulu terbaca oleh orang yang masuk (saf wanita di belakang), lalu papan pria
  for (const s of PRAYER_SECTORS) {
    const f = frame(s.gate), arrow: Arrow = s.side > 0 ? 'kanan' : 'kiri', ry = facing([-f.u[0], -f.u[1]])
    const dW = f.l - (s.r0 + (s.rows - 0.5) * SAF_GAP) - 1, dM = f.l - (s.r0 + (MEN_ROWS - 0.5) * SAF_GAP) - 1
    const [wx, wz] = f.at(dW, s.side * 2.4), [mx, mz] = f.at(dM, s.side * 2.4)
    out.push({ id: `wanita_${s.id}`, p: [wx, SIGN.y, wz], ry, front: { ar: 'مصلى النساء', en: "Women's Prayer Area", id: 'Area Salat Wanita', arrow } })
    out.push({ id: `pria_${s.id}`, p: [mx, SIGN.y, mz], ry, front: { ar: 'مصلى الرجال', en: "Men's Prayer Area", id: 'Area Salat Pria', arrow } })
  }
  // eskalator dalam di kedua sisi Gerbang Raja Fahd: papan di depan kaki tiap kelompok, terbaca oleh orang yang datang dari arah gerbang
  for (const g of INNER_ESC) {
    const [x, z] = innerAt(g, INNER_FOOT + 3.4, g.b), v: Pt = [g.side * Math.cos(FAHD.ang), g.side * Math.sin(FAHD.ang)]
    out.push({ id: g.side < 0 ? 'eskalator' : 'eskalator_selatan', p: [x, SIGN.y, z], ry: facing([-v[0], -v[1]]), front: { ar: 'السلالم المتحركة', en: 'Escalators · Upper Floors', id: 'Eskalator · Lantai Atas', arrow: 'lurus' } })
  }
  // lorong timur: ke Mas'a bagi yang berjalan ke timur, ke Mataf bagi yang kembali
  out.push({ id: 'ke_masaa', p: [78, SIGN.y, 0], ry: facing([-1, 0]), front: { ar: 'المسعى · الصفا', en: "Mas'a (Sa'i) · Safa", id: "Tempat Sa'i · Safa", arrow: 'lurus' }, back: MATAF_TXT })
  // Mas'a: jalur kursi roda di tengah, terbaca dari kedua ujung
  const wheel: SignText = { ar: 'مسار العربات', en: 'Wheelchair Lane', id: 'Jalur Kursi Roda', arrow: 'lurus' }
  for (const [id, z, back] of [['kursi_safa', MASAA.safaZ - 15, false], ['kursi_marwah', MASAA.marwahZ + 15, true]] as const) {
    const [x, wz] = fromMasaa(MASAA_MID_X, z)
    out.push({ id, p: [x, SIGN.yMasaa, wz], ry: MASAA_ANGLE + (back ? Math.PI : 0), front: wheel, back: wheel })
  }
  return out
}

// ---------- Mas'a: pagar kaca di depan batu Safa dan Marwah, tonggak pembatas jalur kursi roda ----------
/** lebar satu panel kaca (modul `ih_kaca`) dan jaraknya dari titik Safa/Marwah ke arah bukit */
export const KACA = { w: 2.07, off: 1.6, h: 1.25 } as const
/** panel kaca dalam kerangka lokal Mas'a (x, z); tabrakannya satu balok per bukit (render/Masaa.tsx) */
export function hillGlass(): Placed[] {
  const half = (MASAA.x1 - MASAA.x0) / 2 - 1.6, n = Math.floor((2 * half) / KACA.w), out: Placed[] = []
  for (const z of [MASAA.safaZ + KACA.off, MASAA.marwahZ - KACA.off]) for (let k = 0; k < n; k++) out.push({ p: [MASAA_MID_X + (k - (n - 1) / 2) * KACA.w, 0, z] })
  return out
}
/** jarak tonggak dari garis tengah Mas'a, jarak antartonggak, dan jari-jari tabrakannya */
export const TONGGAK = { x: WHEEL_HALF + 0.45, step: 6, r: 0.12, h: 0.95, end: SAI_END_OPEN, clear: 1, pass: 0.9 } as const
/** bagian lintasan yang dibiarkan tanpa tonggak supaya orang bisa menyeberang: celah masuk dari masjid, kedua gerbang timur, dan tiap tempat minum */
const CROSS = [0, ...GATES.filter((g) => g.on === 'masaa').map((g) => toMasaa(...g.pos)[1])]
/** ruas jalan yang memotong jalur kursi roda secara serong (rute ke Safa dan ruas graf navigasi), dalam kerangka lokal Mas'a */
function crossings(): [Pt, Pt][] {
  const node = (id: string) => HARAM_NAV.nodes.find((n) => n.id === id)!
  const segs: [Pt, Pt][] = HARAM_NAV.edges.map((e) => [node(e.a), node(e.b)] as const).filter(([a, b]) => !a.floor && !b.floor).map(([a, b]) => [toMasaa(...a.pos), toMasaa(...b.pos)])
  for (let i = 0; i + 1 < ROUTE_TO_SAFA.length; i++) segs.push([toMasaa(...ROUTE_TO_SAFA[i]), toMasaa(...ROUTE_TO_SAFA[i + 1])])
  return segs.filter(([a, b]) => Math.abs(a[0] - b[0]) > 1)
}
/** tonggak pembatas di kedua sisi jalur kursi roda (kerangka lokal Mas'a); sepasang tonggak dilewati bila salah satunya terlalu dekat dengan ruas jalan yang memotong */
export function wheelPosts(): Placed[] {
  const out: Placed[] = [], fac = FACILITIES.filter((f) => f.masaa).map((f) => toMasaa(...f.pos)[1]), cut = crossings()
  for (let z = MASAA.safaZ - TONGGAK.end; z >= MASAA.marwahZ + TONGGAK.end; z -= TONGGAK.step) {
    if (CROSS.some((c) => Math.abs(c - z) < 9) || fac.some((c) => Math.abs(c - z) < 3)) continue
    const pair = [-1, 1].map((k) => MASAA_MID_X + k * TONGGAK.x)
    if (pair.some((x) => cut.some(([a, b]) => distSeg(x, z, a, b) < TONGGAK.clear))) continue
    for (const x of pair) out.push({ p: [x, 0, z] })
  }
  return out
}

/**
 * Arah jalan yang aman melewati deret tonggak jalur kursi roda (kerangka Mas'a). Bila garis lurus ke tujuan memotong
 * deret tonggak, atau pejalan masih lebih dekat dari `TONGGAK.pass` ke deret itu, ia menyejajarkan diri dengan tengah celah
 * terdekat, menyeberang tegak lurus di sana, baru meneruskan ke tujuan. Tanpa ini jalan yang hampir sejajar deret tersangkut di tonggak.
 * Mengembalikan tujuan itu sendiri bila tidak perlu berbelok.
 */
export function bollardAim(x: number, z: number, gx: number, gz: number): [number, number] {
  const z0 = MASAA.safaZ - TONGGAK.end, z1 = MASAA.marwahZ + TONGGAK.end, m = TONGGAK.pass, half = TONGGAK.step / 2
  if (z > z0 + half || z < z1 - half) return [gx, gz]
  for (const k of x >= MASAA_MID_X ? [1, -1] : [-1, 1]) {
    const line = MASAA_MID_X + k * TONGGAK.x, a = x - line, b = gx - line
    if (Math.abs(b) < m || (a * b > 0 && Math.abs(a) >= m)) continue
    // tengah celah terdekat; selama belum sejajar celah itu, bergeser dulu di sisi sendiri sejauh `pass` dari deret
    const side = Math.sign(b), gap = z0 - half - Math.round((z0 - half - z) / TONGGAK.step) * TONGGAK.step
    const align = a * b < 0 && Math.abs(z - gap) > 0.6
    return [line + (align ? -side : side) * (m + 0.2), gap]
  }
  return [gx, gz]
}

// ---------- pengelompokan per zona ----------
/** `arches5` dan `coffers5`: lengkungan dan plafon berbentang 5 m di sayap Raja Fahd */
/** `up`: isi lantai atas sayap Raja Fahd di zona itu (lengkungan `riwaq5a`, kapital, plafon bentang 5 m, sisi dalam kubah) */
export interface ZoneSet { arches: Placed[]; /** balok datar bangunan lama */ beams: Placed[]; arches5: Placed[]; capitals: Placed[]; capitals5: Placed[]; coffers: Placed[]; coffers5: Placed[]; aisle: AisleArch[]; lamps: Placed[]; screens: Placed[]; signs: HangSign[]; up: { arches: Placed[]; capitals: Placed[]; coffers: Placed[]; domes: Placed[] } }
const inZone = <T extends { p: [number, number, number] }>(list: T[], id: ZoneId) => list.filter(({ p }) => zoneOf(p[0], p[2]) === id)
let cache: Record<string, ZoneSet> | null = null
/** isi interior satu zona (dihitung sekali) */
export function zoneSet(id: ZoneId): ZoneSet {
  if (!cache) {
    const all = { arches: hallArches(), capitals: hallCapitals(), coffers: hallCoffers(), aisle: aisleArches(), lamps: aisleLamps(), screens: prayerScreens(), signs: hangSigns() }
    const up = { arches: upperArches(), capitals: upperCapitals(), coffers: upperCoffers(), domes: domeShells() }
    cache = {}
    for (const z of ['selatan', 'barat', 'utara', 'timur', 'masaa'] as ZoneId[]) cache[z] = {
      arches: inZone(all.arches, z).filter((k) => !k.g && !k.balok), beams: inZone(all.arches, z).filter((k) => k.balok), arches5: inZone(all.arches, z).filter((k) => k.g),
      capitals: inZone(all.capitals, z).filter((k) => !k.g), capitals5: inZone(all.capitals, z).filter((k) => k.g),
      coffers: inZone(all.coffers, z).filter((k) => !k.g), coffers5: inZone(all.coffers, z).filter((k) => k.g), aisle: inZone(all.aisle, z), lamps: inZone(all.lamps, z), screens: inZone(all.screens, z), signs: inZone(all.signs, z),
      up: { arches: inZone(up.arches, z), capitals: inZone(up.capitals, z), coffers: inZone(up.coffers, z), domes: inZone(up.domes, z) },
    }
  }
  return cache[id]
}
