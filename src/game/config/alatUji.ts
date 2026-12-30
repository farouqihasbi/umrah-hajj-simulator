/** semua kunci alamat yang dipakai alat uji (`?spawn=…`, `?jurnal=isi`, …); kunci baru wajib didaftarkan di sini (dijaga alatUji.test.ts) */
export const TOOL_KEYS = ['acc', 'asrole', 'autopilot', 'bab', 'barisan', 'bicara', 'char', 'dasbor', 'dist', 'duduk', 'film', 'gender', 'hair', 'hijab', 'ihram', 'insiden', 'jam', 'jurnal', 'kaligrafi', 'kamar', 'koper', 'kualitas', 'lambat', 'langkah', 'latihan', 'layar', 'learn', 'lift', 'lstage', 'minum', 'mode', 'mstep', 'nav', 'open', 'panduan', 'perjalanan', 'peta', 'phase', 'pitch', 'prep', 'q', 'role', 'salah', 'shalat', 'spawn', 'spek', 'stats', 'stay', 'tab', 'tanya', 'tap', 'to', 'tod', 'tstage', 'utuh', 'voice', 'wear', 'webgl', 'y', 'yaw', 'zone']
/** alamat dengan alat uji menulis ke simpanan ini, supaya catatan dan progres pemain tidak tertimpa */
export const TOOL_SAVE = 'umrah-hajj-sim-uji'
export const isToolLink = (search: string) => [...new URLSearchParams(search).keys()].some((k) => TOOL_KEYS.includes(k))
