// Renders the gallery pictures, both at 2 px per mm of the --w/--h sizes, front on. Usage: node tests/hall.cjs <folder>
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'});
for(const [k,hash,view] of [['mech','#front','front'],['rosetta','#rosetta','whole'],['phaistos','#phaistos','make'],['ur','#ur','whole']]){const p=await b.newPage({viewport:{width:1000,height:1300}});p.on('pageerror',e=>console.log(e.message));
await p.goto(`http://localhost:${srv.address().port}/?debug${hash}`);await p.waitForFunction({mech:'window.__m',rosetta:'window.__r',phaistos:'window.__p',ur:'window.__u'}[k],null,{timeout:30000});await p.waitForTimeout(800);
const mm=await p.evaluate(({k,view})=>{const m={mech:window.__m,rosetta:window.__r,phaistos:window.__p,ur:window.__u}[k];m.setView(view);const st=document.querySelector('#stage');for(const e of [...st.children])if(e.id!=='c')e.style.display='none';for(const e of document.querySelectorAll('html,body,#stage,main,.room'))e.style.background='transparent';
 st.style.cssText='position:fixed;inset:0;z-index:99';document.querySelector('#hall').style.display='none';document.querySelector('#museum').style.display='none';document.querySelector('#top').style.visibility=document.querySelector('aside').style.visibility='hidden';const x=document.createElement('style');x.textContent='*{background:transparent!important;border-color:transparent!important}';document.head.append(x);return 1},{k,view});
await p.waitForTimeout(400);
await p.evaluate(k=>{const m={mech:window.__m,rosetta:window.__r,phaistos:window.__p,ur:window.__u}[k],H={mech:390,rosetta:1250,phaistos:230,ur:700}[k],c=m.cam;c.clearViewOffset();c.fov=3;c.far=90000;c.near=100;const d=H/2/Math.tan(1.5*Math.PI/180),t=m.orbit.target.clone();if(k==='mech')t.set(8,-12,0);else if(k==='rosetta')t.set(0,561,0);m.orbit.maxDistance=1e6;m.orbit.target.copy(t);c.position.set(t.x,t.y,d);c.updateProjectionMatrix();c.lookAt(t);m.draw()},k);
await p.waitForTimeout(300);await p.screenshot({path:`${out}/hall-${k}.png`,omitBackground:true});await p.close()}
await b.close();srv.close()})();
