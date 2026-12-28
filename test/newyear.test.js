/* the switch to the real pet: a test pet shared by two devices, start over on dec 31 with the same habits and without tick, hatch on jan 1, beside tick's real page. leaving tick first: move.test.js. run: node test/newyear.test.js */
const {fake,chromium,A,srv,files,errs,device,link,connect,open}=require('./kit'),pic=process.argv[2];
const all=[0,1,2,3,4,5,6],g=(id,kind,x)=>({id,name:id,kind,order:0,created:'2026-06-01',history:[{from:'2026-06-01',minutes:0,days:all,...x}],updatedAt:5}),T=s=>s+':00+08:00';
(async()=>{setTimeout(()=>{console.error('too slow');process.exit(1);},100000).unref();const URL0=await open(),b=await chromium.launch(),t0=T('2026-12-28T09:00');
  files['/tick.json']={rev:'t1',body:JSON.stringify({goals:{study:g('study','check'),read:g('read','timer',{minutes:30}),write:g('write','timer',{minutes:180,pool:true,days:all})},sessions:{},checks:{},active:{goalId:null,start:null,updatedAt:1},meta:{keepDays:365,updatedAt:1}})};
  const c=await b.newContext({viewport:{width:375,height:720},timezoneId:'Asia/Singapore',serviceWorkers:'block'});await fake(c);const t=await c.newPage();t.on('pageerror',e=>errs.push('tick: '+e.message));await t.clock.install({time:new Date(t0)});
  await c.addInitScript(()=>{if(!localStorage.tick_dbx)localStorage.tick_dbx=JSON.stringify({appKey:'k',path:'/tick.json',refresh:'r'});});await t.goto(URL0+'tick/');await t.waitForFunction(()=>S.goals.study);
  const wiz=async(p,name,start)=>{for(let i=0;i<6;i++)await p.act('wnext').click();if(start){await p.locator('[data-k=wday][data-v="1"]').click();await p.fill('#w-start',start);}for(let i=0;i<2;i++)await p.act('wnext').click();await p.fill('#w-name',name);await p.act('wnext').click();await p.locator('[data-act=sure]').click();};
  const hs=async p=>{for(let i=0;i<3;i++){await p.evaluate(()=>Sync.sync(true));await p.waitForTimeout(60);}},ts=async()=>{await t.evaluate(()=>sync());await t.waitForTimeout(60);};
  /* the week of testing */
  const h=await device(b,t0);h.setDefaultTimeout(6000);await h.act('connect').first().click();await h.fill('#d-key','key');await h.act('conn').click();await h.waitForFunction(()=>window.Sync&&Sync.on&&document.querySelector('[data-act=wnext]'));await wiz(h,'Test');await link(h);await hs(h);
  const q=await device(b,t0);q.setDefaultTimeout(6000);await connect(q);if(await q.act('close').count())await q.act('close').click();await hs(q);
  const btn=async(p,n,k)=>{const id=await p.evaluate(n=>App.E.habits(App.S).find(x=>x.name===n).id,n);return p.locator(`[data-act=${k}][data-h="${id}"]:not(.nm):visible`);};
  for(let d=28;d<31;d++){for(const p of[h,q,t])await p.clock.setSystemTime(new Date(T(`2026-12-${d}T09:30`)));await h.evaluate(()=>App.refresh());await(await btn(h,'study','check')).click();await hs(h);await ts();await hs(q);}
  A.equal((await q.pet()).name,'Test');A.equal(await t.evaluate(()=>isDone('study','2026-12-30')),true);const old=await h.evaluate(()=>App.S.root.id);console.log('ok a test pet, shared by two devices and tick');
  /* dec 31, early: start over on one device while the other is open */
  for(const p of[h,q,t])await p.clock.setSystemTime(new Date(T('2026-12-31T07:30')));
  await h.act('setup').click();await h.evaluate(()=>{document.querySelector('#more').open=true;});await h.act('over').click();await h.locator('#card button',{hasText:'start over'}).last().click();await hs(h);
  A.equal(await h.evaluate(()=>!!App.S.root),false,'syncing must not bring the old pet back halfway');if(pic)await h.screenshot({path:pic+'/ny-over.png',fullPage:true});
  await h.reload();await h.waitForFunction(()=>window.App&&App.R);await hs(h);A.equal(await h.evaluate(()=>!!App.S.root),false,'nor after closing the app halfway');
  /* it never left tick, so the history is copied first, or nothing happens */
  await h.context().route(/copy_v2/,r=>r.fulfill({status:500,headers:{'access-control-allow-origin':'*'},body:'no'}));await h.act('wnext').click();await h.waitForFunction(()=>/could not save a copy/i.test(document.querySelector('#card').innerText));await h.context().unroute(/copy_v2/);
  await wiz(h,'Real','2027-01-01');A.ok(files['/tick-history.json']);A.equal(await h.evaluate(()=>App.E.habits(App.S).filter(x=>x.link).length),0);await hs(h);A.notEqual(await h.evaluate(()=>App.S.root.id),old);console.log('ok starts over, with the same habits');
  await hs(q);if(await q.locator('[data-act=keep]').count()){if(pic)await q.screenshot({path:pic+'/ny-choose.png',fullPage:true});await q.locator('[data-act=keep][data-v=dropbox]').click();await q.waitForTimeout(400);}
  await hs(q);await hs(h);for(const p of[h,q]){A.equal(await p.evaluate(()=>(App.refresh(),App.S.eggs[1].name)),'Real');A.equal(await p.evaluate(()=>App.R.soon),1);A.deepEqual(await p.evaluate(()=>Object.keys(App.S.eggs)),['1']);}console.log('ok the other device follows');
  /* whatever tick got on the 31st belongs to the old year */
  await t.evaluate(()=>{const a=Date.parse('2026-12-31T08:00:00+08:00');S.sessions.w1={id:'w1',goalId:'write',start:a,end:a+3*36e5,updatedAt:Date.now()};setCheck('study','2026-12-31',true);save();});await ts();
  for(const p of[h,q])await hs(p);const body=JSON.parse(files['/tick.json'].body);A.equal(Object.values(body.checks).filter(x=>x.done).length,4);A.equal(Object.values(body.goals).length,3);
  /* jan 1 */
  for(const p of[h,q,t])await p.clock.setSystemTime(new Date(T('2027-01-01T08:00')));for(const p of[h,q]){await p.evaluate(()=>App.refresh());A.equal((await p.pet()).form,'egg');}
  A.deepEqual(await h.evaluate(()=>{const E=App.E,S=App.S,w=E.habits(S).find(x=>x.name==='write'),r=App.R.pet.facts.list.find(x=>x.h.id===w.id);return[!!r.hit,E.weekOf?E.weekOf(S,App.R.ix,w,E.entry(w,App.today()),App.today()).ms:0];}),[false,0],'a week of writing from before it hatched does not feed it');
  if(pic)await h.screenshot({path:pic+'/ny-egg.png'});await(await btn(h,'study','check')).click();await hs(h);await ts();await hs(q);for(const p of[h,q])A.equal((await p.pet()).status,'ok');A.equal(await t.evaluate(()=>isDone('study','2027-01-01')),false,'tick hears nothing any more');
  await(await btn(q,'read','timer')).click();await hs(q);for(const p of[h,q,t])await p.clock.fastForward(31*6e4);await(await btn(q,'read','timer')).click();await hs(q);await hs(h);await hs(q);
  const one=await h.pet();A.deepEqual(one,await q.pet());A.ok(one.feed>=1);if(pic)await h.screenshot({path:pic+'/ny-day1.png'});console.log('ok hatches on jan 1, and everything agrees');
  A.deepEqual(errs,[]);console.log('all good');process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
