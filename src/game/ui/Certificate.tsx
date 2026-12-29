'use client'
import { useEffect, useRef, useState } from 'react'
import { RITES, cleanName, longDate, type Certificate } from '../logic/certificate'
import { useGame } from '../state/store'

const W = 1600, H = 1131
// palet kloterin
const GREEN = '#0E4F45', GREEN_2 = '#0A3A33', GOLD = '#D4A646', GOLD_INK = '#9A6A14', IVORY = '#FAFCFB', INK = '#14231F', MUTE = '#5E6E68'
const SERIF = "'Fraunces', Georgia, 'Times New Roman', serif", SANS = "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif"
const LOGO_URL = '/assets/brand/kloterin.svg'

/** gambar sertifikat ke kanvas; dipakai untuk pratinjau dan unduhan PNG */
export function drawCertificate(cv: HTMLCanvasElement, cert: Certificate, logo?: HTMLImageElement | null): void {
  cv.width = W; cv.height = H
  const c = cv.getContext('2d')
  if (!c) return
  c.fillStyle = IVORY; c.fillRect(0, 0, W, H)
  // bingkai hijau dan dua garis emas
  c.fillStyle = GREEN; c.fillRect(0, 0, W, 34); c.fillRect(0, H - 34, W, 34); c.fillRect(0, 0, 34, H); c.fillRect(W - 34, 0, 34, H)
  c.strokeStyle = GOLD; c.lineWidth = 5; c.strokeRect(54, 54, W - 108, H - 108)
  c.lineWidth = 1.5; c.strokeRect(68, 68, W - 136, H - 136)
  // hiasan sudut: belah ketupat emas
  for (const [x, y] of [[61, 61], [W - 61, 61], [61, H - 61], [W - 61, H - 61]]) {
    c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = GOLD; c.fillRect(-13, -13, 26, 26); c.fillStyle = GREEN; c.fillRect(-6, -6, 12, 12); c.restore()
  }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'
  const text = (s: string, y: number, font: string, color: string, spacing = 0) => {
    c.font = font; c.fillStyle = color
    ;(c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${spacing}px`
    c.fillText(s, W / 2, y)
  }
  // logo kloterin (632x150); tulisan biasa bila gambar belum termuat
  if (logo) c.drawImage(logo, W / 2 - 139, 106, 278, 66)
  else text('kloterin', 168, `700 54px ${SANS}`, GREEN, 1)
  text('SIMULATOR MANASIK UMRAH 3D', 214, `700 19px ${SANS}`, GOLD_INK, 6)
  text('Sertifikat Latihan Manasik Umrah', 318, `700 68px ${SERIF}`, GREEN)
  c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 190, 352); c.lineTo(W / 2 + 190, 352); c.stroke()
  text('diberikan kepada', 412, `italic 28px ${SERIF}`, MUTE)
  // nama: perkecil huruf bila terlalu panjang
  const name = cleanName(cert.name) || 'Nama Jamaah'
  let size = 76
  c.font = `700 ${size}px ${SERIF}`
  while (c.measureText(name).width > W - 360 && size > 34) { size -= 4; c.font = `700 ${size}px ${SERIF}` }
  text(name, 508, `700 ${size}px ${SERIF}`, cert.name.trim() ? INK : '#b9b1a0')
  c.strokeStyle = GREEN_2; c.lineWidth = 1.5; c.beginPath(); c.moveTo(W / 2 - 420, 534); c.lineTo(W / 2 + 420, 534); c.stroke()
  text('telah menyelesaikan seluruh rangkaian latihan manasik umrah di simulator:', 596, `28px ${SERIF}`, INK)
  // daftar rangkaian, rata kiri di kolom tengah
  c.textAlign = 'left'; c.font = `27px ${SERIF}`
  const colW = Math.max(...RITES.map((r) => c.measureText(r).width)) + 44
  const x0 = (W - colW) / 2
  RITES.forEach((r, i) => {
    const y = 654 + i * 46
    c.fillStyle = GOLD; c.beginPath(); c.arc(x0 + 12, y - 9, 12, 0, Math.PI * 2); c.fill()
    c.strokeStyle = IVORY; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + 6, y - 9); c.lineTo(x0 + 11, y - 4); c.lineTo(x0 + 19, y - 14); c.stroke()
    c.fillStyle = INK; c.fillText(r, x0 + 44, y)
  })
  // tanggal dan nomor
  c.textAlign = 'center'
  const foot = (label: string, value: string, x: number) => {
    c.font = `700 17px ${SANS}`; c.fillStyle = GOLD_INK; c.fillText(label, x, 916)
    c.font = `700 28px ${SERIF}`; c.fillStyle = GREEN; c.fillText(value, x, 954)
  }
  ;(c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '3px'
  foot('TANGGAL SELESAI', longDate(cert.date), W / 2 - 300)
  foot('NOMOR', cert.no, W / 2 + 300)
  ;(c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '0px'
  text('Sertifikat ini tanda selesai latihan di simulator, bukan bukti pelaksanaan ibadah umrah.', 1006, `italic 21px ${SERIF}`, MUTE)
  text('simulator.kloterin.id', 1040, `700 18px ${SANS}`, GREEN_2, 2)
}

/** kartu sertifikat: kolom nama, pratinjau, dan tombol unduh */
export function CertificateCard() {
  const cert = useGame((s) => s.cert)
  const set = useGame((s) => s.set)
  const ref = useRef<HTMLCanvasElement>(null)
  const [msg, setMsg] = useState('')
  const [logo, setLogo] = useState<HTMLImageElement | null>(null)
  const [fonts, setFonts] = useState(0)
  useEffect(() => {
    const img = new Image()
    img.onload = () => setLogo(img)
    img.src = LOGO_URL
    // gambar ulang setelah huruf kloterin termuat
    document.fonts?.ready.then(() => setFonts(1)).catch(() => {})
  }, [])
  useEffect(() => { if (ref.current && cert) drawCertificate(ref.current, cert, logo) }, [cert, logo, fonts])
  if (!cert) return null
  const download = () => {
    const cv = ref.current
    if (!cv) return
    if (!cert.name.trim()) { setMsg('Isi nama Anda dulu supaya tercetak di sertifikat.'); return }
    cv.toBlob((blob) => {
      if (!blob) { setMsg('Gambar gagal dibuat di perangkat ini. Ambil tangkapan layar sebagai gantinya.'); return }
      const url = URL.createObjectURL(blob), a = document.createElement('a')
      a.href = url; a.download = `sertifikat-manasik-${cert.no}.png`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 4000)
      setMsg('Sertifikat diunduh sebagai gambar PNG.')
    }, 'image/png')
  }
  return (
    <div className="cert">
      <label className="cert-name">
        <span className="label">Nama di sertifikat</span>
        <input type="text" value={cert.name} maxLength={48} placeholder="Ketik nama lengkap Anda" autoComplete="name"
          onChange={(e) => { set({ cert: { ...cert, name: e.target.value } }); setMsg('') }} />
      </label>
      <canvas ref={ref} className="cert-canvas" role="img" aria-label={`Sertifikat latihan manasik umrah untuk ${cleanName(cert.name) || 'nama belum diisi'}, selesai ${longDate(cert.date)}, nomor ${cert.no}`} />
      <button className="btn primary" onClick={download}>Unduh sertifikat (PNG)</button>
      {msg && <p className="note" role="status">{msg}</p>}
    </div>
  )
}

/** layar sertifikat yang dibuka dari menu utama */
export function CertificateScreen() {
  const set = useGame((s) => s.set)
  return (
    <div className="overlay">
      <div className="panel cert-panel">
        <div className="book-head">
          <h2>Sertifikat manasik</h2>
          <button className="btn primary" onClick={() => set({ certOpen: false })}>Tutup</button>
        </div>
        <CertificateCard />
        <p className="note">Sertifikat tersimpan di perangkat ini saja. Nomornya dibuat oleh perangkat dan tidak tercatat di server.</p>
      </div>
    </div>
  )
}
