/* what tick does later must not reach back: it forgets old history, it's read in another time zone, and one day it's gone for good. run: node test/leave.test.js */
const {fake,chromium,A,srv,files,writes,errs,device,setup,connect,open,bump}=require('./kit'),T=s=>s+':00+08:00',ms=s=>Date.parse(T(s));
const all=[0,1,2,3,4,5,6],g=(id,kind,x,order)=>({id,name:id,kind,order,created:'2026-06-01',history:[{from:'2026-06-01',minutes:0,days:all,...x}],updatedAt:5});
const tick=f=>{const t=JSON.parse(files['/tick.json'].body);f(t);files['/tick.json']={body:JSON.stringify(t),rev:bump()};};
const job=process.argv[2]==='all'?'':process.argv[2],OUT=process.argv[3],jobs={
 async forget(p){                                         // tick only keeps so many days
  const was=await past(p);await go(p,'2027-01-28T09:00');tick(t=>{t.meta={keepDays:7,updatedAt:Date.now()};for(const m of['sessions','checks'])for(const[k,x]of Object.entries(t[m]))if((x.end||Date.parse((x.date||k.split('|')[1])+'T12:00:00+08:00'))<ms('2027-01-21T00:00'))delete t[m][k];});
  await sync(p);A.equal(await past(p),was,'days tick forgot stay as they were');console.log('ok keeps what tick forgets');},
 async trip(p,b){                                         // the phone is an hour ahead of the computer at home
  const was=await past(p),nc=b.newContext.bind(b);b.newContext=o=>nc({...o,timezoneId:'Asia/Tokyo'});const q=await device(b,T('2027-01-09T09:00'));q.setDefaultTimeout(6000);await connect(q);if(await q.act('close').count())await q.act('close').click();await sync(q);A.equal(await past(q),was,'the same past abroad');
  tick(t=>{t.sessions.n={id:'n',goalId:'read',start:ms('2027-01-09T08:00'),end:ms('2027-01-09T08:35'),updatedAt:ms('2027-01-09T08:35')};});await sync(q);await sync(p);await sync(q);for(const x of[p,q]){A.equal(await past(x),was,'and after something new');A.match(await x.innerText('#list'),/35m of 30m/);}
  /* a past day changed on purpose still comes through */
  tick(t=>{t.sessions.s3.deleted=true;t.sessions.s3.updatedAt=Date.now();});await sync(q);await sync(p);A.notEqual(await past(p),was);A.equal(await past(p),await past(q));console.log('ok a trip leaves the past alone');},
 async angeles(p,b){                                      // sixteen hours back, a few days there, and home again
  const was=await past(p),nc=b.newContext.bind(b);b.newContext=o=>nc({...o,timezoneId:'America/Los_Angeles'});const q=await device(b,T('2027-01-09T10:00'));q.setDefaultTimeout(6000);await connect(q);if(await q.act('close').count())await q.act('close').click();await sync(q);
  A.equal(await q.evaluate(()=>App.today()),'2027-01-08','lands on a day already lived');A.equal(await past(q),was);await q.evaluate(()=>App.draw());A.ok(!/undefined|NaN/.test(await q.innerText('main')));
  /* timed there, in both apps, and home is told */
  for(let i=0;i<4;i++){const t=ms('2027-01-10T04:00')+i*864e5;await q.clock.setSystemTime(new Date(t));await p.clock.setSystemTime(new Date(t));if(i%2)tick(k=>{k.sessions['la'+i]={id:'la'+i,goalId:'read',start:t-36e5,end:t,updatedAt:t};});else await q.evaluate(([i,t])=>{const h=App.E.habits(App.S).find(h=>h.name==='read');App.S.sessions['x'+i]={id:'x'+i,hid:h.id,start:t-36e5,end:t,days:App.E.splitDays(t-36e5,t),updatedAt:t};App.save();},[i,t]);await q.evaluate(()=>App.refresh());await p.evaluate(()=>App.refresh());await sync(q);await sync(p);}
  const mins=x=>x.evaluate(()=>{const h=App.E.habits(App.S).find(h=>h.name==='read');return['09','10','11','12','13'].map(d=>Math.round(App.E.msOn(App.S,App.R.ix,h,'2027-01-'+d)/6e4)).join();});
  {const m=(await mins(q)).split(',').map(Number);A.equal(m[0],60,'timed in hatch, it stays on the day it was there');A.equal(m.reduce((a,b)=>a+b),240,'nothing lost, nothing twice: '+m);}A.equal(await mins(p),await mins(q),'home agrees');A.equal(await past(p),was);A.equal(await past(q),was);
  const n=writes.length;for(let i=0;i<4;i++){await sync(q);await sync(p);}A.equal(writes.length,n,'and they don\'t keep correcting each other');console.log('ok los angeles and back');},
 async button(p,b){                                       // all at once, from setup, on every device
  const q=await device(b,T('2027-01-09T09:00'));q.setDefaultTimeout(6000);await connect(q);if(await q.act('close').count())await q.act('close').click();await sync(q);const was=await past(p),hs=x=>x.evaluate(()=>JSON.stringify(App.E.habits(App.S).map(h=>[h.name,App.E.entry(h,App.today())]))),had=await hs(p),tk=files['/tick.json'].body;
  const press=async()=>{await p.act('setup').click();await p.act('leave').click();if(OUT)await p.screenshot({path:OUT+'/leave.png'});await p.act('askyes').click();await p.waitForTimeout(500);};
  /* not while a timer runs in tick, and not when dropbox can't be reached */
  tick(t=>{t.active={goalId:'read',start:Date.parse('2027-01-09T08:59:00+08:00'),updatedAt:Date.parse('2027-01-09T08:59:00+08:00')};});await sync(p);await press();A.match(await p.innerText('#toast'),/stop the timer/);A.equal(await p.evaluate(()=>App.E.habits(App.S).filter(h=>h.link).length),3);await p.act('close').first().click();
  files['/tick.json']={body:tk,rev:bump()};await sync(p);await p.context().setOffline(true);await p.context().route(/dropbox/,r=>r.abort());await press();A.match(await p.innerText('#toast'),/nothing changed. Dropbox can/);A.equal(await p.evaluate(()=>App.E.habits(App.S).filter(h=>h.link).length),3);await p.act('close').first().click();
  await p.context().setOffline(false);await p.context().unroute(/dropbox/);await fake(p.context());
  /* the last thing done in tick comes along */
  tick(t=>{t.sessions.last={id:'last',goalId:'read',start:ms('2027-01-09T07:00'),end:ms('2027-01-09T07:35'),updatedAt:ms('2027-01-09T07:35')};});const n0=()=>files['/tick.json'].rev,r0=n0();await press();await sync(p);await sync(q);
  A.ok(files['/hatch-before-leaving-tick.json'],'a backup first');for(const x of[p,q]){A.equal(await x.evaluate(()=>App.E.habits(App.S).filter(h=>h.link).length),0);A.equal(await hs(x),had,'the same habits');A.equal(await past(x),was);A.match(await x.innerText('#list'),/35m of 30m/);}
  /* from here neither hears the other, and tick isn't mentioned any more */
  await p.act('close').first().click().catch(()=>{});await p.locator('.hab .tick').first().click();await sync(p);tick(t=>{t.checks['study|2027-01-09']={done:false,updatedAt:Date.now()+9e5};t.goals.read.name='other';t.goals.read.deleted=true;});const r1=n0();await sync(p);await sync(q);A.equal(n0(),r1,'nothing is sent');A.notEqual(r1,r0);for(const x of[p,q])A.equal(await hs(x),had);A.equal(await q.evaluate(()=>Object.values(App.S.logs).some(l=>l.date==='2027-01-09'&&l.done)),true);
  for(const x of[p,q]){await x.act('setup').click();if(OUT)await x.screenshot({path:OUT+'/left.png',fullPage:true});A.ok(!/tick/i.test((await x.innerText('#card')).replace(/tick links/,'')),'setup');await x.locator('#card [data-act=habit]').nth(1).click();A.ok(!/tick/i.test(await x.innerText('#card')),'the editor');A.equal(await x.inputValue('#h-min'),'30');await x.act('edcancel').click();await x.act('close').first().click();}
  console.log('ok leaves tick in one go');},
 async goodbye(p){                                        // every habit is set free, and tick's file disappears
  const was=await past(p);for(const n of['study','read','write']){await p.act('setup').click();await p.locator('#card [data-act=habit]',{hasText:n}).click();await p.selectOption('#h-tick','');if(n==='read'){await p.fill('#h-name','Books');await p.fill('#h-min','45');}await p.act('edsave').click();if(await p.act('close').count())await p.act('close').click();}
  await sync(p);A.equal(await past(p),was,'the past stays');A.deepEqual(await p.evaluate(()=>App.E.habits(App.S).map(h=>[h.name,!!h.link,App.E.entry(h,App.today()).minutes||0,App.E.entry(h,App.today()).freq])),[['study',false,0,'daily'],['Books',false,45,'daily'],['write',false,120,'total']]);
  const n=writes.filter(x=>x==='/tick.json').length;delete files['/tick.json'];await sync(p);await p.locator('.hab .tick').first().click();await sync(p);A.equal(await p.evaluate(()=>Sync.err),'');A.equal(await past(p),was);A.equal(writes.filter(x=>x==='/tick.json').length,n,'nothing more is sent to tick');
  await go(p,'2027-02-01T09:00');A.equal(await past(p),was);console.log('ok lives on without tick');}};
/* everything the first week adds up to */
const past=p=>p.evaluate(()=>{const E=App.E,S=App.S,r=E.run(S,Date.parse('2027-01-08T23:59:00+08:00'),'2027-01-08'),ix=E.index?E.index(S,Date.now()):null;return JSON.stringify([r.pet.feed,r.pet.play,r.pet.status,r.pet.mistakes,E.habits(S).map(h=>['01','02','03','04','05','06','07','08'].map(d=>Math.round(E.msOn(S,r.ix,h,'2027-01-'+d)/6e4)+(E.doneOn(S,r.ix,h,E.entry(h,'2027-01-'+d),'2027-01-'+d)?'y':'')))]);});
const sync=async p=>{for(let i=0;i<3;i++){await p.evaluate(()=>Sync.sync(true));await p.waitForTimeout(60);}},go=async(p,t)=>{await p.clock.setSystemTime(new Date(T(t)));await p.evaluate(()=>App.refresh());};
(async()=>{setTimeout(()=>{console.error('too slow');process.exit(1);},100000).unref();await open();const b=await chromium.launch(),bad=[];const nc=b.newContext.bind(b);
 for(const k of Object.keys(jobs))if(!job||job===k){for(const f in files)delete files[f];b.newContext=nc;
  files['/tick.json']={rev:bump(),body:JSON.stringify({goals:{study:g('study','check',{},0),read:g('read','timer',{minutes:30},1),write:g('write','timer',{minutes:120,pool:true},2)},sessions:{},checks:{},active:{goalId:null,start:null,updatedAt:1},meta:{keepDays:365,updatedAt:1}})};
  const p=await device(b,T('2027-01-01T08:00'));p.setDefaultTimeout(6000);await connect(p);await p.waitForSelector('[data-act=wboth]');await setup(p,'Mo');await sync(p);
  /* a week of it. most evenings the reading runs up to midnight */
  tick(t=>{for(let d=1;d<9;d++){const D='2027-01-0'+d;if(d!==5)t.checks['study|'+D]={done:true,updatedAt:ms(D+'T09:00')};if(d!==6)t.sessions['s'+d]={id:'s'+d,goalId:'read',start:ms(D+'T23:10'),end:ms(D+'T23:45'),updatedAt:ms(D+'T23:45')};}t.sessions.w={id:'w',goalId:'write',start:ms('2027-01-03T10:00'),end:ms('2027-01-03T12:05'),updatedAt:ms('2027-01-03T12:05')};});
  await go(p,'2027-01-09T09:00');await sync(p);A.match(await past(p),/35y/);
  try{await jobs[k](p,b);}catch(e){bad.push(k);console.error(k,String(e.message).slice(0,900));}
  for(const c of b.contexts())await c.close();}
 A.deepEqual(errs,[]);if(bad.length)process.exit(1);console.log('all good');process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
