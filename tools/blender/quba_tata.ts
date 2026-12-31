// Menulis susunan modul Masjid Quba ke tools/rhino/out/quba_tata.json, dibaca build_quba.py untuk menghitung cahaya:  bun tools/blender/quba_tata.ts
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { QD } from '../../src/game/render/madinah/qubaDalamGeo'
import { QUBA_LAMPS, qubaDalamMods, qubaMods, qubaSlabs } from '../../src/game/render/madinah/qubaModules'
import { QB, QUBA_WALL, qz } from '../../src/game/config/madinah'

// dinding tipis di sekeliling relung mihrab (di permainan: dindingKiblat di qubaDalamGeo.ts), supaya matahari tidak bocor ke dalam saat cahayanya dihitung
const z = qz(QUBA_WALL.qibla) + 0.44, D = QD.dinding, r = QD.relung, dinding = (x: number, w: number, y0: number, y1: number) => ({ x: 640 + x, z, w, d: 0.04, y0, y1, c: 'plester' })
const slabs = [...qubaSlabs(), dinding(-(D + r) / 2, D - r, 0, QD.dindingH), dinding((D + r) / 2, D - r, 0, QD.dindingH), dinding(0, 2 * r, QD.puncak, QD.dindingH)]
writeFileSync(join(import.meta.dir, '../rhino/out/quba_tata.json'), JSON.stringify({ mods: qubaMods(), slabs, lamps: QUBA_LAMPS.map((l) => [640 + l.x, qz(l.d)]), lampu_kecil: qubaDalamMods().qd_lampu.slice(QUBA_LAMPS.length).map((m) => [m.p[0], m.p[2]]), qb: QB, kiblat: qz(QUBA_WALL.qibla) }))
