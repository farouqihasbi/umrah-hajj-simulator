import type { Metadata, Viewport } from 'next'
// huruf disimpan di situs sendiri (OFL), supaya tetap tampil saat sinyal lemah dan tidak ada permintaan ke pihak lain
import '@fontsource/amiri/arabic-400.css'
import '@fontsource/amiri/arabic-700.css'
import '@fontsource/amiri/latin-400.css'
import '@fontsource/fraunces/latin-600.css'
import '@fontsource/fraunces/latin-400.css'
import '@fontsource/plus-jakarta-sans/latin-400.css'
import '@fontsource/plus-jakarta-sans/latin-500.css'
import '@fontsource/plus-jakarta-sans/latin-600.css'
import '@fontsource/plus-jakarta-sans/latin-700.css'
import '@fontsource/plus-jakarta-sans/latin-800.css'
import './globals.css'
import './beranda.css'
import { TOOL_KEYS } from '@/game/config/alatUji'
import { SAVE_KEY } from '@/game/config/build'
import { bukaBeranda } from '@/game/logic/beranda'

export const metadata: Metadata = {
  title: 'Umrah & Hajj Simulator 3D · kloterin',
  description: 'Berlatih umrah dan haji di Masjidil Haram 3D, langsung dari HP: miqat, tawaf, sa\'i, sampai tahallul, dipandu langkah demi langkah.',
  metadataBase: new URL('https://simulator.kloterin.id'),
  openGraph: { title: 'Umrah & Hajj Simulator 3D', description: 'Kenali jalannya sebelum Anda sampai di sana. Latihan umrah dan haji 3D langsung dari HP.', url: '/', locale: 'id_ID', type: 'website', images: [{ url: '/assets/beranda/v2/bagikan.jpg', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image' },
  manifest: '/manifest.webmanifest',
  icons: { apple: '/icons/ikon-apple-180.png' },
  appleWebApp: { capable: true, title: 'Manasik 3D', statusBarStyle: 'black-translucent' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: 'cover', themeColor: '#0E4F45' }

// Dijalankan sebelum halaman digambar: pemain lama langsung ke permainan tanpa sempat melihat halaman pembuka.
const PILIH = `try{if((${bukaBeranda.toString()})(location.search,location.hash,localStorage.getItem(${JSON.stringify(SAVE_KEY)}),matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,${JSON.stringify(TOOL_KEYS)}))document.documentElement.classList.add('beranda-aktif')}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: PILIH }} /></head>
      <body>{children}</body>
    </html>
  )
}
