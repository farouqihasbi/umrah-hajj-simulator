'use client'
import { Suspense, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import type * as THREE from 'three'
import { FASAD_URL, InstLod } from './InstLod'
import { fasadAbdullah, type KaModName } from './fasadAbdullah'
import { MasaaLuar } from './MasaaLuar'
import { HideIfBoth } from './MasaaUpper'
import { RUANG, diRuangAtas, diRuangDasar, dibalikBangunan, luarTertutup, menaraTertutup } from '../../config/ruangDasar'
import { BalkonMenara, PuncakGerbang } from './PuncakGerbang'
import { SerambiGerbang } from './SerambiGerbang'
import { SisiLengkung } from './SisiLengkung'
import { fasadMods, gerbangAbdullah, gerbangMods, kanopiFasad, konsolMods, menaraMods, type FasadModName } from './fasadModules'

/** dari ruang salat lantai dasar dan lantai atas: muka luar bangunan tertutup dindingnya sendiri */
const tertutupDinding = (x: number, y: number, z: number) => luarTertutup(x, y, z)
/** serambi lantai dasar gerbang besar tidak terlihat dari lantai atas; gerbangnya sendiri tetap digambar, dalam bentuk ringkas, karena punggungnya menjadi dinding ruang salat atas */
const diAtas = (x: number, y: number, z: number) => diRuangAtas(x, y, z, 0, RUANG.luarAtas)
/** muka luar Mas'a ada di seberang Mataf: dari ruang salat yang jauh tetap tertutup walau pemain dekat pintu barat */
const tertutupMasaa = (x: number, y: number, z: number) => tertutupDinding(x, y, z) || diRuangDasar(x, y, z, RUANG.mataf) || diRuangAtas(x, y, z, RUANG.mataf) || dibalikBangunan(x, y, z)

function Loaded() {
  const { materials } = useGLTF(FASAD_URL)
  // menaranya jauh lebih terang daripada dindingnya, seperti di foto malam (docs/RISET-MENARA.md)
  // malam: batunya disorot lampu dari bawah, sama dengan dinding lain (render/stoneStyle.ts)
  useEffect(() => { for (const m of Object.values(materials) as THREE.MeshStandardMaterial[]) if (!m.userData.sorot) { m.userData.sorot = m.name === 'menara' ? 0.95 : 0.42; m.needsUpdate = true } }, [materials])
  const g = useMemo(() => { const petak = Object.entries(fasadMods()).filter(([, l]) => l.length) as [FasadModName, ReturnType<typeof kanopiFasad>][], batu = ([n]: (typeof petak)[number]) => n.startsWith('sl_'); return { dinding: petak.filter((p) => !batu(p)), batu: petak.filter(batu), kanopi: kanopiFasad(), gerbang: gerbangMods(), utara: gerbangAbdullah(), abdullah: Object.entries(fasadAbdullah()) as [KaModName, ReturnType<typeof kanopiFasad>][], kecil: menaraMods(89), besar: menaraMods(137), konsol: konsolMods() } }, [])
  return <><HideIfBoth when={tertutupDinding}>{g.dinding.map(([n, items]) => <InstLod key={n} name={n} items={items} />)}<InstLod name="fs_kanopi" items={g.kanopi} /></HideIfBoth><HideIfBoth when={tertutupMasaa}><MasaaLuar /></HideIfBoth><SisiLengkung dinding={g.batu} />{g.abdullah.map(([n, items]) => <InstLod key={n} name={n} items={items} />)}<InstLod name="fs_gerbang" items={g.gerbang} shadow ringkas={diAtas} /><HideIfBoth when={diAtas}><InstLod name="gb_ukir" items={g.gerbang} /><SerambiGerbang /></HideIfBoth><InstLod name="ka_gerbang" items={g.utara} shadow />
    <HideIfBoth when={menaraTertutup}><InstLod name="menara_hr89" items={g.kecil.badan} shadow /><InstLod name="menara_hr137" items={g.besar.badan} /><InstLod name="menara_konsol" items={g.konsol} /><BalkonMenara /><PuncakGerbang /></HideIfBoth>
    {/* alas menara masuk ke dalam gedung dan menjadi dinding di samping gerbang, jadi selalu digambar */}
    {g.kecil.alas.length > 0 && <InstLod name="menara_alas89" items={g.kecil.alas} shadow ringkas={menaraTertutup} />}<InstLod name="menara_alas137" items={g.besar.alas} ringkas={menaraTertutup} />
  </>
}

/** fasad luar, portal gerbang dan menara (penataan: fasadModules.ts). Diunduh setelah kawasan Haram tampil; sebelum itu dindingnya batu polos. Hanya gambar, tabrakannya di tempat lain */
export function HaramFasad() {
  return <Suspense fallback={null}><Loaded /></Suspense>
}
