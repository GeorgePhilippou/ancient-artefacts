// Zooming goes to the spot under the pointer in every room, slides along the surface, and comes back. Usage: node tests/closer.cjs <folder>
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http'),assert=require('assert');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};if(!out)throw Error('give a folder');
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [n,w,h] of [['mac',1440,900],['phone',402,874]]){
 for(const [k,v] of [['then','__m'],['front','__m'],['rosetta','__r'],['phaistos','__p'],['ur','__u'],['lewis','__l']]){
  const p=await b.newPage({viewport:{width:w,height:h},colorScheme:'light'}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await p.goto(`http://localhost:${srv.address().port}/?debug#${k}`);await p.waitForFunction('window.'+v,null,{timeout:30000});await p.waitForTimeout(k==='then'&&n==='mac'?4000:1200);
  const [mx,my]=await p.evaluate(v=>window[v].look.middle(),v),s=n==='mac'?1:.35,x=Math.round(mx+(k==="lewis"?-150:-90)*s),y=Math.round(my-(k==="lewis"?-40:60)*s);
  // remember the surface point there, then see where it lands on screen after zooming
  const cost=await p.evaluate(([v,x,y])=>{const L=window[v].look;const t=performance.now();window.P=L.touch(x,y);return performance.now()-t},[v,x,y]);
  const st=()=>p.evaluate(v=>{const {cam,orbit,look}=window[v],r=document.querySelector('.room #c').getBoundingClientRect();cam.updateMatrixWorld();const q=window.P.clone().project(cam);return {x:r.left+(q.x+1)/2*r.width,y:r.top+(1-q.y)/2*r.height,d:cam.position.distanceTo(window.P),t:orbit.target.distanceTo(cam.position),close:look.close}},v);
  const s0=await st();await p.mouse.move(x,y);for(let i=0;i<4;i++){await p.mouse.wheel(0,120);await p.waitForTimeout(60)}await p.waitForTimeout(600);await p.evaluate(()=>0);
  const far=await st();for(let i=0;i<9;i++){await p.mouse.wheel(0,-120);await p.waitForTimeout(60)}await p.waitForTimeout(700);
  await p.reload();await p.waitForFunction('window.'+v,null,{timeout:30000});await p.waitForTimeout(k==='then'&&n==='mac'?4000:1200);await p.evaluate(([v,x,y])=>{window.P=window[v].look.touch(x,y)},[v,x,y]);
  await p.mouse.move(x,y);for(let i=0;i<8;i++){await p.mouse.wheel(0,-120);await p.waitForTimeout(60)}await p.waitForTimeout(700);
  const s1=await st();assert(far.d>s0.d*1.05,k+' zoom out');assert(s1.d<s0.d*.45,`${k} zoomed ${s0.d}->${s1.d}`);assert(Math.hypot(s1.x-x,s1.y-y)<4,`${n} ${k} point moved ${x},${y} -> ${s1.x},${s1.y}`);assert(s1.close);await p.screenshot({path:`${out}/c-${n}-${k}.png`});
  await p.mouse.down();await p.mouse.move(x+60*s,y+30*s,{steps:6});await p.mouse.up();await p.waitForTimeout(400);const s2=await st();assert(Math.hypot(s2.x-x-60*s,s2.y-y-30*s)<6,`${n} ${k} slide ${s2.x-x},${s2.y-y}`);assert(Math.abs(s2.t-s1.t)<s1.t*.3);
  await p.click('.closer [data-c=turn]');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+500*s,y,{steps:25});await p.mouse.up();await p.waitForTimeout(500);await p.screenshot({path:`${out}/t-${n}-${k}.png`});
  await p.click('.closer [data-c=all]');await p.waitForTimeout(1800);const s3=await st();assert(Math.abs(s3.t/s0.t-1)<.03,k+' whole view '+s3.t+' '+s0.t);assert(!s3.close);await p.screenshot({path:`${out}/w-${n}-${k}.png`});
  // two fingers spreading, and the pinch event Safari sends on a Mac: both go to the spot between the fingers
  const pinch=await p.evaluate(([v,x,y,mac])=>new Promise(done=>{const c=document.querySelector('.room #c'),{look,cam}=window[v];window.P=look.touch(x,y);const d0=cam.position.distanceTo(P);
   if(mac){const g=(t,s)=>{const e=new Event(t,{cancelable:true,bubbles:true});e.scale=s;e.clientX=x;e.clientY=y;c.dispatchEvent(e);return e.defaultPrevented};if(!g('gesturestart',1))throw Error('page would zoom');for(let i=1;i<=10;i++)g('gesturechange',1+i*.2);g('gestureend',3)}
   else{const f=(t,id,X)=>c.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:X,clientY:y,bubbles:true,isPrimary:id===11}));c.setPointerCapture=c.releasePointerCapture=()=>{};f('pointerdown',11,x-20);f('pointerdown',12,x+20);for(let i=1;i<=20;i++){f('pointermove',11,x-20-i*2);f('pointermove',12,x+20+i*2)}f('pointerup',11,x-60);f('pointerup',12,x+60)}
   setTimeout(()=>done(cam.position.distanceTo(P)/d0),900)}),[v,x,y,n==='mac']);const s4=await st();assert(pinch<.5,`${n} ${k} pinch ${pinch}`);assert(Math.hypot(s4.x-x,s4.y-y)<5,`${n} ${k} pinch moved`);
  if(k==='front')assert(await p.evaluate(()=>{const b=document.querySelector('.room aside #play')??document.querySelector('.room #play');return b.getBoundingClientRect().width<400}),'Run is stretched');
  console.log(n,k,'pick '+cost.toFixed(0)+' ms','closest '+s1.d.toFixed(0),'errors',errs);await p.close()}}
await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
