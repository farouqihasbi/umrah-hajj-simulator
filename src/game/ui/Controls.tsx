'use client'
import { useEffect, useRef, useState } from 'react'
import { input, rotateCam, zoomCam } from '../input/input'
import { useGame } from '../state/store'

const R = 52 // jari-jari joystick (px)

/**
 * Lapisan kontrol layar penuh.
 * - Sentuh di sisi joystick (kiri, atau kanan bila dipilih di pengaturan): joystick gerak, muncul di titik sentuh.
 * - Sentuh/seret di sisi lainnya, atau seret dengan mouse: putar kamera.
 * - Roda mouse / cubit: zoom.
 */
export function Controls() {
  const stick = useRef<{ id: number; x: number; y: number } | null>(null)
  const looks = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef(0)
  const [joy, setJoy] = useState<{ x: number; y: number; kx: number; ky: number } | null>(null)

  const side = useGame((s) => s.joySide)
  // tombol lari pindah ke sisi seberang joystick (globals.css)
  useEffect(() => { document.documentElement.dataset.joy = side }, [side])

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    if (e.pointerType === 'touch' && (side === 'kiri' ? e.clientX : window.innerWidth - e.clientX) < window.innerWidth * 0.45 && !stick.current) {
      stick.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
      setJoy({ x: e.clientX, y: e.clientY, kx: 0, ky: 0 })
    } else {
      looks.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      pinch.current = 0
    }
  }
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stick.current
    if (s && s.id === e.pointerId) {
      let dx = e.clientX - s.x, dy = e.clientY - s.y
      const d = Math.hypot(dx, dy)
      if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R }
      input.moveX = dx / R
      input.moveY = -dy / R
      input.sprint = d > R * 1.7
      setJoy({ x: s.x, y: s.y, kx: dx, ky: dy })
      return
    }
    const l = looks.current.get(e.pointerId)
    if (!l) return
    if (looks.current.size === 2) {
      // cubit dua jari untuk zoom
      const prev = { ...l }
      l.x = e.clientX; l.y = e.clientY
      const pts = [...looks.current.values()]
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      if (pinch.current > 0 && dist > 0) zoomCam(pinch.current / dist)
      pinch.current = dist
      void prev
      return
    }
    rotateCam(e.clientX - l.x, e.clientY - l.y)
    l.x = e.clientX; l.y = e.clientY
  }
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stick.current?.id === e.pointerId) {
      stick.current = null
      input.moveX = 0; input.moveY = 0; input.sprint = false
      setJoy(null)
    }
    looks.current.delete(e.pointerId)
    pinch.current = 0
  }

  return (
    <div className="controls" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onWheel={(e) => zoomCam(e.deltaY > 0 ? 1.1 : 1 / 1.1)} onContextMenu={(e) => e.preventDefault()}>
      {joy && (
        <div className="joy" style={{ left: joy.x, top: joy.y }}>
          <div className="joy-knob" style={{ transform: `translate(${joy.kx}px, ${joy.ky}px)` }} />
        </div>
      )}
    </div>
  )
}
