// Drives the Phaistos Disc room in WebKit. Usage: node tests/phaistos.cjs <folder>   (CS=dark for the dark theme)
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http'),assert=require('assert');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h,d] of [['mac',1440,900,1],['ipad',834,1210,1],['ipadL',1210,834,1],['pane',490,527,2],['phone',402,874,2]]){
 const p=await b.newPage({colorScheme:process.env.CS||'light',viewport:{width:w,height:h},deviceScaleFactor:d}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 const shot=async k=>p.screenshot({path:`${out}/p-${n}-${k}.png`}),wide=async k=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,k+' overflows');
 await p.goto(`http://localhost:${srv.address().port}/?debug`);await p.waitForTimeout(600);await p.click('#shelf a[href="#phaistos"]');await p.waitForFunction('window.__p',null,{timeout:20000});await p.waitForFunction('__p.font.ready');await p.waitForTimeout(500);await shot('fired');await wide('make');
 for(const e of [0,.45,1.6]){await p.evaluate(e=>__p.setEra(e),e);await p.waitForTimeout(150);await shot('era'+e)}
 await p.click('#stops [data-i="3"]');await p.waitForTimeout(6500);assert.equal(await p.inputValue('#era'),'3');await p.click('#flip');await p.waitForTimeout(1500);await shot('b');
 for(const t of ['signs','story','notes']){await p.click('#tab-'+t);await p.waitForTimeout(80);await shot('tab-'+t)}
 await p.click('[data-v=find]');await p.waitForTimeout(1200);await shot('find');assert.match(await p.textContent('#what'),/twice/);await wide('find');
 for(const k of ['head','arrow','cat']){await p.click(`#patterns [data-p=${k}]`);assert.match(await p.textContent('#what .note'),{head:/13 times/,arrow:/twice/,cat:/twice/}[k])}
 await p.waitForTimeout(1200);await shot('cat');await p.click('#signs [data-n="29"]');assert.match(await p.textContent('#what'),/Cat.*side A 3 times, on side B 8 times/s);
 await p.click('#text [data-i="0"]');assert.match(await p.textContent('#what'),/Plumed head.*14 times.*5 times/s);await p.waitForTimeout(300);await shot('text');
 await p.click('[data-v=read]');await p.waitForTimeout(300);await shot('read');await wide('read');await p.click('#compare .ref >> nth=0');await p.waitForTimeout(150);await p.click('[data-v=read]');await p.click('#compare [data-go=find]');await p.waitForTimeout(300);assert(await p.isVisible('#signs'));
 if(n==='mac'){const q=await p.evaluate(()=>{__p.turn(0);const k=__p.SIGNS.find(k=>k.side==='A'&&k.n===25),v=__p.cam.position.clone().set(k.x*82,-k.y*82,9.5).project(__p.cam),r=document.querySelector('#c').getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]});await p.mouse.click(...q);assert.match(await p.textContent('#what'),/Ship/)}
 console.log(n,'errors',errs);await p.close()}
{const p=await b.newPage({viewport:{width:900,height:800}});await p.route(/gstatic/,async r=>{await new Promise(x=>setTimeout(x,5000));r.continue().catch(()=>{})});await p.goto(`http://localhost:${srv.address().port}/?debug#phaistos`);await p.waitForFunction('window.__p',null,{timeout:20000});assert(await p.isVisible('#fontnote'));await p.screenshot({path:out+'/p-slow.png'});await p.waitForFunction('__p.font.ready',null,{timeout:30000});await p.waitForTimeout(500);assert(!await p.isVisible('#fontnote'));await p.screenshot({path:out+'/p-late.png'});console.log('slow font ok')}
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
