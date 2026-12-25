// Menulis susunan modul Masjid Quba ke tools/rhino/out/quba_tata.json, dibaca build_quba.py untuk menghitung cahaya:  bun tools/blender/quba_tata.ts
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { QUBA_LAMPS, qubaMods, qubaSlabs } from '../../src/game/render/madinah/qubaModules'
import { QB, QUBA_WALL, qz } from '../../src/game/config/madinah'

writeFileSync(join(import.meta.dir, '../rhino/out/quba_tata.json'), JSON.stringify({ mods: qubaMods(), slabs: qubaSlabs(), lamps: QUBA_LAMPS.map((l) => [640 + l.x, qz(l.d)]), qb: QB, kiblat: qz(QUBA_WALL.qibla) }))
