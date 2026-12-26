// Laporan masalah tanpa data pribadi (tanpa rendering dan tanpa jaringan). Situs tidak mengirim apa pun sendiri:
// pengguna membaca seluruh isinya dulu, lalu menyalin atau membagikannya lewat aplikasi pilihannya.
export const REPORT_KINDS = [
  { id: 'materi', label: 'Doa atau penjelasan keliru' },
  { id: 'macet', label: 'Permainan macet atau tidak bisa lanjut' },
  { id: 'lambat', label: 'Gambar tersendat atau HP panas' },
  { id: 'tampilan', label: 'Tulisan terpotong atau sulit dibaca' },
  { id: 'suara', label: 'Suara tidak keluar atau tidak jelas' },
  { id: 'lain', label: 'Lainnya' },
] as const
export type ReportKind = (typeof REPORT_KINDS)[number]['id']
export const MAX_NOTE = 500

/** hal teknis yang ikut dilaporkan: tidak ada nama, akun, lokasi, nomor perangkat, atau catatan jurnal */
export interface ReportFacts { version: string; place: string; quality: string; auto: boolean; fps: number | null; minFps: number | null; screen: string; browser: string; offline: boolean }

/** jenis peramban dan sistem saja, tanpa nomor versi rinci atau model perangkat yang bisa mengenali orang */
export function browserFamily(ua: string): string {
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iPhone/iPad' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'sistem lain'
  const b = /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Edg/.test(ua) ? 'Edge' : /OPR|Opera/.test(ua) ? 'Opera' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'peramban lain'
  return `${b} di ${os}`
}
/** menyamarkan surel, tautan, dan deretan angka panjang (nomor HP, paspor, KTP) yang terlanjur ditulis */
export function cleanNote(s: string): string {
  const bersih = s
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[surel disembunyikan]')
    .replace(/https?:\/\/\S+/gi, '[tautan disembunyikan]')
    .replace(/\b[A-Za-z]{1,2}\s?\d{6,}\b/g, '[nomor disembunyikan]')
    .replace(/\+?\d(?:[\s.()-]{0,2}\d){6,}/g, '[nomor disembunyikan]')
    .replace(/\n{3,}/g, '\n\n').trim()
  // dipotong per huruf utuh: emoji yang terbelah membuat tautan WhatsApp gagal disusun
  return [...bersih].slice(0, MAX_NOTE).join('')
}
export function buildReport(kind: ReportKind, note: string, f: ReportFacts): string {
  const n = cleanNote(note)
  return [
    'Laporan masalah: Umrah & Hajj Simulator',
    `Jenis: ${REPORT_KINDS.find((k) => k.id === kind)!.label}`,
    ...(n ? [`Cerita: ${n}`] : []),
    `Bagian: ${f.place}`,
    `Kelancaran: ${f.fps === null ? 'belum terukur' : `${f.fps} FPS (terendah ${f.minFps})`} · kualitas ${f.quality}${f.auto ? ' (otomatis)' : ''}`,
    `Perangkat: ${f.browser} · layar ${f.screen}${f.offline ? ' · tanpa internet' : ''}`,
    `Versi: ${f.version}`,
  ].join('\n')
}
