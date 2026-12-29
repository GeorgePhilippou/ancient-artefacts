// Drives the gallery and the Rosetta room in WebKit. Usage: node tests/rosetta.cjs <folder>   (CS=dark for the dark theme)
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http'),assert=require('assert');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h,d] of [['mac',1440,900,1],['ipad',834,1210,1],['ipadL',1210,834,1],['phone',402,874,2]]){
 const p=await b.newPage({colorScheme:process.env.CS||'light',viewport:{width:w,height:h},deviceScaleFactor:d}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 const shot=async k=>p.screenshot({path:`${out}/r-${n}-${k}.png`}),wide=async k=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,k+' overflows');
 await p.goto(`http://localhost:${srv.address().port}/?debug`);await p.waitForTimeout(900);await shot('hall');await wide('hall');
 const sz=()=>p.$$eval('#shelf img',L=>L.map(i=>{const r=i.getBoundingClientRect(),c=i.parentNode.getBoundingClientRect();return{h:r.height,b:r.bottom,fits:r.width<=c.width+1}}));let z=await sz();assert(z.length===5&&z.every(x=>x.fits)&&Math.abs(z[0].h/z[1].h-1)<.05&&(w<=600||Math.abs(z[0].b-z[1].b)<2),JSON.stringify(z));
 await p.click('#true');await p.waitForTimeout(800);z=await sz();assert(Math.abs(z[0].h/z[1].h-328/1123)<.02&&Math.abs(z[2].h/z[1].h-160/1123)<.02&&(w<=600||Math.abs(z[0].b-z[1].b)<2),JSON.stringify(z));await shot('hall-true');await p.click('#true');
 await p.click('#shelf a[href="#rosetta"]');await p.waitForFunction('window.__r',null,{timeout:20000});await p.waitForTimeout(600);await shot('today');await wide('today');
 await p.click('#stops [data-i="1"]');await p.waitForTimeout(1700);await shot('corners');await p.click('#stops [data-i="2"]');await p.waitForTimeout(1800);assert.equal(await p.inputValue('#era'),'2');await shot('whole');
 for(const t of ['story','notes']){await p.click('#tab-'+t);await p.waitForTimeout(100);await shot('tab-'+t)}
 await p.evaluate(()=>{__r.cam.position.set(1500,900,-2600);__r.setEra(0)});await p.waitForTimeout(500);await shot('back');
 await p.click('[data-v=read]');await p.waitForTimeout(1600);await shot('read');
 const N=await p.$$eval('#decree [data-p]',L=>L.length);assert.equal(N,29);
 for(const i of n==='mac'?[...Array(N).keys()]:[2,20,28]){await p.click(`#decree [data-p="${i}"]`);assert.equal(await p.evaluate(()=>location.hash),'#rosetta-read');await p.waitForTimeout(n==='mac'?500:1200);if(n!=='mac'||[2,14,20,28].includes(i))await shot('part'+i)}
 await p.click('#decree [data-z=greek]');await p.waitForTimeout(1500);await shot('close');
 await p.click('[data-v=compare]');await p.waitForTimeout(400);await shot('cmp');await wide('compare');
 for(const w of await p.$$eval('#words button',L=>L.map(x=>x.dataset.w))){await p.click(`#words [data-w=${w}]`);await p.waitForTimeout(120);if(n==='mac'||n==='phone')await p.locator('.cols').screenshot({path:`${out}/r-${n}-cols-${w}.png`})}
 await p.evaluate(()=>document.querySelector('#compare').scrollTop=9999);await p.waitForTimeout(150);await shot('cmp2');
 await wide('read');
 await p.click('[data-v=code]');await p.waitForTimeout(500);await shot('code0');await p.click('[data-begin]');
 const K=async s=>{for(const x of s){await p.click(`.keys [data-l="${x}"]`)}};
 await p.click('.keys [data-l="S"]');assert.match(await p.textContent('.msg'),/Not S/);await K('PTOLMES');assert.match(await p.textContent('.msg'),/PTOLMES/);await shot('code1');
 await p.click('[data-next]');await p.click('[data-w=Berenice]');assert.match(await p.textContent('.msg'),/no L/);await p.click('[data-w=Cleopatra]');await shot('code2');await K('KATR');assert.match(await p.textContent('.msg'),/KLEOPATRA/);await shot('code3');
 await p.click('[data-next]');await p.click('[data-w=Alexander]');await K('KN');assert.match(await p.textContent('.msg'),/ALKSENTRS/);await shot('code4');
 await p.click('[data-next]');await p.click('[data-w=Ramesses]');await K(['RA','MES']);assert.match(await p.textContent('.msg'),/RA-MES-S-S/);await shot('code5');await wide('code');
 await p.click('#tab-mean');await p.click('#p-mean .ref >> nth=0');await p.waitForTimeout(200);assert(await p.isVisible('#r1')&&await p.isVisible('#crack'));
 // from room to room and back
 await p.click('#museum [data-k=mech]');await p.waitForFunction('window.__m',null,{timeout:20000});await p.waitForTimeout(700);assert(await p.isVisible('#wheel')===false);await p.click('#museum [data-k=rosetta]');await p.waitForTimeout(500);assert(await p.isVisible('#story'));await p.click('#museum a:first-child');await p.waitForTimeout(200);assert(await p.isVisible('#shelf'));await p.click('#museum [data-k=mech]');await p.waitForTimeout(800);await shot('mech-again');
 {const q=await p.evaluate(()=>{const a=o=>{let lo=1e9,hi=-1e9;o.updateMatrixWorld(true);o.traverse(m=>{if(!m.geometry)return;m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;lo=Math.min(lo,b.min.z+m.position.z);hi=Math.max(hi,b.max.z+m.position.z)});return[lo,hi]};return{stone:a(__r.stone),stele:a(__r.stele)}});const t=q.stone[1]-q.stone[0];assert(t>280&&t<=284.01&&q.stone[0]>=q.stele[0]-.01,'thickness '+JSON.stringify(q));if(n==='mac')console.log('stone is',t.toFixed(1),'mm thick')}
 console.log(n,'errors',errs);await p.close()}
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
