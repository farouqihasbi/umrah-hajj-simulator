'use client'
import { Suspense, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import type * as THREE from 'three'
import { FAHD_ESC } from '../../config/haram'
import { ESC_LIFT, VT, escLanes, flightSteps, flights, laneMods, liftMods, postMods, railMods, rails } from '../../data/haramVertikal'
import { useGame } from '../../state/store'
import { InstLod, VERTIKAL_URL } from './InstLod'

/** fase gerak anak tangga (0..1 = satu anak tangga), dipakai bersama semua eskalator */
const phase = { up: { value: 0 }, down: { value: 0 } }
/** anak tangga per detik: pemain terbawa sepanjang eskalator dalam FAHD_ESC.seconds */
const SPEED = Math.round((FAHD_ESC.run * Math.tan(Math.PI / 6)) / VT.rise) / FAHD_ESC.seconds

/** anak tangga bergeser sepanjang garis miring; yang masih di bawah lantai ditahan rata lantai, jadi keluar mendatar dari pelat sisir */
function moving(m: THREE.Material, u: { value: number }) {
  if (m.userData.step) return
  m.userData.step = true; m.userData.noBrick = true
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uStep = u
    sh.vertexShader = 'uniform float uStep;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed.y += uStep * ${VT.rise.toFixed(5)}; transformed.z += uStep * ${VT.tread.toFixed(5)};
  #ifdef USE_INSTANCING
  transformed.y = max(transformed.y, ${ESC_LIFT.toFixed(5)} - instanceMatrix[3].y);
  #endif`)
  }
  m.customProgramCacheKey = () => 'eskalator'
  m.needsUpdate = true
}

function Loaded() {
  const { materials } = useGLTF(VERTIKAL_URL)
  useMemo(() => { moving(materials.langkah_naik, phase.up); moving(materials.langkah_turun, phase.down) }, [materials])
  // malam: badan tangga, eskalator dan pagarnya ikut terang seperti dinding di sekitarnya, supaya sisi bawahnya tidak hitam
  useMemo(() => { for (const [n, m] of Object.entries(materials)) if (!n.startsWith('langkah') && !m.userData.sorot) { m.userData.sorot = 0.35; m.needsUpdate = true } }, [materials])
  const g = useMemo(() => {
    const lanes = escLanes().map((l) => ({ up: l.up, ...laneMods(l) })), list = rails()
    return {
      up: lanes.filter((l) => l.up).flatMap((l) => l.steps), down: lanes.filter((l) => !l.up).flatMap((l) => l.steps), body: lanes.flatMap((l) => l.body), foot: lanes.map((l) => l.foot), top: lanes.map((l) => l.top),
      steps: flights().filter((f) => f.steps).flatMap(flightSteps), rail: list.flatMap(railMods), post: postMods(list), ...liftMods(),
    }
  }, [])
  useFrame((_, dt) => {
    // Sangat ringan: anak tangga diam
    if (useGame.getState().quality === 'lite') return
    phase.up.value = (phase.up.value + Math.min(dt, 0.1) * SPEED) % 1; phase.down.value = 1 - phase.up.value
  })
  return (
    <>
      <InstLod name="vt_naik" items={g.up} /><InstLod name="vt_turun" items={g.down} /><InstLod name="vt_badan" items={g.body} /><InstLod name="vt_kaki" items={g.foot} /><InstLod name="vt_puncak" items={g.top} />
      <InstLod name="vt_anak" items={g.steps} /><InstLod name="vt_pagar" items={g.rail} /><InstLod name="vt_tiang" items={g.post} />
      <InstLod name="vt_portal" items={g.portal} /><InstLod name="vt_dinding" items={g.wall} /><InstLod name="vt_mahkota" items={g.crown} />
    </>
  )
}

/**
 * Semua lift, tangga dan eskalator Masjidil Haram dari modul NURBS (penataan: data/haramVertikal.ts). Hanya gambar: bidang tabrakan, papan petunjuk
 * dan pintu lift yang bergerak ada di Inclines, InnerEscalators, EscalatorBlocks, MasaaUpper dan Lift.
 */
export function HaramVertikal() {
  return <Suspense fallback={null}><Loaded /></Suspense>
}
