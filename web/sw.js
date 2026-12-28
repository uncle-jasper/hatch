// opens from the saved copy, so it's there at once. a new version saves all of its files first, takes over, and the page reloads into it
importScripts('version.js');
const C='hatch-'+self.HATCH_VERSION,FILES=['./','index.html','style.css','version.js','lab.js','engine.js','guess.js','starters.js','sprites.js','moments.js','lines.js','cards.js','bridge.js','sync.js','app.js','exec.js','setup.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hatch-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
  e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}).then(m=>m||fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{if(r.ok&&!u.search)c.put(e.request,r.clone());return r;}))));
  if(e.request.mode==='navigate')e.waitUntil(new Promise(r=>setTimeout(r,3000)).then(check).catch(()=>{}));});
/* once a day, well after it has opened: are the saved files still what the server has for this version? all of them or none, and never while a new version is on its way */
async function check(){
  const c=await caches.open(C),last=await c.match('checked');if(last&&Date.now()-await last.text()<864e5)return;
  const same=async()=>{const r=await fetch('version.js',{cache:'no-store'});return r.ok&&(await r.text()).includes("'"+self.HATCH_VERSION+"'");};
  if(!await same())return;
  const got=await Promise.all(FILES.map(f=>fetch(f,{cache:'no-cache'})));if(!got.every(r=>r.ok)||!await same())return;
  await Promise.all(FILES.map((f,i)=>c.put(f,got[i])));await c.put('checked',new Response(String(Date.now())));
}
