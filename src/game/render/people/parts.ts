import { assetUrl } from '../../config/build'
import { FLAG_COLOR, VEST_COLOR, hairNodes, hijabNodes, type HijabStyle, type Look } from './look'

/** satu berkas untuk semua karakter (tools/blender/build_human.py): badan berproporsi manusia tanpa wajah + busana dan aksesori sebagai simpul */
export const CHARACTER_URL = assetUrl('/assets/characters/minifig.glb')
/** model yang sama khusus kerumunan (dibuat skrip yang sama), tiga tingkat detail: nama simpul berakhiran `_lod0..2`; bahan dan tulangnya sama */
export const CROWD_URL = assetUrl('/assets/characters/minifig_crowd.glb')
const SHOE = '#1c1b19'

/** warna tiap bahan menurut busana. Bagian badan di balik kain diwarnai sama dengan kainnya, jadi celah saat duduk atau sujud tidak menampakkan kulit;
 *  pada pria berihram itu berarti badan, lengan atas, dan pusar sampai bawah lutut. Saat idtiba' bahu dan lengan kanan memang terbuka. */
export function tintFor(L: Look, idtiba = false): Record<string, string> {
  const ihram = !L.female && L.outfit === 'ihram', trousers = wearsShirt(L)
  return {
    skin: L.skin, hair: L.hair, hijab: L.hijab, cloth: L.cloth, vest: L.vest ?? VEST_COLOR, flag: FLAG_COLOR, fringe: L.cloth,
    torso: ihram && idtiba ? L.skin : L.cloth, armU_L: L.cloth, armU_R: ihram && idtiba ? L.skin : L.cloth, armLo: ihram ? L.skin : L.cloth,
    hip: trousers ? L.cloth2 : L.cloth, leg: ihram ? L.skin : trousers ? L.cloth2 : L.cloth,
    foot: ihram || (!L.female && L.outfit === 'gamis') ? L.skin : SHOE,
  }
}
/** bagian badan (nama bahan) yang seluruhnya di balik kain, jadi tidak digambar: bila digambar, ketiaknya menembus kain saat sujud.
 *  Kain atas ihram terbuka di sisi kanan (dan di bahu saat idtiba'); kemeja sewarna dengan badan di baliknya */
export const hiddenBody = (L: Look): string[] => wearsShirt(L) || (!L.female && L.outfit === 'ihram') ? [] : ['torso', 'armU_L', 'armU_R']
/** tinggi tepi bawah tiap hijab pada pose diam (m); sama dengan `hij(...)` di build_human.py */
export const HIJAB_HEM: Record<HijabStyle, number> = { travel: 1.335, pendek: 1.245, segiempat: 1.22, sedang: 1.135, pinggang: 0.985, panjang: 0.8 }
export const hijabHem = (L: Look) => HIJAB_HEM[L.hijabStyle ?? 'sedang']
/** kemeja dan celana: petugas dan pria berbusana koko atau kemeja */
const wearsShirt = (L: Look) => !L.female && (L.outfit === 'staff' || L.outfit === 'koko')
/** kopiah hanya untuk pria bergamis atau berkoko; TIDAK PERNAH saat berihram, apa pun pilihan yang tersimpan */
export const wearsKopiah = (L: Look) => !!L.kopiah && !L.female && (L.outfit === 'gamis' || L.outfit === 'koko')
/** simpul yang tampil menurut busana. Pria berihram tanpa penutup kepala; wanita selalu berhijab dan berbusana panjang */
/** barang yang sedang dibawa di tangan kiri: tas belanja atau dokumen perjalanan (bukan bagian dari tampilan tetap) */
export interface Carry { shop?: boolean; docs?: boolean; /** sandal dititipkan di rak (Masjidil Haram) */ barefoot?: boolean }
export function partsFor(L: Look, idtiba: boolean, flag: boolean, carry: Carry = {}): Record<string, boolean> {
  const ihram = !L.female && L.outfit === 'ihram', open = ihram || (!L.female && L.outfit === 'gamis')
  const packOut = L.female && (L.hijabStyle ?? 'sedang') !== 'travel'
  const cap = wearsKopiah(L)
  return {
    // di balik kopiah rambutnya selalu potongan pendek, supaya tidak menembus rajutannya
    ...hairNodes(cap && L.hairStyle !== 'botak' ? { ...L, hairStyle: 'pendek' } : L), ...hijabNodes(L),
    kopiah: cap, belt: ihram && !!L.belt && !idtiba /* saat idtiba' tertutup kain atas */,
    // tokoh tanpa wajah: alis, bulu mata, janggut, kumis, dan kacamata tidak ditampilkan
    brows: false, lashes: false, beard: false, moustache: false, glasses: false,
    izar: ihram, rida: ihram && !idtiba, rida_idtiba: ihram && idtiba,
    // pria berihram dan bergamis: telapak kaki berjari sewarna kulit dengan sandal terbuka; busana lain memakai sepatu (gelap; saat shalat terbaca sebagai kaus kaki)
    kaki: open, sepatu: !open, sandal: open && !carry.barefoot,
    robe_m: !L.female && L.outfit === 'gamis', robe_f: L.female, shirt: wearsShirt(L), pants: wearsShirt(L),
    vest: L.outfit === 'staff', idcard: L.idCard && !packOut,
    // hijab yang menutup dada: talinya di balik kain, kartunya tampak bila hijabnya tidak sampai menutupinya
    idcard_f: L.idCard && packOut && L.hijabStyle !== 'panjang' && L.hijabStyle !== 'pinggang',
    // pria berihram: tali tasnya di balik kain atas (`bag_i` = tasnya saja); saat idtiba' tasnya ikut tertutup kain
    bag: L.sling && !packOut && !ihram, bag_f: L.sling && packOut, bag_i: L.sling && ihram && !idtiba, flag, tongkat: !!L.cane,
    // tangan kiri hanya memegang satu barang: tas belanja, lalu dokumen, lalu tas tangan
    // ransel: di balik hijab yang kainnya jatuh di punggung dipakai simpul `backpack_out` (di luar kain); hijab travel berakhir di atas tas
    // gelas di tangan kanan hanya tampil selama klip minum (diatur render/Character.tsx)
    cup: false,
    backpack: !!L.backpack && !packOut, backpack_out: !!L.backpack && packOut, shopbag: !!carry.shop, docs: !!carry.docs && !carry.shop, handbag: !!L.handbag && !carry.shop && !carry.docs,
    // logo kloterin ikut tampil bersama bendera dan rompi
    flag_logo: flag, vest_logo: L.outfit === 'staff',
  }
}
