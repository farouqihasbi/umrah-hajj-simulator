/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ekspor statis: hasil `build` ada di folder out/ dan bisa di-host di mana saja.
  output: 'export',
  reactStrictMode: false, // hindari inisialisasi fisika ganda saat dev
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
}
export default nextConfig
