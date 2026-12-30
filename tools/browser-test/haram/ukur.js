// node ukur.js <kualitas> [port]: ukur beban tiap tempat seperti di HP: unduhan (gzip untuk glb, js, wasm), panggilan gambar, segitiga, memori gambar dan titik di kartu grafis, dan waktu skrip tiap gambar
const { chromium } = require('playwright'), { gzipSync } = require('zlib'), [, , K = 'low', port = '4173'] = process.argv
const TEMPAT = [['mataf', 'mode=free&spawn=20,40'], ['masaa', 'mode=free&spawn=122,20'], ['pelataran-haram', 'mode=free&spawn=-40,215'], ['nabawi-pelataran', 'zone=city&mode=madinahFree&spawn=-6,110'], ['raudhah', 'zone=city&mode=madinahFree&spawn=14,-44'], ['quba', 'zone=city&mode=madinahFree&spawn=640,3110'], ['makkah-hotel', 'zone=makkah&mode=makkahFree&spawn=-60,240'], ['bandara', 'zone=med&mode=tibaMed&spawn=0,10']].filter((t) => !process.env.HANYA || process.env.HANYA.split(',').includes(t[0]))
;(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  console.log('tempat | unduhan MB | panggilan | segitiga | gambar MB | titik MB | skrip ms/gambar | siap dtk')
  for (const [n, q] of TEMPAT) {
    const c = await b.newContext({ viewport: { width: 412, height: 870 }, serviceWorkers: 'block' }), p = await c.newPage(); let bita = 0, last = Date.now(); const t0 = Date.now(), besar = []
    p.on('response', async (r) => { try { const u = r.url(); if (!u.includes(port)) return; const d = await r.body(); const s = /\.(webp|jpg|png|mp3|mp4|woff2)/.test(u) ? d.length : gzipSync(d).length; bita += s; besar.push([s, u.split('/').pop().split('?')[0]]); last = Date.now() } catch {} })
    // hitung memori lewat WebGL: tekstur (dengan mipmap) dan buffer yang masih hidup
    await p.addInitScript(() => {
      const G = WebGL2RenderingContext.prototype, M = (window.__mem = { tex: new Map(), buf: new Map() }), cur = {}, kini = {}
      const bpp = (f) => ({ 0x8229: 1, 0x822b: 2, 0x8058: 4, 0x8c43: 4, 0x8051: 3, 0x881a: 8, 0x8814: 16, 0x8c3a: 4, 0x81a6: 4, 0x88f0: 4, 0x8cac: 4 }[f] ?? 4)
      const bw = G.bindTexture; G.bindTexture = function (t, x) { kini[t] = x; return bw.call(this, t, x) }
      const ts = G.texStorage2D; G.texStorage2D = function (t, l, f, w, h) { M.tex.set(kini[t], w * h * bpp(f) * (l > 1 ? 1.33 : 1) * (t === 0x8513 ? 6 : 1)); return ts.call(this, t, l, f, w, h) }
      const ti = G.texImage2D; G.texImage2D = function (...a) { const im = a.length < 8 ? a[5] : null, w = im ? im.width : a[3], h = im ? im.height : a[4]; if (a[1] === 0 && w) M.tex.set(kini[a[0]] ?? kini[0x8513], w * h * bpp(a[2])); return ti.apply(this, a) }
      const dt = G.deleteTexture; G.deleteTexture = function (x) { M.tex.delete(x); return dt.call(this, x) }
      const bb = G.bindBuffer; G.bindBuffer = function (t, x) { cur[t] = x; return bb.call(this, t, x) }
      const bd = G.bufferData; G.bufferData = function (...a) { M.buf.set(cur[a[0]], typeof a[1] === 'number' ? a[1] : a[1]?.byteLength ?? 0); return bd.apply(this, a) }
      const db = G.deleteBuffer; G.deleteBuffer = function (x) { M.buf.delete(x); return db.call(this, x) }
    })
    await p.goto(`http://localhost:${port}/app?${q}&stats=1&tod=siang&kualitas=${K}`); await p.waitForFunction(() => +document.documentElement.dataset.tris > 2000, null, { timeout: 90000 }).catch(() => {})
    const siap = (Date.now() - t0) / 1000; while (Date.now() - last < 6000 && Date.now() - t0 < 90000) await p.waitForTimeout(500); await p.waitForTimeout(8000)
    const cdp = await c.newCDPSession(p); await cdp.send('Performance.enable'); const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]))
    await p.evaluate(() => { window.__n = 0; const f = () => { window.__n++; requestAnimationFrame(f) }; requestAnimationFrame(f) }); const a = await m(), n0 = await p.evaluate(() => window.__n); await p.waitForTimeout(12000); const z = await m(), n1 = await p.evaluate(() => window.__n)
    const d = await p.evaluate(() => { const s = (x) => [...x.values()].reduce((a, b) => a + b, 0) / 1e6; return [+document.documentElement.dataset.calls, +document.documentElement.dataset.tris, s(window.__mem.tex), s(window.__mem.buf)] })
    console.log(`${n} | ${(bita / 1e6).toFixed(1)} | ${d[0]} | ${d[1]} | ${d[2].toFixed(0)} | ${d[3].toFixed(0)} | ${(((z.ScriptDuration - a.ScriptDuration) * 1000) / Math.max(1, n1 - n0)).toFixed(1)} (${n1 - n0}) | ${siap.toFixed(1)}`)
    if (process.env.RINCI) console.log('   ' + besar.sort((x, y) => y[0] - x[0]).slice(0, 14).map(([s, u]) => `${u} ${(s / 1e3).toFixed(0)}k`).join(', '))
    await c.close()
  }
  await b.close()
})()
