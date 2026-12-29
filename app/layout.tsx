import type { Metadata, Viewport } from 'next'
// huruf disimpan di situs sendiri (OFL), supaya tetap tampil saat sinyal lemah dan tidak ada permintaan ke pihak lain
import '@fontsource/amiri/arabic-400.css'
import '@fontsource/amiri/arabic-700.css'
import '@fontsource/amiri/latin-400.css'
import '@fontsource/fraunces/latin-600.css'
import '@fontsource/plus-jakarta-sans/latin-400.css'
import '@fontsource/plus-jakarta-sans/latin-500.css'
import '@fontsource/plus-jakarta-sans/latin-600.css'
import '@fontsource/plus-jakarta-sans/latin-700.css'
import '@fontsource/plus-jakarta-sans/latin-800.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'Umrah & Hajj Simulator 3D · kloterin',
  description: 'Simulasi manasik umrah dan haji 3D: latihan tawaf tujuh putaran di Masjidil Haram.',
  manifest: '/manifest.webmanifest',
  icons: { apple: '/icons/ikon-apple-180.png' },
  appleWebApp: { capable: true, title: 'Simulator 3D', statusBarStyle: 'black-translucent' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: 'cover', themeColor: '#0E4F45' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
