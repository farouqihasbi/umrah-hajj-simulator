/** Alamat utama menampilkan halaman perkenalan; fungsi ini memutuskan kapan langsung membuka simulator. */
export const HASH_MAIN = '#main'
export const langsungMain = (search: string, hash: string, terpasang: boolean) =>
  // aplikasi terpasang dan tautan alat uji (?…) tidak perlu melewati halaman perkenalan
  hash === HASH_MAIN || terpasang || [...new URLSearchParams(search).keys()].some((k) => !/^(utm_|fbclid$|gclid$)/.test(k))
