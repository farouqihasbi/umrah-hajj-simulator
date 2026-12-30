// node layar.js <folder keluar> [laptop|hp] [query]: memotret layar permainan yang sebenarnya untuk halaman pembuka
const {chromium}=require('playwright');const D=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [n,w,h,sc,q] of [['laptop',1440,900,1,'mode=umrah&spawn=27,-2&tod=pagi&kualitas=high&yaw=82&pitch=0.12'],['hp',412,870,2,'mode=umrah&spawn=30,-1&tod=pagi&kualitas=high&yaw=88&pitch=0.12']]){if(process.argv[3]&&process.argv[3]!=n)continue;
const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:sc,hasTouch:n=='hp',isMobile:n=='hp'});const p=await c.newPage();p.setDefaultTimeout(200000);p.on('pageerror',e=>console.log(e.message));
await p.goto('http://localhost:4173/?'+(process.argv[4]||q));await p.waitForTimeout(60000);await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>/^[×✕✖]$/.test(b.textContent.trim())).forEach(b=>b.click()));await p.waitForTimeout(3000);await p.screenshot({path:`${D}/layar-${n}.png`,timeout:200000});await c.close()}await b.close()})()
