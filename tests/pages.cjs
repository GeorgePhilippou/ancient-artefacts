// The timeline and the three "Side by side" pages, at each size. Usage: node tests/pages.cjs <folder>   (CS=dark for the dark theme)
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http'),assert=require('assert');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};if(!out)throw Error('give a folder');
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h,d] of [['mac',1440,900,1],['ipad',834,1210,1],['ipadL',1210,834,1],['phone',402,874,2]]){
 const p=await b.newPage({colorScheme:process.env.CS||'light',viewport:{width:w,height:h},deviceScaleFactor:d}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 const shot=k=>p.screenshot({path:`${out}/g-${n}-${k}.png`}),wide=async k=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,k+' overflows'),url=h=>`http://localhost:${srv.address().port}/?debug${h}`;
 await p.goto(url(''));await p.waitForTimeout(500);await shot('hall');await p.click('.acts a');await p.waitForTimeout(500);await shot('time');await wide('time');
 const text=()=>p.$$eval('.track p',L=>L.map(x=>x.textContent.trim()));
 const to=y=>p.evaluate(y=>{const e=document.querySelector('#year');e.value=y;e.dispatchEvent(new Event('input'))},y);
 let t=await text();assert.match(t[0],/^Today: In the British Museum, London\. About 4,4\d0 to 4,\d\d0 years old/);
 await to(-195);t=await text();assert.match(t[0],/^In 196 BC: Buried in a royal tomb at Ur.*About 2,200 to 2,350 years old/);assert.match(t[2],/Carved this year in Egypt/);assert.match(t[3],/Perhaps not made yet.*between 205 and 60 BC/);assert.match(t[4],/Not made yet/);await shot('time-196');
 await p.click('#jump button:last-child');t=await text();assert.match(t[2],/London.*2,2\d\d years old/);assert.match(t[3],/Athens/);await to(-2700);t=await text();assert(t.every(x=>/Not made yet/.test(x)));
 assert.equal(await p.$eval('#time',e=>e.scrollTop),0);await to(1220);await shot('time-1220');await p.evaluate(()=>{document.querySelector('#time').scrollTop=1e5});await p.waitForTimeout(100);await shot('time-end');
 for(const [k,room,sel] of [['words','__m','#compare'],['rosetta-sides','__r','#sides'],['phaistos-sides','__p','#sides']]){await p.goto('about:blank');await p.goto(url('#'+k));await p.waitForFunction('window.'+room,null,{timeout:30000});await p.waitForTimeout(700);assert(await p.isVisible(sel+' h2'));await shot(k);await wide(k);
  const H=await p.$eval(sel,e=>e.scrollHeight);for(const [i,f] of [[1,.12],[2,.4],[3,1]]){await p.$eval(sel,(e,y)=>e.scrollTop=y,Math.min(H,H*f));await p.waitForTimeout(80);await shot(k+i)}
  if(k==='rosetta-sides')assert.equal(await p.locator('.pair').count(),29);if(k==='phaistos-sides'){assert.equal(await p.locator('.signlist li').count(),45);await p.click('.two [data-s=B]');assert.equal(await p.locator('.groups tbody tr').count(),30)}
  await p.click('#views button >> nth=0');await p.waitForTimeout(500);for(const x of ['mean','story']){await p.click('#tab-'+x);await p.waitForTimeout(80);await shot(k+'-'+x)}}
 console.log(n,'errors',errs);await p.close()}
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
