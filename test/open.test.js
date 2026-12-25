/* it's there as soon as the app opens: before dropbox has answered, and without asking for its files again */
const K=require('./kit'),{A,srv,files,errs}=K;let URL0;const T0='2027-05-12T10:00:00+08:00';
const drawn=()=>{const l=document.getElementById('lcd');if(!l||!l.width||!window.App)return false;const d=l.getContext('2d').getImageData(0,0,l.width,l.height).data,s=new Set();for(let i=0;i<d.length;i+=400)s.add(d[i]+','+d[i+1]+','+d[i+2]+','+d[i+3]);return s.size>1;};
const gate=async c=>{const g={mode:'open',asked:0,held:[]};await c.route(/dropbox(api)?\.com/,r=>{if(g.mode==='open')return r.fallback();g.asked++;if(g.mode==='offline')return r.abort();g.held.push(r);});g.open=async()=>{g.mode='open';for(const r of g.held.splice(0))await r.fallback().catch(()=>{});};return g;};
const done=()=>Object.values(App.S.logs).filter(l=>l.done).length;
const jobs={
 async dropbox(b){
  const p=await K.device(b,T0);await K.setup(p,'Moe');await p.act('setup').click();await K.connect(p);await p.act('close').first().click();
  const q=await K.device(b,T0);await q.act('close').count();await q.evaluate(()=>{localStorage.hatch_dbx=JSON.stringify({appKey:'k',refresh:'r',access:'t',exp:9e15,joined:true});});await q.reload();await q.waitForFunction(()=>App.S.root);
  const g=await gate(q.context());
  /* offline, and an answer that never comes */
  for(const m of['offline','held']){g.mode=m;g.asked=0;await q.reload();await q.waitForFunction(drawn,null,{timeout:5000});A.equal((await q.pet()).name,'Moe');A.ok(await q.locator('.tick').count()>0);await q.waitForFunction(()=>true);console.log('ok shown with dropbox '+m);}
  /* while it waits, the other device checks something off, and so does this one. both count in the end */
  A.ok(g.held.length>0,'still waiting');A.equal(await q.evaluate(done),0);
  await p.locator('.tick').first().click();{const n=await p.evaluate(done);A.equal(n,1);}await p.evaluate(()=>Sync.sync(true));A.ok(/"done":true/.test(files['/hatch.json'].body));
  await q.locator('.tick').nth(1).click();if(await q.act('act').count())await q.act('act').first().click();A.equal(await q.evaluate(done),1);
  await g.open();await q.waitForFunction(`(${done})()===2`,null,{timeout:15000});await q.evaluate(()=>Sync.sync(true));await p.evaluate(()=>Sync.sync(true));A.equal(await p.evaluate(done),2,'and it reaches the other one');
  A.equal((await q.pet()).name,'Moe');console.log('ok nothing done while waiting is lost');
  /* no pet here yet: it waits, and takes in the one in dropbox rather than offering an egg */
  const v=await K.device(b,T0);await v.evaluate(()=>{localStorage.clear();localStorage.hatch_dbx=JSON.stringify({appKey:'k',refresh:'r',access:'t',exp:9e15,joined:true});});const h=await gate(v.context());h.mode='held';await v.reload();await v.waitForFunction(()=>window.App&&App.R);await v.waitForTimeout(600);
  A.equal(await v.act('wnext').count(),0,'no egg offered while it asks');await h.open();await v.waitForFunction(()=>App.S.root,null,{timeout:15000});await v.waitForFunction(drawn);A.equal((await v.pet()).name,'Moe');A.equal(await v.act('wnext').count(),0);console.log('ok a new device waits for the pet it has');
  for(const x of[p,q,v])await x.context().close();},
 async saved(b){
  const c=await b.newContext({viewport:{width:375,height:720}}),x0=await c.newPage();let p=x0;p.on('pageerror',e=>errs.push(e.message));let asked=[];srv.on('request',r=>{if(!/dropbox/.test(r.url))asked.push(r.url);});
  await p.goto(URL0);await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForFunction(()=>navigator.serviceWorker.controller&&window.App&&App.R);
  await p.evaluate(async()=>{const k=(await caches.keys())[0],c=await caches.open(k);await c.put('checked',new Response(String(Date.now())));});await p.waitForTimeout(300);
  /* opens without asking for anything but whether there's a new version */
  const fresh=async()=>{const x=await c.newPage();x.on('pageerror',e=>errs.push(e.message));const d=await c.newCDPSession(x);await d.send('Network.enable');await d.send('Network.clearBrowserCache');await x.goto(URL0);return x;};   // nothing left in the browser's own memory, like opening it on a phone
  await p.close();asked=[];p=await fresh();await p.waitForFunction(drawn);await p.waitForTimeout(3600);const other=asked.filter(u=>!/^\/(sw|version)\.js$/.test(u));A.deepEqual(other,[],'nothing fetched again: '+other);console.log('ok opens from the saved copy');
  /* a file saved wrong puts itself right, once a day */
  await p.evaluate(async()=>{const c=await caches.open((await caches.keys())[0]);await c.put('lines.js',new Response('window.STALE=1;',{headers:{'content-type':'text/javascript'}}));await c.put('checked',new Response(String(Date.now()-25*36e5)));});
  const kept=()=>p.evaluate(async()=>(await (await (await caches.open((await caches.keys())[0])).match('lines.js')).text()).includes('STALE'));A.equal(await kept(),true);
  /* not while the server already has the next version: that one brings its own files */
  srv.next='9.9.8';let o=await c.newPage();await o.addInitScript(()=>{navigator.serviceWorker.register=()=>new Promise(()=>{});});await o.goto(URL0);await o.waitForTimeout(3700);A.equal(await kept(),true,'left alone');srv.next=null;
  await o.reload();for(let i=0;i<40&&await kept();i++)await o.waitForTimeout(200);A.equal(await kept(),false,'put right');await p.close();await o.reload();await o.waitForFunction(()=>window.App&&App.R&&window.Lines&&!window.STALE);console.log('ok a stale file puts itself right');
  /* a file that has gone missing is fetched and kept */
  await o.evaluate(async()=>{const c=await caches.open((await caches.keys())[0]);await c.delete('cards.js');});await o.close();asked=[];o=await fresh();await o.waitForFunction(()=>window.App&&App.R);A.ok(asked.includes('/cards.js'));A.equal(await o.evaluate(async()=>!!await(await caches.open((await caches.keys())[0])).match('cards.js')),true);
  await c.setOffline(true);await o.reload();await o.waitForFunction(drawn,null,{timeout:5000}).catch(()=>{});A.equal(await o.evaluate(()=>!!window.App&&!!App.R),true,'opens offline');A.equal((await o.evaluate(()=>caches.keys())).length,1);console.log('ok missing files come back, and it opens offline');await c.close();}
};
(async()=>{URL0=await K.open();const b=await K.chromium.launch(),only=process.argv[2];for(const[k,j]of Object.entries(jobs))if(!only||k===only)await j(b);   /* one at a time: the second counts what the server is asked for */A.deepEqual(errs,[]);await b.close();srv.close();console.log('all good');process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
