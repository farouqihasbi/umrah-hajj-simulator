'use client'
import { useState } from 'react'
import { PRODUCTS, SAY, SHOP, SHOPS, type Lang } from '../data/shop'
import { BAGGAGE, addToCart, bargain, cartTotal, compare, overBudget, overweight, suitcaseKg, type CartLine, type Receipt } from '../logic/shop'
import { useGame } from '../state/store'

const sar = (n: number) => `SAR ${n.toLocaleString('id-ID')}`
const LANGS: Record<Lang, string> = { id: 'Indonesia', ar: 'العربية', en: 'English' }

function ReceiptCard({ r }: { r: Receipt }) {
  return (
    <div className="receipt">
      <b>Struk #{r.no} · {SHOP[r.shop]?.name ?? r.shop}</b>
      {r.lines.map((l) => <div key={l.product} className="row"><span>{l.qty} × {PRODUCTS[l.product]?.name ?? l.product}</span><span>{sar(l.price * l.qty)}</span></div>)}
      {r.paid !== r.total && <div className="row"><span>Harga setelah menawar</span><span>{sar(r.paid)}</span></div>}
      <div className="row total"><span>Dibayar</span><span>{sar(r.paid)}</span></div>
      <div className="row"><span>Sisa saldo</span><span>{sar(r.balanceAfter)}</span></div>
    </div>
  )
}

/** toko atau rumah makan: lihat barang, keranjang, kasir, struk */
export function ShopScreen() {
  const id = useGame((s) => s.shopOpen)
  const wallet = useGame((s) => s.wallet)
  const buy = useGame((s) => s.buy)
  const set = useGame((s) => s.set)
  const [cart, setCart] = useState<CartLine[]>([])
  const [lang, setLang] = useState<Lang>('id')
  const [look, setLook] = useState<string | null>(null)
  const [offer, setOffer] = useState('')
  const [deal, setDeal] = useState<{ price: number; note: string } | null>(null)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [err, setErr] = useState('')
  const shop = id ? SHOP[id] : null
  if (!shop) return null
  const resto = shop.kind === 'resto'
  const total = cartTotal(cart), pay = deal ? deal.price : total
  const close = () => set({ shopOpen: null })
  const add = (p: string, q: number) => { setCart((c) => addToCart(c, p, shop.prices[p], q)); setDeal(null); setErr('') }
  const haggle = () => {
    const r = bargain(total, Number(offer) || 0)
    setDeal({ price: r.price, note: r.accepted ? `Penjual setuju: ${sar(r.price)}.` : `Penjual belum mau. Tawaran balik: ${sar(r.price)}.` })
  }
  const checkout = () => {
    const r = buy(shop.id, cart, pay)
    if (!r.ok) { setErr(r.reason === 'saldo' ? 'Saldo tidak cukup. Kurangi barang di keranjang.' : 'Keranjang masih kosong.'); return }
    setReceipt(r.receipt); setCart([]); setDeal(null); setOffer('')
  }
  const item = look ? PRODUCTS[look] : null
  return (
    <div className="overlay book-overlay">
      <div className="panel shop">
        <div className="book-head"><h2>{shop.name}</h2><button className="btn primary" onClick={close}>Tutup</button></div>
        <div className="seller">
          <div className="seg lang">{(Object.keys(LANGS) as Lang[]).map((l) => <button key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)} lang={l}>{LANGS[l]}</button>)}</div>
          <p className="say" dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang}>{receipt ? SAY.terima[lang] : cart.length ? SAY.jumlah[lang] : `${SAY.salam[lang]} ${SAY.tawar[lang]}`}</p>
        </div>
        {receipt ? (
          <>
            <ReceiptCard r={receipt} />
            <p className="note">{resto ? 'Pesanan diantar ke meja. Duduk di meja untuk makan.' : 'Barang masuk ke tas belanja Anda.'}</p>
            <div className="menu-list"><button className="btn" onClick={() => setReceipt(null)}>{resto ? 'Pesan lagi' : 'Belanja lagi'}</button></div>
          </>
        ) : (
          <div className="shop-grid">
            <div className="goods">
              {Object.keys(shop.prices).map((p) => {
                const pr = PRODUCTS[p], inCart = cart.find((l) => l.product === p)?.qty ?? 0
                return (
                  <div key={p} className={look === p ? 'good on' : 'good'}>
                    <button className="good-main" onClick={() => setLook(p)} aria-label={`Lihat ${pr.name}`}>
                      <i className="box3d" style={{ background: pr.color }} />
                      <span><b>{pr.name}</b><small>{sar(shop.prices[p])}{pr.kg ? ` · ${pr.kg} kg` : ''}</small></span>
                    </button>
                    <div className="qty">
                      <button aria-label={`Kurangi ${pr.name}`} onClick={() => add(p, -1)} disabled={!inCart}>−</button>
                      <span>{inCart}</span>
                      <button aria-label={`Tambah ${pr.name}`} onClick={() => add(p, 1)}>+</button>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="till">
              {item && (
                <div className="card detail">
                  <i className="box3d big" style={{ background: item.color }} />
                  <b>{item.name}</b>
                  <div className="meaning">{item.desc}</div>
                  {!resto && (
                    <div className="source">Harga di toko lain: {compare(SHOPS.filter((s) => s.kind === 'toko'), item.id).map((c) => `${c.name.split(' (')[0]} ${sar(c.price)}${c.shop === shop.id ? ' (di sini)' : ''}`).join(' · ')}</div>
                  )}
                </div>
              )}
              <div className="card">
                <span className="label">{resto ? 'Pesanan' : 'Keranjang'}</span>
                {cart.length ? cart.map((l) => <div key={l.product} className="row"><span>{l.qty} × {PRODUCTS[l.product].name}</span><span>{sar(l.price * l.qty)}</span></div>) : <div className="meaning">Masih kosong. Ketuk + pada barang.</div>}
                <div className="row total"><span>Total</span><span>{sar(total)}</span></div>
                {deal && <div className="row"><span>{deal.note}</span></div>}
                {shop.bargain && total > 0 && (
                  <div className="haggle">
                    <input inputMode="numeric" value={offer} onChange={(e) => setOffer(e.target.value.replace(/\D/g, ''))} placeholder="Tawaran (SAR)" aria-label="Tawaran harga dalam SAR" />
                    <button className="btn" onClick={haggle}>Tawar</button>
                  </div>
                )}
                {overBudget(wallet, pay) && total > 0 && <div className="warn-text">Melebihi batas anggaran Anda ({sar(wallet.budget)}). Anda tetap bisa membayar.</div>}
                {err && <div className="warn-text">{err}</div>}
                <button className="btn primary pay" onClick={checkout} disabled={!cart.length}>Bayar {sar(pay)} di kasir</button>
                <div className="source">Saldo {sar(wallet.balance)} · sudah dibelanjakan {sar(wallet.spent)}</div>
              </div>
            </div>
          </div>
        )}
        <p className="note">Semua uang dan harga di sini adalah simulasi, bukan uang atau harga pasar sungguhan.{shop.bargain ? ' Toko ini melayani tawar-menawar.' : ''}</p>
      </div>
    </div>
  )
}

/** tas belanja, riwayat struk, dan batas anggaran */
export function BagScreen() {
  const wallet = useGame((s) => s.wallet)
  const set = useGame((s) => s.set)
  const items = Object.entries(wallet.inventory)
  return (
    <div className="overlay book-overlay">
      <div className="panel book">
        <div className="book-head"><h2>Dompet &amp; tas belanja</h2><button className="btn primary" onClick={() => set({ bagOpen: false })}>Tutup</button></div>
        <div className="card">
          <div className="row total"><span>Saldo</span><span>{sar(wallet.balance)}</span></div>
          <div className="row"><span>Sudah dibelanjakan</span><span>{sar(wallet.spent)}</span></div>
          <label className="row budget"><span>Batas anggaran belanja</span>
            <input type="range" min={200} max={1500} step={50} value={wallet.budget} onChange={(e) => set({ wallet: { ...wallet, budget: Number(e.target.value) } })} aria-label="Batas anggaran belanja" />
            <b>{sar(wallet.budget)}</b></label>
        </div>
        <h3>Tas belanja</h3>
        {items.length ? items.map(([p, q]) => <div key={p} className="row"><span><i className="box3d" style={{ background: PRODUCTS[p]?.color }} /> {q} × {PRODUCTS[p]?.name}</span><span>{((PRODUCTS[p]?.kg ?? 0) * q).toFixed(1)} kg</span></div>) : <p className="meaning">Kosong. Barang yang sudah dimasukkan ke koper tidak tampil di sini.</p>}
        <h3>Riwayat belanja</h3>
        {wallet.history.length ? [...wallet.history].reverse().map((r) => <ReceiptCard key={r.no} r={r} />) : <p className="meaning">Belum ada transaksi.</p>}
      </div>
    </div>
  )
}

/** koper di kamar hotel: masukkan oleh-oleh dan periksa berat bagasi */
export function SuitcaseScreen() {
  const wallet = useGame((s) => s.wallet)
  const packItem = useGame((s) => s.packItem)
  const set = useGame((s) => s.set)
  const kg = suitcaseKg(wallet, PRODUCTS), over = overweight(wallet, PRODUCTS), limit = BAGGAGE[wallet.baggage].kg
  const bag = Object.entries(wallet.inventory), packed = Object.entries(wallet.suitcase)
  return (
    <div className="overlay book-overlay">
      <div className="panel book">
        <div className="book-head"><h2>Koper</h2><button className="btn primary" onClick={() => set({ suitOpen: false })}>Tutup</button></div>
        <div className="card">
          <span className="label">Skenario bagasi</span>
          <div className="seg">{Object.entries(BAGGAGE).map(([k, v]) => <button key={k} className={k === wallet.baggage ? 'on' : ''} onClick={() => set({ wallet: { ...wallet, baggage: k } })}>{v.label}</button>)}</div>
          <div className="row total"><span>Berat koper</span><span>{kg.toFixed(1)} / {limit} kg</span></div>
          <div className="bar"><i className={over ? 'over' : ''} style={{ width: `${Math.min(100, (kg / limit) * 100)}%` }} /></div>
          {over > 0 && <div className="warn-text">Kelebihan {over.toFixed(1)} kg. Keluarkan barang atau pilih skenario bagasi lain.</div>}
          <div className="source">Termasuk 12 kg pakaian dan koper kosong. Skenario ini contoh, bukan aturan maskapai tertentu; periksa tiket Anda.</div>
        </div>
        <h3>Tas belanja</h3>
        {bag.length ? bag.map(([p, q]) => (
          <div key={p} className="row"><span>{q} × {PRODUCTS[p]?.name} ({PRODUCTS[p]?.kg} kg)</span>
            <span className="row-btns"><button className="btn" onClick={() => packItem(p, 1)}>Masukkan 1</button><button className="btn" onClick={() => packItem(p, q)}>Semua</button></span></div>
        )) : <p className="meaning">Tidak ada barang di tas belanja.</p>}
        <h3>Di dalam koper</h3>
        {packed.length ? packed.map(([p, q]) => (
          <div key={p} className="row"><span>{q} × {PRODUCTS[p]?.name}</span><span className="row-btns"><button className="btn" onClick={() => packItem(p, -1)}>Keluarkan 1</button></span></div>
        )) : <p className="meaning">Koper belum berisi oleh-oleh.</p>}
      </div>
    </div>
  )
}

/** ringkasan akhir misi belanja */
export function ShoppingSummary() {
  const wallet = useGame((s) => s.wallet)
  const newGame = useGame((s) => s.newGame)
  const toMenu = useGame((s) => s.toMenu)
  const set = useGame((s) => s.set)
  const over = overweight(wallet, PRODUCTS)
  return (
    <div className="overlay book-overlay">
      <div className="panel book">
        <p className="eyebrow">Misi selesai</p>
        <h2>Belanja oleh-oleh selesai</h2>
        <div className="card">
          <div className="row"><span>Total belanja</span><span>{sar(wallet.spent)}</span></div>
          <div className="row total"><span>Sisa saldo</span><span>{sar(wallet.balance)}</span></div>
          <div className="row"><span>Batas anggaran</span><span>{sar(wallet.budget)} {wallet.spent > wallet.budget ? '(terlampaui)' : '(aman)'}</span></div>
          <div className="row"><span>Berat koper</span><span>{suitcaseKg(wallet, PRODUCTS).toFixed(1)} / {BAGGAGE[wallet.baggage].kg} kg {over ? `(lebih ${over.toFixed(1)} kg)` : ''}</span></div>
        </div>
        <h3>Isi koper</h3>
        {Object.entries(wallet.suitcase).map(([p, q]) => <div key={p} className="row"><span>{q} × {PRODUCTS[p]?.name}</span><span>{((PRODUCTS[p]?.kg ?? 0) * q).toFixed(1)} kg</span></div>)}
        <h3>Struk</h3>
        {wallet.history.map((r) => <ReceiptCard key={r.no} r={r} />)}
        <div className="menu-list">
          <button className="btn primary" onClick={() => set({ mode: 'makkahFree', screen: 'playing' })}>Lanjut menjelajah mal dan hotel</button>
          <button className="btn" onClick={() => newGame('belanja')}>Ulangi misi belanja</button>
          <button className="btn" onClick={toMenu}>Menu utama</button>
        </div>
      </div>
    </div>
  )
}
