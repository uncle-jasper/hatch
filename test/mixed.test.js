/* 0.11.0 left on one device while the others move on, two-way sync and all. needs its tag: git fetch --tags. run: node test/mixed.test.js */
const {chromium,A,srv,files,errs,device,connect,open}=require('./kit'),{execFileSync}=require('child_process'),http=require('http'),path=require('path');
const old=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f==='/')f='/index.html';let b;try{b=execFileSync('git',['show','v0.11.0:web'+f],{cwd:path.join(__dirname,'..'),maxBuffer:1e8,stdio:['ignore','pipe','ignore']});}catch(e){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'}[path.extname(f)]||''});r.end(b);});
const D='2027-01-05',all=[0,1,2,3,4,5,6],g=(id,kind,x)=>({id,name:id,kind,order:0,created:'2026-06-01',history:[{from:'2026-06-01',minutes:0,days:all,...x}],updatedAt:5});
const store=p=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),tj=()=>JSON.parse(files['/tick.json'].body),up=()=>JSON.parse(files['/hatch.json'].body);
(async()=>{setTimeout(()=>{console.error('too slow');process.exit(1);},55000).unref();const URL1=await open();await new Promise(r=>old.listen(0,r));const URL2=`http://localhost:${old.address().port}/`,b=await chromium.launch(),T0=D+'T09:00:00+08:00';
  files['/tick.json']={rev:'t1',body:JSON.stringify({goals:{study:g('study','check'),read:g('read','timer',{minutes:30})},sessions:{},checks:{},active:{goalId:null,start:null,updatedAt:1},meta:{keepDays:365,updatedAt:1}})};
  const n=await device(b,T0,URL1);await n.act('connect').first().click();await n.fill('#d-key','key');await n.act('conn').click();await n.waitForFunction(()=>window.Sync&&Sync.on&&document.querySelector('[data-act=wboth]'));if(await n.locator('[data-act=wboth][data-v="1"]').count())await n.locator('[data-act=wboth][data-v="1"]').click();
  for(let i=0;i<8;i++)await n.act('wnext').click();await n.fill('#w-name','Mo');await n.act('wnext').click();await n.locator('[data-act=sure]').click();
  await n.evaluate(d=>{const E=App.E;App.S.habits.walk={id:'walk',name:'walk',acts:[],order:9,created:d,history:[E.cleanEntry({from:d,log:'check',freq:'daily',role:'play',kind:'body'},d)],updatedAt:Date.now()};App.save();App.refresh();},D);
  const ids=await n.evaluate(()=>Object.fromEntries(Object.values(App.S.habits).filter(x=>x.link).map(x=>[x.link.goalId,x.id]))),sync=async p=>{for(let i=0;i<3;i++){await p.evaluate(()=>Sync.sync(true));await p.waitForTimeout(60);}},btn=(p,h,k)=>p.locator(`[data-act=${k}][data-h="${h}"]:not(.nm):visible`);
  const mins=p=>p.evaluate(i=>Math.round((App.refresh(),App.E.msOn(App.S,App.E.index(App.S,Date.now(),Sync.live),App.S.habits[i],App.today()))/6e4),ids.read),done=p=>p.evaluate(i=>{App.refresh();const h=App.R.pet;return{walk:!!(App.S.logs['walk|'+App.today()]||{}).done,name:h.name,status:h.status};});
  await sync(n);
  /* the old one joins, on the same pet */
  let o=await device(b,T0,URL2);await connect(o);if(await o.act('close').count())await o.act('close').click();await sync(o);A.deepEqual(await done(o),await done(n));A.equal((await done(o)).name,'Mo');
  const later=async m=>{for(const p of[n,o])await p.clock.fastForward(m*6e4);await n.waitForTimeout(150);};
  /* the new one logs into tick, the old one follows */
  await btn(n,ids.study,'check').click();await btn(n,ids.read,'timer').click();await sync(n);await later(20);await btn(n,ids.read,'timer').click();await sync(n);await later(1);await sync(o);
  const real=Object.values(tj().sessions).filter(s=>s.goalId==='read').reduce((a,s)=>a+s.end-s.start,0)/6e4;A.ok(real>=20&&real<=22,'in tick '+real);A.equal(await mins(n),Math.round(real));console.log('minutes: tick',real.toFixed(1),'0.12',await mins(n),'0.11',await mins(o));A.equal(await mins(o),Math.round(real),'not counted twice on the old one');
  /* the old one logs, and touches neither tick's file nor what it doesn't know */
  const tb=files['/tick.json'].body,both=JSON.stringify(up().settings.tick);await btn(o,'walk','check').click();await sync(o);await later(1);await sync(n);A.equal((await done(n)).walk,true);A.equal(files['/tick.json'].body,tb);A.equal(JSON.stringify(up().settings.tick),both,'still both ways');
  /* a few more rounds: nobody rewrites the file for nothing */
  await sync(o);await sync(n);await sync(o);await sync(n);const rev=files['/hatch.json'].rev;for(let i=0;i<3;i++){await sync(o);await sync(n);}A.equal(files['/hatch.json'].rev,rev,'settled');
  /* monday: it updates */
  const s=await store(o);await o.context().close();o=await device(b,D+'T09:30:00+08:00',URL1,s);await sync(o);await sync(n);A.deepEqual(await done(o),await done(n));A.equal(await mins(o),await mins(n));A.equal(files['/tick.json'].body,tb);
  A.deepEqual(errs,[]);await b.close();srv.close();old.close();console.log('ok 0.11.0 can wait its turn\nall good');process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
