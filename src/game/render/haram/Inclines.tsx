'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ConvexHullCollider, CuboidCollider, RigidBody } from '@react-three/rapier'
import type { Pt } from '../../config/haram'
import { FAHD, MEZ, MEZ_Y, bordesBelok, bordesLuar, fromFahd, mezanin, tanggaLuar, toFahd } from '../../config/fahd'
import { MEZ_DOORS, doorRuns } from '../../config/haramEscalators'
import { FAHD_RISES, INCLINES, UPPER_H, bertembok, jembatan as digambarSendiri, holeRails, holeStart, rect, runOf, slabY, slopeOf, type Incline } from '../../config/haramStairs'
import { Plaque } from '../madinah/parts'
import { BORDES_G1, BUKAAN_G1, G1, PINTU_G1 } from '../../config/tanggaGerbang1'
import { RELING, relingBasemen, tembokBasemen, tembokG1, tembokLuar } from '../../data/haramVertikal'
import { runBox } from './geo'
import { JalurAjyad } from './JalurAjyad'
import { JembatanAjyad } from './JembatanAjyad'
import { JembatanPendek } from './JembatanPendek'
import { RampSyubaikah } from './RampSyubaikah'
import { reling, tembokBatu, type Tembok } from './pagarBatu'

const WHITE = '#fbf9f3', STONE = '#e4dfd2'
/** tebal bidang tabrakan dan tinggi dinding tepi */
const T = 0.3, SIDE_H = 1.0, LAND_T = 0.35

function InclinePart({ i }: { i: Incline }) {
  const run = runOf(i), th = slopeOf(i), h = i.h1 - i.h0, L = Math.hypot(run, h), yaw = Math.atan2(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1])
  // titik tengah bidang miring, digeser setengah tebal ke bawah supaya permukaan atasnya tepat dari kaki ke puncak ruas ini
  const mid: [number, number, number] = [0, h / 2 - (T / 2) * Math.cos(th), run / 2 + (T / 2) * Math.sin(th)]
  // dinding tepi berujung tegak: kotak yang dimiringkan menjorok 0,4 m ke bordes dan menahan orang yang berbelok di sana
  const sides = useMemo(() => [-1, 1].map((s) => new Float32Array([0, 0.2].flatMap((w) => [[0, 0], [run, h]].flatMap(([z, y]) => [0, SIDE_H].flatMap((u) => [s * (i.width / 2 + w), y + u, z]))))), [i, run, h])
  const posts = useMemo(() => (i.kind === 'ramp' && !digambarSendiri(i) ? Array.from({ length: Math.floor(run / 8) }, (_, k) => (k + 1) * 8).filter((z) => z < run - 2) : []), [i, run])
  // badan, dinding tepi dan papannya digambar JembatanAjyad.tsx, JalurAjyad.tsx dan RampSyubaikah.tsx
  const jembatan = digambarSendiri(i)
  return (
    <>
      <group position={[i.bottom[0], i.h0, i.bottom[1]]} rotation={[0, yaw, 0]}>
        <CuboidCollider args={[i.width / 2, T / 2, L / 2]} position={mid} rotation={[-th, 0, 0]} />
        {sides.map((v, k) => <ConvexHullCollider key={k} args={[v]} />)}
        {i.kind === 'ramp' && !jembatan && <mesh position={mid} rotation={[-th, 0, 0]} castShadow receiveShadow><boxGeometry args={[i.width, T, L]} /><meshStandardMaterial color={STONE} roughness={0.55} /></mesh>}
        {/* ramp: tiang penyangga dari lantai sampai sisi bawah bidang */}
        {posts.map((z) => { const y = (z / run) * h - T; return <mesh key={z} position={[0, y / 2, z]} castShadow><boxGeometry args={[0.8, y, 0.8]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh> })}
        {(i.h0 <= 0 || i.h0 === UPPER_H) && !bertembok(i) && !jembatan && <Plaque lines={[`${i.kind.toUpperCase()} · ${i.h0 < 0 ? 'LANTAI DASAR' : i.h0 ? 'ATAP' : 'LANTAI ATAS'}`]} position={[0, 3.6, 0.4]} ry={Math.PI} width={2.6} />}
        {/* di puncak jalan turun: terbaca dari lantai dasar oleh orang yang datang dari gerbang */}
        {i.slab === 'dasar' && <Plaque lines={[`${i.kind.toUpperCase()} · MATAF`, 'المطاف']} position={[0, h + 3.4, run]} width={2.6} />}
        {/* tangga basemen di pelataran: papannya bertiang di belakang tembok ujung lubang, menghadap orang yang datang dari luar */}
        {i.slab === 'basemen' && <Plaque lines={[`BASEMEN · PINTU ${i.id === 'basemen_s' ? '81 82 83' : '75 76 77'}`, 'القبو']} position={[0, h + 2.3, run * holeStart(i) - 0.32]} width={3.2} />}
        {i.slab === 'basemen' && [-1.45, 1.45].map((x) => <mesh key={x} position={[x, h + 1.45, run * holeStart(i) - 0.4]} castShadow><boxGeometry args={[0.09, 2.9, 0.09]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>)}
      </group>
      {/* pagar di sekeliling lubang pada lantai atas (sisi puncak terbuka) */}
      {i.slab && holeRails(i).map((r, k) => <RailWall key={k} r={r} y={slabY(i)} />)}
    </>
  )
}
/** tabrakan pagar datar setinggi pinggang; gambarnya di Vertikal.tsx */
export function RailWall({ r, y }: { r: [Pt, Pt]; y: number }) { const b = runBox(r); return <CuboidCollider args={[b.half, 0.6, 0.12]} position={[b.x, y + 0.6, b.z]} rotation={[0, b.ry, 0]} /> }

/** pelat marmer dari bidang-bidang cembung setinggi `y`, penyangganya dari lantai di bawahnya (`h0`), dan tabrakan pagarnya */
function Pelat({ polys, rails, posts, y, h0 }: ReturnType<typeof mezanin> & { y: number; h0: number }) {
  const H = y - LAND_T - h0
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => polys.map((poly) => ({ hull: new Float32Array(poly.flatMap(([x, z]) => [x, y, z, x, y - LAND_T, z])), geo: new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: LAND_T, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - LAND_T, 0) })), [y])
  return (
    <>
      {g.map(({ hull, geo }, k) => <group key={k}><ConvexHullCollider args={[hull]} /><mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={STONE} roughness={0.4} /></mesh></group>)}
      {posts.map(([x, z], k) => <group key={k} position={[x, h0 + H / 2, z]} rotation={[0, -FAHD.ang, 0]}><CuboidCollider args={[0.23, H / 2, 0.23]} /><mesh><boxGeometry args={[0.45, H, 0.45]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh></group>)}
      {rails.map((r, k) => <RailWall key={k} r={r} y={y} />)}
    </>
  )
}
/** prisma tegak di atas poligon cembung: `y1` tinggi muka atasnya di tiap sudut */
function prisma(poly: Pt[], y0: number, y1: number[]): { geo: THREE.BufferGeometry; hull: Float32Array } {
  const at = (k: number, y: number) => new THREE.Vector3(poly[k][0], y, poly[k][1]), n = poly.length, tri: THREE.Vector3[] = []
  // searah jarum jam dilihat dari atas atau sebaliknya: muka sampingnya selalu dibuat menghadap ke luar
  const luas = poly.reduce((t, p, k) => { const q = poly[(k + 1) % n]; return t + p[0] * q[1] - q[0] * p[1] }, 0), push = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => tri.push(a, ...(luas > 0 ? [c, b] : [b, c]))
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; push(at(k, y0), at(j, y0), at(j, y1[j])); push(at(k, y0), at(j, y1[j]), at(k, y1[k])); if (k > 0 && k < n - 1) push(at(0, y1[0]), at(k, y1[k]), at(k + 1, y1[k + 1])) }
  const geo = new THREE.BufferGeometry().setFromPoints(tri); geo.computeVertexNormals()
  return { geo, hull: new Float32Array(poly.flatMap(([x, z], k) => [x, y0, z, x, y1[k], z])) }
}
const KELABU = '#a3a8b0'
/** badan pejal (0,22 m di bawah bidang miringnya, supaya tidak menembus anak tangga), lantai bordes setebal 8 cm, dan bidang tabrakannya */
function badanTangga(ruas: Incline[], dek: { poly: Pt[]; y: number }[]) {
  const r = ruas.map((i) => prisma(rect(i, 0, 1, 0.2), 0, [i.h0, i.h1, i.h1, i.h0].map((y) => Math.max(0.01, y - 0.22))))
  return {
    badan: mergeGeometries([...r, ...dek.map(({ poly, y }) => prisma(poly, 0, poly.map(() => y - 0.08)))].map((b) => b.geo))!, lantai: mergeGeometries(dek.map(({ poly, y }) => prisma(poly, y - 0.08, poly.map(() => y)).geo))!,
    hulls: [...r.map((b) => b.hull), ...dek.map(({ poly, y }) => prisma(poly, 0, poly.map(() => y)).hull)],
  }
}
/** gambar dan tabrakan satu tangga luar berbadan pejal; `tembok` dipisah per kelompok, supaya yang jauh tidak ikut digambar */
function TanggaBatu({ g, tembok, pagar }: { g: ReturnType<typeof badanTangga>; tembok: Tembok[]; pagar: { r: [Pt, Pt]; y: number }[] }) {
  return (
    <>
      {g.hulls.map((h, k) => <ConvexHullCollider key={k} args={[h]} />)}
      {pagar.map(({ r, y }, k) => <RailWall key={k} r={r} y={y} />)}
      <mesh geometry={g.badan} castShadow receiveShadow><meshStandardMaterial color={KELABU} roughness={0.5} userData={{ sorot: 0.3 }} /></mesh>
      <mesh geometry={g.lantai} receiveShadow><meshStandardMaterial color={STONE} roughness={0.4} userData={{ sorot: 0.3 }} /></mesh>
      {/* bayangan cukup dari badan temboknya yang sederhana, bukan dari muka berpanelnya */}
      {tembok.map((t, k) => <group key={k}>
        <mesh geometry={t.putih} receiveShadow><meshStandardMaterial color="#f4efe2" roughness={0.55} userData={{ noBrick: true, sorot: 0.42 }} /></mesh>
        <mesh geometry={t.cekung} castShadow receiveShadow><meshStandardMaterial color="#cfc6b2" roughness={0.7} userData={{ noBrick: true, sorot: 0.3 }} /></mesh>
      </group>)}
    </>
  )
}
/**
 * Badan pejal tangga luar Pintu 78 dan 80 berlapis marmer abu-abu, lantai bordesnya, papan penunjuk yang menempel di badannya, dan tembok batu putihnya (docs/RISET-TANGGA.md).
 * Juga tembok batu di sekeliling lubang tangga basemen di sebelahnya. Tabrakan bidang miringnya tetap di InclinePart.
 */
function TanggaLuar() {
  const g = useMemo(() => {
    const sisi = [1, -1] as const, dek = sisi.flatMap((s) => { const k = bordesBelok(s); return [{ poly: k.poly, y: k.h }, ...bordesLuar(s).polys.map((poly) => ({ poly, y: MEZ_Y }))] })
    return {
      g: badanTangga(INCLINES.filter((i) => i.id.startsWith('luar')), dek),
      tembok: sisi.map((s) => tembokBatu([...tembokLuar(), ...tembokBasemen()].filter((r) => toFahd(...r.a)[0] * s > 0))),
      pagar: sisi.flatMap((s) => { const k = bordesBelok(s); return [...k.rails.map((r) => ({ r, y: k.h })), ...bordesLuar(s).rails.map((r) => ({ r, y: MEZ_Y }))] }),
      papan: sisi.map((s) => { const t = tanggaLuar(s), [x, z] = fromFahd(s * (t.u1 + t.ujung) / 2, t.lo - 0.1), [x1, z1] = fromFahd(s * (t.u1 + t.ujung) / 2, t.lo - 1); return { s, p: [x, 3.6, z] as [number, number, number], ry: Math.atan2(x1 - x, z1 - z) } }),
    }
  }, [])
  return <><TanggaBatu g={g.g} tembok={g.tembok} pagar={g.pagar} />{g.papan.map(({ s, p, ry }) => <Plaque key={s} lines={[`PINTU ${MEZ.no[s]} · NAIK`, `باب ${MEZ.no[s]}`]} position={p} ry={ry} width={2.2} />)}</>
}
/** pegangan tangan kuningan di kedua dinding tangga basemen */
function RelingBasemen({ s }: { s: 1 | -1 }) {
  const g = useMemo(() => reling(relingBasemen(s), RELING.h, RELING.masuk), [s])
  return <mesh geometry={g}><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>
}
/** tangga di kiri Gerbang Raja Abdulaziz (config/tanggaGerbang1.ts): pintu di bordes atasnya tertutup, dan bukaan gelap di muka badannya hanya gambar */
function TanggaGerbang1() {
  const g = useMemo(() => ({ g: badanTangga(INCLINES.filter((i) => i.id.startsWith('g1')), BORDES_G1.map((k) => ({ poly: k.poly, y: k.h }))), tembok: [tembokBatu(tembokG1())], pagar: BORDES_G1.flatMap((k) => k.rails.map((r) => ({ r, y: k.h }))) }), [])
  const P = PINTU_G1, B = BUKAAN_G1, kusen = <meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} />, gelap = <meshStandardMaterial color="#2b2118" roughness={0.7} userData={{ noBrick: true }} />
  return (
    <>
      <TanggaBatu {...g} />
      <group position={[P.at[0], G1.h3, P.at[1]]} rotation={[0, P.ry, 0]}>
        <CuboidCollider args={[P.w / 2 + 0.15, 1.6, 0.2]} position={[0, 1.6, 0]} />
        <mesh position={[0, P.h / 2 + 0.08, -0.05]} castShadow><boxGeometry args={[P.w + 0.32, P.h + 0.16, 0.4]} />{kusen}</mesh>
        {[-1, 1].map((k) => <mesh key={k} position={[k * (P.w / 4 + 0.01), P.h / 2, 0.14]}><boxGeometry args={[P.w / 2 - 0.05, P.h - 0.06, 0.06]} /><meshStandardMaterial color="#5a3b22" roughness={0.6} userData={{ noBrick: true }} /></mesh>)}
        <Plaque lines={['Belum dibuka di simulasi ini']} position={[0, P.h + 0.75, 0.2]} width={2.4} />
      </group>
      <group position={[B.at[0], 0, B.at[1]]} rotation={[0, P.ry, 0]}>
        <mesh position={[0, B.h / 2 + 0.05, -0.1]}><boxGeometry args={[B.w + 0.24, B.h + 0.1, 0.24]} />{kusen}</mesh>
        <mesh position={[0, B.h / 2, 0.03]}><boxGeometry args={[B.w, B.h, 0.02]} />{gelap}</mesh>
      </group>
    </>
  )
}
/** kusen dan papan nomor Pintu 78 dan 80 di mezanin (config/fahd.ts `MEZ`), terbaca dari dalam dan dari bordes tangga luar */
function PintuMezanin({ s }: { s: 1 | -1 }) {
  const [a, b] = doorRuns(MEZ_DOORS)[s > 0 ? 0 : 1], q = runBox([a, b]), h = MEZ.doorH
  return (
    <group position={[q.x, MEZ_Y, q.z]} rotation={[0, q.ry, 0]}>
      {[-1, 1].map((k) => <mesh key={k} position={[k * (q.half - 0.12), h / 2, 0]}><boxGeometry args={[0.24, h, 1.34]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>)}
      <mesh position={[0, h - 0.12, 0]}><boxGeometry args={[q.half * 2, 0.24, 1.34]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>
      {[0, Math.PI].map((ry) => <Plaque key={ry} lines={[`PINTU ${MEZ.no[s]}`, `باب ${MEZ.no[s]}`]} position={[0, h + 0.75, ry ? -0.72 : 0.72]} ry={ry} width={2.6} />)}
    </group>
  )
}

/**
 * Tangga dan ramp yang bisa dipijak (lantai dasar ⇄ lantai atas ⇄ atap). Tabrakannya bidang miring rata, jadi pemain naik dan
 * turun dengan berjalan biasa; anak tangga dan pagarnya digambar Vertikal.tsx. Tangga Raja Fahd menurut peta, tangga teras dan ramp penempatan simulasi (config/haramStairs.ts).
 */
export function HaramInclines() {
  return <RigidBody type="fixed" colliders={false}>{INCLINES.map((i) => <InclinePart key={i.id} i={i} />)}{([1, -1] as const).map((s) => <group key={s}>{FAHD_RISES.map((r) => <Pelat key={r.h0} {...mezanin(s)} y={r.mid} h0={r.h0} />)}<PintuMezanin s={s} /><RelingBasemen s={s} /></group>)}<TanggaLuar /><TanggaGerbang1 /><JembatanAjyad /><JalurAjyad /><JembatanPendek /><RampSyubaikah /></RigidBody>
}
