// From every room and the timeline, the way back to the gallery is on screen and works, at each size. Usage: node tests/back.cjs <folder>
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http'),assert=require('assert');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};if(!out)throw Error('give a folder');
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h] of [['mac',1440,900],['ipad',834,1210],['ipadL',1210,834],['phone',402,874],['small',320,568],['phoneL',874,402]]){
 const p=await b.newPage({viewport:{width:w,height:h}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(`http://localhost:${srv.address().port}/`);const home=p.locator('#museum a').first();
 for(const k of ['then','rosetta','phaistos','ur','lewis','timeline']){
  if(k!=='timeline')await p.locator(`#shelf a[href="#${k}"]`).scrollIntoViewIfNeeded();const y=await p.$eval('#hall',e=>e.scrollTop);
  await p.evaluate(k=>{location.hash=k},k);await p.waitForTimeout(900);
  const box=()=>p.evaluate(()=>{const f=q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left,r.right]};return {home:f('#museum a'),cur:f('#museum a[aria-current]')}});
  const {home:H,cur:C}=await box();assert.equal(await home.textContent(),'‹ All artefacts');assert(H[0]>=0&&H[1]<=w,n+k+' home off screen '+H);assert(C[0]>=H[1]-1&&C[1]<=w+1,`${n} ${k} current page hidden ${H} ${C}`);
  await p.screenshot({path:`${out}/b-${n}-${k}.png`});
  await p.$eval('#museum',e=>e.scrollLeft=1e4);assert((await box()).home[0]>=0);
  await home.click();await p.waitForTimeout(150);assert(await p.isVisible('#hall'));assert.equal(await home.textContent(),'Ancient artefacts');assert.equal(await p.$eval('#museum',e=>e.scrollLeft),0);assert(Math.abs(await p.$eval('#hall',e=>e.scrollTop)-y)<2,n+k+' lost its place');
 }
 await p.screenshot({path:`${out}/b-${n}-hall.png`});
 // elements that browser extensions add must not move the bar or the page
 const rows=()=>p.evaluate(()=>[...document.querySelectorAll('#museum,#hall,#time,#room')].map(e=>{const r=e.getBoundingClientRect();return [r.top,r.height].map(Math.round).join('+')}).join(' '));
 for(const k of ['gallery','lewis-sides','ur','timeline']){await p.evaluate(k=>{location.hash=k},k);await p.waitForTimeout(700);const was=await rows();
  await p.evaluate(()=>{for(const m of ['prepend','append'])for(const t of ['div','x-ext']){const d=document.createElement(t);d.className='ext';document.body[m](d)}});await p.waitForTimeout(100);assert.equal(await rows(),was,n+k+' moved by an added element');
  if(k==='lewis-sides')await p.screenshot({path:`${out}/x-${n}.png`});await p.evaluate(()=>document.querySelectorAll('.ext').forEach(e=>e.remove()))}
 // leaving before a room has loaded must not break it: go in and straight out, then come back
 for(const [k,v] of [['then','__m'],['rosetta','__r'],['phaistos','__p'],['ur','__u'],['lewis','__l']]){
  await p.goto('about:blank');await p.goto(`http://localhost:${srv.address().port}/?debug`);await p.evaluate(k=>{location.hash=k;setTimeout(()=>location.hash='gallery',30)},k);
  await p.waitForTimeout(2500);assert(await p.isVisible('#hall'),n+k+' pulled back into the room');await p.evaluate(k=>{location.hash=k},k);await p.waitForTimeout(1500);
  assert.equal(await p.locator('.fail').count(),0,n+k+' failed');assert(await p.locator('#views button').count()>2,n+k+' has no views');await p.screenshot({path:`${out}/q-${n}-${k}.png`})}
console.log(n,'errors',errs);await p.close()}
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
