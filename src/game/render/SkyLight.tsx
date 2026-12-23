'use client'
import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Peta lingkungan sederhana dari warna langit dan tanah: memberi pantulan pada lantai marmer yang dipoles, emas dan kaca.
 * Dibuat sekali di GPU setiap kali waktu berganti (tanpa berkas gambar). Tidak dipasang pada kualitas grafis Rendah.
 */
export function SkyLight({ sky, ground, sun, dir, power }: { sky: string; ground: string; sun: string; dir: [number, number, number]; power: number }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene)
  const [dx, dy, dz] = dir
  useEffect(() => {
    const src = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 32, 24)
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { a: { value: new THREE.Color(sky) }, g: { value: new THREE.Color(ground) }, s: { value: new THREE.Color(sun) }, d: { value: new THREE.Vector3(dx, dy, dz).normalize() } },
      vertexShader: 'varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 a, g, s, d; varying vec3 v;
        void main() { vec3 n = normalize(v); float h = n.y;
          vec3 c = mix(mix(a, vec3(dot(a, vec3(.33))), .35) * 1.15, a * .72, smoothstep(0., .8, h));
          c = mix(g * .55, c, smoothstep(-.06, .05, h));
          c += s * (pow(max(dot(n, d), 0.), 180.) * 9. + pow(max(dot(n, d), 0.), 8.) * .35);
          gl_FragColor = vec4(c, 1.); }`,
    })
    src.add(new THREE.Mesh(geo, mat))
    const pm = new THREE.PMREMGenerator(gl), rt = pm.fromScene(src, 0.02)
    scene.environment = rt.texture; scene.environmentIntensity = power
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); geo.dispose(); mat.dispose() }
  }, [gl, scene, sky, ground, sun, dx, dy, dz, power])
  return null
}
