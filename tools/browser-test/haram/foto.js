// node foto.js <awalan> <berkas json: [[nama, query, [kamera6]?], ...]>  [port] [w] [h]
const {chromium}=require('playwright');const fs=require('fs');
const [,,pre,f,port='4173',w='960',h='540']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
if(process.env.LAMA)console.log("lama");for(const [n,q,cam] of JSON.parse(fs.readFileSync(f))){const p=await b.newPage({viewport:{width:+w,height:+h}});if(process.env.KUNCI)await p.addInitScript(()=>Object.defineProperty(document,'hidden',{get:()=>true}));const er=[];p.on('pageerror',e=>er.push(e.message));p.on('requestfinished',r=>{if(/interior_haram/.test(r.url()))p.__ih=true});p.on('console',c=>{if(c.type()=='error')er.push(c.text().slice(0,160))});
await p.goto(`http://localhost:${port}/app?${q}`);if(cam)await p.evaluate(c=>{window.__kamera=c},cam);await p.waitForTimeout(+(process.env.WAIT||9000));if(process.env.TUNGGU){const t0=Date.now();while(!p.__ih&&Date.now()-t0<90000)await p.waitForTimeout(1000);await p.waitForTimeout(+(process.env.EXTRA||25000))}
await p.addStyleTag({content:'.hud,.controls,[class*=hud],[class*=joy],button{visibility:hidden!important}'}).catch(()=>{});await p.waitForTimeout(500);
await p.screenshot({path:`${pre}_${n}.png`});const st=await p.evaluate(()=>({calls:document.documentElement.dataset.calls,tris:document.documentElement.dataset.tris,box:(document.getElementById('stats')||{}).textContent||''}));console.log(n,er.slice(0,2),st||'');await p.close()}await b.close()})()
