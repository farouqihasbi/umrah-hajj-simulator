// node dump.js <nama> <query> <menit tunggu>: tulis geometri dunia ke <nama>/{adegan.json,data.bin,*.png}
const {chromium}=require('playwright');const fs=require('fs');const http=require('http');
const [,,nama,q]=process.argv;const D=(process.env.KERJA||'.')+'/dunia/'+nama;fs.mkdirSync(D,{recursive:true});
const srv=http.createServer((r,s)=>{s.setHeader('Access-Control-Allow-Origin','*');s.setHeader('Access-Control-Allow-Headers','*');if(r.method!=='POST'){s.end();return}
 const f=fs.createWriteStream(D+r.url);r.pipe(f);f.on('finish',()=>s.end('ok'))});
const port=4300+Math.floor(Math.random()*500);srv.listen(port);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--max-old-space-size=8000']});
const p=await b.newPage({viewport:{width:480,height:300}});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));p.on('console',m=>m.type()=='log'&&console.log(m.text()));
await p.goto('http://localhost:4200/app?kualitas=high&dump=1&'+(/mode=/.test(q)?'':'mode=free&')+q);
await p.waitForFunction(()=>window.__adv,null,{timeout:60000});
await p.evaluate(()=>{__gl.render=()=>{}});
let last=Date.now(),t=0;p.on('requestfinished',()=>{last=Date.now()});
for(let i=0;i<120&&(i<40||Date.now()-last<4000);i++){t+=.05;await p.evaluate(t=>{__adv(t)},t);await p.waitForTimeout(200)}
const n=await p.evaluate(async(port)=>{
 const T=window.__THREE,S=window.__scene;S.updateMatrixWorld(true);
 const kirim=(u,b)=>fetch(`http://localhost:${port}/${u}`,{method:'POST',body:b});
 const buf=[];let off=0;const put=a=>{const u=new Uint8Array(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength));const o=off;buf.push(u);off+=u.length;return [o,a.length]};
 const G=new Map(),M=new Map(),X=new Map(),geos=[],mats=[],texs=[],objs=[];
 const attr=(a,n)=>{const o=new Float32Array(a.count*n);for(let i=0;i<a.count;i++){o[i*n]=a.getX(i);if(n>1)o[i*n+1]=a.getY(i);if(n>2)o[i*n+2]=a.getZ(i)}return o};
 const geo=g=>{if(G.has(g))return G.get(g);const e={p:put(attr(g.attributes.position,3))};if(g.attributes.normal)e.n=put(attr(g.attributes.normal,3));if(g.attributes.uv)e.uv=put(attr(g.attributes.uv,2));if(g.attributes.uv1)e.uv1=put(attr(g.attributes.uv1,2));if(g.attributes.color)e.c=put(attr(g.attributes.color,3));
  const c=g.index?g.index.count:g.attributes.position.count,ix=new Uint32Array(c);for(let i=0;i<c;i++)ix[i]=g.index?g.index.getX(i):i;e.i=put(ix);e.groups=g.groups.map(x=>[x.start,Math.min(x.count,1e9),x.materialIndex]);e.range=[g.drawRange.start,g.drawRange.count===Infinity?-1:g.drawRange.count];
  G.set(g,geos.length);geos.push(e);return geos.length-1};
 const tex=async t=>{if(!t||!t.image||!(t.image.width||t.image.data))return null;const k=t.source;let id=X.get(k);
  if(id===undefined){id=texs.length;X.set(k,id);texs.push(null);try{const c=document.createElement('canvas');c.width=t.image.width;c.height=t.image.height;const x=c.getContext('2d');
    if(t.image.data){const d=x.createImageData(c.width,c.height),s=t.image.data,n=s.length/(c.width*c.height);for(let i=0;i<c.width*c.height;i++)for(let j=0;j<4;j++)d.data[i*4+j]=j<n?s[i*n+j]:(j==3?255:s[i*n]);x.putImageData(d,0,0)}else x.drawImage(t.image,0,0);
    const b=await new Promise(r=>c.toBlob(r,'image/png'));await kirim(`t${id}.png`,b);texs[id]={w:c.width,h:c.height}}catch(e){console.log('tex gagal',e.message)}}
  t.updateMatrix();return {id,flip:t.flipY,m:t.matrix.elements.slice(),wrap:[t.wrapS,t.wrapT],ch:t.channel,srgb:t.colorSpace==='srgb'}};
 const mat=async m=>{if(M.has(m))return M.get(m);const id=mats.length;M.set(m,id);mats.push(null);const e={type:m.type,name:m.name,color:m.color?[m.color.r,m.color.g,m.color.b]:null,rough:m.roughness,metal:m.metalness,op:m.opacity,tr:m.transparent,at:m.alphaTest,side:m.side,vc:m.vertexColors,em:m.emissive?[m.emissive.r,m.emissive.g,m.emissive.b]:null,ei:m.emissiveIntensity,lantai:m.userData.lantai,noBrick:m.userData.noBrick,brick:m.userData.brick,sorot:m.userData.sorot,ns:m.normalScale?m.normalScale.x:1,bs:m.bumpScale};
  for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','alphaMap','bumpMap'])if(m[k])e[k]=await tex(m[k]);mats[id]=e;return id};
 const daftar=[];const orang=[];const jalan=(o,v)=>{v=v&&o.visible;if(o.userData.orang){if(v){const d=o.userData.orang,A=o.matrixWorld;d.people.forEach((q,i)=>{const k=i*16;if(d.mats[k+13]<-30)return;const M=new T.Matrix4().fromArray(d.mats,k).premultiply(A),e=M.elements;orang.push({p:[e[12],e[13],e[14]],ry:Math.atan2(e[8],e[10]),sw:d.swing[i*4],pose:[...d.pose.slice(i*4,i*4+4)],f:q.l.female,o:q.l.outfit,c:q.l.cloth,s:q.l.skin,j:q.l.hijab,h:q.l.h})})}return}if(o.isLOD){const l=o.levels[0]&&o.levels[0].object;if(l){l.visible=true;jalan(l,v)}return}if(o.isMesh&&v)daftar.push(o);for(const c of o.children)jalan(c,v)};jalan(S,true);
 let lewat=0;
 for(const o of daftar){if(o.isSkinnedMesh||o.isSprite){lewat++;continue}const g=o.geometry;if(!g.attributes.position)continue;
  const ms=[];for(const m of (Array.isArray(o.material)?o.material:[o.material]))ms.push(await mat(m));
  const e={n:o.name||o.parent?.name||'',g:geo(g),m:ms,w:o.matrixWorld.elements.slice()};
  if(o.isInstancedMesh){if(!o.count)continue;e.im=put(o.instanceMatrix.array.slice(0,o.count*16));if(o.instanceColor)e.ic=put(new Float32Array(o.instanceColor.array.slice(0,o.count*3)))}
  if(g.isInstancedBufferGeometry)e.ib=1;objs.push(e)}
 const lampu=[];S.traverse(o=>{if(o.isLight&&o.visible){const w=o.matrixWorld.elements;lampu.push({t:o.type,p:[w[12],w[13],w[14]],c:[o.color.r,o.color.g,o.color.b],i:o.intensity,d:o.distance,tg:o.target?o.target.matrixWorld.elements.slice(12,15):null})}});
 await kirim('data.bin',new Blob(buf));await kirim('adegan.json',JSON.stringify({geos,mats,texs,objs,lampu,orang}));return [objs.length,geos.length,mats.length,texs.length,off,lewat,orang.length]},port);
console.log(nama,n);await b.close();srv.close();process.exit(0)})()
