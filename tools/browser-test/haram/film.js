// node film.js <folder keluar> [port]: uji layar film pembuka bab di Chrome: film berputar, tombol, ukuran layar, gerak dikurangi, dan film gagal dimuat
const { chromium } = require('playwright'); const [, , out, port = '4173'] = process.argv
;(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), hasil = []
  const cek = (n, ok, info = '') => { hasil.push(ok); console.log(ok ? 'LULUS' : 'GAGAL', n, info) }
  const lihat = (p) => p.evaluate(() => { const v = document.querySelector('.film-bab video'), k = document.querySelector('.film-bab'), t = [...document.querySelectorAll('.film-bab button')].map((x) => x.getBoundingClientRect()); return { ada: !!k, v: v && { t: v.currentTime, src: v.currentSrc.split('/').pop(), siap: v.className, jeda: v.paused }, geser: document.documentElement.scrollWidth > innerWidth, tombol: t.every((r) => r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth), hud: !!document.querySelector('.hud') } })
  for (const [n, w, h, bab] of [['hp', 360, 640, 2], ['hp-besar', 412, 870, 8], ['hp-rebah', 800, 360, 7], ['laptop', 1280, 720, 5]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }), er = []; p.on('pageerror', (e) => er.push(e.message))
    await p.goto(`http://localhost:${port}/app?kualitas=lite&film=${bab}`); await p.waitForSelector('.film-bab'); await p.waitForFunction(() => document.querySelector('.film-bab video.siap'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(3000)
    const s = await lihat(p); await p.screenshot({ path: `${out}/film-${n}.png` })
    cek(`${n}: film bab ${bab} berputar, tombol di dalam layar, HUD tersembunyi`, s.ada && s.v?.t > 0 && s.v.src.startsWith(`c${bab}-${w < h ? 'tegak' : 'lebar'}`) && !s.geser && s.tombol && !s.hud && !er.length, JSON.stringify(s) + er.slice(0, 1))
    if (n === 'hp') { await p.click('text=Hentikan film'); await p.waitForTimeout(300); cek('tombol hentikan film', (await lihat(p)).v.jeda) }
    await p.click('text=Mulai bab ini'); await p.waitForTimeout(1500); const t = await lihat(p); cek(`${n}: permainan berjalan sesudah tombol mulai`, !t.ada && t.hud); await p.close()
  }
  { const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 360, height: 640 } }), p = await c.newPage(), m = []; p.on('request', (r) => m.push(r.url())); await p.goto(`http://localhost:${port}/app?kualitas=lite&film=4`); await p.waitForSelector('.film-bab img'); await p.waitForTimeout(2500); cek('gerak dikurangi: film tidak diunduh', !m.some((u) => u.endsWith('.mp4'))); await c.close() }
  { const c = await b.newContext({ viewport: { width: 360, height: 640 } }), p = await c.newPage(); await c.route('**/assets/bab/**', (r) => r.abort()); await p.goto(`http://localhost:${port}/app?kualitas=lite&film=3`); await p.waitForSelector('.film-bab'); await p.waitForTimeout(2000); const s = await p.evaluate(() => [document.querySelectorAll('.film-bab :is(img,video)').length, document.querySelector('#film-bab-judul')?.textContent]); cek('film gagal dimuat: judul dan tombol tetap ada', s[0] === 0 && !!s[1], JSON.stringify(s)); await p.keyboard.press('Escape'); await p.waitForTimeout(800); cek('Escape memulai bab', !(await lihat(p)).ada); await c.close() }
  { const p = await b.newPage({ viewport: { width: 360, height: 640 } }); await p.goto(`http://localhost:${port}/app?kualitas=lite&perjalanan=2`); await p.click('.chapter[data-status=AVAILABLE]'); await p.waitForSelector('.film-bab'); cek('daftar bab membuka film', (await p.getAttribute('.film-bab', 'data-bab')) === 'c3'); await p.close() }
  console.log(hasil.every(Boolean) ? 'SEMUA LULUS' : 'ADA YANG GAGAL', hasil.length); await b.close()
})()
