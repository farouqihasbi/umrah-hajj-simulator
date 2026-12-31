import { DOWN, incline, runOf } from '../config/haramStairs'
import { LIFT_TIMUR } from '../config/turunMataf'
import { ESC, ESC_BLOCKS, INNER_ESC, ROOF_ESC, ROOF_LANE, escA, escNav, innerEsc, innerNav, luarNav, pijak, stairNav, type InnerEsc } from '../config/haramEscalators'
import { BAY, LANE, WALK_OFF, laneAt, offsetRing, ringToward } from '../config/atap'
import { FAHD, FAHD_NAVE_END, GATES, fromFahd, toFahd } from '../config/haram'
import { BLACK_STONE, MAQAM_PRAY, MASAA, MASAA_MID_X, ZAMZAM_STAND, fromMasaa, toMasaa } from '../config/world'
import { ANNEX, ANNEXES, ANNEX_LIFT, MASAA_UP, MATAF_FLOOR, MEZ2_FLOOR, MEZ_FLOOR, annex, annexMouth, annexNav } from '../config/masaaUpper'
import { ABRAJ_DOOR } from '../config/abraj'
import type { NavEdge, NavGraph, NavNode } from '../logic/navgraph'
import type { Pt } from '../logic/mission'
import { LAJUR_A, LAJUR_R, TERAS_R } from '../config/pelataranUtara'
import { FACILITIES, PLAZA_PATH } from './haramFacilities'
import { BERDIRI_MINUM } from '../config/tempatMinum'
import { BILIK, DEPAN_5, TITIK_KERETA, bilik, bukaan, depanBilik, depanKereta } from '../config/layananHaram'
import { INTERIOR } from './interior'
import { KA_BRIDGES } from '../config/perluasan'
import { KA_ESC, KA_ESC_RUN, KA_LIFT, KA_U, kaAtas, kutub } from '../config/perluasanDasar'
import { FAHD_LIFT } from '../config/fahd'
import { jalurNav } from '../config/jalurAjyad'
import { pendekNav } from '../config/jembatanPendek'
import { syubNav } from '../config/rampSyubaikah'
import { ajyadNav } from '../config/jembatanAjyad'
import { KAKI_15, MEZ15, PINTU_TIMUR, depanMasaa } from '../config/pintuMasaa'
import { AIR_BASEMEN, PINTU_BAWAH, jalanBasemen } from '../config/basemenFahd'
import { PINTU_BLOK, PINTU_DINDING, PINTU_SAYAP, depanPintu, lorongBlok } from '../config/pintuFahd'
import { liftDef } from '../logic/haramLift'

/**
 * Graf navigasi Masjidil Haram (prototipe): pelataran Mataf (lantai navigasi 4, 4,9 m di bawah lantai dasar) dengan tangga, eskalator dan lift ke sana, lorong Gerbang Umrah dan Gerbang Raja Abdulaziz,
 * eskalator dalam di kedua sisi Gerbang Raja Fahd, lift dan tangga di sisi barat, teras lantai atas, Mas'a, dan pelataran selatan sampai pintu hotel.
 * Simpul diletakkan di lorong bebas tiang dan lajur di antara tiang; uji `haramNav.test.ts` memeriksa bahwa
 * tiap ruas tidak menabrak tiang, Ka'bah, atau Hijir Ismail. Letak fasilitas mengikuti model permainan, bukan denah resmi.
 */
export type NavCat = 'Ibadah' | 'Gerbang' | 'Fasilitas' | 'Akses lantai' | 'Akomodasi' | 'Pandangan'
export interface NavPlace { id: string; name: string; cat: NavCat; note?: string; /** bisa dicapai dan dipakai pengguna kursi roda (ditandai di peta) */ access?: boolean }

const TANGGA = incline('tangga'), RAMP = incline('ramp')
/**
 * Lajur ke kaki ramp di dalam sayap Raja Fahd mengikuti kisi 5 m sayap: masuk lewat lajur di antara dua deret tiang (a tetap), lalu
 * berbelok ke lajur yang segaris dengan kaki ramp (b tetap). Kedua lajur berada di tengah antara dua deret tiang.
 */
const half = (v: number, o: number) => Math.round((v - o) / FAHD.step) * FAHD.step + o
const RAMP_LANE = { a: -90, b: half(toFahd(RAMP.bottom[0] - 1.5, RAMP.bottom[1])[1], FAHD.row0 + FAHD.step / 2) }
const n = (id: string, x: number, z: number, floor = 0): NavNode => ({ id, pos: [x, z], floor })
const hajar: Pt = [BLACK_STONE[0] * 3.1, BLACK_STONE[1] * 3.1]

/** gerbang selain Gerbang Umrah dan Gerbang Raja Abdulaziz yang jalannya sampai ke Mataf */
const EXTRA_GATES = ['fahd', 'hudaybiyah', 'quds', 'fath', 'ajyad3', 'ajyad5'] as const
/** lantai navigasi pelataran Mataf dan lorongnya (config/masaaUpper.ts FLOOR_Y) */
const M = MATAF_FLOOR
const gate = (id: string) => GATES.find((g) => g.id === id)!
const SALAM = gate('salam'), SALAM_Z = toMasaa(...SALAM.pos)[1], NABI_Z = toMasaa(...gate('nabi').pos)[1]
/**
 * Simpul tiap bangunan naik ke lantai satu Mas'a (config/masaaUpper.ts): eskalator Al-Arqam searah di tiap lajur, tangga Marwah dua arah.
 * Lift tiap bangunan (`*_lift0`, `*_lift1`) dicapai lewat lajur di sisi timur bidang miring, lalu lewat bawahnya ke depan pintu.
 * Simpul lantai dasarnya memakai id bangunannya (`arqam`, `tangga_marwah`); simpul `m1_*` adalah lintasan lantai satu sejajar pintunya.
 */
const UP_ID: Record<string, string> = { arqam: 'arqam', marwah: 'tangga_marwah' }
const upNodes: NavNode[] = ANNEXES.flatMap((k) => {
  const p = annexNav(k), id = UP_ID[k.id]
  return [n(id, ...p.front), n(`${id}_naik0`, ...p.up0), n(`${id}_turun0`, ...p.dn0), n(`${id}_naik1`, ...p.up1, 2), n(`${id}_turun1`, ...p.dn1, 2), n(`${id}_bordes`, ...p.land, 2), n(`${id}_pintu`, ...p.door, 2), n(`m1_${k.id}`, ...p.lane, 2),
    n(`${id}_sisi0`, ...p.side0), n(`${id}_sisi1`, ...p.side1), n(`${id}_bawah`, ...p.under), n(`${id}_lift0`, ...p.lift), n(`${id}_lift1`, ...p.lift, 2)]
})
const upEdges: NavEdge[] = ANNEXES.flatMap((k): NavEdge[] => {
  const id = UP_ID[k.id], kind = k.kind === 'eskalator' ? 'escalator' : 'stairs', oneWay = k.kind === 'eskalator'
  return [
    { a: id, b: `${id}_naik0`, kind: 'walk' }, { a: `${id}_turun0`, b: id, kind: 'walk' }, { a: `${id}_naik0`, b: `${id}_naik1`, kind, oneWay }, { a: `${id}_turun1`, b: `${id}_turun0`, kind, oneWay },
    { a: `${id}_naik1`, b: `${id}_bordes`, kind: 'walk' }, { a: `${id}_bordes`, b: `${id}_turun1`, kind: 'walk' }, { a: `${id}_bordes`, b: `${id}_pintu`, kind: 'walk' }, { a: `${id}_pintu`, b: `m1_${k.id}`, kind: 'walk' },
    { a: id, b: `${id}_sisi0`, kind: 'walk' }, { a: `${id}_sisi0`, b: `${id}_sisi1`, kind: 'walk' }, { a: `${id}_sisi1`, b: `${id}_bawah`, kind: 'walk' }, { a: `${id}_bawah`, b: `${id}_lift0`, kind: 'walk' },
    { a: `${id}_lift0`, b: `${id}_lift1`, kind: 'lift' }, { a: `${id}_lift1`, b: `${id}_bordes`, kind: 'walk' },
  ]
})
/** simpul di dalam Mas'a, dari koordinat lokalnya */
const m = (id: string, x: number, z: number, floor = 0) => n(id, ...fromMasaa(x, z), floor)
/**
 * Pintu bernomor di dinding timur Mas'a (config/pintuMasaa.ts): `pm_NN` di ambang, `_lintas` di sumbu lintasan sa'i, `_jalan` di jalur pelataran timur yang merangkai semua pintu.
 * Tangga luar Pintu 15 naik ke mezaninnya; dari sana tidak ada sambungan lain.
 */
const JALAN_X = ANNEX.x1 + 6
const pmNodes: NavNode[] = [], pmEdges: NavEdge[] = []
{
  const w = (...ids: string[]) => { for (let i = 1; i < ids.length; i++) pmEdges.push({ a: ids[i - 1], b: ids[i], kind: 'walk' }) }
  for (const p of PINTU_TIMUR) {
    const id = `pm_${p.no}`
    pmNodes.push(m(`${id}_lintas`, MASAA_MID_X, p.z), n(id, ...p.at), n(`${id}_luar`, ...depanMasaa(p.z, 5)), m(`${id}_jalan`, JALAN_X, p.z))
    w(`${id}_lintas`, id, `${id}_luar`, `${id}_jalan`)
  }
  const k = `pm_${MEZ15.no}`, Z = MEZ15.z
  pmNodes.push(m(`${k}_jalan`, KAKI_15 + 2, Z), m(`${k}_kaki`, KAKI_15 + 0.5, Z), m(`${k}_bordes`, KAKI_15 - MEZ15.run - 0.8, Z, MEZ_FLOOR), m(k, MASAA.x1 + 0.5, Z, MEZ_FLOOR), m(`${k}_dalam`, MASAA.x1 - 2.2, Z, MEZ_FLOOR), m(`${k}_balkon`, MASAA.x1 - 2.7, MEZ15.z0 + 1.6, MEZ_FLOOR), m('arqam_jalan', KAKI_15 + 2, annexMouth(annex('arqam')) + 2.5))
  w('nabi_luar', `${k}_jalan`, 'arqam_jalan', 'arqam'); w(`${k}_jalan`, `${k}_kaki`); w(`${k}_bordes`, k, `${k}_dalam`, `${k}_balkon`)
  pmEdges.push({ a: `${k}_kaki`, b: `${k}_bordes`, kind: 'stairs' })
  w('arqam_jalan', 'pm_17_jalan', 'salam_luar', 'pm_20_jalan', 'pm_21_jalan', 'pm_22_jalan', 'pm_23_jalan', 'marwah_luar'); w('nabi_luar', 'pm_13_jalan')
  w('safa', 'pm_13_lintas', 'masaa_nabi'); w('masaa_mid', 'pm_17_lintas', 'masaa_salam', 'pm_20_lintas', 'pm_21_lintas', 'pm_22_lintas', 'pm_23_lintas', 'marwah')
}
/**
 * Jalan turun yang dipakai rute (config/turunMataf.ts): simpul `tm_*_0` di kaki (lantai Mataf) dan `tm_*_1` di puncak (lantai dasar). Yang lain juga
 * bisa dipakai pemain, tetapi rute cukup lewat yang terdekat dari tiap gerbang. Titik eskalator setengah meter di luar kedua ujungnya.
 */
const VIA_TURUN = ['umrah', 'quds', 'fath', 'fahd', 'abdulaziz', 'ub_a', 'tg_b', 'tg_e', 's_a', 'timur', 'timur_n', 'timur_t']
const downNodes: NavNode[] = [], downEdges: NavEdge[] = []
for (const i of DOWN) {
  const id = i.id.slice(6), run = runOf(i), out = i.arah ? 0.5 / run : 0, dx = i.top[0] - i.bottom[0], dz = i.top[1] - i.bottom[1]
  if (!VIA_TURUN.includes(id)) continue
  downNodes.push(n(`tm_${id}_0`, i.bottom[0] - dx * out, i.bottom[1] - dz * out, M), n(`tm_${id}_1`, i.top[0] + dx * out, i.top[1] + dz * out))
  downEdges.push(i.arah === 'turun' ? { a: `tm_${id}_1`, b: `tm_${id}_0`, kind: 'escalator', oneWay: true } : { a: `tm_${id}_0`, b: `tm_${id}_1`, kind: i.arah ? 'escalator' : 'stairs', oneWay: !!i.arah })
}
const gateNodes: NavNode[] = [], gateEdges: NavEdge[] = []
{
  const w = (...ids: string[]) => { for (let i = 1; i < ids.length; i++) gateEdges.push({ a: ids[i - 1], b: ids[i], kind: 'walk' }) }
  for (const id of EXTRA_GATES) gateNodes.push(n(`g_${id}`, ...gate(id).pos, gate(id).atas ? 1 : 0))
  // titik belok di lantai dasar dan di lorong Mataf, di antara tiang; `g_*_in` di pelataran, di depan serambi
  gateNodes.push(n('g_fahd_nave', ...FAHD_NAVE_END), n('g_fahd_in', -52, 28, M), n('g_quds_in', -28.8, -43.8, M), n('g_fath_in', 9.9, -50.4, M), n('g_ajyad5_in', 20.4, 39.6, M),
    n('g_ajyad3_b', -7.5, 124.5), n('g_ajyad3_c', -8, 92, M), n('g_ajyad3_in', -11, 63, M), n('g_hudaybiyah_in', -52, -32, M))
  w('tm_fahd_0', 'g_fahd_in', 'mataf_w')
  w('tm_quds_0', 'g_quds_in', 'mataf_n')
  w('tm_fath_0', 'g_fath_in', 'mataf_n')
  w('g_ajyad5', 'tm_tg_b_1'); w('g_ajyad5', 'tm_tg_e_1'); w('tm_tg_b_0', 'g_ajyad5_in', 'mataf_s'); w('tm_tg_e_0', 'g_ajyad5_in')
  w('g_ajyad3_b', 'tm_s_a_1'); w('tm_s_a_0', 'g_ajyad3_c', 'g_ajyad3_in', 'mataf_s')
  w('tm_ub_a_0', 'g_hudaybiyah_c', 'g_hudaybiyah_in', 'mataf_nw')
  gateNodes.push(n('g_hudaybiyah_c', -72, -52, M))
  // Gerbang Umrah, Gerbang Raja Abdulaziz, dan lorong timur ke Mas'a
  w('umrah_b', 'tm_umrah_1'); w('tm_umrah_0', 'mataf_nw'); w('abdulaziz_a', 'tm_abdulaziz_1'); w('tm_abdulaziz_0', 'mataf_s')
  for (const k of ['timur', 'timur_n', 'timur_t']) { w('mataf_e', `tm_${k}_0`); w(`tm_${k}_1`, 'timur_a') }
  w('timur_a', 'masaa_w')
  // lorong keliling lantai dasar: menyambung gerbang-gerbang tanpa turun ke Mataf (juga jalan kursi roda ke lift)
  const lorong = (a: string, b: string, ...p: Pt[]) => { p.forEach((q, i) => gateNodes.push(n(`k_${a}_${b}_${i}`, q[0], q[1]))); w(a, ...p.map((_, i) => `k_${a}_${b}_${i}`), b) }
  // titik temu tiga meter di luar puncak tangga lorong, supaya tangganya selalu dimasuki lurus dari depan
  gateNodes.push(n('a_fahd', -80, 48.1), n('a_quds', -53.7, -81), n('a_fath', 17.7, -100.2))
  w('g_fahd_nave', 'a_fahd', 'tm_fahd_1'); w('g_quds', 'a_quds', 'tm_quds_1'); w('g_fath', 'a_fath', 'tm_fath_1')
  // titik belok di antara tiang yang berjarak ±5 m: tiap ruas berjarak sedikitnya 1,6 m dari sumbu tiang (dicari dengan A* di atas `blockedAt`)
  // di lorong bebas tiang di bawah teras (config/lorongMataf.ts) titiknya melewati tengah celah di antara pilar lebar
  lorong('abdulaziz_a', 'a_fahd', [-29, 98], [-36.5, 94], [-37.5, 87.5], [-43, 81.5], [-54, 74], [-61.5, 63.5], [-67, 58.8], [-71.5, 58])
  lorong('a_fahd', 'lift_0', [-83.3, 41.6], [-84.9, 36], [-87, 24.5])
  lorong('umrah_b', 'a_quds', [-95.6, -27.3], [-91.5, -27.8], [-88, -36], [-82, -44.5], [-72.5, -53.5], [-62.5, -62.5], [-57.5, -69.5], [-55.3, -74], [-57, -78.5])
  lorong('g_hudaybiyah', 'umrah_b', [-128, -70.5], [-127, -66], [-119, -57.5], [-117, -53], [-109, -46.5], [-105, -34.5], [-103, -32])
  lorong('g_hudaybiyah', 'tm_ub_a_1', [-144.5, -94], [-138, -95.5], [-130, -93], [-126.5, -94], [-118.5, -91.5], [-115, -91.5], [-112, -90], [-109, -89.5], [-104, -85], [-99.5, -84])
  lorong('a_quds', 'a_fath', [-47.1, -83.9], [-39.5, -85.5], [-32, -87.2], [-19.5, -94.6], [-6.5, -97.5], [-0.5, -98], [5, -101])
  lorong('a_fath', 'timur_a', [40.5, -93.5], [58.5, -68.5], [63, -63], [66, -52], [69.5, -49], [73.5, -28], [77.5, -24.5], [80.5, -17.5], [83.5, -15.5], [85, -11.5], [87.5, -6.5])
  lorong('g_ajyad5', 'timur_a', [70.5, 118], [75, 97], [93.5, 26], [93.5, 14.5])
  lorong('g_ajyad3_b', 'abdulaziz_a', [-9.5, 122], [-20, 112.5])
  // Jembatan Ajyad (config/jembatanAjyad.ts): pelataran selatan → Pintu 3 di lantai atas → teras yang memandang Ka'bah; di lantai atas menyambung ke teras barat dan sayap Raja Fahd
  const j = ajyadNav()
  gateNodes.push(n('ajyad_luar', ...j.luar), n('ajyad_kaki', ...j.kaki), n('ajyad_puncak', ...j.puncak, 1), n('ajyad_dalam', ...j.dalam, 1), n('ajyad_ruang', 25, 101.5, 1), n('ajyad_pandang', 24.3, 64.2, 1),
    n('ajyad_teras_a', 4, 77, 1), n('ajyad_teras_b', -40, 68, 1), n('ajyad_teras_c', -55.5, 50, 1), n('ajyad_barat', -86.5, 63, 1), n('ajyad_barat_b', -135.5, 37, 1), n('ajyad_sisi', ...j.sisi), n('ajyad_sudut', 37, 176), n('ajyad_samping', 37, 245))
  w('plaza', 'ajyad_sisi', 'ajyad_luar', 'ajyad_kaki'); gateEdges.push({ a: 'ajyad_kaki', b: 'ajyad_puncak', kind: 'ramp' })
  w('ajyad_puncak', 'g_ajyad3', 'ajyad_dalam', 'ajyad_ruang', 'ajyad_pandang', 'ajyad_teras_a', 'ajyad_teras_b', 'ajyad_teras_c', 'pandang'); w('ajyad_dalam', 'ajyad_barat', 'ajyad_barat_b', 'lt2_sayap')
  w('ajyad5_depan', 'ajyad_sudut', 'ajyad_samping', 'ajyad_luar')
  // jalur keduanya (config/jalurAjyad.ts): pelataran timur → mengitari ujung Safa → puncak ramp
  const t = jalurNav()
  gateNodes.push(n('jalur_sisi', ...t.sisi), n('jalur_cabang', ...t.cabang, 1), n('jalur_luar', ...t.luar), n('jalur_kaki', ...t.kaki), n('jalur_puncak', ...t.puncak, 1), ...t.belok.map((p, i) => n(`jalur_${i + 1}`, ...p, 1)))
  w('nabi_luar', 'jalur_sisi', 'jalur_luar', 'jalur_kaki'); gateEdges.push({ a: 'jalur_kaki', b: 'jalur_puncak', kind: 'ramp' }); w('jalur_puncak', ...t.belok.slice(0, -1).map((_, i) => `jalur_${i + 1}`), 'pendek_mulut', `jalur_${t.belok.length}`, 'jalur_cabang', 'g_ajyad3'); w('jalur_cabang', 'ajyad_puncak')
  // jembatan pendeknya (config/jembatanPendek.ts): dari jalur itu langsung ke ruang salat lantai atas di sebelah Gerbang Ajyad
  const k = pendekNav()
  gateNodes.push(n('pendek_mulut', ...k.mulut, 1), n('pendek_pintu', ...k.pintu, 1), n('pendek_dalam', ...k.dalam, 1)); w('pendek_mulut', 'pendek_pintu', 'pendek_dalam', 'ajyad_ruang')
  // lift ke lantai Mataf: sisi barat dan sisi timur
  gateNodes.push(n('timur_a', 90, 0), n('lift_m', ...INTERIOR.liftDoor, M), n('lift_t_m', ...LIFT_TIMUR.stand, M), n('lift_t_0', ...LIFT_TIMUR.stand), n('lift_t_a', 72, 9, M))
  w('lift_m', 'mataf_w'); w('lift_t_m', 'lift_t_a', 'mataf_e'); w('lift_t_0', 'timur_a')
  gateEdges.push({ a: 'lift_0', b: 'lift_m', kind: 'lift' }, { a: 'lift_t_0', b: 'lift_t_m', kind: 'lift' })
}

/**
 * Fasilitas (data/haramFacilities.ts): simpul di tempat pemain berdiri. Fasilitas di satu lorong dirangkai berurutan dari gerbang
 * ke ujung dalam lorong (gerbang – f1 – f2 – … – ujung), sehingga rute antarfasilitas tidak perlu memutar lewat ujung lorong.
 */
/** jarak lintasan di depan pintu-pintu sisi Ka'bah Perluasan Raja Abdullah */
const KA_S = 207
const facNodes: NavNode[] = [], facEdges: NavEdge[] = []
{
  const groups = new Map<string, typeof FACILITIES>()
  for (const f of FACILITIES.filter((x) => x.link.length)) groups.set(f.link.join('|'), [...(groups.get(f.link.join('|')) ?? []), f])
  for (const [key, list] of groups) {
    const [a, b] = key.split('|'), from = a === 'plaza' ? PLAZA_PATH[0] : a === 'abdulaziz' ? gate('abdulaziz').pos : a === 'umrah' ? gate('umrah').pos : a === 'ka_s0' ? kutub(KA_S) : a === 'ka_poros' ? kutub(262) : a === 'ka_atas_b_saf' ? kaAtas(1).saf : a === 'ka_atas_t_saf' ? kaAtas(-1).saf : a === 'masaa_mid' ? fromMasaa(MASAA_MID_X, 0) : a === 'masaa_salam' ? fromMasaa(MASAA_MID_X, SALAM_Z) : gate(a.slice(2)).pos
    const chain = [...list].sort((p, q) => Math.hypot(p.stand[0] - from[0], p.stand[1] - from[1]) - Math.hypot(q.stand[0] - from[0], q.stand[1] - from[1]))
    chain.forEach((f, i) => { facNodes.push(n(f.node, f.stand[0], f.stand[1], f.lantai ?? 0)); facEdges.push({ a: i ? chain[i - 1].node : a, b: f.node, kind: 'walk' }) })
    facEdges.push({ a: chain[chain.length - 1].node, b, kind: 'walk' })
  }
}

/**
 * Dua bangunan eskalator Perluasan Raja Fahd (config/haramEscalators.ts): dari pelataran lewat pintu masuk, naik eskalator, lalu galeri dan
 * jembatan ke ruang salat lantai atas. Di lantai atas kedua pintu jembatan dihubungkan lajur di sumbu tiga kubah (di tengah antara dua
 * deret tiang), dan lajur itu disambung ke ruang salat lantai atas bangunan lama lewat lajur `a = -40`.
 */
const escNodes: NavNode[] = [], escEdges: NavEdge[] = []
for (const k of ESC_BLOCKS) {
  const id = `esk_${k.id}`, p = escNav(k), w = (a: string, b: string): NavEdge => ({ a: `${id}_${a}`, b: `${id}_${b}`, kind: 'walk' })
  escNodes.push(n(`${id}_depan`, ...p.front), n(`${id}_sudut_a`, ...p.cornerA), n(`${id}_sudut_b`, ...p.cornerB), n(`${id}_naik_0`, ...p.up0), n(`${id}_turun_0`, ...p.dn0),
    n(`${id}_naik_1`, ...p.up1, 1), n(`${id}_turun_1`, ...p.dn1, 1), n(`${id}_bordes`, ...p.land, 1), n(`${id}_galeri`, ...p.gallery, 1), n(`${id}_pintu`, ...p.door, 1))
  escEdges.push(w('depan', 'naik_0'), w('depan', 'turun_0'), w('depan', 'sudut_a'), w('sudut_a', 'sudut_b'), w('naik_1', 'bordes'), w('turun_1', 'bordes'), w('bordes', 'galeri'), w('galeri', 'pintu'),
    { a: `${id}_naik_0`, b: `${id}_naik_1`, kind: 'escalator', oneWay: true }, { a: `${id}_turun_1`, b: `${id}_turun_0`, kind: 'escalator', oneWay: true })
}
const AXIS_LANE = -40
escNodes.push(n('lt2_kubah', ...fromFahd(0, ESC.axis), 1), n('lt2_poros', ...fromFahd(AXIS_LANE, ESC.axis), 1), n('lt2_sayap', ...fromFahd(AXIS_LANE, FAHD.depth + 2), 1))
escEdges.push({ a: 'esk_selatan_pintu', b: 'lt2_kubah', kind: 'walk' }, { a: 'lt2_kubah', b: 'lt2_poros', kind: 'walk' }, { a: 'lt2_poros', b: 'esk_utara_pintu', kind: 'walk' },
  { a: 'lt2_poros', b: 'lt2_sayap', kind: 'walk' }, { a: 'lt2_sayap', b: 'lt2_barat', kind: 'walk' },
  { a: 'esk_selatan_sudut_b', b: 'plaza', kind: 'walk' }, { a: 'esk_utara_sudut_b', b: 'umrah_out', kind: 'walk' })
// ramp Syubaikah (config/rampSyubaikah.ts): pelataran barat → kaki → bordes belok → pintu lantai atas di dinding ujung sayap Raja Fahd
const SY = syubNav(), jalanSy = (...ids: string[]) => { for (let i = 1; i < ids.length; i++) escEdges.push({ a: ids[i - 1], b: ids[i], kind: 'walk' }) }
escNodes.push(n('syub_kolong', ...SY.kolong), n('syub_utara', ...SY.utara), n('syub_sisi', ...SY.sisi), n('syub_luar', ...SY.luar), n('syub_kaki', ...SY.kaki), n('syub_belok', ...SY.belok, 5), n('syub_puncak', ...SY.puncak, 1), n('syub_sudut', ...SY.sudut, 1), n('syub_pintu', ...SY.pintu, 1), n('syub_lajur', ...SY.lajur, 1))
jalanSy('umrah_out', 'syub_kolong', 'syub_utara', 'syub_sisi', 'syub_luar', 'syub_kaki'); jalanSy('syub_kolong', 'esk_utara_sudut_a'); jalanSy('syub_puncak', 'syub_sudut', 'syub_pintu', 'syub_lajur', 'lt2_poros'); jalanSy('syub_lajur', 'lt2_sayap')
escEdges.push({ a: 'syub_kaki', b: 'syub_belok', kind: 'ramp' }, { a: 'syub_belok', b: 'syub_puncak', kind: 'ramp' })

/**
 * Eskalator dalam dan mezanin di kedua sisi Gerbang Raja Fahd (config/haramEscalators.ts, config/fahd.ts `MEZ`): dari lorong tengah ke kaki ruas pertama, naik ke mezanin (lantai
 * navigasi 5), berbalik, naik ke lantai atas, lalu kembali ke lorong tengah lantai atas. Lorong tengah lantai atas menerus ke bawah kubah tengah (`lt2_kubah`),
 * ke batas dalam sayap (`lt2_ujung`), dan ke titik pandang di teras (`pandang`) pada garis yang sama dengan lorong lantai dasar.
 */
const inNodes: NavNode[] = [], inEdges: NavEdge[] = []
const jalan = (list: NavEdge[]) => (...ids: string[]) => { for (let i = 1; i < ids.length; i++) list.push({ a: ids[i - 1], b: ids[i], kind: 'walk' }) }
/** kedua lajur satu ruas eskalator antara lantai `f0` dan `f1`; `low` dan `high`: simpul di depan kaki dan di depan puncaknya */
function ruasNav(id: InnerEsc['id'], f0: number, f1: number, low: string, high: string, nodes: NavNode[], edges: NavEdge[]) {
  const q = pijak(innerEsc(id)), e = `esd_${id}`, w = jalan(edges)
  nodes.push(n(`${e}_naik_0`, ...q.up0, f0), n(`${e}_turun_0`, ...q.dn0, f0), n(`${e}_naik_1`, ...q.up1, f1), n(`${e}_turun_1`, ...q.dn1, f1))
  edges.push({ a: `${e}_naik_0`, b: `${e}_naik_1`, kind: 'escalator', oneWay: true }, { a: `${e}_turun_1`, b: `${e}_turun_0`, kind: 'escalator', oneWay: true })
  w(low, `${e}_naik_0`); w(low, `${e}_turun_0`); w(high, `${e}_naik_1`); w(high, `${e}_turun_1`)
}
/** satu mezanin (`mz`, lantai navigasi `f`): depan kedua ruas eskalator dan ujung kedua ruas tangga */
function mezNav(mz: string, side: 1 | -1, f: number, nodes: NavNode[], edges: NavEdge[]) {
  const p = innerNav(side), t = stairNav(side)
  nodes.push(n(`${mz}_a`, ...p.mzA, f), n(`${mz}_b`, ...p.mzB, f), n(`${mz}_t1`, ...t.mid0, f), n(`${mz}_t2`, ...t.mid1, f)); jalan(edges)(`${mz}_a`, `${mz}_b`, `${mz}_t2`, `${mz}_t1`)
}
/** lajur tiap pintu dinding dalam kerangka sayap: [b lajur, a titik beloknya]; dicari di atas `blockedAt` dengan jarak samping 0,3 m */
const LAJUR_PINTU: Record<string, [number, number]> = {
  64: [101.2, -88.4], 67: [96.2, -79.3], 68: [76.2, -79.7], 69: [56.2, -90], 70: [41.2, -73.1], 71: [36.2, -69.3], 72: [26.2, -65.2], 73: [26.2, -56.4], 74: [26.2, -44],
  84: [26.2, 38.1], 85: [26.2, 56.6], 86: [26.2, 67.1], 87: [36.2, 71.7], 88: [36.2, 86.4], 89: [56.2, 82.6], 90: [76.2, 83.1], 93: [91.2, 91], 94: [116.2, 84],
}
/** persilangan lajur-lajur itu dengan lorong tengah (26,2 sudah ada: `esd_lorong`) */
const SILANG = [...new Set(Object.values(LAJUR_PINTU).map(([b]) => b))].filter((b) => b > 26.2).sort((p, q) => p - q)
const distBlok = (k: (typeof ESC_BLOCKS)[number], [x, z]: Pt) => (toFahd(x, z)[0] - k.a0) * k.side > 0
const SISI = [['selatan', 1], ['utara', -1]] as const
inNodes.push(n('esd_lorong', ...innerNav(1).nave), n('esd_lorong1', ...innerNav(1).nave, 1))
for (const [s, side] of SISI) {
  const id = `esd_${s}`, mz = `mz_${s}`, tg = `tgf_${s}`, p = innerNav(side), t = stairNav(side), l = luarNav(side), w = jalan(inEdges)
  inNodes.push(n(`${id}_sisi`, ...p.lane), n(`${id}_depan`, ...p.front), n(`${id}2_bordes`, ...p.land, 1), n(`${id}2_lajur1`, ...p.lane, 1))
  w('esd_lorong', `${id}_sisi`, `${id}_depan`); w(`${id}2_bordes`, `${id}2_lajur1`, 'esd_lorong1')
  mezNav(mz, side, MEZ_FLOOR, inNodes, inEdges)
  ruasNav(s, 0, MEZ_FLOOR, `${id}_depan`, `${mz}_a`, inNodes, inEdges); ruasNav(`${s}2`, MEZ_FLOOR, 1, `${mz}_b`, `${id}2_bordes`, inNodes, inEdges)
  // ruang tangga berbentuk U (config/fahd.ts `FAHD_STAIR`): `tgf_*_0` di kaki, `mz_*_t1` dan `mz_*_t2` di mezanin, `tgf_*_1` di puncak
  inNodes.push(n(`${tg}_lorong`, ...t.nave), n(`${tg}_sisi`, ...t.side), n(`${tg}_0`, ...t.foot), n(`${tg}_1`, ...t.top, 1), n(`${tg}_sisi1`, ...t.side1, 1))
  w(`${tg}_lorong`, `${tg}_sisi`, `${tg}_0`); w(`${tg}_1`, `${tg}_sisi1`, 'lt2_depan'); inEdges.push({ a: `${tg}_0`, b: `${mz}_t1`, kind: 'stairs' }, { a: `${mz}_t2`, b: `${tg}_1`, kind: 'stairs' })
  // tangga luar: pelataran → bordes belok → bordes atas → Pintu 78 atau 80 → mezanin
  inNodes.push(n(`luar_${s}_sisi`, ...l.sisi), n(`luar_${s}_0`, ...l.foot), n(`luar_${s}_belok`, ...l.belok), n(`luar_${s}_1`, ...l.top, MEZ_FLOOR), n(`luar_${s}_sudut`, ...l.sudut, MEZ_FLOOR), n(`luar_${s}_pintu`, ...l.luar, MEZ_FLOOR), n(`${mz}_pintu`, ...l.dalam, MEZ_FLOOR))
  w('fahd_out', `luar_${s}_sisi`, `luar_${s}_0`); w(`luar_${s}_1`, `luar_${s}_sudut`, `luar_${s}_pintu`, `${mz}_pintu`, `${mz}_t1`); inEdges.push({ a: `luar_${s}_0`, b: `luar_${s}_belok`, kind: 'stairs' }, { a: `luar_${s}_belok`, b: `luar_${s}_1`, kind: 'stairs' })
}
{
  const l = liftDef('fahd').stand, lorong = ['g_fahd', 'tgf_utara_lorong', 'tgf_selatan_lorong', 'lift_fahd_lorong', 'esd_lorong', ...SILANG.map((b) => `pt_silang_${b}`), 'g_fahd_nave']
  // lorong tengah lantai dasar: satu garis dari gerbang ke batas dalam sayap, dengan simpul di tiap persimpangan lajur
  for (let i = 1; i < lorong.length; i++) inEdges.push({ a: lorong[i - 1], b: lorong[i], kind: 'walk' })
  inNodes.push(n('lift_fahd_0', ...l), n('lift_fahd_1', ...l, 1), n('lift_fahd_lorong', ...fromFahd(0, FAHD_LIFT.b)), n('lt2_depan', ...stairNav(1).nave1, 1))
  inEdges.push({ a: 'lift_fahd_lorong', b: 'lift_fahd_0', kind: 'walk' }, { a: 'lift_fahd_0', b: 'lift_fahd_1', kind: 'lift' },
    { a: 'lift_fahd_1', b: 'esd_lorong1', kind: 'walk' }, { a: 'lt2_depan', b: 'esd_lorong1', kind: 'walk' })
}
/**
 * Pintu bernomor sayap Raja Fahd (config/pintuFahd.ts). Tiap pintu punya simpul di ambang (`pt_NN`), 4 m di luar (`_luar`), dan 1,2 m di dalam (`_dalam`); dari sana satu titik belok ke lajur di
 * antara dua deret tiang (b tetap) yang lurus ke lorong tengah. Di luar, pintu-pintu dirangkai mengikuti dinding. `haramPintu.test.ts` memeriksa tiap ruasnya terhadap benda padat.
 */
{
  const w = jalan(inEdges), titik = (id: string, a: number, b: number) => inNodes.push(n(id, ...fromFahd(a, b)))
  for (const b of SILANG) titik(`pt_silang_${b}`, 0, b)
  for (const p of PINTU_DINDING) {
    const id = `pt_${p.no}`, [b, a] = LAJUR_PINTU[p.no]
    inNodes.push(n(id, ...p.at), n(`${id}_luar`, ...depanPintu(p, 4)), n(`${id}_dalam`, ...depanPintu(p, -1.2))); titik(`${id}_lajur`, a, b)
    // dari Pintu 74 garis lurus ke lajurnya menyerempet kaki eskalator dalam: belok dulu di depannya
    if (p.no === '74') titik('pt_74_belok', -45.5, 19.5)
    w(`${id}_luar`, id, `${id}_dalam`, ...(p.no === '74' ? ['pt_74_belok'] : []), `${id}_lajur`, b === 26.2 ? 'esd_lorong' : `pt_silang_${b}`)
  }
  for (const p of PINTU_BLOK) {
    const id = `pt_${p.no}`, k = ESC_BLOCKS.find((q) => distBlok(q, p.at))!, esk = `esk_${k.id}`, c = lorongBlok(k).c
    inNodes.push(n(id, ...p.at))
    if (p.jenis === 'depan') { w(`${esk}_depan`, id, `${esk}_naik_0`); continue }
    inNodes.push(n(`${id}_luar`, ...depanPintu(p, 4))); titik(`${id}_dalam`, escA(k, c), k.b1 - 1.5); titik(`${id}_lorong`, escA(k, c), k.b0 + 1.2)
    w(`${id}_luar`, id, `${id}_dalam`, `${id}_lorong`, `${esk}_naik_0`)
  }
  titik('pt_belok_68', -99, 71.5); titik('pt_belok_90', 102.5, 69); titik('pt_belok_74', -46, -8); titik('pt_belok_84b', 48, -8.5)
  inNodes.push(n('pt_belok_69', -233.5, 29.5), n('pt_belok_73', -247.5, 83.5), n('pt_belok_84', -176.5, 186.5), n('pt_belok_88', -125.5, 197.5))
  w('umrah_out', 'pt_64_luar', 'pt_67_luar'); w('pt_64_luar', 'pt_65_luar', 'esk_utara_sudut_b')
  w('esk_utara_depan', 'pt_belok_68', 'pt_68_luar', 'pt_69_luar', 'pt_belok_69', 'pt_70_luar', 'pt_71_luar', 'pt_72_luar', 'pt_73_luar', 'pt_belok_73', 'pt_74_luar', 'pt_belok_74', 'fahd_out')
  w('fahd_out', 'pt_belok_84b', 'pt_84_luar', 'pt_belok_84', 'pt_85_luar', 'pt_86_luar', 'pt_87_luar', 'pt_88_luar', 'pt_belok_88', 'pt_89_luar', 'pt_90_luar', 'pt_belok_90', 'esk_selatan_depan')
  w('esk_selatan_sudut_b', 'pt_92_luar', 'pt_93_luar', 'pt_94_luar', 'plaza')
}
/**
 * Lantai atap (lantai navigasi 3, config/atap.ts): tangga, eskalator dan lift Raja Fahd muncul di belakang gerbang, lalu jalur lewat sela dua kubah ke
 * jalur keliling di luar lajur kereta golf. Simpul `atap_r*` adalah sudut jalur keliling itu; `atap_pandang` di tepi dalam, menyeberangi lajur kereta.
 */
const roofNodes: NavNode[] = [], roofEdges: NavEdge[] = []
{
  const w = (a: string, b: string) => { roofEdges.push({ a, b, kind: 'walk' }) }
  roofNodes.push(n('atap_gerbang', ...stairNav(1).roof, 3), n('atap_lorong', ...fromFahd(0, ROOF_LANE), 3), n('atap_sayap', ...fromFahd(10, 62), 3), n('atap_kubah', ...fromFahd(10, 103), 3), n('lift_fahd_2', ...liftDef('fahd').stand, 3))
  w('atap_gerbang', 'atap_lorong'); w('atap_lorong', 'atap_sayap'); w('atap_sayap', 'atap_kubah'); w('lift_fahd_2', 'atap_lorong')
  roofEdges.push({ a: 'lift_fahd_1', b: 'lift_fahd_2', kind: 'lift' })
  // dari lantai atas: lorong di depan ruang tangga dan lajur eskalator, mezanin atas (lantai navigasi 6), lalu atap
  for (const [s, side] of SISI) {
    const id = `esd_${s}_atap`, mz = `mz_${s}_atap`, tg = `tgf_${s}`, t = stairNav(side), p = innerNav(side)
    mezNav(mz, side, MEZ2_FLOOR, roofNodes, roofEdges)
    roofNodes.push(n(`${tg}_2`, ...t.foot, 1), n(`${tg}_3`, ...t.top, 3)); w(`${tg}_1`, `${tg}_2`); w(`${tg}_3`, 'atap_gerbang')
    roofEdges.push({ a: `${tg}_2`, b: `${mz}_t1`, kind: 'stairs' }, { a: `${mz}_t2`, b: `${tg}_3`, kind: 'stairs' })
    roofNodes.push(n(`${id}_depan`, ...p.front, 1), n(`${id}2_bordes`, ...p.land3, 3), n(`${id}2_lajur1`, ...p.lane3, 3))
    w(`esd_${s}2_lajur1`, `${id}_depan`); w(`${id}_depan`, `esd_${s}2_bordes`); w(`${id}2_bordes`, `${id}2_lajur1`); w(`${id}2_lajur1`, 'atap_lorong')
    ruasNav(`${s}_atap`, 1, MEZ2_FLOOR, `${id}_depan`, `${mz}_a`, roofNodes, roofEdges); ruasNav(`${s}_atap2`, MEZ2_FLOOR, 3, `${mz}_b`, `${id}2_bordes`, roofNodes, roofEdges)
  }
  // jalur keliling: sudut-sudutnya, disisipi titik temu dengan jalur dari sayap dan titik di depan loket
  const ring = offsetRing(WALK_OFF), gate = ringToward(ring, fromFahd(10, 140)), kios = ringToward(ring, laneAt(BAY - 16, LANE.half).p)
  const chain = ring.flatMap((p, i) => [{ id: `atap_r${i}`, p }, ...(gate.i === i ? [{ id: 'atap_simpang', p: gate.p }] : []), ...(kios.i === i ? [{ id: 'atap_loket', p: kios.p }] : [])])
  chain.forEach((c, i) => { roofNodes.push(n(c.id, ...c.p, 3)); w(c.id, chain[(i + 1) % chain.length].id) })
  const view = ringToward(offsetRing(2.5), gate.p).p
  roofNodes.push(n('atap_pandang', ...view, 3)); w('atap_kubah', 'atap_simpang'); w('atap_simpang', 'atap_pandang')
}
/** depan ruang salat wanita, tempat wudu di atap, dan titik kereta listrik (config/layananHaram.ts), masing-masing disambung lurus ke lajur terdekat */
const layNodes: NavNode[] = [], layEdges: NavEdge[] = []
{
  const w = (a: string, b: string) => { layEdges.push({ a, b, kind: 'walk' }) }
  for (const k of BILIK) layNodes.push(n(`f_${k.id}`, ...depanBilik(k), k.lantai === 2 ? 3 : k.lantai))
  w('f_rw88', 'pt_88_lajur')
  layNodes.push(n('rw65_lajur', ...fromFahd(bilik('rw65').a + bukaan(bilik('rw65')), ESC.axis), 1)); w('f_rw65', 'rw65_lajur'); w('rw65_lajur', 'esk_utara_pintu'); w('rw65_lajur', 'lt2_poros')
  for (const id of ['wudu_pria', 'wudu_wanita']) { const k = bilik(id); layNodes.push(n(`atap_${id}`, ...fromFahd(k.a + bukaan(k), ROOF_LANE), 3)); w(`f_${id}`, `atap_${id}`); w(`atap_${id}`, 'atap_lorong') }
  layNodes.push(n('ajyad5_depan', ...DEPAN_5)); w('g_ajyad5', 'ajyad5_depan')
  for (const t of TITIK_KERETA) { layNodes.push(n(`f_${t.id}`, ...depanKereta(t))); w(t.simpul, `f_${t.id}`) }
}
/**
 * Basemen sayap Raja Fahd (config/basemenFahd.ts): dari pelataran turun ke kaki tangga, lewat salah satu dari tiga pintu, lalu ke lajur di antara tiang. Kedua sisi bertemu di dalam ruang.
 * Tidak ada jalan kursi roda: lift ke basemen belum ditemukan sumbernya.
 */
for (const s of [1, -1] as const) {
  const k = s > 0 ? 's' : 'u', j = jalanBasemen(s), w = (...ids: string[]) => { for (let i = 1; i < ids.length; i++) inEdges.push({ a: ids[i - 1], b: ids[i], kind: 'walk' }) }
  inNodes.push(n(`bf_${k}_depan`, ...j.depan), n(`bf_${k}_1`, ...j.puncak), n(`bf_${k}_0`, ...j.kaki, M), n(`bf_${k}_lorong`, ...j.lorong, M), n(`bf_${k}_halaqah`, ...j.halaqah, M), n(`bf_${k}_tengah`, ...j.tengah, M))
  w('fahd_out', `bf_${k}_depan`, `bf_${k}_1`); inEdges.push({ a: `bf_${k}_0`, b: `bf_${k}_1`, kind: 'stairs' })
  for (const p of PINTU_BAWAH.filter((q) => q.s === s)) { inNodes.push(n(`pt_${p.no}_luar`, ...depanPintu(p, 0.95), M), n(`pt_${p.no}`, ...p.at, M), n(`pt_${p.no}_dalam`, ...depanPintu(p, -1.2), M)); w(`bf_${k}_0`, `pt_${p.no}_luar`, `pt_${p.no}`, `pt_${p.no}_dalam`, `bf_${k}_lorong`) }
  w(`bf_${k}_lorong`, `bf_${k}_halaqah`, `bf_${k}_tengah`)
}
inNodes.push(n('bf_air', ...AIR_BASEMEN.stand, M)); inEdges.push({ a: 'bf_s_lorong', b: 'bf_air', kind: 'walk' }, { a: 'bf_s_tengah', b: 'bf_u_tengah', kind: 'walk' })
inNodes.push(n('fahd_out', INTERIOR.start[0], INTERIOR.start[1]), n('lt2_ujung', FAHD_NAVE_END[0], FAHD_NAVE_END[1], 1), n('pandang', INTERIOR.view[0], INTERIOR.view[1], 1))
inNodes.push(n('f_zamzam_fahd', ...BERDIRI_MINUM))
inEdges.push({ a: 'fahd_out', b: 'f_zamzam_fahd', kind: 'walk' }, { a: 'fahd_out', b: 'g_fahd', kind: 'walk' }, { a: 'esd_lorong1', b: 'lt2_kubah', kind: 'walk' }, { a: 'lt2_kubah', b: 'lt2_ujung', kind: 'walk' }, { a: 'lt2_ujung', b: 'pandang', kind: 'walk' }, { a: 'pandang', b: 'tangga_1', kind: 'walk' })

/**
 * Perluasan Raja Abdullah (config/perluasan.ts): poros kehormatan dari Gerbang Al-Quds sampai Gerbang Raja Abdullah, lintasan di depan pintu-pintu sisi Ka'bah, dua dari delapan
 * kelompok eskalator, lift, dan tiga jembatan ke lantai atas masjid lama. Titik beloknya dicari di antara tiang; haramNav.test.ts memeriksa semua ruasnya.
 */
const kaNodes: NavNode[] = [], kaEdges: NavEdge[] = []
{
  const w = (...ids: string[]) => { for (let i = 1; i < ids.length; i++) kaEdges.push({ a: ids[i - 1], b: ids[i], kind: 'walk' }) }
  const p = (id: string, q: Pt, floor = 0) => { kaNodes.push(n(id, ...q, floor)) }
  const S = KA_S, G = kutub(292)
  p('ka_s0', kutub(S)); p('ka_s18', kutub(S, 18 * KA_U)); p('ka_s22', kutub(S, -22 * KA_U)); p('ka_s_belok', [-89, -184]); p('ka_fath_belok', [-9, -198])
  p('ka_poros', kutub(262)); p('ka_kubah', G); p('ka_gerbang_dalam', kutub(378)); p('g_abdullah', gate('abdullah').pos); p('ka_luar', kutub(396))
  w('g_quds', 'ka_s0', 'ka_poros', 'ka_kubah', 'ka_gerbang_dalam', 'g_abdullah', 'ka_luar'); w('g_hudaybiyah', 'ka_s18', 'ka_s0'); w('g_fath', 'ka_fath_belok', 'ka_s22', 'ka_s_belok', 'ka_s0')
  // pelataran utara (config/pelataranUtara.ts): lajur melintang di bawah kedua jembatan tengah, depan teras, dan dua toilet terdekat
  LAJUR_A.forEach((a, i) => { for (const [k, s] of [['b', 1], ['t', -1]] as const) if (i || s > 0) p(i ? `ut_${k}${i}` : 'ut_0', kutub(LAJUR_R, s * a)) })
  p('ut_teras', kutub(TERAS_R)); w('ka_luar', 'ut_0', 'ut_teras'); for (const k of ['b', 't']) w('ut_0', ...LAJUR_A.slice(1).map((_, i) => `ut_${k}${i + 1}`))
  for (const f of FACILITIES.filter((q) => q.id.startsWith('toilet_utara'))) { p(f.node, f.stand); w('ut_0', f.node) }
  p('ka_lift0', KA_LIFT.stand); p('ka_lift1', KA_LIFT.stand, 1); w('ka_poros', 'ka_lift0'); kaEdges.push({ a: 'ka_lift0', b: 'ka_lift1', kind: 'lift' })
  for (const [id, belok] of [['b1', [[-189, -170]]], ['t1', [[-106, -226]]]] as [string, Pt[]][]) {
    const g = KA_ESC.find((e) => e.id === id)!, foot = g.r + KA_ESC_RUN, q = `ka_${id}`
    p(`${q}_depan`, kutub(foot + 3.5, g.a)); p(`${q}_naik_0`, kutub(foot + 0.5, g.a, 1.3)); p(`${q}_turun_0`, kutub(foot + 0.5, g.a, -1.3))
    p(`${q}_naik_1`, kutub(g.r - 0.5, g.a, 1.3), 1); p(`${q}_turun_1`, kutub(g.r - 0.5, g.a, -1.3), 1); p(`${q}_atas`, kutub(g.r - 3.5, g.a), 1)
    belok.forEach((c, i) => p(`${q}_belok${i}`, c)); w('ka_poros', ...belok.map((_, i) => `${q}_belok${i}`), `${q}_depan`)
    w(`${q}_depan`, `${q}_naik_0`); w(`${q}_turun_0`, `${q}_depan`); w(`${q}_naik_1`, `${q}_atas`, `${q}_turun_1`)
    kaEdges.push({ a: `${q}_naik_0`, b: `${q}_naik_1`, kind: 'escalator', oneWay: true }, { a: `${q}_turun_1`, b: `${q}_turun_0`, kind: 'escalator', oneWay: true })
  }
  // lantai atas: di depan ketiga jembatan, lalu ke lantai atas masjid lama
  for (const b of KA_BRIDGES) { p(`ka_j_${b.id}`, kutub(b.r1 + 8, b.a), 1); p(`ka_j_${b.id}_lama`, kutub(b.r0 - 6, b.a), 1); w(`ka_j_${b.id}`, `ka_j_${b.id}_lama`) }
  p('ka_atas_belok', [-78, -191], 1); p('ka_atas_lift', [-172, -157], 1)
  w('ka_lift1', 'ka_atas_lift', 'ka_b1_atas'); w('ka_j_barat', 'ka_atas_belok', 'ka_j_tengah', 'ka_j_timur')
  // di tiap sisi: puncak eskalator ke jembatan, dan puncak eskalator ke area karpet, tempat minum, lalu balkon di sisi kubah
  for (const [k, side, esc, jembatan] of [['b', 1, 'ka_b1_atas', 'ka_j_barat'], ['t', -1, 'ka_t1_atas', 'ka_j_tengah']] as const) {
    const q = kaAtas(side), id = (s: string) => `ka_atas_${k}_${s}`, akhir = side > 0 ? 'ka_pandang' : 'ka_pandang_t'
    for (const s of ['jembatan', 'depan', 'masuk', 'saf', 'minum', 'halaman', 'belok', 'kubah'] as const) p(id(s), q[s], 1)
    p(akhir, q.pandang, 1)
    w(esc, id('jembatan'), id('depan'), jembatan); w(esc, id('masuk'), id('saf')); w(id('minum'), id('halaman'), id('belok'), id('kubah'), akhir)
  }
  p('ka_atas_b_lift', kaAtas(1).lift, 1); w('ka_lift1', 'ka_atas_b_lift', 'ka_atas_b_minum'); w('ka_j_barat_lama', 'teras_b')
}

export const HARAM_NAV: NavGraph = {
  nodes: [
    // pelataran Mataf (lingkar luar, jauh dari Ka'bah dan Hijir Ismail)
    n('mataf_w', -62, 10, M), n('mataf_nw', -68, -14.8, M), n('mataf_n', -10, -62, M), n('mataf_e', 58, 0, M), n('mataf_s', -13.4, 58.3, M), n('hajar', hajar[0], hajar[1], M),
    // lorong Gerbang Umrah (barat) dan lajur menuju lift
    n('umrah_out', -186, -40), n('umrah', -169, -37), n('umrah_a', -128, -28), n('umrah_b', -100, -22.6), n('lane_b', -94, -12.5),
    n('lane_n', -87.5, -2.5), n('lane_s', -87, 0.5), n('lane_e', -84.5, 13), n('arcade_w', -76.5, 16.5), n('lift_0', INTERIOR.liftDoor[0], INTERIOR.liftDoor[1]),
    // lantai atas: teras di atas serambi
    n('teras_b', -85.5, -14, 1), n('balkon', INTERIOR.balcony[0], INTERIOR.balcony[1], 1),
    // lajur teras dari lift ke balkon
    n('teras_n', -89.5, -14, 1), n('teras', -89.5, 8, 1), n('lift_1', INTERIOR.liftDoor[0], INTERIOR.liftDoor[1], 1),
    // tangga teras barat (config/haramStairs.ts): kaki tangga di lantai dasar, puncaknya di teras
    n('tangga_0', TANGGA.bottom[0], TANGGA.bottom[1] - 1.5), n('tangga_1', TANGGA.top[0], TANGGA.top[1] + 3, 1), n('teras_s', -81.5, 36, 1),
    // ramp ruang shalat barat: dari lajur di sebelah lorong Gerbang Umrah, naik ke lantai 2, lalu ke teras lewat lengkung
    n('ramp_lane_n', -166.5, -36.4), n('ramp_lane_m', ...fromFahd(RAMP_LANE.a, FAHD.depth + 4)), n('ramp_lane_s', ...fromFahd(RAMP_LANE.a, RAMP_LANE.b)), n('ramp_0', RAMP.bottom[0] - 1.5, RAMP.bottom[1]),
    n('ramp_1', RAMP.top[0] + 1.5, RAMP.top[1] + 0.5, 1), n('pintu_s', -84.75, 34.4, 1),
    // ruang shalat lantai 2 sisi barat (di atas lorong Gerbang Umrah), dicapai lewat lajur di sebelah ramp
    n('lt2_lajur', -91.5, 26.5, 1), n('lt2_barat', -130, 26.5, 1),
    // Gerbang Raja Abdulaziz (selatan) dan pelataran menuju hotel
    n('abdulaziz_a', -24, 104.6), n('abdulaziz', -37, 161), n('plaza', PLAZA_PATH[0][0], PLAZA_PATH[0][1]), n('plaza_w', PLAZA_PATH[1][0], PLAZA_PATH[1][1]), n('hotel', ...ABRAJ_DOOR.hotel.out),
    // lorong timur ke Mas'a, Safa dan Marwah
    // fasilitas yang sudah ada di permainan: tempat minum Zamzam dan area shalat di belakang Maqam Ibrahim
    n('zamzam', ZAMZAM_STAND[0], ZAMZAM_STAND[1], M), n('maqam', MAQAM_PRAY[0], MAQAM_PRAY[1], M),
    ...downNodes, ...gateNodes, ...facNodes, ...escNodes, ...inNodes, ...roofNodes, ...layNodes, ...kaNodes,
    n('masaa_w', 100, 0), n('masaa', 113, 0), m('safa', MASAA_MID_X, MASAA.safaZ - 4), m('masaa_mid', MASAA_MID_X, 0), m('marwah', MASAA_MID_X, MASAA.marwahZ + 6),
    // Bab As-Salam di dinding timur Mas'a: simpul di lintasan sejajar gerbang, lalu simpul di ambang gerbang
    m('masaa_salam', MASAA_MID_X, SALAM_Z), m('g_salam', MASAA.x1 + 0.5, SALAM_Z),
    // Gerbang An-Nabi dan pelataran di luar dinding timur, menuju eskalator Al-Arqam dan tangga Marwah
    m('masaa_nabi', MASAA_MID_X, NABI_Z), m('g_nabi', MASAA.x1 + 0.5, NABI_Z), m('nabi_luar', ANNEX.x1 + 6, NABI_Z), m('salam_luar', ANNEX.x1 + 6, SALAM_Z), m('marwah_luar', ANNEX.x1 + 6, annexMouth(annex('marwah')) - 4),
    // lantai satu Mas'a (lantai navigasi 2): ujung Safa dan Marwah di depan bukaan bundar, dan lintasan sejajar tiap pintu bangunan naik
    m('safa_1', MASAA_MID_X + 14, MASAA_UP.safa.z - MASAA_UP.safa.r - 3, 2), m('marwah_1', MASAA_MID_X + 12, MASAA_UP.marwah.z + MASAA_UP.marwah.r + 5, 2),
    ...upNodes, ...pmNodes,
  ],
  edges: [
    ...([['mataf_w', 'mataf_nw'], ['mataf_nw', 'mataf_n'], ['mataf_n', 'mataf_e'], ['mataf_e', 'mataf_s'], ['mataf_s', 'mataf_w'], ['hajar', 'mataf_e'], ['hajar', 'mataf_s'],
      ['umrah_out', 'umrah'], ['umrah', 'umrah_a'], ['umrah_a', 'umrah_b'], ['umrah_b', 'lane_b'], ['lane_b', 'lane_n'], ['lane_n', 'lane_s'], ['lane_s', 'lane_e'],
      ['lane_s', 'arcade_w'], ['lift_0', 'arcade_w'], ['lane_e', 'lift_0'],
      ['teras_b', 'balkon'], ['teras_b', 'teras_n'], ['teras_n', 'teras'], ['teras', 'lift_1'],
      ['arcade_w', 'tangga_0'], ['tangga_1', 'teras_s'], ['teras_s', 'lift_1'], ['teras_s', 'pintu_s'], ['pintu_s', 'ramp_1'],
      ['umrah', 'ramp_lane_n'], ['ramp_lane_n', 'umrah_a'], ['ramp_lane_n', 'ramp_lane_m'], ['ramp_lane_m', 'ramp_lane_s'], ['ramp_lane_s', 'ramp_0'], ['ramp_1', 'lt2_lajur'], ['lt2_lajur', 'lt2_barat'],
      ['abdulaziz_a', 'abdulaziz'], ['abdulaziz', 'plaza'], ['plaza', 'plaza_w'], ['plaza_w', 'hotel'],
      ['masaa_w', 'masaa'], ['masaa', 'safa'], ['masaa', 'masaa_mid'], ['masaa_mid', 'safa'], ['masaa_salam', 'g_salam'],
      ['masaa_mid', 'masaa_nabi'], ['masaa_nabi', 'g_nabi'], ['g_nabi', 'nabi_luar'], ['g_salam', 'salam_luar'], ['marwah_luar', 'tangga_marwah'],
      ['m1_arqam', 'safa_1'], ['m1_arqam', 'm1_marwah'], ['m1_marwah', 'marwah_1']] as [string, string][]).map(([a, b]): NavEdge => ({ a, b, kind: 'walk' })),
    ...downEdges, ...gateEdges, ...facEdges, ...escEdges, ...inEdges, ...roofEdges, ...layEdges, ...kaEdges, ...upEdges, ...pmEdges,
    { a: 'zamzam', b: 'mataf_e', kind: 'walk' }, { a: 'zamzam', b: 'hajar', kind: 'walk' }, { a: 'maqam', b: 'hajar', kind: 'walk' },
    { a: 'lift_0', b: 'lift_1', kind: 'lift' },
    { a: 'tangga_0', b: 'tangga_1', kind: 'stairs' },
    { a: 'ramp_0', b: 'ramp_1', kind: 'ramp' },
  ],
}

/** tujuan yang bisa dipilih pemain */
export const NAV_PLACES: NavPlace[] = [
  { id: 'hajar', name: "Ka'bah · awal tawaf (Hajar Aswad)", cat: 'Ibadah' },
  { id: 'mataf_w', name: 'Mataf (pelataran tawaf)', cat: 'Ibadah' },
  { id: 'safa', name: 'Safa', cat: 'Ibadah' },
  { id: 'marwah', name: 'Marwah', cat: 'Ibadah' },
  { id: 'safa_1', name: "Mas'a lantai satu · ujung Safa", cat: 'Ibadah', note: 'garis tengah bukaan bundar perkiraan; kursi roda lewat Lift Al-Arqam atau Lift Marwah' },
  { id: 'marwah_1', name: "Mas'a lantai satu · ujung Marwah", cat: 'Ibadah', note: 'garis tengah bukaan bundar perkiraan; kursi roda lewat Lift Al-Arqam atau Lift Marwah' },
  { id: 'balkon', name: "Balkon lantai atas (pandangan ke Ka'bah)", cat: 'Pandangan' },
  { id: 'maqam', name: 'Maqam Ibrahim (tempat shalat di belakangnya)', cat: 'Ibadah' },
  ...FACILITIES.filter((f) => f.node).map((f): NavPlace => ({ id: f.node, name: f.name, cat: f.kind === 'pray' ? 'Ibadah' : 'Fasilitas', note: f.id === 'zamzam' ? undefined : f.id.startsWith('toilet_utara') ? 'letak dari peta terbuka; bentuk dan arah pintunya perkiraan' : 'penempatan simulasi' })),
  { id: 'umrah', name: 'Gerbang Umrah (40)', cat: 'Gerbang' },
  { id: 'abdulaziz', name: 'Gerbang Raja Abdulaziz (1)', cat: 'Gerbang' },
  ...EXTRA_GATES.map((id): NavPlace => ({ id: `g_${id}`, name: `${gate(id).name} (${gate(id).no})`, cat: 'Gerbang', ...(gate(id).atas ? { note: 'di lantai atas, lewat Jembatan Ajyad' } : {}) })),
  { id: 'ajyad_kaki', name: 'Jembatan Ajyad (ramp ke Pintu 3, lantai atas)', cat: 'Akses lantai', note: 'panjang dan lebarnya dari sumber; letak persisnya perkiraan; di simulasi ini 1:7, lebih curam daripada ramp kursi roda yang lazim' },
  { id: 'syub_kaki', name: 'Ramp Syubaikah (dari pelataran barat ke lantai atas)', cat: 'Akses lantai', note: 'jalurnya dari satelit 2019; ketinggian, kemiringan (1:12) dan pintunya perkiraan' },
  { id: 'pendek_pintu', name: 'Jembatan pendek jalur Ajyad (dekat Pintu 5, lantai atas)', cat: 'Akses lantai', note: 'letaknya dari foto udara 2019; lebar dan pintunya perkiraan' },
  { id: 'jalur_kaki', name: 'Jalur timur Jembatan Ajyad (dari pelataran timur ke Pintu 3)', cat: 'Akses lantai', note: 'bentuknya dari foto udara 2019; tempat turunnya dan kemiringannya (1:10) perkiraan' },
  { id: 'ajyad_pandang', name: "Teras selatan (pandangan ke Ka'bah, dari Jembatan Ajyad)", cat: 'Pandangan' },
  { id: 'g_salam', name: SALAM.name, cat: 'Gerbang', note: "di dinding timur Mas'a" },
  ...PINTU_SAYAP.map((p): NavPlace => ({ id: `pt_${p.no}`, name: `Pintu ${p.no}${p.landai ? ' (landai)' : ''} · sayap Raja Fahd`, cat: 'Gerbang', note: p.jenis === 'dinding' ? 'letak dari peta terbuka; bentuknya dari foto' : 'di bangunan eskalator; letak dari peta terbuka', ...(p.landai ? { access: true } : {}) })),
  ...PINTU_BAWAH.map((p): NavPlace => ({ id: `pt_${p.no}`, name: `Pintu ${p.no} · basemen sayap Raja Fahd`, cat: 'Gerbang', note: 'letak dari peta terbuka; bentuknya perkiraan; hanya lewat tangga' })),
  { id: 'bf_u_halaqah', name: 'Lingkaran tahfiz, basemen sayap Raja Fahd (utara)', cat: 'Ibadah', note: 'keberadaannya dari sumber, letaknya perkiraan' },
  { id: 'bf_s_halaqah', name: 'Lingkaran tahfiz, basemen sayap Raja Fahd (selatan)', cat: 'Ibadah', note: 'keberadaannya dari sumber, letaknya perkiraan' },
  { id: 'bf_air', name: 'Air minum basemen sayap Raja Fahd', cat: 'Fasilitas', note: 'keberadaannya dari peta terbuka, letaknya perkiraan' },
  { id: 'lift_m', name: 'Lift sisi barat (lantai Mataf)', cat: 'Akses lantai', note: 'akses kursi roda; penempatan simulasi', access: true },
  { id: 'lift_t_m', name: 'Lift sisi timur (lantai Mataf)', cat: 'Akses lantai', note: "akses kursi roda ke Mas'a; penempatan simulasi", access: true },
  { id: 'lift_t_0', name: 'Lift sisi timur (lantai dasar)', cat: 'Akses lantai', note: 'akses kursi roda ke Mataf; penempatan simulasi', access: true },
  { id: 'lift_0', name: 'Lift sisi barat (lantai dasar)', cat: 'Akses lantai', note: 'akses kursi roda', access: true },
  { id: 'lift_1', name: 'Lift sisi barat (lantai atas)', cat: 'Akses lantai', note: 'akses kursi roda', access: true },
  ...(['umrah', 'quds', 'fath', 'fahd', 'abdulaziz', 'tg_b', 's_a', 'ub_a'] as const).map((k): NavPlace => ({ id: `tm_${k}_1`, name: incline(`turun_${k}`).name + (/Mataf/.test(incline(`turun_${k}`).name) ? '' : ' (ke Mataf)'), cat: 'Akses lantai', note: 'letak dari peta terbuka; tinggi turunnya perkiraan' })),
  { id: 'tm_timur_0', name: "Tangga dan eskalator Mataf ke Mas'a", cat: 'Akses lantai', note: 'penempatan simulasi' },
  { id: 'tangga_0', name: 'Tangga teras barat', cat: 'Akses lantai', note: 'penempatan simulasi' },
  { id: 'ramp_0', name: 'Ramp ruang shalat barat (kemiringan 1:7)', cat: 'Akses lantai', note: 'penempatan simulasi; lebih curam daripada ramp kursi roda yang lazim, untuk kursi roda pakai lift' },
  { id: 'lt2_barat', name: 'Ruang shalat lantai 2 (barat)', cat: 'Ibadah', note: 'tata ruang interpretatif' },
  ...INNER_ESC.map((g): NavPlace => ({ id: `esd_${g.id}_depan`, name: g.name, cat: 'Akses lantai', note: 'letak dari peta terbuka; kemiringannya 30° (baku)' })),
  ...(['selatan', 'utara'] as const).map((k): NavPlace => ({ id: `tgf_${k}_0`, name: `Tangga Gerbang Raja Fahd (sisi ${k})`, cat: 'Akses lantai', note: 'letak dan bentuk dari peta terbuka' })),
  { id: 'mz_selatan_pintu', name: 'Mezanin selatan (Pintu 80)', cat: 'Akses lantai', note: 'letak dari peta terbuka; tingginya perkiraan' },
  { id: 'mz_utara_pintu', name: 'Mezanin utara (Pintu 78)', cat: 'Akses lantai', note: 'letak dari peta terbuka; tingginya perkiraan' },
  { id: 'lift_fahd_0', name: 'Lift Gerbang Raja Fahd (lantai dasar)', cat: 'Akses lantai', note: 'akses kursi roda; keberadaannya dari sumber, letak persisnya perkiraan', access: true },
  { id: 'lift_fahd_1', name: 'Lift Gerbang Raja Fahd (lantai atas)', cat: 'Akses lantai', note: 'akses kursi roda', access: true },
  { id: 'lift_fahd_2', name: 'Lift Gerbang Raja Fahd (atap)', cat: 'Akses lantai', note: 'akses kursi roda; keberadaannya dari sumber, letak persisnya perkiraan', access: true },
  ...ROOF_ESC.map((g): NavPlace => ({ id: `esd_${g.id}_depan`, name: g.name, cat: 'Akses lantai', note: 'letak dari peta terbuka; kemiringannya 30° (baku)' })),
  ...(['selatan', 'utara'] as const).map((k): NavPlace => ({ id: `tgf_${k}_2`, name: `Tangga ke atap (sisi ${k})`, cat: 'Akses lantai', note: 'letak dan bentuk dari peta terbuka' })),
  { id: 'atap_pandang', name: "Atap · tepi dalam (pandangan ke Ka'bah)", cat: 'Pandangan', note: 'menyeberangi lajur kereta golf' },
  { id: 'atap_loket', name: 'Atap · loket dan parkir kereta golf tawaf', cat: 'Fasilitas', note: 'layanannya dari sumber; letaknya perkiraan' },
  { id: 'atap_sayap', name: 'Atap · pelataran salat sayap Raja Fahd', cat: 'Ibadah' },
  ...PINTU_TIMUR.map((p): NavPlace => ({ id: `pm_${p.no}`, name: `Pintu ${p.no}${p.nama ? ` ${p.nama}` : ''} · Mas'a`, cat: 'Gerbang', note: 'letak dari peta terbuka; bentuk dan ukurannya perkiraan' })),
  { id: `pm_${MEZ15.no}_dalam`, name: "Mezanin Mas'a (Pintu 15)", cat: 'Akses lantai', note: 'pintu, tingkat dan tangganya dari peta terbuka; tinggi, ukuran dan susunannya perkiraan; hanya lewat tangga' },
  { id: 'arqam', name: "Gerbang 16 Al-Arqam (eskalator ke lantai satu Mas'a)", cat: 'Akses lantai', note: 'letak dari sumber; bentuk dan ukuran perkiraan' },
  { id: 'tangga_marwah', name: "Tangga Marwah (ke lantai satu Mas'a)", cat: 'Akses lantai', note: 'di dekat Gerbang 25; bentuk dan ukuran perkiraan' },
  ...ANNEXES.map((k): NavPlace => ({ id: `${UP_ID[k.id]}_lift0`, name: `${ANNEX_LIFT.name[k.id]} (ke lantai satu Mas'a)`, cat: 'Akses lantai', note: 'akses kursi roda; keberadaannya dari sumber, letak persisnya perkiraan', access: true })),
  { id: 'pandang', name: 'Teras di ujung lorong Gerbang Raja Fahd (pandangan ke Ka\'bah)', cat: 'Pandangan' },
  ...ESC_BLOCKS.map((k): NavPlace => ({ id: `esk_${k.id}_depan`, name: `${k.name} (Perluasan Raja Fahd)`, cat: 'Akses lantai', note: 'tapak dari peta; susunan di dalamnya perkiraan' })),
  { id: 'lt2_kubah', name: 'Ruang salat lantai atas sayap Raja Fahd (bawah kubah tengah)', cat: 'Ibadah' },
  { id: 'g_abdullah', name: 'Gerbang Raja Abdullah (100)', cat: 'Gerbang', note: 'di Perluasan Raja Abdullah' },
  { id: 'ut_teras', name: 'Pelataran utara · depan teras bertingkat', cat: 'Pandangan', note: 'letak pelataran dari peta dan satelit; tinggi terasnya perkiraan' },
  { id: 'ka_kubah', name: 'Perluasan Raja Abdullah · lorong kehormatan (bawah kubah utama)', cat: 'Ibadah', note: 'letak kubah dari peta; tiang dan lebar lorongnya perkiraan' },
  { id: 'ka_pandang', name: 'Perluasan Raja Abdullah · balkon lantai atas di sisi kubah', cat: 'Pandangan', note: 'letak kubah dari peta; tiang dan pagarnya perkiraan' },
  { id: 'ka_pandang_t', name: 'Perluasan Raja Abdullah · balkon lantai atas di sisi kubah (timur)', cat: 'Pandangan', note: 'letak kubah dari peta; tiang dan pagarnya perkiraan' },
  { id: 'ka_atas_b_saf', name: 'Perluasan Raja Abdullah · area salat lantai atas (barat)', cat: 'Ibadah', note: 'letak karpetnya penempatan simulasi' },
  { id: 'ka_atas_t_saf', name: 'Perluasan Raja Abdullah · area salat lantai atas (timur)', cat: 'Ibadah', note: 'letak karpetnya penempatan simulasi' },
  { id: 'ka_b1_depan', name: 'Eskalator Perluasan Raja Abdullah (sisi barat)', cat: 'Akses lantai', note: 'letak dari peta terbuka; arah lajurnya ditentukan simulasi' },
  { id: 'ka_t1_depan', name: 'Eskalator Perluasan Raja Abdullah (sisi timur)', cat: 'Akses lantai', note: 'letak dari peta terbuka; arah lajurnya ditentukan simulasi' },
  { id: 'ka_lift0', name: 'Lift Perluasan Raja Abdullah (lantai dasar)', cat: 'Akses lantai', note: 'akses kursi roda; keberadaannya dari sumber, letaknya penempatan simulasi', access: true },
  { id: 'ka_lift1', name: 'Lift Perluasan Raja Abdullah (lantai atas)', cat: 'Akses lantai', note: 'akses kursi roda; keberadaannya dari sumber, letaknya penempatan simulasi', access: true },
  { id: 'hotel', name: 'Hotel saya (Tower Zamzam)', cat: 'Akomodasi', note: 'lewat Gerbang Raja Abdulaziz dan pelataran selatan' },
]
export const HOTEL_NODE = 'hotel'
export const FLOOR_NAME = ['Lantai dasar', 'Lantai atas', "Lantai satu Mas'a", 'Atap masjid', 'Lantai −1 (Mataf dan basemen)', "Mezanin (Gerbang Fahd dan Mas'a)", 'Mezanin atas']
/** teks petunjuk untuk sambungan berikutnya */
export const VIA_HINT: Record<string, string> = { walk: '', escalator: 'lewat eskalator', lift: 'gunakan lift (tombol interaksi)', stairs: 'lewat tangga', ramp: 'lewat ramp' }
