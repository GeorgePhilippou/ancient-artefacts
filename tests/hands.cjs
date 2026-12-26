const os=require('os'),path=require('path'),fs=require('fs'),http=require('http'),assert=require('assert');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h] of [['mac',1440,900],['phone',402,874]]){const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(`http://localhost:${srv.address().port}/?debug#then`);await p.waitForFunction('window.__m',null,{timeout:20000});await p.waitForTimeout(600);
const at=(expr)=>p.evaluate(e=>{const o=eval(e),v=o.position.clone();o.getWorldPosition(v);v.project(__m.cam);const r=document.querySelector('#c').getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},expr);
await p.click('#stops [data-i="1"]');await p.waitForTimeout(2600);assert.equal(await p.inputValue('#era'),'1');await p.click('#stops [data-i="4"]');await p.waitForTimeout(5200);assert.equal(await p.inputValue('#era'),'4');assert(await p.isVisible('#wheel'));await p.click('[data-v=front]');await p.waitForTimeout(1800);
let t0=await p.evaluate('__m.t'),[x,y]=await at('__m.mc.grab');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+65);await p.mouse.up();
const dt=await p.evaluate('__m.t')-t0;assert(Math.abs(dt-19.65)<1,'handle '+dt);
await p.click('[data-v=gears]');await p.waitForTimeout(1800);[x,y]=await at('__m.mc.gears.m1');await p.mouse.click(x+14,y+8);await p.waitForTimeout(200);
const h3=await p.textContent('#info h3');await p.screenshot({path:`${out}/${n}-pick.png`});
await p.click('[data-v=real]');await p.waitForTimeout(2600);await p.evaluate(()=>{const m=__m.mc.real.b3;window.__b3=()=>{const v=m.userData.c.clone().add(m.position).project(__m.cam),r=document.querySelector('#c').getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]}});{const [a,c]=await p.evaluate('__b3()');await p.mouse.click(a,c);await p.waitForTimeout(200);assert.match(await p.textContent('#info'),/Gear b3.*22 of them clear/s);await p.screenshot({path:`${out}/${n}-realpick.png`});}
await p.click('[data-v=covers]');await p.waitForTimeout(2200);assert(await p.isVisible('#t-back'));await p.screenshot({path:`${out}/${n}-cov-open.png`});
{const [a,c]=await p.evaluate(()=>{const g=document.querySelector('#c').getBoundingClientRect();return [g.left+g.width*(g.width<g.height*1.15?.75:.83),g.top+g.height*.4]});await p.mouse.click(a,c);await p.waitForTimeout(1800);await p.screenshot({path:`${out}/${n}-cov-near.png`});await p.mouse.click(a,c);await p.waitForTimeout(1500)}
await p.click('#lid');await p.waitForTimeout(3000);assert.equal(await p.textContent('#lid'),'Open the case');await p.screenshot({path:`${out}/${n}-cov-shut.png`});await p.click('#lid');await p.waitForTimeout(2500);assert.equal(await p.textContent('#lid'),'Close the case');await p.click('[data-v=gears]');await p.waitForTimeout(1200);assert(await p.isHidden('#p-text'));
await p.click('#tab-gears');await p.click('#cat [data-g=q1] button');await p.waitForTimeout(1500);assert.match(await p.textContent('#info h3'),/q1/);await p.click('#tab-read');
await p.click('#today');await p.waitForTimeout(3200);const day=await p.textContent('#day'),chk=await p.textContent('#check');
await p.click('#home');await p.waitForTimeout(3200);assert.equal(await p.textContent('#day'),'28 April 205 BC');
await p.click('#play');await p.waitForTimeout(1000);const run=await p.evaluate('__m.t');await p.click('#play');assert(run>2,'run '+run);
let ecl=[];for(let i=0;i<4;i++){await p.click('#ecl-next');await p.waitForTimeout(1500);ecl.push(await p.textContent('#day'))}
await p.click('#reads [data-k=moon]');await p.waitForTimeout(1500);await p.locator('#info').scrollIntoViewIfNeeded();await p.screenshot({path:`${out}/${n}-info.png`});
console.log(n,errs,'|',h3,'|',day,'|',chk,'|',ecl.join(', '));await p.close()}
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
