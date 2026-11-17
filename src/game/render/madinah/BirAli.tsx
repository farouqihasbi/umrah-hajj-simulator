'use client'
import { useMemo } from 'react'
import { MIQAT } from '../../data/miqat'
import { Character } from '../Character'
import { useGame } from '../../state/store'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK, makeLook } from '../people/look'
import { Block, Dome, Inst, Minaret, Palms, Plaque, Sign, type InstItem } from './parts'

// Masjid Dzul Hulaifah (Bir Ali), miqat penduduk Madinah. RANCANGAN INTERPRETATIF bergaya balok:
// kompleks berdinding putih-krem dengan halaman dalam berpohon kurma, serambi bertiang, ruang shalat berkubah,
// satu menara tinggi di sudut, area persiapan ihram, tempat wudhu, dan parkir bus. Bukan denah masjid yang sebenarnya.
const WALL = '#f3ede0', CREAM = '#e6dcc4', STILL = { current: 0 }
const mesh = (p: [number, number, number], s: [number, number, number], c: string, r = 0.8) => (
  <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={r} /></mesh>
)

export function BirAli() {
  const led = useGame((g) => g.mode === 'miqat')
  // tiang serambi di sekeliling halaman dalam
  const pillars = useMemo<InstItem[]>(() => {
    const out: InstItem[] = []
    for (let z = -52; z <= -14; z += 6.4) { out.push({ p: [-34, 3, z] }); out.push({ p: [34, 3, z] }) }
    for (let x = -27; x <= 27; x += 6) if (Math.abs(x) > 4) out.push({ p: [x, 3, -50] })
    return out
  }, [])
  const prep = useMemo<InstItem[]>(() => [[-55, 25], [-45, 25], [-55, 35], [-45, 35]].map(([x, z]): InstItem => ({ p: [x, 2, z] })), [])
  const pilgrims = useMemo(() => [makeLook(5, 'haram', { female: false, outfit: 'ihram' }), makeLook(9, 'haram', { female: true }), makeLook(12, 'haram', { female: false, outfit: 'ihram' }), makeLook(17, 'city'), makeLook(23, 'haram', { female: true })], [])
  return (
    <>
      {/* ---------- dinding keliling (gerbang di tengah sisi selatan) ---------- */}
      <Block x={0} z={-80} w={96} d={3} h={9} color={WALL} />
      <Block x={-46.5} z={-45} w={3} d={73} h={9} color={WALL} />
      <Block x={46.5} z={-45} w={3} d={73} h={9} color={WALL} />
      <Block x={-26} z={-10} w={38} d={3} h={9} color={WALL} />
      <Block x={26} z={-10} w={38} d={3} h={9} color={WALL} />
      {/* gerbang: dua menara kecil dan ambang di atas bukaan */}
      <Block x={-8.5} z={-10} w={4} d={5} h={12} color={CREAM} />
      <Block x={8.5} z={-10} w={4} d={5} h={12} color={CREAM} />
      <Block x={0} z={-10} w={13} d={3.4} h={3} y={7} color={CREAM} solid={false} />
      {[-8.5, 8.5].map((x) => <Dome key={x} at={[x, -10]} y={12} r={2.2} color="#e9e2d0" />)}
      {/* lis krem di puncak dinding */}
      {mesh([0, 9.3, -80], [97, 0.6, 3.6], CREAM)}
      {mesh([-46.5, 9.3, -45], [3.6, 0.6, 73], CREAM)}
      {mesh([46.5, 9.3, -45], [3.6, 0.6, 73], CREAM)}

      {/* ---------- ruang shalat berkubah di sisi utara (bagian dalamnya belum dimodelkan) ---------- */}
      <Block x={0} z={-67} w={86} d={22} h={12} color="#f6f2e8" />
      <Dome at={[0, -67]} y={12} r={9} drum={2.4} />
      {[-28, 28].map((x) => <Dome key={x} at={[x, -67]} y={12} r={5} drum={1.4} />)}
      <Plaque lines={['RUANG SHALAT']} position={[0, 8.6, -55.9]} width={9} />

      {/* ---------- halaman dalam: lantai, serambi bertiang, pohon kurma ---------- */}
      <mesh position={[0, 0.05, -33]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[90, 44]} /><meshStandardMaterial color="#efe8d8" roughness={0.45} /></mesh>
      <Inst items={pillars}><cylinderGeometry args={[0.5, 0.6, 6, 12]} /><meshStandardMaterial color="#f6f2e8" roughness={0.6} /></Inst>
      {mesh([-39.5, 6.3, -33], [11, 0.6, 44], CREAM)}
      {mesh([39.5, 6.3, -33], [11, 0.6, 44], CREAM)}
      {mesh([0, 6.3, -52.5], [68, 0.6, 5], CREAM)}
      <Palms list={[[-22, -40], [22, -40], [-22, -24], [22, -24], [-12, -32], [12, -32]]} />
      {/* kolam kecil di tengah halaman */}
      <Block x={0} z={-36} w={5} d={5} h={0.5} color="#e9e2d0" />
      {mesh([0, 0.56, -36], [4, 0.06, 4], '#7fb6d6', 0.2)}

      {/* ---------- menara tunggal di sudut tenggara ---------- */}
      <Block x={50} z={-6} w={7} d={7} h={10} color={CREAM} />
      <Minaret at={[50, -6]} h={58} cap="#e8e2d0" solid={false} />

      {/* ---------- papan nama dan papan miqat ---------- */}
      <Sign lines={['MASJID DZUL HULAIFAH', 'مسجد ذي الحليفة']} position={[0, 20, -10]} width={22} />
      <Block x={MIQAT.board[0] + 6} z={MIQAT.board[1]} w={5} d={0.5} h={3.4} color="#0E4F45" />
      <Plaque lines={['MIQAT', 'ميقات ذي الحليفة']} position={[MIQAT.board[0] + 6, 2.2, MIQAT.board[1] + 0.27]} width={4.6} />

      {/* ---------- area persiapan ihram (barat pelataran) ---------- */}
      <Inst items={prep}><boxGeometry args={[0.6, 4, 0.6]} /><meshStandardMaterial color="#f6f2e8" roughness={0.6} /></Inst>
      {mesh([-50, 4.2, 30], [12, 0.5, 12], '#0E4F45')}
      {[26.5, 33.5].map((z) => <Block key={z} x={-51} z={z} w={6} d={1} h={0.5} color="#8a6a48" />)}
      <Sign lines={['AREA PERSIAPAN IHRAM']} position={[-50, 6.6, 30]} width={11} />

      {/* ---------- tempat wudhu dan toilet (timur pelataran) ---------- */}
      <Block x={56} z={28} w={16} d={12} h={4.6} color="#f3ede0" />
      {mesh([56, 4.9, 28], [17, 0.6, 13], CREAM)}
      <Plaque lines={['TEMPAT WUDHU', 'TOILET']} position={[47.95, 3, 28]} ry={-Math.PI / 2} width={6} />

      {/* ---------- parkir bus dan mobil di dekat jalan ---------- */}
      <mesh position={[52, 0.06, 110]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[56, 26]} /><meshStandardMaterial color="#4a4d54" roughness={0.95} /></mesh>
      {[36, 46, 56].map((x, i) => (
        <group key={x}>
          <Block x={x} z={110} w={3.2} d={12} h={3.3} color={i === 0 ? '#f3f3ef' : i === 1 ? '#e9e2d0' : '#f3f3ef'} />
          {mesh([x, 1.2, 110], [3.3, 0.5, 12.1], '#0E4F45')}
          {mesh([x, 2.4, 110], [3.3, 0.8, 10.6], '#22303c', 0.2)}
        </group>
      ))}
      <Block x={68} z={112} w={2} d={4.4} h={1.5} color="#c9ccd1" />
      {mesh([68, 1.75, 112.2], [1.8, 0.6, 2.4], '#22303c', 0.2)}
      <Sign lines={['PARKIR BUS']} position={[52, 6.5, 98]} width={8} />

      {/* ---------- orang: Tour Leader di parkir, mutawwif di halaman, jamaah ---------- */}
      {/* di misi miqat Tour Leader dan mutawwif digambar bersama rombongan (TourGroup) */}
      {!led && <>
      <group position={[MIQAT.tlPark[0], 0, MIQAT.tlPark[1]]} rotation={[0, Math.PI, 0]}><Character speed={STILL} outfit="staff" look={TOURLEADER_LOOK} hero pose="RaiseFlag" /></group>
      <group position={[MIQAT.mutawwif[0], 0, MIQAT.mutawwif[1]]} rotation={[0, Math.PI / 4, 0]}><Character speed={STILL} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>
      </>}
      {([[-11, -27, 1.2], [-10, -32.5, 0.4], [-46, 29, 1.6], [-48, 32, 1.2], [14, -20, -2]] as const).map(([x, z, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}><Character speed={STILL} outfit="thobe" look={pilgrims[i]} pose="Wait" /></group>
      ))}
    </>
  )
}
