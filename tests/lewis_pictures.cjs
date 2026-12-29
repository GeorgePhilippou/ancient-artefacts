// Makes the still pictures of the chessmen, with clear backgrounds. Usage: node tests/lewis_pictures.cjs <folder>
const os=require('os'),path=require('path'),fs=require('fs'),http=require('http');
const {webkit}=require(os.homedir()+'/Developer/GitHub/Signals-Systems-Lab/node_modules/playwright');
const out=process.argv[2],site=path.join(__dirname,'../site'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const b=await webkit.launch({executablePath:os.homedir()+'/Library/Caches/ms-playwright/webkit-2336/pw_run.sh'}),p=await b.newPage({viewport:{width:1200,height:800}});p.on('pageerror',e=>console.log(e.message));
await p.goto(`http://localhost:${srv.address().port}/?debug#lewis`);await p.waitForFunction('window.__l',null,{timeout:30000});
for(let i=0;i<11;i++){await p.evaluate(i=>__l.show(i),i);await p.waitForTimeout(250)}
const snap=async(name,list,w,h)=>{const u=await p.evaluate(async({list,w,h})=>{const T=await import('./vendor/three.module.js'),L=__l,k=6,g=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});g.setSize(w*k,h*k);const s=new T.Scene(),c=new T.OrthographicCamera(-w/2,w/2,h,0,-500,500);for(const [id,x,y,z=0] of list){const m=new T.Mesh(L.solo[id].geometry,L.solo[id].material.clone());m.position.set(x,1,z);m.rotation.y=y;s.add(m)}for(const m of s.children)m.material.map=m.material.map.clone();g.render(s,c);return g.domElement.toDataURL('image/png')},{list,w,h});fs.writeFileSync(`${out}/${name}.png`,Buffer.from(u.split(',')[1],'base64'))};
for(const id of ['king1','queen2','bishop','warder','berserker','pawn1'])await snap('pic-'+id,[[id,-29,0],[id,29,Math.PI]],116,100);
await snap('pic-knight',[['knight',-31,-1.2],['knight',31,1.95]],124,100);
await snap('hall-lewis',[['berserker',-61,.12,10],['king1',0,0],['queen2',62,-.1,5]],176,100);
await b.close();srv.close()})();
