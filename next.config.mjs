import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = import.meta.dirname
/** sidik isi tiap model 3D: ikut di alamatnya (`?v=`), jadi boleh disimpan selamanya oleh peramban */
const hashes = Object.fromEntries(['buildings', 'characters'].flatMap((d) => readdirSync(join(root, 'public/assets', d)).filter((f) => /\.(glb|webp)$/.test(f)).map((f) => {
  const p = `/assets/${d}/${f}`
  return [p, createHash('sha256').update(readFileSync(join(root, 'public', p))).digest('hex').slice(0, 10)]
})))
const commit = () => { try { return execSync('git rev-parse --short=7 HEAD', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' } }

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ekspor statis: hasil `build` ada di folder out/ dan bisa di-host di mana saja.
  output: 'export',
  reactStrictMode: false, // hindari inisialisasi fisika ganda saat dev
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
  env: { NEXT_PUBLIC_ASSET_HASHES: JSON.stringify(hashes), NEXT_PUBLIC_APP_VERSION: (process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 7) || commit() },
}
export default nextConfig
