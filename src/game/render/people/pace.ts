import { AUTOPILOT } from '../Player'

/** uji main otomatis mempercepat gerak rombongan supaya tidak menunggu; `?lambat=1` mempertahankan kecepatan asli (untuk memotret) */
export const FAST = AUTOPILOT && !(typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('lambat'))
