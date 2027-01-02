'use client'
import { useMemo } from 'react'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { BIG_GATES, CHAMBER, CHAMBER_SHELVES, DAKKA_BOX, ESCALATORS, GATE, GATE_SIGNS, MIMBAR_BOX, MINARETS, MQ, RAUDHAH_SHELVES, RAUDHAH_WOOD_SHELVES, NABAWI_DOORS_F, NABAWI_SCREENS, RAWDAH, SERVICES, SERVICE_H, fenceRuns, type Pt } from '../../config/madinah'
import { QUALITY, useGame } from '../../state/store'
import { InstLod, useNabawiLight, useNabawiLuarLight } from '../haram/InstLod'
import { carpetTexture, raudhahCarpetTexture } from '../textures'
import { AreaSign, CARPET_Y, NabawiGroup, NabawiRoof, ScreenColliders, Sitters, Umbrellas, useSlidingDomes } from './NabawiParts'
import { PlazaFloor } from './PlazaFloor'
import { JamaahPelataran } from './JamaahPelataran'
import { GateNumbers } from './GateNumbers'
import { NabawiDalam } from './NabawiDalam'
import { LANTAI_NB } from './nabawiTangga'
import { Naik, TanggaNabawi } from './TanggaNabawi'
import { mukabbariyahPosts, namePlaques, sidePanels } from './nabawiDalamModules'
import * as N from './nabawiModules'
import { MIHRABS } from '../../data/nabawiOld'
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
  useNabawiLight(night); useNabawiLuarLight(night)
  // kubah geser terbuka saat halaman teduh (sore dan malam), kebalikan jadwal payung
  const geser = useSlidingDomes(!open)
  const quality = useGame((s) => s.quality)
  const red = useMemo(() => { const t = carpetTexture('#7a2630', 'rgba(255,220,150,.5)', MQ.x1 - MQ.x0, MQ.zWing - MQ.zNorth); return t }, [])
  const sisi = useMemo(sidePanels, [])
  const redOld = useMemo(() => { return raudhahCarpetTexture(MQ.oldX1 - MQ.oldX0, MQ.zQibla - MQ.zWing, '#363f3a', 512) }, [])
  const green = useMemo(() => { return raudhahCarpetTexture(RAWDAH.x1 - RAWDAH.x0, RAWDAH.z1 - RAWDAH.z0, '#5f6b58') }, [])
  const m = useMemo(() => ({
    walls: N.nabawiWalls(), gates: N.nabawiGates(), fences: N.nabawiFences(), fenceRuns: fenceRuns(), piers: N.fencePiers(), services: N.serviceMods(), labels: N.plazaLabels(), domes: N.slidingDomes(), green: N.greenDome(), silver: [...N.silverDomes().filter((d) => !N.tallDome(d)), ...N.smallDomes()], silverTall: N.silverDomes().filter((d) => N.tallDome(d)), leaves: N.fenceLeaves(), rails: N.roofRails(), waves: N.roofWaves(),
    oWalls: N.ottomanWalls(), low: N.lowWalls(), oGates: N.ottomanGates(), pairs: N.porchPairs(), minarets: (['menara_nb104', 'menara_nb70', 'menara_utama', 'menara_salam'] as const).map((k) => ({ k, items: N.minaretMods(k) })), g5: N.bigGateMods('utama'), g3: N.bigGateMods('tiga'), gFahd: N.bigGateMods('fahd'), esc: N.escalatorMods(), solids: N.wallSolids(), big: N.bigGateSolids(), outerU: N.plazaUmbrellas(), innerU: N.courtUmbrellas(), shelves: N.shelves(),
    saudi: N.saudiColumns(), kelompok: new Set(N.simpulKelompok().map(String)), ottoman: N.ottomanColumns(),
    zamzam: N.ZAMZAM.map(([x, z]) => ({ p: [x, 0, z] as [number, number, number] })),
  }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {m.solids.map((w, i) => <Run key={`w${i}`} a={w.a} b={w.b} h={MQ.wallH} />)}
        {m.big.runs.map((w, i) => <Run key={`g${i}`} a={w.a} b={w.b} h={GATE.top} />)}
        {m.pairs.map(([x, z], i) => <CuboidCollider key={`q${i}`} args={[N.PORCH_PAIR.half, 3, N.PORCH_PAIR.half]} position={[x, 3, z]} />)}
        {m.big.towers.map((r, i) => <CuboidCollider key={`t${i}`} args={[(r.x1 - r.x0) / 2, 6, (r.z1 - r.z0) / 2]} position={[(r.x0 + r.x1) / 2, 6, (r.z0 + r.z1) / 2]} />)}
        {ESCALATORS.map((e, i) => <CuboidCollider key={`e${i}`} args={[e.hx, 6, e.hz]} position={[e.c[0], 6, e.c[1]]} />)}
        {m.fenceRuns.map((w, i) => <Slant key={`f${i}`} a={w.a} b={w.b} h={3.2} />)}
        {m.leaves.map(({ p, ry = 0 }, i) => <CuboidCollider key={`l${i}`} args={[N.LEAF_W / 2, 1, 0.12]} position={[p[0] + (Math.cos(ry) * N.LEAF_W) / 2, 1, p[2] - (Math.sin(ry) * N.LEAF_W) / 2]} rotation={[0, ry, 0]} />)}
        {m.piers.map(({ p }, i) => <CuboidCollider key={`p${i}`} args={[0.75, 3, 0.75]} position={[p[0], 3, p[2]]} />)}
        {SERVICES.map((v) => <CuboidCollider key={`s${v.n}`} args={[v.w / 2, SERVICE_H / 2, v.d / 2]} position={[v.x, SERVICE_H / 2, v.z]} />)}
        <CuboidCollider args={[(N.LOW_WALL.x1 - N.LOW_WALL.x0) / 2, 1.5, (N.LOW_WALL.z1 - N.LOW_WALL.z0) / 2]} position={[(N.LOW_WALL.x0 + N.LOW_WALL.x1) / 2, 1.5, (N.LOW_WALL.z0 + N.LOW_WALL.z1) / 2]} />
        {MINARETS.map(([x, z], i) => <CuboidCollider key={`m${i}`} args={[i < 2 ? 2.35 : i < 4 ? 3.3 : 3.6, 6, i < 2 ? 2.35 : i < 4 ? 3.3 : 3.6]} position={[x, 6, z]} />)}
        <CuboidCollider args={[(CHAMBER.x1 - CHAMBER.x0) / 2, 3.5, (CHAMBER.z1 - CHAMBER.z0) / 2]} position={[(CHAMBER.x0 + CHAMBER.x1) / 2, 3.5, (CHAMBER.z0 + CHAMBER.z1) / 2]} />
        {[MIMBAR_BOX, DAKKA_BOX].map((b, i) => <CuboidCollider key={`b${i}`} args={[(b.x1 - b.x0) / 2, 1.5, (b.z1 - b.z0) / 2]} position={[(b.x0 + b.x1) / 2, 1.5, (b.z0 + b.z1) / 2]} />)}
        {mukabbariyahPosts().map(([x, z]) => <CylinderCollider key={`k${x},${z}`} args={[1.2, 0.3]} position={[x, 1.2, z]} />)}
        {[...m.outerU, ...m.innerU].map(({ p }, i) => <CylinderCollider key={`u${i}`} args={[3, 0.9]} position={[p[0], 3, p[2]]} />)}
        {m.saudi.map(([x, z], i) => <CylinderCollider key={`c${i}`} args={[3, m.kelompok.has(`${x},${z}`) ? N.KELOMPOK.r : 0.7]} position={[x, 3, z]} />)}
        {m.ottoman.map(([x, z], i) => <CylinderCollider key={`o${i}`} args={[3, 0.5]} position={[x, 3, z]} />)}
        <ScreenColliders list={NABAWI_SCREENS} />
        {MIHRABS.map((h) => <CuboidCollider key={h.id} args={[2, 2.5, 0.8]} position={[h.p[0], 2.5, h.p[1]]} />)}
        {[...sisi.barat, ...sisi.timur].map(({ p, s }) => <CuboidCollider key={`d${p[0]},${p[2]}`} args={[0.4, 3, (s![0] * 5.33) / 2]} position={[p[0], 3, p[2]]} />)}
        {[...RAUDHAH_SHELVES, ...RAUDHAH_WOOD_SHELVES, ...CHAMBER_SHELVES].map((r) => <CuboidCollider key={`${r.x0},${r.z0}`} args={[(r.x1 - r.x0) / 2, 0.85, (r.z1 - r.z0) / 2]} position={[(r.x0 + r.x1) / 2, 0.85, (r.z0 + r.z1) / 2]} />)}
      </RigidBody>
      <InstLod name="nb_dinding" items={m.walls} shadow />
      <InstLod name="nb_pagar" items={m.fences} />
      <InstLod name="nb_pilar" items={m.piers} />
      <InstLod name="nb_daun_pagar" items={m.leaves} />
      <InstLod name="nb_layanan" items={m.services} shadow />
      <NearPlaques list={m.labels} />
      <InstLod name="nb_dinding_lama" items={m.oWalls} shadow />
      <InstLod name="nb_tembok" items={m.low} />
      {m.minarets.map(({ k, items }) => <InstLod key={k} name={k} items={items} shadow />)}
      <TanggaNabawi night={night} />
      <Naik>
        <InstLod name="nb_gerbang" items={m.gates} shadow />
        <InstLod name="nb_gerbang_lama" items={m.oGates} shadow />
        <GateNumbers night={night} />
        <InstLod name="nb_gerbang5" items={m.g5} shadow />
        <InstLod name="nb_gerbang3" items={m.g3} shadow />
        <InstLod name="nb_gerbang_fahd" items={m.gFahd} shadow />
      </Naik>
      <Umbrellas list={m.outerU} open={open} />
      <group position={[0, LANTAI_NB, 0]}><Umbrellas list={m.innerU} open={open} name="payung_dalam" /></group>
      <NabawiGroup kind="roof">
        <NabawiRoof night={night} />
      </NabawiGroup>
      <NabawiGroup kind="rooftop">
        <InstLod name="kubah_geser" items={m.domes} geserZ={geser} />
        <InstLod name="kubah_bingkai" items={m.domes} />
        <InstLod name="nb_rel" items={m.domes} />
        <InstLod name="kubah_hijau" items={m.green} />
        <InstLod name="kubah_perak" items={m.silver} />
        <InstLod name="kubah_timbal_tinggi" items={m.silverTall} />
        <InstLod name="nb_langkan" items={m.rails} />
        <InstLod name="nb_ombak" items={m.waves} />
      </NabawiGroup>
      <NabawiGroup kind="room">
        <Naik>
          <NabawiDalam night={night} geser={geser} />
          <InstLod name="nb_eskalator" items={m.esc} />
          <InstLod name="nb_rak" items={m.shelves} />
          <InstLod name="nb_zamzam" items={m.zamzam} />
          <InstLod name="nb_sekat" items={NABAWI_SCREENS} />
          {NABAWI_DOORS_F.map((p) => <AreaSign key={p[0]} women at={p} />)}
          <AreaSign at={[3.2, -120]} />
        </Naik>
        <Sitters count={Math.round(QUALITY[quality].nabawi * Math.min(1, crowd / QUALITY[quality].crowd))} />
      </NabawiGroup>

      {/* lantai halaman, karpet ruang shalat, lantai marmer halaman dalam, karpet hijau Raudhah */}
      <PlazaFloor night={night} />
      <JamaahPelataran />
      <Naik>
      <mesh position={[(MQ.x0 + MQ.x1) / 2, CARPET_Y, (MQ.zNorth + MQ.zWing) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[MQ.x1 - MQ.x0, MQ.zWing - MQ.zNorth]} /><meshStandardMaterial map={red} roughness={0.9} emissiveMap={red} emissive="#ffe0ae" emissiveIntensity={night ? 0.35 : 0.08} />
      </mesh>
      {N.COURTS.map((c) => (
        <mesh key={c.z0} position={[(c.x0 + c.x1) / 2, 0.08, (c.z0 + c.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[c.x1 - c.x0, c.z1 - c.z0]} /><meshStandardMaterial color="#efe9db" roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[(MQ.oldX0 + MQ.oldX1) / 2, CARPET_Y, (MQ.zWing + MQ.zQibla) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[MQ.oldX1 - MQ.oldX0, MQ.zQibla - MQ.zWing]} /><meshStandardMaterial map={redOld} roughness={0.9} emissiveMap={redOld} emissive="#ffe0ae" emissiveIntensity={night ? 0.2 : 0.08} />
      </mesh>
      <mesh position={[(RAWDAH.x0 + RAWDAH.x1) / 2, 0.08, (RAWDAH.z0 + RAWDAH.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[RAWDAH.x1 - RAWDAH.x0, RAWDAH.z1 - RAWDAH.z0]} /><meshStandardMaterial map={green} roughness={0.9} />
      </mesh>

      </Naik>

      {/* perpustakaan di atap barat: papannya di dinding luar, di sebelah Gerbang 10–11, di antara dua jendela (data/infoTempat.ts) */}
      <Plaque lines={['Perpustakaan · Library', 'مكتبة المسجد النبوي']} position={[MQ.x0 - 1.1, 4.2, ESCALATORS[0].c[1] - 2.3]} ry={-Math.PI / 2} width={4.4} />
      {GATE_SIGNS.map((g) => <Sign key={g.text} lines={[g.text]} position={[g.x, BIG_GATES.some((b) => b.kind === 'fahd' && b.x === g.x && b.z === g.z) ? 22 : 17.4, g.z]} width={g.text.length > 14 ? 11 : 7} />)}
      <Naik>
      <Sign lines={['RAUDHAH', 'الروضة']} position={[(RAWDAH.x0 + RAWDAH.x1) / 2, 6.6, RAWDAH.z0]} width={5} />
      <Sign lines={['Zamzam']} position={[N.ZAMZAM[0][0] + 2.7, 3.2, N.ZAMZAM[0][1]]} width={3} />
      {ESCALATORS.map((e, i) => <Plaque key={`es${i}`} lines={['Eskalator · Escalators', 'سلالم كهربائية']} position={[e.c[0], 7.6, e.c[1] - e.hz - 0.25]} ry={Math.PI} width={5} />)}
      {/* nama mihrab dan tiang bernama: hanya nama tempat, Arab dan latin; papan menghadap utara, ke arah jamaah */}
      {namePlaques().map((h) => <Plaque key={h.id} lines={h.lines} position={h.p} ry={Math.PI} width={h.w} />)}
      </Naik>
    </>
  )
}
