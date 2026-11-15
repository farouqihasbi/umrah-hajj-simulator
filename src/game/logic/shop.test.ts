import { describe, expect, test } from 'bun:test'
import { BASE_KG, addToCart, bargain, cartTotal, checkout, compare, countCat, newWallet, overBudget, overweight, pack, suitcaseKg, type Product, type Shop, type Wallet } from './shop'

const P: Record<string, Product> = {
  ajwa: { id: 'ajwa', name: 'Kurma Ajwa', desc: '', kg: 1, cat: 'kurma', color: '#000' },
  oud: { id: 'oud', name: 'Parfum', desc: '', kg: 0.2, cat: 'parfum', color: '#000' },
  zam: { id: 'zam', name: 'Zamzam 5 L', desc: '', kg: 5.2, cat: 'zamzam', color: '#000' },
}
const shops: Shop[] = [
  { id: 'a', name: 'Toko A', city: 'makkah', kind: 'toko', prices: { ajwa: 60, oud: 90 } },
  { id: 'b', name: 'Toko B', city: 'madinah', kind: 'toko', bargain: true, prices: { ajwa: 45 } },
]

describe('belanja', () => {
  test('keranjang: tambah, gabung, kurangi sampai habis', () => {
    let c = addToCart([], 'ajwa', 60)
    c = addToCart(c, 'ajwa', 60, 2)
    c = addToCart(c, 'oud', 90)
    expect(cartTotal(c)).toBe(270)
    c = addToCart(c, 'ajwa', 60, -3)
    expect(c.map((l) => l.product)).toEqual(['oud'])
  })

  test('bayar mengurangi saldo, menambah inventory dan struk', () => {
    const r = checkout(newWallet(), 'a', [{ product: 'ajwa', qty: 2, price: 60 }])
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.wallet.balance).toBe(1380)
    expect(r.wallet.inventory.ajwa).toBe(2)
    expect(r.receipt).toMatchObject({ no: 1, total: 120, paid: 120, balanceAfter: 1380 })
    expect(r.wallet.history.length).toBe(1)
  })

  test('saldo kurang atau keranjang kosong ditolak tanpa mengubah dompet', () => {
    const w = { ...newWallet(), balance: 50 }
    expect(checkout(w, 'a', [{ product: 'oud', qty: 1, price: 90 }])).toEqual({ ok: false, reason: 'saldo' })
    expect(checkout(w, 'a', [])).toEqual({ ok: false, reason: 'kosong' })
    expect(w.balance).toBe(50)
  })

  test('makanan dikonsumsi: saldo berkurang, inventory tetap', () => {
    const r = checkout(newWallet(), 'resto', [{ product: 'mandi', qty: 1, price: 35 }], { consume: true })
    expect(r.ok && r.wallet.balance).toBe(1465)
    expect(r.ok && Object.keys(r.wallet.inventory).length).toBe(0)
  })

  test('batas anggaran dihitung dari total belanja', () => {
    const r = checkout({ ...newWallet(), budget: 200 }, 'a', [{ product: 'ajwa', qty: 3, price: 60 }])
    if (!r.ok) throw new Error('gagal')
    expect(overBudget(r.wallet, 10)).toBe(false)
    expect(overBudget(r.wallet, 30)).toBe(true)
  })

  test('banding harga: termurah dulu, hanya toko yang menjual', () => {
    expect(compare(shops, 'ajwa').map((x) => [x.shop, x.price])).toEqual([['b', 45], ['a', 60]])
    expect(compare(shops, 'oud').length).toBe(1)
  })

  test('tawar-menawar: 85% diterima, lebih rendah ditawar balik 92%', () => {
    expect(bargain(100, 85)).toEqual({ accepted: true, price: 85 })
    expect(bargain(100, 60)).toEqual({ accepted: false, price: 92 })
    expect(bargain(100, 150)).toEqual({ accepted: true, price: 100 })
  })

  test('koper: berat, kelebihan bagasi per skenario, dan keluarkan barang', () => {
    let w: Wallet = { ...newWallet(), inventory: { zam: 3, ajwa: 2 } }
    w = pack(w, 'zam', 5) // hanya 3 yang ada
    w = pack(w, 'ajwa', 1)
    expect(w.suitcase).toEqual({ zam: 3, ajwa: 1 })
    expect(w.inventory).toEqual({ ajwa: 1 })
    expect(suitcaseKg(w, P)).toBe(BASE_KG + 16.6)
    expect(overweight(w, P)).toBe(5.6) // skenario A: 23 kg
    expect(overweight({ ...w, baggage: 'b' }, P)).toBe(0)
    w = pack(w, 'zam', -1)
    expect(w.suitcase.zam).toBe(2); expect(w.inventory.zam).toBe(1)
    expect(countCat(w.suitcase, P, 'zamzam')).toBe(2)
  })
})
