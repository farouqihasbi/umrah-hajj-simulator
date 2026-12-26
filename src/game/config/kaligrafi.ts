import { assetUrl } from './build'

/**
 * Saklar kaligrafi kiswah. Aturan proyek: kaligrafi ayat hanya tampil setelah berkasnya diperiksa pemilik proyek.
 * Ubah menjadi `true` hanya setelah tools/kaligrafi/teks.json dan gambarnya dinyatakan benar;
 * sebelum itu bidangnya kosong bertanda "perlu aset kaligrafi", dan tulisannya bisa dilihat untuk diperiksa lewat ?kaligrafi=1.
 */
export const KALIGRAFI_DIPERIKSA: boolean = false

export const tampilKaligrafi = (search: string) => KALIGRAFI_DIPERIKSA || new URLSearchParams(search).get('kaligrafi') === '1'

/** gambar sulaman (tools/blender/kiswah.py) untuk tiap bahan di kaaba.glb; `kain` diganti kain bertenun tulisan hanya bila kaligrafi tampil */
export function gambarKiswah(tampil: boolean): Record<string, string> {
  const g = (i: number) => assetUrl(`/assets/buildings/kiswah_${tampil ? 'tulis' : 'kosong'}_${i}.webp`)
  return { kaligrafi: g(1), kaligrafi2: g(2), kaligrafi3: g(3), ...(tampil && { kain: assetUrl('/assets/buildings/kiswah_tenun.webp') }) }
}
