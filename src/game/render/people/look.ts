// Sistem karakter modular: satu "look" menentukan jenis kelamin, usia, warna kulit, rambut, janggut,
// tinggi, bentuk badan, busana, hijab dan aksesori. Dipakai karakter utama, NPC, dan kerumunan.
export type Outfit = 'ihram' | 'gamis' | 'koko' | 'abaya' | 'staff'
export type Ctx = 'haram' | 'city' | 'staff'
export interface Look {
  female: boolean
  /** 0 dewasa muda, 1 dewasa, 2 lansia */
  age: 0 | 1 | 2
  skin: string
  hair: string
  /** 0 tanpa janggut, 1 tipis, 2 sedang */
  beard: 0 | 1 | 2
  /** skala tinggi dan lebar badan */
  h: number
  w: number
  outfit: Outfit
  cloth: string
  /** celana (koko, petugas) */
  cloth2: string
  hijab: string
  sling: boolean
  idCard: boolean
  /** ransel di punggung dan tas tangan kecil di tangan kiri */
  backpack?: boolean
  handbag?: boolean
  /** sikap lanjut usia: badan membungkuk, langkah pendek */
  elder?: boolean
  /** bertongkat (hanya bersama `elder`) */
  cane?: boolean
  /** warna rompi; kosong = warna rompi rombongan */
  vest?: string
  /** model rambut pria; kosong = ikal */
  hairStyle?: HairStyle
  /** kopiah rajut putih (gamis dan koko); diabaikan saat berihram (parts.ts: wearsKopiah) */
  kopiah?: boolean
  /** sabuk di atas kain ihram bawah */
  belt?: boolean
  /** model hijab wanita; kosong = sedang */
  hijabStyle?: HijabStyle
}
/** model hijab di minifig.glb: instan pendek sebatas bahu (`hijab_short`), sedang menutup dada (`hijab`), khimar panjang sampai pinggul (`hijab_long`) */
export type HijabStyle = 'pendek' | 'sedang' | 'panjang' | 'segiempat' | 'travel' | 'pinggang'
export const HIJAB_STYLES: [HijabStyle, string][] = [['pendek', 'Instan pendek'], ['sedang', 'Sedang'], ['panjang', 'Khimar panjang'], ['segiempat', 'Segi empat'], ['travel', 'Travel ringkas'], ['pinggang', 'Panjang sepinggang']]
/** simpul hijab yang tampil: wanita selalu memakai tepat satu model; pria tidak pernah */
export function hijabNodes(L: Pick<Look, 'female' | 'hijabStyle'>): { hijab: boolean; hijab_short: boolean; hijab_long: boolean; hijab_square: boolean; hijab_travel: boolean; hijab_waist: boolean } {
  const st = L.female ? L.hijabStyle ?? 'sedang' : null
  return { hijab: st === 'sedang', hijab_short: st === 'pendek', hijab_long: st === 'panjang', hijab_square: st === 'segiempat', hijab_travel: st === 'travel', hijab_waist: st === 'pinggang' }
}
/** model rambut pria di minifig.glb: ikal (`hair`), pendek rapi (`hair_short`), sedang (`hair_medium`), atau botak (tanpa simpul) */
export type HairStyle = 'ikal' | 'pendek' | 'sedang' | 'botak'
export const HAIR_STYLES: [HairStyle, string][] = [['ikal', 'Ikal'], ['pendek', 'Pendek rapi'], ['sedang', 'Sedang'], ['botak', 'Botak']]
/** simpul rambut yang tampil: wanita selalu berhijab, jadi tidak ada simpul rambut yang ditampilkan */
export function hairNodes(L: Pick<Look, 'female' | 'hairStyle'>): { hair: boolean; hair_short: boolean; hair_medium: boolean } {
  const st = L.female ? null : L.hairStyle ?? 'ikal'
  return { hair: st === 'ikal', hair_short: st === 'pendek', hair_medium: st === 'sedang' }
}

/** warna kulit bawaan pemain dan pembimbing: sawo matang */
export const NATURAL = '#c08a5c'
/** warna kulit yang tersimpan di perangkat; "kuning mainan" dari versi lama diganti warna alami */
export const realSkin = (skin: string): string => (skin === '#f2c230' ? NATURAL : skin)
/** warna rompi petugas dan bendera rombongan; ubah di sini untuk menyesuaikan seragam travel */
export const VEST_COLOR = '#0E4F45'
/** rompi petugas masjid: kuning supaya mudah dibedakan dari pemandu rombongan (rancangan permainan, bukan seragam resmi) */
export const GUARD_VEST = '#d9b52c'
export const FLAG_COLOR = '#0E4F45'
export const SKIN = ['#f0c8a0', '#e3b48c', '#cf9f72', '#b98558', '#9a6a44', '#74492d', '#553622']
const HAIR = ['#15110e', '#1f1611', '#2b1d14']
// uban NPC dibuat abu-abu tua: tudung rambut berwarna terang terbaca seperti peci, padahal jamaah pria berihram tidak berpenutup kepala
const GREY = ['#5c5c5c', '#6b6b6b', '#7a7a7a']
const GAMIS = ['#f4f1e8', '#ece6d6', '#d9d6cf', '#c9d3dc', '#d8ccb4', '#b9bfae', '#8f8c86', '#55565a']
const KOKO = ['#f4f1e8', '#e6eef2', '#e9e2cf', '#cfd8c8']
const PANTS = ['#2b2f38', '#3a3a3e', '#4a4436', '#252a33']
const ABAYA = ['#16161a', '#16161a', '#24262e', '#1f2a3a', '#ece6d6', '#f4f1e8', '#b79a94', '#9aa58e', '#8a7868', '#4a2f38']
const HIJAB = ['#f4f1e8', '#ece6d6', '#d8c8b8', '#c9b9c0', '#b9c2b0', '#9aa6b4']
export const IHRAM = '#f5f3ec'

export function rng(seed: number) {
  let s = (Math.floor(seed) * 2654435761 + 12345) % 2147483647
  if (s <= 0) s += 2147483646
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
const pick = <T,>(r: () => number, list: T[]): T => list[Math.floor(r() * list.length) % list.length]

/** look acak yang tetap untuk satu `seed`. `ctx` menentukan campuran busana: di Masjidil Haram sebagian besar pria berihram */
export function makeLook(seed: number, ctx: Ctx = 'city', force?: Partial<Look>): Look {
  const r = rng(seed + 1)
  const female = force?.female ?? r() < (ctx === 'staff' ? 0.2 : 0.42)
  const a = r(), age = (a < 0.3 ? 0 : a < 0.75 ? 1 : 2) as 0 | 1 | 2
  const hair = age === 2 ? pick(r, GREY) : age === 1 && r() < 0.25 ? GREY[0] : pick(r, HAIR)
  const b = r(), beard = (female ? 0 : b < 0.35 ? 0 : b < 0.7 ? 1 : 2) as 0 | 1 | 2
  const h = (female ? 0.92 + r() * 0.08 : 0.97 + r() * 0.09) - (age === 2 ? 0.03 : 0)
  const w = 0.9 + r() * 0.28
  const o = r()
  const outfit: Outfit = female ? 'abaya' : ctx === 'staff' ? 'staff' : ctx === 'haram' ? (o < 0.8 ? 'ihram' : 'gamis') : o < 0.55 ? 'gamis' : 'koko'
  const cloth = outfit === 'ihram' ? IHRAM : outfit === 'abaya' ? (ctx === 'staff' ? '#1f2a3a' : pick(r, ABAYA)) : outfit === 'staff' ? '#2f4f6f' : outfit === 'koko' ? pick(r, KOKO) : pick(r, GAMIS)
  const hijab = r() < 0.45 ? cloth : pick(r, HIJAB)
  const look: Look = { female, age, skin: r() < 0.5 ? SKIN[Math.round(h * 1000) % 5] : pick(r, SKIN), hair, beard, h, w, outfit, cloth, cloth2: pick(r, PANTS), hijab, sling: r() < 0.4, idCard: ctx === 'staff' || r() < 0.55 }
  // model rambut diturunkan dari nilai yang sudah ada (tanpa menambah pengambilan acak, supaya tampilan lama tidak bergeser); lansia lebih sering botak
  const k = Math.round(h * 1000 + w * 100) % 10
  look.hijabStyle = k < 5 ? 'sedang' : k < 8 ? 'panjang' : 'pendek'
  // model rambut yang bervolume (ikal, sedang) lebih sering; potongan pendek hanya untuk rambut gelap, botak jarang
  look.hairStyle = age === 2 ? (k < 5 ? 'ikal' : k < 9 ? 'sedang' : 'botak') : k < 4 ? 'ikal' : k < 7 ? 'pendek' : 'sedang'
  // sebagian pria bergamis atau berkoko memakai kopiah
  if (outfit === 'gamis' ? k < 6 : outfit === 'koko' && k < 3) look.kopiah = true
  const out: Look = { ...look, ...force }
  // lanjut usia: membungkuk, sebagian bertongkat; petugas tidak
  if (out.age === 2 && ctx !== 'staff') { out.elder = force?.elder ?? true; out.cane = force?.cane ?? (out.elder && !out.handbag && k % 2 === 0) }
  return out
}

// ---------- Clothing State System ----------
/** status pakaian ditentukan oleh tahap perjalanan (mode dan fase misi), bukan oleh zona tempat pemain berdiri */
export type ClothingState = 'IHRAM' | 'HOTEL' | 'MADINAH' | 'ZIARAH' | 'SHOPPING'
export function clothingState(mode: string, phase: string): ClothingState {
  // umrah dan latihan sa'i: berihram sampai tahallul selesai
  if (mode === 'umrah' || mode === 'sai' || mode === 'free') return phase === 'done' && mode !== 'free' ? 'HOTEL' : 'IHRAM'
  // tiba di Jeddah untuk langsung berumrah: sudah berihram sejak miqat; tiba di Madinah: busana perjalanan
  if (mode === 'tibaJed' || mode === 'haji' || mode === 'interior') return 'IHRAM'
  // jelajah: busana hotel sebagai dasar; kain ihram tampil menurut status ihram (lihat ritualOf), jadi berganti sendiri setelah tahallul
  if (mode === 'tibaMed' || mode === 'makkahFree' || mode === 'jelajah') return 'HOTEL'
  if (mode === 'belanja') return 'SHOPPING'
  if (mode === 'madinah' || mode === 'nabawi' || mode === 'quba' || mode === 'hari1' || mode === 'tlQuba') return 'ZIARAH'
  return 'MADINAH'
}

/**
 * karakter pemain menurut status pakaian. Pria: dua lembar ihram tanpa penutup kepala saat IHRAM, gamis di luar itu.
 * Wanita: selalu berhijab dengan busana longgar; ihram wanita tidak harus putih, jadi warnanya mengikuti pilihan busana.
 */
export const WOMEN_WEAR: Record<string, { name: string; cloth: string; hijab: string }> = {
  putih: { name: 'Gamis putih', cloth: '#f1ede2', hijab: '#f4f1e8' },
  hitam: { name: 'Abaya hitam', cloth: '#17171b', hijab: '#17171b' },
  krem: { name: 'Abaya krem', cloth: '#d8ccb4', hijab: '#ece6d6' },
  abu: { name: 'Gamis abu-abu', cloth: '#8f9299', hijab: '#d9d6cf' },
  lembut: { name: 'Busana warna lembut', cloth: '#b9a3a8', hijab: '#ece0e0' },
  perjalanan: { name: 'Busana perjalanan', cloth: '#4f6274', hijab: '#d9d6cf' },
}
/** pilihan pemain di layar Buat Karakter; disimpan di perangkat */
export interface Avatar {
  name: string
  skin: string
  /** warna rambut pria (tertutup hijab pada wanita) */
  hair: string
  /** model rambut pria */
  hairStyle: HairStyle
  /** lebar badan: 0.92 ramping, 1 sedang, 1.14 besar */
  build: number
  /** busana perjalanan pria (di luar ihram) */
  menWear: string
  /** warna hijab; kosong = mengikuti pilihan busana */
  hijab: string
  /** model hijab wanita */
  hijabStyle: HijabStyle
  sling: boolean
  idCard: boolean
  backpack?: boolean
  handbag?: boolean
  /** kopiah rajut di luar ihram, dan sabuk ihram; kosong = dipakai */
  kopiah?: boolean
  belt?: boolean
}
export const SKIN_CHOICES: [string, string][] = [['#e3b48c', 'Terang'], ['#cf9f72', 'Kuning langsat'], [NATURAL, 'Sawo matang'], ['#9a6a44', 'Cokelat'], ['#74492d', 'Cokelat tua']]
export const HAIR_CHOICES: [string, string][] = [['#15110e', 'Hitam'], ['#2b1d14', 'Cokelat tua'], ['#8f8f8f', 'Abu-abu'], ['#dcdcd8', 'Putih']]
export const BUILD_CHOICES: [number, string][] = [[0.92, 'Ramping'], [1, 'Sedang'], [1.14, 'Besar']]
export const HIJAB_CHOICES: [string, string][] = [['', 'Ikut busana'], ['#f4f1e8', 'Putih'], ['#17171b', 'Hitam'], ['#ece6d6', 'Krem'], ['#b9b9b6', 'Abu-abu'], ['#1f2a4a', 'Navy']]
export const MEN_WEAR: Record<string, { name: string; outfit: Outfit; cloth: string }> = {
  putih: { name: 'Gamis putih', outfit: 'gamis', cloth: '#f4f1e8' },
  krem: { name: 'Gamis krem', outfit: 'gamis', cloth: '#d8ccb4' },
  abu: { name: 'Gamis abu-abu', outfit: 'gamis', cloth: '#b9bcc0' },
  abuTua: { name: 'Gamis abu-abu tua', outfit: 'gamis', cloth: '#55565a' },
  koko: { name: 'Koko dan celana', outfit: 'koko', cloth: '#f4f1e8' },
  kemeja: { name: 'Kemeja perjalanan', outfit: 'koko', cloth: '#7d9bb5' },
  seragam: { name: 'Seragam rombongan', outfit: 'koko', cloth: '#0E4F45' },
}
export const DEFAULT_AVATAR: Avatar = { name: '', skin: NATURAL, hair: '#15110e', hairStyle: 'ikal', hijabStyle: 'sedang', build: 1, menWear: 'putih', hijab: '', sling: true, idCard: true, backpack: false, handbag: false }

/**
 * Karakter pemain. Aturan yang tidak bisa diubah pilihan pemain: pria berihram memakai dua lembar kain tanpa penutup kepala,
 * wanita selalu berhijab dan berbusana longgar, kartu identitas tidak dipakai saat ihram.
 */
export function playerLook(female: boolean, state: ClothingState | boolean, wear = 'krem', height = 1, av: Avatar = DEFAULT_AVATAR): Look {
  const ihram = state === true || state === 'IHRAM', w = WOMEN_WEAR[wear] ?? WOMEN_WEAR.krem, mw = MEN_WEAR[av.menWear] ?? MEN_WEAR.putih
  const base = { age: 1 as const, skin: realSkin(av.skin), hair: av.hair, hairStyle: av.hairStyle ?? 'ikal', hijabStyle: av.hijabStyle ?? 'sedang', beard: 0 as const, w: av.build, cloth2: PANTS[0], sling: av.sling, idCard: av.idCard && !ihram, backpack: !!av.backpack, handbag: !!av.handbag }
  if (female) return { ...base, female: true, h: 0.96 * height, outfit: 'abaya', cloth: w.cloth, hijab: av.hijab || w.hijab }
  return { ...base, female: false, h: height, hijab: '', outfit: ihram ? 'ihram' : mw.outfit, kopiah: !ihram && (av.kopiah ?? true), belt: ihram && (av.belt ?? true), cloth: ihram ? IHRAM : state === 'SHOPPING' && av.menWear === 'putih' ? '#d9d6cf' : mw.cloth }
}
/** Tour Leader: pemimpin rombongan berseragam travel dengan rompi, kartu identitas, tas kecil dan bendera; tanpa penutup kepala */
export const TOURLEADER_LOOK: Look = { female: false, age: 1, skin: NATURAL, hair: HAIR[1], beard: 0, h: 1.01, w: 1.03, outfit: 'staff', cloth: '#f1f1ee', cloth2: '#2b2f38', hijab: '', sling: true, idCard: true, backpack: false, handbag: false }
/** Mutawwif: pembimbing ibadah bergamis dan berkopiah; perannya menjelaskan manasik dan sejarah, terpisah dari Tour Leader */
export const MUTAWWIF_LOOK: Look = { female: false, age: 2, skin: NATURAL, hair: '#2a2622', beard: 2, h: 1.0, w: 1.06, outfit: 'gamis', kopiah: true, cloth: '#ece6d6', cloth2: '#2b2f38', hijab: '', sling: true, idCard: true, backpack: false, handbag: false }
/** Tour Leader wanita: gamis panjang gelap, rompi rombongan, hijab, kartu identitas; warna kulit, tinggi dan model hijab mengikuti pilihan pemain */
export function femaleLeaderLook(height = 1, av: Avatar = DEFAULT_AVATAR): Look {
  return { female: true, age: 1, skin: realSkin(av.skin), hair: av.hair, beard: 0, h: 0.96 * height, w: av.build, outfit: 'staff', cloth: '#1f2a3a', cloth2: '#2b2f38', hijab: av.hijab || '#f1f1ee', hijabStyle: av.hijabStyle ?? 'sedang', sling: true, idCard: true }
}
export const GUIDE_LOOK = TOURLEADER_LOOK
