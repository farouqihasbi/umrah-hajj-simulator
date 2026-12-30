// Uji main suara adzan: waktu masuk, lafaz, henti, jeda, tidak berulang, dan mode bercerita. Ujung rekaman ditiru dengan peristiwa `ended`, karena server uji tidak melayani lompatan waktu. Jalankan: node adzan.js [port] [folder gambar]
const { chromium, devices } = require('playwright')
const [, , port = 4173, dir] = process.argv
;(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
  let salah = 0; const cek = (n, ok, k = '') => { console.log(ok ? 'LULUS' : 'GAGAL', n, k); if (!ok) salah++ }
  const buka = async (q, opsi = {}) => {
    const c = await b.newContext({ viewport: { width: 1000, height: 600 }, ...opsi }); await c.addInitScript(() => { const A = window.Audio; window.__a = []; window.Audio = function (...x) { const e = new A(...x); window.__a.push(e); return e } })
    const p = await c.newPage(), minta = []; p.on('request', (r) => { if (r.url().includes('/audio/')) minta.push(r.url().split('/').pop()) }); await p.goto(`http://localhost:${port}/app?kualitas=lite&${q}`); return { c, p, minta }
  }
  const main = (p) => p.evaluate(() => (window.__a[0] ? { jalan: !window.__a[0].paused, t: window.__a[0].currentTime } : null))
  // waktu hari ini menurut logika permainan sendiri
  const W = JSON.parse(require('child_process').execFileSync('bun', ['-e', "import{waktuAdzan as w}from'./src/game/logic/adzan';const d=new Date();console.log(JSON.stringify({makkah:w(d,'makkah'),madinah:w(d,'madinah')}))"], { cwd: require('path').join(__dirname, '../../..') }))
  const jam = (menit, s, kota) => { const m = Math.round(W[kota][s] * 60) + menit; return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, '0')}` }
  for (const [n, q, s, kota] of [['Nabawi zuhur', 'spawn=62,-60&mode=madinahFree&zone=city', 'zuhur', 'madinah'], ['Haram magrib', 'spawn=0,40&mode=free', 'magrib', 'makkah'], ['Nabawi subuh, HP 360 px', 'spawn=62,-60&mode=madinahFree&zone=city', 'subuh', 'madinah']]) {
    const hp = n.includes('360'), { c, p, minta } = await buka(`${q}&jam=${jam(1, s, kota)}`, hp ? { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } : {})
    await p.waitForSelector('[data-azan]', { timeout: 90000 }).catch(() => {}); await p.waitForTimeout(4000)
    const a = await main(p); cek(n, a?.jalan && a.t > 0, JSON.stringify(a)); cek(`${n}: satu rekaman yang tepat`, new Set(minta).size === 1 && minta[0] === (s === 'subuh' ? 'adzan_subuh.mp3' : 'adzan.mp3'), minta.join())
    if (dir) await p.screenshot({ path: `${dir}/adzan_${s}.png` })
    await p.click('[data-azan] button:has-text("Lafaz")'); await p.waitForSelector('[aria-label="Lafaz adzan"]'); await p.waitForTimeout(800); cek(`${n}: layar lafaz, suara tetap jalan`, (await main(p)).jalan)
    if (dir) await p.screenshot({ path: `${dir}/adzan_${s}_lafaz.png` })
    await p.click('[aria-label="Lafaz adzan"] button:has-text("Tutup")')
    if (s === 'zuhur') {
      await p.keyboard.press('Escape'); await p.waitForTimeout(1500); cek('dijeda: suara berhenti sementara', !(await main(p)).jalan); if (dir) { await p.locator('text=Suara adzan').scrollIntoViewIfNeeded().catch(() => {}); await p.screenshot({ path: `${dir}/adzan_jeda.png` }) }
      await p.keyboard.press('Escape'); await p.waitForTimeout(2500); cek('dilanjutkan: suara jalan lagi', (await main(p)).jalan)
      await p.evaluate(() => { const e = window.__a[0]; e.pause(); e.dispatchEvent(new Event('ended')) }); await p.waitForSelector('[data-selesai="1"]', { timeout: 20000 }).then(() => cek('selesai: doa sesudah adzan ditawarkan', true), () => cek('selesai: doa sesudah adzan ditawarkan', false))
      await p.click('[data-azan] button:has-text("Tutup")')
    } else await p.click('[data-azan] button:has-text("Hentikan")')
    await p.waitForTimeout(7000); cek(`${n}: tidak berulang`, !(await p.$('[data-azan]')) && !(await main(p)).jalan); await c.close()
  }
  for (const [n, q] of [['bukan waktunya', `spawn=62,-60&mode=madinahFree&zone=city&jam=${jam(20, 'zuhur', 'madinah')}`], ['haji memakai waktu cerita', `spawn=0,0&mode=haji&jam=${jam(1, 'zuhur', 'makkah')}`], ['suasana dipilih sendiri', 'spawn=62,-60&mode=madinahFree&zone=city&tod=siang']]) {
    const { c, p, minta } = await buka(q); await p.waitForTimeout(20000); cek(`${n}: hening dan tidak mengunduh`, !(await p.$('[data-azan]')) && !minta.length, minta.join()); await c.close()
  }
  { // berkas suara gagal dimuat
    const { c, p } = await buka('kosong=1'); await c.route('**/audio/**', (r) => r.abort()); await p.goto(`http://localhost:${port}/app?kualitas=lite&spawn=62,-60&mode=madinahFree&zone=city&jam=${jam(1, 'asar', 'madinah')}`)
    await p.waitForSelector('[data-azan] button:has-text("tidak bisa dimuat")', { timeout: 60000 }).then(() => cek('suara gagal dimuat: lafaz tetap ditawarkan', true), () => cek('suara gagal dimuat: lafaz tetap ditawarkan', false)); await c.close()
  }
  await b.close(); console.log(salah ? `${salah} GAGAL` : 'SEMUA LULUS'); process.exit(salah ? 1 : 0)
})()
