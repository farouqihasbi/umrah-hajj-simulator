// Input disimpan sebagai objek biasa (bukan state React) dan dibaca tiap frame.
export const input = {
  /** -1..1, kanan positif */
  moveX: 0,
  /** -1..1, maju positif */
  moveY: 0,
  sprint: false,
  keys: { up: false, down: false, left: false, right: false },
}

/** posisi pemain terkini, dibaca komponen lain tiap frame (bukan state React) */
export const playerPos = { x: 0, z: 0, y: 0 }

/** kamera orbit orang ketiga */
/** `sens` = kepekaan putar kamera dari pengaturan pemain */
export const camRig = { yaw: -1.2, pitch: 0.42, dist: 11, sens: 1 }

export function rotateCam(dx: number, dy: number) {
  camRig.yaw -= dx * 0.0055 * camRig.sens
  camRig.pitch = Math.max(0.06, Math.min(1.35, camRig.pitch + dy * 0.004 * camRig.sens))
}
export function zoomCam(f: number) {
  camRig.dist = Math.max(3, Math.min(42, camRig.dist * f))
}

const KEYMAP: Record<string, keyof typeof input.keys> = {
  w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right',
}

export function bindKeyboard(on: { escape: () => void; cam: () => void; interact: () => void; book: () => void; map?: () => void; bag?: () => void; schedule?: () => void; ask?: () => void }): () => void {
  const down = (e: KeyboardEvent) => {
    // sedang mengetik di kolom isian (mis. nama di sertifikat): jangan jadikan perintah game
    const t = e.target as HTMLElement | null
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
    const k = e.key.toLowerCase()
    if (KEYMAP[k]) { input.keys[KEYMAP[k]] = true; if (k.startsWith('arrow')) e.preventDefault() }
    else if (k === 'shift') input.sprint = true
    else if (e.repeat) return
    else if (k === 'escape') on.escape()
    else if (k === 'c') on.cam()
    else if (k === 'e' || k === 'enter') on.interact()
    else if (k === 'b') on.book()
    else if (k === 'm') on.map?.()
    else if (k === 'i') on.bag?.()
    else if (k === 'j') on.schedule?.()
    else if (k === 't') on.ask?.()
  }
  const up = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase()
    if (KEYMAP[k]) input.keys[KEYMAP[k]] = false
    else if (k === 'shift') input.sprint = false
  }
  const blur = () => { input.keys = { up: false, down: false, left: false, right: false }; input.sprint = false; input.moveX = 0; input.moveY = 0 }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)
  return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
}

/** gabungkan keyboard + joystick menjadi vektor gerak (panjang maksimum 1) */
export function moveVector(): [number, number] {
  const k = input.keys
  let x = (k.right ? 1 : 0) - (k.left ? 1 : 0) + input.moveX
  let y = (k.up ? 1 : 0) - (k.down ? 1 : 0) + input.moveY
  const m = Math.hypot(x, y)
  if (m > 1) { x /= m; y /= m }
  return [x, y]
}
