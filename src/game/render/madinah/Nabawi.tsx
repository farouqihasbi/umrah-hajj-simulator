'use client'
import { useMemo } from 'react'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { CHAMBER, ESCALATORS, GATE, GATE_SIGNS, MINARETS, MQ, NABAWI_DOORS_F, NABAWI_SCREENS, PLAZA, RAWDAH, SERVICES, SERVICE_H, STRIP, fenceRuns, type Pt } from '../../config/madinah'
import { useGame } from '../../state/store'
import { InstLod, useNabawiLight } from '../haram/InstLod'
import { carpetTexture, courtyardTexture } from '../textures'
import { AreaSign, CARPET_Y, NabawiGroup, NabawiRoof, ScreenColliders, Sitters, Umbrellas } from './NabawiParts'
import * as N from './nabawiModules'
import { MIHRABS, PILLARS } from '../../data/nabawiOld'
import { Plaque, Sign, NearPlaques } from './parts'

/** tabrakan satu ruas dinding atau pagar */
/** ruas pagar, boleh miring */
function Slant({ a, b, h }: { a: Pt; b: Pt; h: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0])
  return <CuboidCollider args={[len / 2, h / 2, 0.75]} position={[(a[0] + b[0]) / 2, h / 2, (a[1] + b[1]) / 2]} rotation={[0, -ang, 0]} />
}
function Run({ a, b, h }: { a: Pt; b: Pt; h: number }) {
  const w = Math.max(1.5, Math.abs(b[0] - a[0])), d = Math.max(1.5, Math.abs(b[1] - a[1]))
  return <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[(a[0] + b[0]) / 2, h / 2, (a[1] + b[1]) / 2]} />
}


export function Nabawi({ night, open, crowd }: { night: boolean; open: boolean; crowd: number }) {
  useNabawiLight(night)
  const quality = useGame((s) => s.quality)
  const marble = useMemo(() => { const t = courtyardTexture(); t.repeat.set((PLAZA.x1 - PLAZA.x0) / 12, (STRIP.z1 - PLAZA.z0) / 12); return t }, [])
  const red = useMemo(() => { const t = carpetTexture('#7a2630', 'rgba(255,220,150,.5)', MQ.x1 - MQ.x0, MQ.zWing - MQ.zNorth); return t }, [])
  const redOld = useMemo(() => { const t = carpetTexture('#7a2630', 'rgba(255,220,150,.5)', MQ.oldX1 - MQ.oldX0, MQ.zQibla - MQ.zWing); return t }, [])
  const green = useMemo(() => { const t = carpetTexture('#1f8a48', 'rgba(255,240,190,.6)', RAWDAH.x1 - RAWDAH.x0, RAWDAH.z1 - RAWDAH.z0); return t }, [])
  const m = useMemo(() => ({
    walls: N.nabawiWalls(), gates: N.nabawiGates(), fences: N.nabawiFences(), fenceRuns: fenceRuns(), piers: N.fencePiers(), services: N.serviceMods(), labels: N.plazaLabels(), columns: N.nabawiColumns(), arches: N.nabawiArches(), ceiling: N.nabawiCeiling(), lamps: N.nabawiLamps(), domes: N.slidingDomes(), green: N.greenDome(), silver: N.silverDomes(),
    m104: N.minaretMods('menara_nb104'), m70: N.minaretMods('menara_nb70'), g5: N.bigGateMods('utama'), g3: N.bigGateMods('tiga'), gFahd: N.bigGateMods('fahd'), esc: N.escalatorMods(), solids: N.wallSolids(), big: N.bigGateSolids(), umbrellas: [...N.plazaUmbrellas(), ...N.courtUmbrellas()], chamber: N.chamberMod(), mimbar: [{ p: [N.MIMBAR[0], 0, N.MIMBAR[1]] }] as { p: [number, number, number] }[], shelves: N.shelves(), mihrabs: N.mihrabMods(), domeCeil: N.ottomanDomeCeilings(),
    saudi: N.saudiColumns(), ottoman: N.ottomanColumns(), tiangLama: N.ottomanColumns().map(([x, z]) => ({ p: [x, 0, z] as [number, number, number] })),
    zamzam: N.ZAMZAM.map(([x, z]) => ({ p: [x, 0, z] as [number, number, number] })), tiang: N.saudiColumns().map(([x, z]) => ({ p: [x, 0, z] as [number, number, number] })),
  }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {m.solids.map((w, i) => <Run key={`w${i}`} a={w.a} b={w.b} h={MQ.wallH} />)}
        {m.big.runs.map((w, i) => <Run key={`g${i}`} a={w.a} b={w.b} h={GATE.top} />)}
        {m.big.towers.map((r, i) => <CuboidCollider key={`t${i}`} args={[(r.x1 - r.x0) / 2, 6, (r.z1 - r.z0) / 2]} position={[(r.x0 + r.x1) / 2, 6, (r.z0 + r.z1) / 2]} />)}
        {ESCALATORS.map((e, i) => <CuboidCollider key={`e${i}`} args={[e.hx, 6, e.hz]} position={[e.c[0], 6, e.c[1]]} />)}
        {m.fenceRuns.map((w, i) => <Slant key={`f${i}`} a={w.a} b={w.b} h={3.2} />)}
        {m.piers.map(({ p }, i) => <CuboidCollider key={`p${i}`} args={[0.75, 3, 0.75]} position={[p[0], 3, p[2]]} />)}
        {SERVICES.map((v) => <CuboidCollider key={`s${v.n}`} args={[v.w / 2, SERVICE_H / 2, v.d / 2]} position={[v.x, SERVICE_H / 2, v.z]} />)}
        {MINARETS.map(([x, z], i) => <CuboidCollider key={`m${i}`} args={[i < 2 ? 2.35 : i < 4 ? 3.3 : 3.6, 6, i < 2 ? 2.35 : i < 4 ? 3.3 : 3.6]} position={[x, 6, z]} />)}
        <CuboidCollider args={[(CHAMBER.x1 - CHAMBER.x0) / 2, 3.5, (CHAMBER.z1 - CHAMBER.z0) / 2]} position={[(CHAMBER.x0 + CHAMBER.x1) / 2, 3.5, (CHAMBER.z0 + CHAMBER.z1) / 2]} />
        <CuboidCollider args={[1, 1.7, 1.8]} position={[N.MIMBAR[0], 1.7, N.MIMBAR[1]]} />
        {m.umbrellas.map(({ p }, i) => <CylinderCollider key={`u${i}`} args={[3, 0.9]} position={[p[0], 3, p[2]]} />)}
        {m.saudi.map(([x, z], i) => <CylinderCollider key={`c${i}`} args={[3, 0.7]} position={[x, 3, z]} />)}
        {m.ottoman.map(([x, z], i) => <CylinderCollider key={`o${i}`} args={[3, 0.5]} position={[x, 3, z]} />)}
        <ScreenColliders list={NABAWI_SCREENS} />
        {MIHRABS.map((h) => <CuboidCollider key={h.id} args={[1.8, 2.5, 0.6]} position={[h.p[0], 2.5, h.p[1]]} />)}
      </RigidBody>
      <InstLod name="nb_dinding" items={m.walls} shadow />
      <InstLod name="nb_gerbang" items={m.gates} shadow />
      <InstLod name="nb_pagar" items={m.fences} />
      <InstLod name="nb_pilar" items={m.piers} />
      <InstLod name="nb_layanan" items={m.services} shadow />
      <NearPlaques list={m.labels} />
      <InstLod name="menara_nb104" items={m.m104} shadow />
      <InstLod name="menara_nb70" items={m.m70} shadow />
      <InstLod name="nb_gerbang5" items={m.g5} shadow />
      <InstLod name="nb_gerbang3" items={m.g3} shadow />
      <InstLod name="nb_gerbang_fahd" items={m.gFahd} shadow />
      <Umbrellas list={m.umbrellas} open={open} />
      <NabawiGroup kind="roof">
        <NabawiRoof />
        <InstLod name="kubah_geser" items={m.domes} />
        <InstLod name="kubah_hijau" items={m.green} />
        <InstLod name="kubah_perak" items={m.silver} />
      </NabawiGroup>
      <NabawiGroup kind="room">
        <InstLod name="nb_tiang" items={m.tiang} />
        <InstLod name="nb_tiang_lama" items={m.tiangLama} />
        <InstLod name="nb_eskalator" items={m.esc} />
        <InstLod name="nb_plafon_kubah" items={m.domeCeil} />
        <InstLod name="nb_mihrab" items={m.mihrabs} />
        <InstLod name="nb_lengkung" items={m.arches} />
        <InstLod name="nb_plafon" items={m.ceiling} />
        <InstLod name="nb_lampu" items={m.lamps} />
        <InstLod name="nb_hujrah" items={m.chamber} />
        <InstLod name="nb_mimbar" items={m.mimbar} />
        <InstLod name="nb_rak" items={m.shelves} />
        <InstLod name="nb_zamzam" items={m.zamzam} />
        <InstLod name="nb_sekat" items={NABAWI_SCREENS} />
        {NABAWI_DOORS_F.map((p) => <AreaSign key={p[0]} women at={p} />)}
        <AreaSign at={[3.2, -120]} />
        <Sitters count={Math.min(quality === 'lite' ? 14 : quality === 'low' ? 24 : 70, Math.round(crowd * 0.8))} />
      </NabawiGroup>

      {/* lantai halaman, karpet ruang shalat, lantai marmer halaman dalam, karpet hijau Raudhah */}
      <mesh position={[(PLAZA.x0 + PLAZA.x1) / 2, 0.03, (PLAZA.z0 + STRIP.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[PLAZA.x1 - PLAZA.x0, STRIP.z1 - PLAZA.z0]} /><meshStandardMaterial map={marble} roughness={0.35} />
      </mesh>
      <mesh position={[(MQ.x0 + MQ.x1) / 2, CARPET_Y, (MQ.zNorth + MQ.zWing) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[MQ.x1 - MQ.x0, MQ.zWing - MQ.zNorth]} /><meshStandardMaterial map={red} roughness={0.9} />
      </mesh>
      {N.COURTS.map((c) => (
        <mesh key={c.z0} position={[(c.x0 + c.x1) / 2, 0.08, (c.z0 + c.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[c.x1 - c.x0, c.z1 - c.z0]} /><meshStandardMaterial color="#efe9db" roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[(MQ.oldX0 + MQ.oldX1) / 2, CARPET_Y, (MQ.zWing + MQ.zQibla) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[MQ.oldX1 - MQ.oldX0, MQ.zQibla - MQ.zWing]} /><meshStandardMaterial map={redOld} roughness={0.9} />
      </mesh>
      <mesh position={[(RAWDAH.x0 + RAWDAH.x1) / 2, 0.08, (RAWDAH.z0 + RAWDAH.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[RAWDAH.x1 - RAWDAH.x0, RAWDAH.z1 - RAWDAH.z0]} /><meshStandardMaterial map={green} roughness={0.9} />
      </mesh>

      {GATE_SIGNS.map((g) => <Sign key={g.text} lines={[g.text]} position={[g.x, 17.4, g.z]} width={g.text.length > 14 ? 11 : 7} />)}
      <Sign lines={['RAUDHAH', 'الروضة']} position={[(RAWDAH.x0 + RAWDAH.x1) / 2, 6.6, RAWDAH.z0]} width={5} />
      <Sign lines={['Zamzam']} position={[N.ZAMZAM[0][0] + 2.7, 3.2, N.ZAMZAM[0][1]]} width={3} />
      {ESCALATORS.map((e, i) => <Plaque key={`es${i}`} lines={['Eskalator · Escalators', 'سلالم كهربائية']} position={[e.c[0], 7.6, e.c[1] - e.hz - 0.25]} ry={Math.PI} width={5} />)}
      {/* nama mihrab dan tiang bernama: hanya nama tempat, Arab dan latin; papan menghadap utara, ke arah jamaah */}
      {MIHRABS.map((h) => <Plaque key={h.id} lines={[h.name, h.arab]} position={[h.p[0], 5.6, h.p[1] - 0.62]} ry={Math.PI} width={3} />)}
      {PILLARS.map((h) => <Plaque key={h.id} lines={[h.name, h.arab]} position={[h.p[0], 3.4, h.p[1] - 0.42]} ry={Math.PI} width={1.7} />)}
    </>
  )
}
