// Ekonomi belanja (tanpa rendering): dompet Riyal virtual, keranjang, struk, inventory, koper.
// Semua angka adalah data simulasi, bukan uang atau harga sungguhan.
export interface Product { id: string; name: string; desc: string; kg: number; cat: string; color: string }
export interface Shop {
  id: string
  name: string
  city: 'makkah' | 'madinah'
  kind: 'toko' | 'resto'
  /** toko yang lazim tawar-menawar */
  bargain?: boolean
  /** harga per produk dalam SAR simulasi */
  prices: Record<string, number>
}
export interface CartLine { product: string; qty: number; price: number }
export interface Receipt { no: number; shop: string; lines: CartLine[]; total: number; paid: number; balanceAfter: number }
export interface Wallet {
  balance: number
  /** batas anggaran belanja yang dipasang pemain */
  budget: number
  spent: number
  inventory: Record<string, number>
  suitcase: Record<string, number>
  history: Receipt[]
  /** skenario bagasi yang dipilih */
  baggage: string
}
/** contoh skenario batas bagasi; BUKAN aturan maskapai tertentu */
export const BAGGAGE: Record<string, { label: string; kg: number }> = {
  a: { label: 'Skenario A: 1 koper, 23 kg', kg: 23 },
  b: { label: 'Skenario B: 1 koper, 30 kg', kg: 30 },
  c: { label: 'Skenario C: 2 koper, 46 kg', kg: 46 },
}
/** berat koper kosong beserta pakaian bawaan (simulasi) */
export const BASE_KG = 12

export const newWallet = (): Wallet => ({ balance: 1500, budget: 800, spent: 0, inventory: {}, suitcase: {}, history: [], baggage: 'a' })
export const cartTotal = (lines: CartLine[]) => lines.reduce((s, l) => s + l.price * l.qty, 0)
export const overBudget = (w: Wallet, total: number) => w.spent + total > w.budget

export function addToCart(cart: CartLine[], product: string, price: number, qty = 1): CartLine[] {
  const i = cart.findIndex((l) => l.product === product)
  if (i < 0) return qty > 0 ? [...cart, { product, qty, price }] : cart
  const q = cart[i].qty + qty
  return q <= 0 ? cart.filter((_, k) => k !== i) : cart.map((l, k) => (k === i ? { ...l, qty: q } : l))
}

export type CheckoutResult = { ok: true; wallet: Wallet; receipt: Receipt } | { ok: false; reason: 'kosong' | 'saldo' }
/**
 * Bayar di kasir. `paid` = harga akhir setelah tawar-menawar (bila ada).
 * `consume` = makanan yang langsung dimakan, tidak masuk inventory.
 */
export function checkout(w: Wallet, shop: string, lines: CartLine[], opts: { paid?: number; consume?: boolean } = {}): CheckoutResult {
  if (!lines.length) return { ok: false, reason: 'kosong' }
  const total = cartTotal(lines), paid = Math.min(total, Math.max(0, opts.paid ?? total))
  if (paid > w.balance) return { ok: false, reason: 'saldo' }
  const inventory = { ...w.inventory }
  if (!opts.consume) for (const l of lines) inventory[l.product] = (inventory[l.product] ?? 0) + l.qty
  const balance = w.balance - paid
  const receipt: Receipt = { no: w.history.length + 1, shop, lines, total, paid, balanceAfter: balance }
  return { ok: true, receipt, wallet: { ...w, balance, spent: w.spent + paid, inventory, history: [...w.history, receipt] } }
}

/** harga satu produk di semua toko, termurah dulu */
export function compare(shops: Shop[], product: string): { shop: string; name: string; price: number }[] {
  return shops.filter((s) => s.prices[product] !== undefined).map((s) => ({ shop: s.id, name: s.name, price: s.prices[product] })).sort((a, b) => a.price - b.price)
}

/** tawar-menawar: tawaran minimal 85% diterima; di bawah itu penjual menawarkan 92% */
export function bargain(total: number, offer: number): { accepted: boolean; price: number } {
  if (offer >= total) return { accepted: true, price: total }
  if (offer >= Math.ceil(total * 0.85)) return { accepted: true, price: Math.round(offer) }
  return { accepted: false, price: Math.ceil(total * 0.92) }
}

/** pindahkan barang antara tas belanja (inventory) dan koper; qty negatif = keluarkan dari koper */
export function pack(w: Wallet, product: string, qty: number): Wallet {
  const have = w.inventory[product] ?? 0, packed = w.suitcase[product] ?? 0
  const n = qty > 0 ? Math.min(qty, have) : -Math.min(-qty, packed)
  if (!n) return w
  const inventory = { ...w.inventory, [product]: have - n }, suitcase = { ...w.suitcase, [product]: packed + n }
  if (!inventory[product]) delete inventory[product]
  if (!suitcase[product]) delete suitcase[product]
  return { ...w, inventory, suitcase }
}
export function suitcaseKg(w: Wallet, products: Record<string, Product>): number {
  return Math.round((BASE_KG + Object.entries(w.suitcase).reduce((s, [id, q]) => s + (products[id]?.kg ?? 0) * q, 0)) * 10) / 10
}
export const overweight = (w: Wallet, products: Record<string, Product>) => Math.max(0, Math.round((suitcaseKg(w, products) - BAGGAGE[w.baggage].kg) * 10) / 10)

/** jumlah barang per kategori di tas, koper, atau keduanya */
export function countCat(bag: Record<string, number>, products: Record<string, Product>, cat: string): number {
  return Object.entries(bag).reduce((s, [id, q]) => s + (products[id]?.cat === cat ? q : 0), 0)
}
