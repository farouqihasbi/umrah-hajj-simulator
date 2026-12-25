// Menulis sebagian susunan interior Masjid Nabawi ke tools/rhino/out/nabawi_tata.json, dibaca build_nabawi_dalam.py untuk menghitung cahaya:
//   bun tools/blender/nabawi_tata.ts
// Dua daerah contoh, bukan seluruh ruangan (hampir 2.000 tiang): satu kubah geser dengan petak di sekelilingnya, dan seluruh bagian Utsmani.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CHAMBER, MQ, RAWDAH, type Rect } from '../../src/game/config/madinah'
import { nabawiDalamMods } from '../../src/game/render/madinah/nabawiDalamModules'
import { SLIDING_DOMES } from '../../src/game/render/madinah/domes'

const daerah: Rect[] = [{ x0: -166.3, x1: -122.1, z0: -222.4, z1: -178.2 }, { x0: MQ.oldX0 - 1.5, x1: MQ.oldX1 + 1.5, z0: -76, z1: MQ.zQibla }]
const di = (x: number, z: number, r: Rect) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1
const mods = Object.fromEntries(Object.entries(nabawiDalamMods()).map(([n, l]) => [n, l.filter((m) => daerah.some((r) => di(m.p[0], m.p[2], r)))]))
writeFileSync(join(import.meta.dir, '../rhino/out/nabawi_tata.json'), JSON.stringify({ mods, daerah, kubah: SLIDING_DOMES.filter(([x, z]) => di(x, z, daerah[0])), mq: MQ, raudhah: RAWDAH, kamar: CHAMBER }))
