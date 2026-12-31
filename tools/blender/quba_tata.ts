// Menulis susunan modul Masjid Quba ke tools/rhino/out/quba_tata.json, dibaca build_quba.py untuk menghitung cahaya:  bun tools/blender/quba_tata.ts
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { QUBA_LAMPS, qubaDalamMods, qubaMods, qubaSlabs } from '../../src/game/render/madinah/qubaModules'
import { QB, QUBA_WALL, qrow, qz } from '../../src/game/config/madinah'

// modul lama yang masih ada di quba.glb tetapi sudah diganti bentuk dari kode (qubaDalamGeo.ts): letaknya tetap ditulis karena dipakai menghitung cahaya
const z = qz(QUBA_WALL.qibla), satu = (x: number, y: number) => [{ p: [640 + x, y, z], ry: Math.PI }], isi = qubaDalamMods()
const lama = { qb_tenda: Array.from({ length: 10 }, (_, i) => ({ p: [640, 0.5, qz(qrow(1) + 0.56 + i * 0.1)], s: [1, 1, 0.035] })), qb_mihrab: satu(0, 0), qb_mimbar: isi.qd_mimbar, qb_lampu: isi.qd_lampu, qb_papan: satu(0, 7.3), qb_medali: satu(2.5, 8.6) }
writeFileSync(join(import.meta.dir, '../rhino/out/quba_tata.json'), JSON.stringify({ mods: { ...qubaMods(), ...lama }, slabs: qubaSlabs(), lamps: QUBA_LAMPS.map((l) => [640 + l.x, qz(l.d)]), qb: QB, kiblat: qz(QUBA_WALL.qibla) }))
