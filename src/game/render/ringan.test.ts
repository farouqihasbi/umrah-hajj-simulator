import { expect, test } from 'bun:test'
import { Glob } from 'bun'
import { join } from 'node:path'

const isi = async (p: string) => Bun.file(join(import.meta.dir, p)).text()

test('berkas bangunan tidak diunduh sebelum tempatnya digambar', async () => {
  // yang boleh dipramuat dari awal hanya sosok orang dan kursi roda, karena dipakai di semua tempat
  const boleh = ['Character.tsx', 'people/Wheelchair.tsx'], ada: string[] = []
  for await (const p of new Glob('**/*.tsx').scan(import.meta.dir)) if (/^useGLTF\.preload\(/m.test(await isi(p))) ada.push(p)
  expect(ada.sort()).toEqual(boleh)
})

test('dunia 3D tidak disusun ulang setiap kali posisi pemain dicatat', async () => {
  expect(await isi('GameCanvas.tsx')).toContain('export const GameCanvas = memo(')
  // `mm` berubah beberapa kali per detik; pembungkus dunia hanya boleh membacanya saat uji otomatis atau sebagai jawaban ya/tidak
  const game = await isi('../Game.tsx')
  expect(game).not.toMatch(/useGame\(\(s\) => s\.mm\)/)
  expect(await isi('madinah/MadinahWorld.tsx')).not.toMatch(/useGame\(\(s\) => s\.mm\)/)
})

test('kedua dunia memakai penghemat tabrakan', async () => {
  for (const p of ['GameCanvas.tsx', 'madinah/MadinahWorld.tsx']) expect((await isi(p)).split('<HematTabrakan />').length - 1).toBe((await isi(p)).split('<Physics').length - 1)
})
