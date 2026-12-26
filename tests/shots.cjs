const os=require('os'),path=require('path'),fs=require('fs'),http=require('http');
const { webkit } = require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const port=srv.address().port,br=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h,dpr] of [['mac',1440,900,1],['ipad',834,1210,1],['ipadL',1210,834,1],['phone',402,874,2]]){
 const p=await br.newPage({colorScheme:process.env.CS||'light',viewport:{width:w,height:h},deviceScaleFactor:dpr});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto(`http://localhost:${port}/?debug#then`);await p.waitForFunction('window.__m',null,{timeout:20000});await p.waitForTimeout(700);await p.waitForFunction("document.body.dataset.real",null,{timeout:30000});if(n!=='phone')await p.waitForFunction("document.body.dataset.scan==='fine'",null,{timeout:30000});console.log(n,'scan',await p.evaluate("document.body.dataset.scan||'light'"));
 for(const e of [0,1,2,3,3.5,4]){await p.evaluate(e=>{__m.setView('then');__m.setEra(e);__m.setView('then')},e);await p.waitForTimeout(250);await p.screenshot({path:`${out}/${n}-era${e}.png`});}
 for(const v of ['real','front','gears','apart','back','covers']){await p.evaluate(v=>{__m.setView(v);if(v==='apart'||v==='gears')0},v);await p.waitForTimeout(250);await p.screenshot({path:`${out}/${n}-${v}.png`});}
 await p.evaluate(()=>{__m.setView('apart');__m.follow('moon')});await p.waitForTimeout(900);await p.screenshot({path:`${out}/${n}-moon.png`});
 const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 for(const k of ['gears','text','mean','notes','read']){await p.click('#tab-'+k);await p.waitForTimeout(150);await p.screenshot({path:`${out}/${n}-tab-${k}.png`});}
 // hands: wheel drag, next eclipse, gear tap
 const t0=await p.evaluate('__m.t'),b=await p.locator('#wheel').boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2,R=b.width*.32;
 await p.mouse.move(cx,cy-R);await p.mouse.down();for(let i=1;i<=36;i++)await p.mouse.move(cx+R*Math.sin(i*Math.PI/18),cy-R*Math.cos(i*Math.PI/18));await p.mouse.up();
 const t1=await p.evaluate('__m.t');await p.click('#ecl-next');await p.waitForTimeout(2500);const r=await p.evaluate('__m.readings()');await p.screenshot({path:`${out}/${n}-eclipse.png`});
 console.log(n,'errors',errs,'overflow',o,'one wheel turn =',(t1-t0).toFixed(1),'days; eclipse phase',r.phase.toFixed(1),'saros',r.saros.toFixed(2),await p.textContent('#day'),'|',await p.textContent('#r-saros'));
 await p.close();}
await br.close();srv.close()})();
