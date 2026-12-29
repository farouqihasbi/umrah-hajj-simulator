// Merekam adegan dunia 3D untuk halaman pembuka: node rekam.js <adegan.json> <folder hasil>. Lihat README.md di folder ini.
const {chromium}=require('playwright');const fs=require('fs');
const [,,json,dir]=process.argv;const L=JSON.parse(fs.readFileSync(json));fs.mkdirSync(dir,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const Q=[...L];const kerja=async()=>{let g;while(g=Q.shift()){const t0=Date.now();try{const p=await b.newPage({viewport:{width:g.w||1200,height:g.h||750}});p.on('pageerror',e=>console.log('ERR',g.n,e.message.slice(0,200)));
await p.goto('http://localhost:4200/?kualitas=high&'+(/mode=/.test(g.q)?'':'mode=free&')+g.q);await p.evaluate(c=>{window.__kamera=c},g.cam);
await p.waitForFunction(()=>window.__adv,null,{timeout:40000});
let diam=0,last=0;p.on('requestfinished',()=>{last=Date.now()});last=Date.now();let t=0;
// muat: majukan sampai tidak ada unduhan baru
for(let i=0;i<60&&(i<(g.min||12)||Date.now()-last<2500);i++){t+=.05;await p.evaluate(t=>{__adv(t)},t);await p.waitForTimeout(150)}
const foto=async n=>{const u=await p.evaluate(t=>{__adv(t);return document.querySelector('.game canvas').toDataURL('image/jpeg',.97)},t);fs.writeFileSync(`${dir}/${n}.jpg`,Buffer.from(u.split(',')[1],'base64'))};
if(g.orbit){const o=g.orbit;for(let i=o.a??0;i<(o.b??o.n);i++){t+=.05;const f=i/(o.n-1),a=(o.from+f*360)*Math.PI/180,e=f*f*(3-2*f),r=o.r[0]+(o.r[1]-o.r[0])*e,y=o.y[0]+(o.y[1]-o.y[0])*e;
await p.evaluate(([c,j])=>{window.__kamera=c;if(j)__game.setState({jam:j,tod:__tod(j)})},[[Math.cos(a)*r,y,-Math.sin(a)*r,0,o.ly,0],o.j0?o.j0+f*(o.j1-o.j0):0]);await p.waitForTimeout(o.j0?250:0);if(o.j0)await p.evaluate(t=>{__adv(t)},t-.01);await foto(g.n+String(i).padStart(2,'0'))}}
else await foto(g.n);
console.log(g.n,Date.now()-t0);await p.close()}catch(e){console.log('GAGAL',g.n,e.message.slice(0,200))}}};
await Promise.all([kerja(),kerja(),kerja()]);await b.close()})()
