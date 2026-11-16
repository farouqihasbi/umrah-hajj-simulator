import { FLAG_COLOR, VEST_COLOR, hairNodes, hijabNodes, type Look } from './look'

/** satu berkas untuk semua karakter (tools/blender/build_minifig.py): badan mainan balok + busana dan aksesori sebagai simpul */
export const CHARACTER_URL = '/assets/characters/minifig.glb'
/** model yang sama dengan jumlah segitiga jauh lebih sedikit, khusus kerumunan (tools/assets/build_crowd_lod.mjs); simpul, bahan dan tulangnya sama */
export const CROWD_URL = '/assets/characters/minifig_crowd.glb'
const SHOE = '#1c1b19'

/** warna tiap bahan menurut busana: pria berihram bertelanjang dada di balik rida', yang lain berlengan panjang */
export function tintFor(L: Look, idtiba: boolean): Record<string, string> {
  const ihram = !L.female && L.outfit === 'ihram', trousers = !L.female && (L.outfit === 'staff' || L.outfit === 'koko')
  return {
    // tanpa wajah: cetakan mata dan mulut diwarnai sama dengan kulit
    skin: L.skin, face: L.skin, glint: L.skin, hair: L.hair, hijab: L.hijab, cloth: L.cloth, vest: VEST_COLOR, flag: FLAG_COLOR,
    torso: ihram ? L.skin : L.cloth, armU_L: L.cloth, armU_R: ihram && idtiba ? L.skin : L.cloth, armLo: ihram ? L.skin : L.cloth,
    hip: trousers ? L.cloth2 : L.cloth, leg: ihram ? L.skin : trousers ? L.cloth2 : L.cloth,
    foot: ihram || (!L.female && L.outfit === 'gamis') ? L.skin : SHOE,
  }
}
/** simpul yang tampil menurut busana. Pria berihram tanpa penutup kepala; wanita selalu berhijab dan berbusana panjang */
/** barang yang sedang dibawa di tangan kiri: tas belanja atau dokumen perjalanan (bukan bagian dari tampilan tetap) */
export interface Carry { shop?: boolean; docs?: boolean; /** sandal dititipkan di rak (Masjidil Haram) */ barefoot?: boolean }
export function partsFor(L: Look, idtiba: boolean, flag: boolean, carry: Carry = {}): Record<string, boolean> {
  const ihram = !L.female && L.outfit === 'ihram'
  const packOut = L.female && (L.hijabStyle ?? 'sedang') !== 'travel'
  return {
    ...hairNodes(L), ...hijabNodes(L),
    // tokoh tanpa wajah: alis, bulu mata, janggut, kumis, dan kacamata tidak ditampilkan
    brows: false, lashes: false, beard: false, moustache: false, glasses: false,
    izar: ihram, rida: ihram && !idtiba, rida_idtiba: ihram && idtiba,
    // sandal terbuka untuk pria berihram dan bergamis (kaki tampil sewarna kulit); busana lain memakai sepatu
    sandal: (ihram || (!L.female && L.outfit === 'gamis')) && !carry.barefoot,
    robe_m: !L.female && L.outfit === 'gamis', robe_f: L.female,
    vest: L.outfit === 'staff', idcard: L.idCard, bag: L.sling, flag,
    // tangan kiri hanya memegang satu barang: tas belanja, lalu dokumen, lalu tas tangan
    // ransel: di balik hijab yang kainnya jatuh di punggung dipakai simpul `backpack_out` (di luar kain); hijab travel berakhir di atas tas
    // gelas di tangan kanan hanya tampil selama klip minum (diatur render/Character.tsx)
    cup: false,
    backpack: !!L.backpack && !packOut, backpack_out: !!L.backpack && packOut, shopbag: !!carry.shop, docs: !!carry.docs && !carry.shop, handbag: !!L.handbag && !carry.shop && !carry.docs,
    // logo kloterin ikut tampil bersama bendera dan rompi
    flag_logo: flag, vest_logo: L.outfit === 'staff',
  }
}
