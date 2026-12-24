'use client'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { FAHD, FAHD_ESC, fromFahd } from '../../config/haram'
import { INNER_ESC, INNER_FOOT, INNER_WELL, innerRails, type InnerEsc } from '../../config/haramEscalators'
import { UPPER_H } from '../../config/haramStairs'
import { playerPos } from '../../input/input'
import { ESC_STEPS, EscSign, stepTexture } from './EscalatorBlocks'
import { runBox } from './geo'

const WHITE = '#fbf9f3', DARK = '#3a3d44', GOLD = '#D4A646', STEEL = '#8d9299'
/** arah hadap kerangka lokal: +z lokal = arah `b` (naik ke puncak eskalator), +x lokal = arah `a` berkurang */
const YAW = Math.PI - FAHD.ang
const TH = Math.PI / 6, T = 0.4
/** jarak pemain (m) sampai eskalator masih digambar */
const FAR = 150
/** lajur naik selalu di a yang lebih besar, jadi di kerangka lokal lajur naik di x negatif */
const X_UP = -FAHD_ESC.half, X_DOWN = FAHD_ESC.half

function geo() {
  const len = Math.hypot(FAHD_ESC.run, UPPER_H), w = 2 * INNER_WELL.half - 0.2, edge = FAHD_ESC.lane / 2 + 0.04
  const noUv = (g: THREE.BufferGeometry) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g }
  const deck = new THREE.BoxGeometry(w, T, len).translate(0, -T / 2 - 0.02, len / 2)
  const sides = [X_UP, X_DOWN].flatMap((x) => [-1, 1].map((s) => x + s * edge))
  const glass = sides.map((x) => new THREE.BoxGeometry(0.08, 0.95, len).translate(x, 0.475, len / 2))
  const rails = sides.map((x) => new THREE.BoxGeometry(0.12, 0.08, len).translate(x, 0.99, len / 2))
  const steps = (x: number) => new THREE.PlaneGeometry(FAHD_ESC.lane - 0.3, len).rotateX(-Math.PI / 2).translate(x, 0.01, len / 2)
  return { len, w, deck: mergeGeometries([deck, ...rails].map(noUv))!, glass: mergeGeometries(glass.map(noUv))!, up: steps(X_UP), down: steps(X_DOWN) }
}

function Group({ g, up, down }: { g: InnerEsc; up: THREE.Texture; down: THREE.Texture }) {
  const origin = fromFahd(g.side * FAHD_ESC.a, INNER_FOOT), body = useRef<THREE.Group>(null)
  const m = useMemo(geo, [])
  const rails = useMemo(() => innerRails(g).map(runBox), [g])
  useFrame(() => { if (body.current) body.current.visible = Math.hypot(playerPos.x - origin[0], playerPos.z - origin[1]) < FAR })
  return (
    <>
      <group position={[origin[0], 0, origin[1]]} rotation={[0, YAW, 0]}>
        {/* bidang miring: permukaan atasnya tepat dari kaki (0) ke puncak (lantai atas), selebar bukaan supaya tidak ada celah untuk terperosok */}
        <CuboidCollider args={[m.w / 2, T / 2, m.len / 2]} position={[0, UPPER_H / 2 - (T / 2) * Math.cos(TH), FAHD_ESC.run / 2 + (T / 2) * Math.sin(TH)]} rotation={[-TH, 0, 0]} />
        <group ref={body}>
          <group rotation={[-TH, 0, 0]}>
            <mesh geometry={m.deck} castShadow><meshStandardMaterial color={DARK} roughness={0.6} /></mesh>
            <mesh geometry={m.glass}><meshStandardMaterial color="#9cc4e0" transparent opacity={0.4} depthWrite={false} /></mesh>
            <mesh geometry={m.up}><meshStandardMaterial map={up} roughness={0.5} /></mesh>
            <mesh geometry={m.down}><meshStandardMaterial map={down} roughness={0.5} /></mesh>
          </group>
          {/* pelat injak di kaki dan di puncak */}
          <mesh position={[0, 0.015, -0.7]}><boxGeometry args={[m.w, 0.03, 1.4]} /><meshStandardMaterial color={STEEL} roughness={0.4} metalness={0.5} /></mesh>
          <mesh position={[0, UPPER_H + 0.015, FAHD_ESC.run + 0.7]}><boxGeometry args={[m.w, 0.03, 1.4]} /><meshStandardMaterial color={STEEL} roughness={0.4} metalness={0.5} /></mesh>
          {/* penunjuk arah tiga bahasa: naik di lantai dasar, turun di lantai atas */}
          <EscSign t={{ ar: 'صعود', en: 'UP', id: 'NAIK', arrow: 'lurus' }} position={[X_UP, 4.4, 2.2]} ry={Math.PI} width={1.7} />
          <EscSign t={{ ar: 'نزول', en: 'DOWN', id: 'TURUN', arrow: 'lurus' }} position={[X_DOWN, UPPER_H + 3.4, FAHD_ESC.run - 1.2]} ry={0} width={1.7} />
        </group>
      </group>
      {/* pagar di sekeliling bukaan lantai atas (sisi puncak terbuka) */}
      {rails.map((b, k) => (
        <group key={k} position={[b.x, UPPER_H + 0.5, b.z]} rotation={[0, b.ry, 0]}>
          <CuboidCollider args={[b.half, 0.6, 0.12]} position={[0, 0.1, 0]} />
          <mesh><boxGeometry args={[b.half * 2, 1, 0.2]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>
          <mesh position={[0, 0.55, 0]}><boxGeometry args={[b.half * 2, 0.1, 0.24]} /><meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.4} /></mesh>
        </group>
      ))}
    </>
  )
}

/**
 * Dua kelompok eskalator dalam Perluasan Raja Fahd, di kedua sisi Gerbang Raja Fahd (config/haramEscalators.ts `INNER_ESC`): sepasang
 * lajur (naik dan turun) per kelompok, dari lantai dasar ke lantai atas lewat bukaan berpagar di pelat lantai 2.
 * Letaknya dari sumber tertulis; ukuran dan bentuknya perkiraan.
 */
export function HaramInnerEscalators() {
  const tex = useMemo(() => ({ up: stepTexture(), down: stepTexture() }), [])
  // anak tangga bergerak secepat pemain terbawa: seluruh panjang eskalator dalam FAHD_ESC.seconds
  useFrame((_, dt) => { const v = (dt * ESC_STEPS) / FAHD_ESC.seconds; tex.up.offset.y += v; tex.down.offset.y -= v })
  return (
    <RigidBody type="fixed" colliders={false}>
      {INNER_ESC.map((g) => <Group key={g.id} g={g} up={tex.up} down={tex.down} />)}
    </RigidBody>
  )
}
