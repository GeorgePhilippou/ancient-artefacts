// Drives the Lewis Chessmen room in WebKit. Usage: node tests/lewis.cjs <folder>   (CS=dark for the dark theme)
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http'),assert=require('assert');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};if(!out)throw Error('give a folder');
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h,d] of [['mac',1440,900,1],['ipad',834,1210,1],['ipadL',1210,834,1],['pane',646,544,2],['phone',402,874,2]]){
 const p=await b.newPage({colorScheme:process.env.CS||'light',viewport:{width:w,height:h},deviceScaleFactor:d}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 const shot=async k=>p.screenshot({path:`${out}/l-${n}-${k}.png`}),wide=async k=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,k+' overflows'),st=()=>p.evaluate(()=>__l.at());
 await p.goto(`http://localhost:${srv.address().port}/?debug`);await p.waitForTimeout(500);await p.click('#shelf a[href="#lewis"]');await p.waitForFunction('window.__l',null,{timeout:20000});await p.waitForTimeout(500);await shot('all');await wide('all');
 {const c=await p.evaluate(()=>{const v=__l.solo.king1.position.clone();v.y+=50;v.project(__l.cam);const b=document.querySelector('#c').getBoundingClientRect();return[b.x+(v.x+1)/2*b.width,b.y+(1-v.y)/2*b.height]});await p.mouse.click(...c);assert.equal((await st()).at,4,'tap a king')}
 await p.waitForTimeout(1700);await shot('king');assert.match(await p.textContent('#what'),/plaits/);await p.click('#flip');await p.waitForTimeout(1500);await shot('king-back');
 await p.click('#next');await p.click('#next');await p.click('#next');await p.waitForTimeout(1500);await shot('knight');await p.click('#all');await p.waitForTimeout(300);assert.equal((await st()).at,-1);
 for(const t of ['scenes','story','notes']){await p.click('#tab-'+t);await p.waitForTimeout(80);await shot('tab-'+t)}await p.click('#tab-scenes');await p.click('#list [data-i="1"]');await p.waitForTimeout(1500);await shot('berserker');await p.click('#what [data-play]');await p.waitForTimeout(1500);assert.equal((await st()).kind,'rook');
 await p.click('#kinds [data-k=set]');await p.waitForTimeout(1500);await shot('set');await wide('board');
 await p.click('#kinds [data-k=queen]');await p.waitForTimeout(1500);assert.match(await p.textContent('#rule'),/1200: 4 squares.*27/);await shot('queen');await p.mouse.click(...await p.evaluate(()=>__l.xy(4,4)));await p.waitForTimeout(700);assert.deepEqual((await st()).sq,[4,4]);await p.mouse.click(...await p.evaluate(()=>__l.xy(4,6)));assert.deepEqual((await st()).sq,[4,4],'not allowed');
 await p.click('#eras [data-e=now]');await p.waitForTimeout(100);assert.match(await p.textContent('#rule'),/Today: 27/);await shot('queen-now');await p.click('#kinds [data-k=pawn]');assert.match(await p.textContent('#rule'),/Today: 2 squares/);
 await p.click('[data-v=sides]');await p.waitForTimeout(600);await shot('sides');await wide('sides');assert.equal(await p.locator('#sides .pair').count(),6);for(const [i,f] of [[1,.35],[2,1]]){await p.$eval('#sides',(e,f)=>e.scrollTop=(e.scrollHeight-e.clientHeight)*f,f);await p.waitForTimeout(200);await shot('sides'+i)}
 await p.click('[data-v=where]');await p.waitForTimeout(200);await shot('where');await wide('where');await p.$eval('#compare',e=>e.scrollTop=e.scrollHeight*.35);await p.waitForTimeout(80);await shot('where1');await p.click('#compare .ref >> nth=0');await p.waitForTimeout(100);
 console.log(n,'errors',errs);await p.close()}
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
