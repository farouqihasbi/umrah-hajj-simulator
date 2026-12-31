'use client'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { AP } from '../../config/airport'
import { acak, JALUR, jumlahDiam, jumlahJalan, pejalan, penumpangBus, penumpangDiam, type Jalur, type Koper, type Orang } from '../../data/bandaraJamaah'
import { BAG_COLORS } from '../../logic/arrival'
import { diJejak, jejak, putar, takTerlihat } from '../../logic/bandara'
import { DUDUK_KURSI, KAKI_DEPAN } from '../../logic/dudukKursi'
import { useGame } from '../../state/store'
import { LAYANAN_URL, partsOf } from '../haram/InstLod'
import { Figures, type FiguresHandle } from '../people/Figures'
import { makeLook, type Look } from '../people/look'

/** banyak koper tegak berwarna dalam satu panggilan gambar; `isi` dipanggil sekali per bingkai bila koper bergerak */
function useKoper(jumlah: number, bayang: boolean) {
  const { nodes } = useGLTF(LAYANAN_URL)
  const im = useMemo(() => {
    const m = partsOf(nodes, 'prb_koper')[0], o = new THREE.InstancedMesh(m.geometry, m.material, Math.max(1, jumlah)), c = new THREE.Color(), r = acak(17)
    for (let i = 0; i < jumlah; i++) o.setColorAt(i, c.set(BAG_COLORS[Math.floor(r() * BAG_COLORS.length)]))
    o.count = jumlah; o.frustumCulled = false; o.castShadow = bayang; o.receiveShadow = true; o.matrixAutoUpdate = false
    return o
  }, [nodes, jumlah, bayang])
  useEffect(() => () => { im.dispose() }, [im])
  const T = useMemo(() => ({ M: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ'), P: new THREE.Vector3(), S: new THREE.Vector3() }), [])
  const taruh = (i: number, k: Koper, miring = 0) => im.setMatrixAt(i, T.M.compose(T.P.set(k.x, 0, k.z), T.q.setFromEuler(T.e.set(miring, k.ry, 0)), T.S.setScalar(k.s)))
  return { im, taruh }
}

export interface Petugas { x: number; z: number; ry: number; look: Look }
const PETUGAS_LOKET = AP.counters.map((c, i): Petugas => ({ x: c, z: AP.zCounter, ry: Math.PI, look: makeLook(900 + i * 13, 'staff', { female: false }) }))

/** semua orang yang diam di satu tempat (antre, menunggu, duduk, rombongan) beserta petugasnya, sebagai satu kerumunan */
export function OrangDiam({ orang, petugas, ihram = false, bayangKoper = true }: { orang: Orang[]; petugas: Petugas[]; ihram?: boolean; bayangKoper?: boolean }) {
  const bayang = useGame((s) => s.quality === 'high')
  const looks = useMemo(() => [...orang.map((p, i): Look => makeLook(5000 + i * 13, ihram && p.kelompok === 'rombongan' ? 'haram' : 'city', p.wanita === undefined ? undefined : { female: p.wanita })), ...petugas.map((p) => p.look)], [orang, petugas, ihram])
  const koper = useMemo(() => orang.flatMap((p) => (p.koper ? [p.koper] : [])), [orang])
  const { im, taruh } = useKoper(koper.length, bayang && bayangKoper)
  useLayoutEffect(() => { koper.forEach((k, i) => taruh(i, k)); im.instanceMatrix.needsUpdate = true }, [im, koper]) // eslint-disable-line react-hooks/exhaustive-deps
  const fig = useRef<FiguresHandle>(null), last = useRef<FiguresHandle | null>(null)
  useFrame(() => {
    const f = fig.current
    if (!f || f === last.current) return
    orang.forEach((p, i) => { const k = p.duduk ? KAKI_DEPAN : 0; f.set(i, p.x + Math.sin(p.ry) * k, 0, p.z + Math.cos(p.ry) * k, p.ry, 0); if (p.duduk) f.pose(i, DUDUK_KURSI) })
    petugas.forEach((p, i) => f.set(orang.length + i, p.x, 0, p.z, p.ry, 0))
    f.commit(); last.current = f
  })
  return <><Figures ref={fig} count={looks.length} looks={looks} shadows={bayang} /><primitive object={im} /></>
}

/** orang yang berjalan menyusuri jalurnya sambil menyeret koper */
export function OrangBerjalan({ jumlah, daftar, berbayang = true }: { jumlah: number; daftar: Jalur[]; berbayang?: boolean }) {
  const bayang = useGame((s) => s.quality === 'high') && berbayang
  const jalur = useMemo(() => daftar.map((j) => jejak(j.titik)), [daftar])
  const orang = useMemo(() => pejalan(jumlah, daftar).map((p) => { const j = jalur[p.jalur], henti = j.panjang - p.sisa; return { ...p, j, henti, s: p.mulai * henti, ry: NaN, tunggu: 0 } }), [jumlah, jalur, daftar])
  const { im, taruh } = useKoper(jumlah, bayang)
  const fig = useRef<FiguresHandle>(null), arah = useMemo(() => new THREE.Vector3(), []), at = useMemo(() => ({ x: 0, z: 0, ry: 0 }), [])
  useFrame(({ camera, clock }, rawDt) => {
    const f = fig.current
    if (!f) return
    const dt = Math.min(rawDt, 0.1), t = clock.elapsedTime
    camera.getWorldDirection(arah)
    orang.forEach((p, i) => {
      const sampai = p.s >= p.henti
      if (sampai) {
        // berdiri dulu di ujung; pindah ke awal hanya bila kedua tempatnya sedang tidak terlihat
        p.tunggu += dt
        const [ax, az] = p.j.titik[0], [bx, bz] = p.j.titik[p.j.titik.length - 1]
        if (p.tunggu > 4 && takTerlihat(ax, az, camera.position.x, camera.position.z, arah.x, arah.z) && takTerlihat(bx, bz, camera.position.x, camera.position.z, arah.x, arah.z)) { p.s = 0; p.tunggu = 0; p.ry = NaN }
      } else p.s = Math.min(p.henti, p.s + p.laju * dt)
      diJejak(p.j, p.s, at)
      p.ry = Number.isNaN(p.ry) ? at.ry : putar(p.ry, at.ry, dt * 5)
      const ph = sampai ? 0 : t * 5 * p.laju + i * 1.7
      f.set(i, at.x, Math.abs(Math.sin(ph)) * (sampai ? 0 : 0.03), at.z, p.ry, ph)
      const s = daftar[p.jalur].koper, sin = Math.sin(p.ry), cos = Math.cos(p.ry)
      // koper diseret di belakang kanan dan miring selama berjalan; jalur tanpa koper disembunyikan
      taruh(i, { x: at.x - sin * 0.55 - cos * 0.3, z: at.z - cos * 0.55 + sin * 0.3, ry: p.ry + Math.PI, s: s || 0.0001 }, sampai ? 0 : -0.45)
    })
    im.instanceMatrix.needsUpdate = true; f.commit()
  })
  return <><Figures ref={fig} count={jumlah} ctx="city" seed={8} shadows={bayang} /><primitive object={im} /></>
}

/** isi aula kedatangan; `crowd` = jumlah kerumunan menurut kualitas gambar dan waktu */
export function PenumpangBandara({ crowd, ihram }: { crowd: number; ihram: boolean }) {
  const n = jumlahDiam(crowd), orang = useMemo(() => penumpangDiam(n), [n])
  return <><OrangDiam orang={orang} petugas={PETUGAS_LOKET} ihram={ihram} /><OrangBerjalan jumlah={jumlahJalan(crowd)} daftar={JALUR} /></>
}

/** penumpang tanpa nama yang memenuhi bangku kendaraan */
export function PenumpangDuduk({ orang, ihram = false }: { orang: { x: number; z: number; wanita: boolean }[]; ihram?: boolean }) {
  // badan sedikit dirampingkan supaya dua orang muat di satu bangku; tanpa tongkat dan tanpa membungkuk
  const looks = useMemo(() => orang.map((p, i): Look => ({ ...makeLook(7100 + i * 13, ihram ? 'haram' : 'city', { female: p.wanita, elder: false, cane: false }), w: 0.8 })), [orang, ihram])
  const fig = useRef<FiguresHandle>(null), last = useRef<FiguresHandle | null>(null)
  useFrame(() => {
    const f = fig.current
    if (!f || f === last.current) return
    orang.forEach((p, i) => { f.set(i, p.x, 0, p.z + KAKI_DEPAN, 0, 0); f.pose(i, DUDUK_KURSI) })
    f.commit(); last.current = f
  })
  return <Figures ref={fig} count={orang.length} looks={looks} />
}
const DI_BUS = penumpangBus()
export const PenumpangBus = ({ ihram }: { ihram: boolean }) => <PenumpangDuduk orang={DI_BUS} ihram={ihram} />
