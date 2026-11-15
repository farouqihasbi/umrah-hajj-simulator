import type { Product, Shop } from '../logic/shop'

// Katalog dan harga adalah DATA SIMULASI yang bisa diubah di sini; bukan harga pasar.
const p = (id: string, name: string, cat: string, kg: number, color: string, desc: string): Product => ({ id, name, cat, kg, color, desc })
export const PRODUCT_LIST: Product[] = [
  p('ajwa', 'Kurma Ajwa 500 g', 'kurma', 0.55, '#3b2416', 'Kurma hitam lembut khas Madinah, kemasan kotak.'),
  p('sukari', 'Kurma Sukari 1 kg', 'kurma', 1.05, '#b8842f', 'Kurma manis berwarna keemasan dari Qassim.'),
  p('safawi', 'Kurma Safawi 1 kg', 'kurma', 1.05, '#4a2a1c', 'Kurma gelap dari Madinah, teksturnya kenyal.'),
  p('zamzam', 'Air Zamzam 5 liter', 'zamzam', 5.2, '#9cc4e0', 'Kemasan resmi 5 liter. Pembelian dan pengangkutan dengan pesawat mengikuti aturan yang berlaku; periksa dulu ketentuannya.'),
  p('parfum', 'Minyak wangi 12 ml', 'parfum', 0.1, '#c9a227', 'Minyak wangi tanpa alkohol dalam botol kaca kecil.'),
  p('oud', 'Parfum oud 50 ml', 'parfum', 0.3, '#6b3f1c', 'Wewangian kayu gaharu khas Arab.'),
  p('sajadah', 'Sajadah', 'sajadah', 0.9, '#7a2630', 'Sajadah beludru bermotif.'),
  p('tasbih', 'Tasbih 33 butir', 'ibadah', 0.05, '#2f6b46', 'Tasbih kayu.'),
  p('peci', 'Peci', 'ibadah', 0.08, '#f1ece0', 'Peci rajut putih.'),
  p('mukena', 'Mukena', 'busana', 0.6, '#f6f2e8', 'Mukena katun dengan tas kecil.'),
  p('ihram', 'Kain ihram (2 lembar)', 'busana', 1.2, '#ffffff', 'Dua lembar kain ihram handuk.'),
  p('cokelat', 'Cokelat kurma 250 g', 'makanan', 0.3, '#5a3320', 'Kurma berlapis cokelat isi almond.'),
  p('koper', 'Tas kabin lipat', 'tas', 0.8, '#3f5a72', 'Tas tambahan untuk oleh-oleh.'),
  p('suvenir', 'Gantungan kunci', 'suvenir', 0.03, '#8a8f96', 'Suvenir kecil bergambar masjid.'),
  // menu makanan (langsung dimakan, tidak masuk inventory)
  p('mandi', 'Nasi mandi ayam', 'menu', 0, '#d9a441', 'Nasi berbumbu dengan ayam panggang.'),
  p('kabsa', 'Nasi kabsa', 'menu', 0, '#c9762c', 'Nasi rempah dengan daging.'),
  p('shawarma', 'Shawarma', 'menu', 0, '#e3c9a0', 'Roti gulung isi ayam.'),
  p('roti', 'Roti Arab', 'menu', 0, '#efe0b8', 'Roti pipih hangat.'),
  p('kopi', 'Kopi Arab', 'menu', 0, '#7a5a3c', 'Kopi kapulaga dalam cangkir kecil.'),
  p('teh', 'Teh', 'menu', 0, '#b9542c', 'Teh hangat.'),
  p('jus', 'Jus buah', 'menu', 0, '#e0872f', 'Jus buah segar.'),
  p('nasgor', 'Nasi goreng', 'menu', 0, '#a8642c', 'Masakan Indonesia.'),
  p('bakso', 'Bakso', 'menu', 0, '#b9a48a', 'Masakan Indonesia.'),
]
export const PRODUCTS: Record<string, Product> = Object.fromEntries(PRODUCT_LIST.map((x) => [x.id, x]))

export const SHOPS: Shop[] = [
  { id: 'mk-kurma', name: 'Toko Kurma & Oleh-oleh (mal, lantai 1)', city: 'makkah', kind: 'toko', prices: { ajwa: 60, sukari: 45, safawi: 40, zamzam: 15, cokelat: 28, suvenir: 8, koper: 70 } },
  { id: 'mk-parfum', name: 'Parfum & Perlengkapan Ibadah (mal, lantai 1)', city: 'makkah', kind: 'toko', prices: { parfum: 35, oud: 120, sajadah: 55, tasbih: 12, peci: 15, mukena: 80, ihram: 65, ajwa: 68 } },
  { id: 'mk-food', name: 'Food court Abraj Al-Bait', city: 'makkah', kind: 'resto', prices: { mandi: 32, kabsa: 30, shawarma: 14, roti: 4, kopi: 8, teh: 5, jus: 12, nasgor: 22 } },
  { id: 'mk-hotel', name: 'Restoran hotel', city: 'makkah', kind: 'resto', prices: { mandi: 48, kabsa: 46, kopi: 14, teh: 10, jus: 18 } },
  { id: 'md-kurma', name: 'Toko Kurma (Madinah)', city: 'madinah', kind: 'toko', prices: { ajwa: 48, sukari: 40, safawi: 34, cokelat: 26 } },
  { id: 'md-mini', name: 'Minimarket (Madinah)', city: 'madinah', kind: 'toko', prices: { zamzam: 15, cokelat: 24, suvenir: 6, teh: 0 } },
  { id: 'md-pasar', name: 'Oleh-oleh & Sajadah (pasar)', city: 'madinah', kind: 'toko', bargain: true, prices: { sajadah: 60, tasbih: 10, peci: 14, parfum: 30, mukena: 75, suvenir: 7 } },
  { id: 'md-resto', name: 'Rumah Makan Indonesia', city: 'madinah', kind: 'resto', prices: { nasgor: 20, bakso: 18, teh: 4, jus: 10 } },
  { id: 'qb-suvenir', name: 'Toko suvenir Masjid Quba', city: 'madinah', kind: 'toko', bargain: true, prices: { suvenir: 6, tasbih: 11, ajwa: 50, parfum: 32 } },
  { id: 'qb-resto', name: 'Restoran Quba', city: 'madinah', kind: 'resto', prices: { kabsa: 28, shawarma: 12, kopi: 7, jus: 11 } },
]
delete SHOPS[5].prices.teh
export const SHOP: Record<string, Shop> = Object.fromEntries(SHOPS.map((s) => [s.id, s]))

export type Lang = 'id' | 'ar' | 'en'
/** dialog penjual */
export const SAY: Record<'salam' | 'tawar' | 'jumlah' | 'terima', Record<Lang, string>> = {
  salam: { id: "Assalamu'alaikum, silakan.", ar: 'السلام عليكم، تفضّل.', en: 'Peace be upon you, welcome.' },
  tawar: { id: 'Silakan lihat barang kami.', ar: 'تفضّل، شاهد بضاعتنا.', en: 'Please have a look at our goods.' },
  jumlah: { id: 'Berapa banyak yang dibutuhkan?', ar: 'كم تحتاج؟', en: 'How many do you need?' },
  terima: { id: 'Terima kasih sudah berbelanja.', ar: 'شكرًا على تسوّقك.', en: 'Thank you for shopping.' },
}
