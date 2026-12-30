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
 async updating(b){                                      // old news stays hidden until dropbox answers
  const card=()=>{const l=document.getElementById('lcd'),d=l.getContext('2d').getImageData(0,0,l.width,l.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<90)n++;return n/(l.width*l.height);};
  delete files['/hatch.json'];
  const p=await K.device(b,T0);await K.setup(p,'Moe');await p.act('setup').click();await K.connect(p);await p.act('close').first().click();
  await p.evaluate(()=>{const S=App.S,E=App.E,t=App.today();S.settings={...S.settings,look:{...App.look(),ghost:false},updatedAt:App.nx(S.settings)};const f=E.add(t,-6);S.eggs[1].start=f;S.eggs[1].updatedAt=Date.now()+5;S.settings.rules[0].from=f;for(const h of Object.values(S.habits)){h.history[0].from=f;h.updatedAt=Date.now()+5;for(let i=1;i<=6;i++){const d=E.add(t,-i);S.logs[h.id+'|'+d]={hid:h.id,date:d,done:true,at:Date.now()-i*864e5,updatedAt:5};if(i>1)S.cares['clean|'+d]={date:d,updatedAt:5};}}App.save();return Sync.sync(true);});
  const q=await K.device(b,T0);await q.evaluate(()=>{localStorage.hatch_dbx=JSON.stringify({appKey:'k',refresh:'r',access:'t',exp:9e15});});await q.reload();await q.waitForFunction(()=>App.S.root&&/^synced/.test(Sync.line)&&!App.x.cover());
  A.ok((await q.pet()).poops>0,'a mess on both');await p.act('icon','[data-k=clean]').click();A.equal((await p.pet()).poops,0);await p.evaluate(()=>Sync.sync(true));
  /* every frame drawn is watched: was the old mess ever on it? */
  const spy=()=>q.evaluate(()=>{window.seenMess=0;window.seenDots=0;const t=setInterval(()=>{const c=App.x.cover(),n=App.R&&App.R.pet&&App.R.pet.poops.length;if(c)window.seenDots++;else if(n)window.seenMess++;},5);});
  const hide=async v=>q.evaluate(v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'));},v);
  const calm=async()=>{let ok=0;for(let i=0;i<60&&ok<3;i++){await q.evaluate(()=>{Sync.sync(true);});await q.clock.runFor(400);await q.waitForTimeout(60);ok=await q.evaluate(()=>/^synced/.test(Sync.line)&&Date.now()-Sync.heard<900)?ok+1:0;}await q.clock.runFor(400);await q.waitForTimeout(200);A.equal(ok,3,'synced and quiet');};
  const g=await gate(q.context());await spy();await hide(true);A.equal(await q.innerText('#say'),'Updating...');A.ok(await q.evaluate(card)<.05,'dots left behind');await q.clock.fastForward(36e5);g.mode='held';await hide(false);
  A.equal(await q.innerText('#say'),'Updating...');A.ok(await q.evaluate(card)<.05,'only dots');A.ok(await q.evaluate(card)>.005);A.equal(await q.locator('.icons .lit').count(),0);if(process.env.OUT)await q.screenshot({path:process.env.OUT+'/updating.png'});
  await q.locator('.tick').first().click();if(await q.act('act').count())await q.act('act').first().click();A.equal(await q.evaluate(done),await q.evaluate(()=>Object.values(App.S.logs).filter(l=>l.done).length));const n0=await q.evaluate(done);
  await g.open();await q.waitForFunction(()=>!App.x.cover());A.equal(await q.evaluate(()=>App.R.pet.poops.filter(x=>x.d<App.today()).length),0);A.equal(await q.evaluate(()=>window.seenMess),0,'the old mess was never shown');A.ok(await q.evaluate(()=>window.seenDots)>0);A.notEqual(await q.innerText('#say'),'Updating...');A.equal(await q.evaluate(done),n0,'what was done meanwhile is kept');console.log('ok dots instead of a mess that was cleaned elsewhere');
  /* straight back: no wait. offline: no wait. no answer: three seconds */
  await calm();await hide(true);await q.clock.fastForward(1e4);g.mode='held';await hide(false);A.equal(await q.evaluate(()=>App.x.cover()),false,'ten seconds away');
  await g.open();await calm();await hide(true);await q.clock.fastForward(36e5);await q.context().setOffline(true);await hide(false);A.equal(await q.evaluate(()=>App.x.cover()),false,'offline');await q.context().setOffline(false);await calm();
  await hide(true);await q.clock.fastForward(36e5);g.mode='held';await hide(false);A.equal(await q.evaluate(()=>App.x.cover()),true);await q.clock.runFor(2500);A.equal(await q.evaluate(()=>App.x.cover()),true);await q.clock.runFor(700);A.equal(await q.evaluate(()=>App.x.cover()),false,'shown after three seconds');A.notEqual(await q.innerText('#say'),'Updating...');await g.open();await calm();
  /* executive mode: only the word */
  await q.evaluate(()=>App.setPlain(true));await hide(true);await q.clock.fastForward(36e5);g.mode='held';await hide(false);A.match(await q.innerText('#plain header p'),/^Updating\.\.\.$/);A.equal(await q.locator('#plain .note').count(),0);A.ok(!/Moe|egg|mess/i.test(await q.innerText('#plain')));await g.open();await q.waitForFunction(()=>!App.x.cover());A.match(await q.innerText('#plain header p'),/done/);console.log('ok no wait when there is nothing to wait for, three seconds at most, and one word in executive mode');
  /* opened from scratch: dots at first if it's been a while */
  await q.evaluate(()=>{App.setPlain(false);Storage.prototype.setItem=()=>{};localStorage.hatch_heard=Date.now()-36e5;});g.mode='held';await q.reload();await q.waitForFunction(()=>window.App&&App.x.cover());A.equal(await q.innerText('#say'),'Updating...');await g.open();await q.waitForFunction(()=>!App.x.cover());console.log('ok the same when it opens');
  for(const x of[p,q])await x.context().close();},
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
