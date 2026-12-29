// Drives the Standard of Ur room in WebKit. Usage: node tests/ur.cjs <folder>   (CS=dark for the dark theme)
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http'),assert=require('assert');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h,d] of [['mac',1440,900,1],['ipad',834,1210,1],['ipadL',1210,834,1],['pane',490,527,2],['phone',402,874,2]]){
 const p=await b.newPage({colorScheme:process.env.CS||'light',viewport:{width:w,height:h},deviceScaleFactor:d}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 const shot=async k=>p.screenshot({path:`${out}/u-${n}-${k}.png`}),wide=async k=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,k+' overflows');
 await p.goto(`http://localhost:${srv.address().port}/?debug`);await p.waitForTimeout(600);await p.click('#shelf a[href="#ur"]');await p.waitForFunction('window.__u',null,{timeout:20000});await p.waitForTimeout(500);await shot('whole');await wide('whole');
 for(const e of [0,.5,1,1.5]){await p.evaluate(e=>__u.setEra(e),e);await p.waitForTimeout(150);await shot('era'+e)}
 await p.click('#stops [data-i="2"]');await p.waitForTimeout(3500);assert.equal(await p.inputValue('#era'),'2');for(const [k,re] of [['end1',/One end/],['peace',/four sides/],['end2',/other end/]]){await p.click('#flip');await p.waitForTimeout(2200);await shot(k);assert.match(await p.textContent('#say'),re)}await p.click('#flip');await p.waitForTimeout(2200);await shot('war');
 for(const t of ['scenes','story','notes']){await p.click('#tab-'+t);await p.waitForTimeout(80);await shot('tab-'+t)}
 await p.click('[data-v=tour]');await p.waitForTimeout(1500);await shot('s1');assert.match(await p.textContent('#count'),/1 of 16/);assert(await p.isDisabled('#prev'));await wide('tour');
 for(let i=2;i<=16;i++){await p.click('#next');if([2,8,10,13,16].includes(i)){await p.waitForTimeout(2200);await shot('s'+i)}}
 assert.match(await p.textContent('#what'),/Music/);assert(await p.isDisabled('#next'));
 await p.click('[data-v=sides]');await p.waitForTimeout(500);await shot('sides');await wide('sides');assert.equal(await p.locator('.crop').count(),16);await p.$eval('#sides',e=>e.scrollTop=e.scrollHeight);await p.waitForTimeout(100);await shot('sides-end');await p.click('#sides [data-s="7"]');await p.waitForTimeout(2200);assert.match(await p.textContent('#what'),/The king/);
 {const r=await p.$eval('#c',e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height]});await p.mouse.click(r[0]+r[2]/2,r[1]+r[3]*.38);assert.match(await p.textContent('#what h3'),/The king$/)}
 await p.click('[data-v=use]');await p.waitForTimeout(200);await shot('use');await wide('use');await p.click('#compare .ref >> nth=0');await p.waitForTimeout(150);
 console.log(n,'errors',errs);await p.close()}
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
