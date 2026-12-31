/* the april fools joke: once, on april 1, when nothing else is going on, and it changes nothing. run: node test/fools.test.js [folder for pictures] */
const{chromium,A,device,setup,connect,open,errs,srv}=require('./kit');const OUT=process.argv[2];
(async()=>{await open();const b=await chromium.launch();
const fool=p=>p.evaluate(()=>!!(App.anim&&App.anim.t==='fool'&&App.anim.until>Date.now())),say=p=>p.locator('#say').innerText(),run=(p,ms)=>p.clock.runFor(ms);
const facts=p=>p.evaluate(()=>{App.refresh();const s=JSON.parse(JSON.stringify(App.S));for(const k in s.cares)if(k.startsWith('fool|'))delete s.cares[k];const q=App.R.pet;return JSON.stringify([s.habits,s.eggs,s.cares,q.feed,q.play,q.form,q.status,q.age,q.poops,App.R.album]);});
const marks=p=>p.evaluate(()=>Object.keys(App.S.cares).filter(k=>k.startsWith('fool|')));
const never=async(p,at)=>{for(let i=0;i<8;i++){await run(p,500);A.ok(!await fool(p),at);}A.deepEqual(await marks(p),[],at+' and it is still to come');};
const starts=async(p,at)=>{for(let i=0;i<40;i++){if(await fool(p))return;await run(p,250);}A.fail(at+': it never came. '+await say(p));};
/* a hatched pet, fed and clean, on the evening before */
const pet=async(day='2027-03-30')=>{const p=await device(b,day+'T02:00:00Z');await setup(p,'Moe');await p.evaluate(()=>{Moments.at=()=>null;Moments.visit=()=>-1;});await p.act('check','.tick').first().click();await run(p,16000);A.notEqual((await p.pet()).form,'egg');await p.clock.fastForward(3*3600e3);await run(p,9000);
  if((await p.pet()).poops){await p.locator('[data-k=clean]').click();await run(p,8000);}return p;};
const T={
async 'a pet, once'(){const p=await pet();await p.clock.fastForward(20*3600e3);await run(p,9000);A.deepEqual(await marks(p),[],'not on the 31st');
  await p.clock.fastForward(24*3600e3-3600e3);const was=await facts(p);await starts(p,'the 1st');A.match(await say(p),/Moe packed a bag and left a letter/i);A.deepEqual(await marks(p),['fool|2027-04-01']);
  if(OUT)for(let i=0;i<30;i++){await p.locator('#lcd').screenshot({path:`${OUT}/fool-pet-${String(i).padStart(2,'0')}.png`});await run(p,300);}else await run(p,2000);
  if(!OUT){A.match(await say(p),/left a letter/);await run(p,2500);A.match(await say(p),/April fools!/i);await run(p,6000);}else await run(p,1000);A.ok(!await fool(p));A.doesNotMatch(await say(p),/April|letter/i);
  A.equal(await facts(p),was,'nothing changed');for(let i=0;i<8;i++){await run(p,1000);A.ok(!await fool(p),'only once');}await p.reload();await run(p,9000);A.ok(!await fool(p),'not after opening it again');
  await p.clock.fastForward(24*3600e3);for(let i=0;i<6;i++){await run(p,1000);A.ok(!await fool(p),'not on the 2nd');}},
async 'an egg, once, and it still hatches'(){const p=await device(b,'2027-04-01T02:00:00Z');await setup(p,'Egbert');await starts(p,'the egg');A.match(await say(p),/Here it comes/i);
  if(OUT)for(let i=0;i<30;i++){await p.locator('#lcd').screenshot({path:`${OUT}/fool-egg-${String(i).padStart(2,'0')}.png`});await run(p,300);}else await run(p,5000);
  if(!OUT)A.match(await say(p),/April fools!/i);await run(p,6000);A.equal((await p.pet()).form,'egg');A.match(await say(p),/Do your first habit/);await p.act('check','.tick').first().click();await run(p,9000);A.notEqual((await p.pet()).form,'egg','it hatches');A.equal((await marks(p)).length,1);},
async 'it waits its turn'(){const p=await pet('2027-03-31');await p.clock.fastForward(12*3600e3);await run(p,2000);   // one in the morning: asleep
  A.equal(await p.evaluate(()=>App.today()),'2027-04-01');await never(p,'asleep');
  await p.evaluate(()=>{App.S.settings={...App.S.settings,look:{...App.look(),holidays:false},updatedAt:App.nx(App.S.settings)};App.save();App.refresh();});await p.clock.fastForward(8*3600e3);await run(p,1000);await never(p,'holidays off');
  await p.evaluate(()=>App.setPlain(true));await p.evaluate(()=>{App.S.settings.look.holidays=true;App.S.settings.updatedAt=App.nx(App.S.settings);App.save();App.refresh();});await never(p,'executive mode');
  await p.evaluate(()=>{const h=Object.keys(App.S.habits)[0];App.S.active={hid:h,start:Date.now(),updatedAt:App.nx(App.S.active)};App.save();App.setPlain(false);});await never(p,'a timer');
  await p.act('setup').first().click().catch(()=>p.evaluate(()=>App.act.setup({dataset:{}})));await p.evaluate(()=>{App.S.active={hid:null,start:null,updatedAt:App.nx(App.S.active)};App.save();App.refresh();});await never(p,'reading a page');
  await p.evaluate(()=>App.close());await starts(p,'then it comes');},
async 'a mess first'(){const p=await pet('2027-03-31');await p.evaluate(()=>{App.S.settings={...App.S.settings,look:{...App.look(),holidays:false},updatedAt:App.nx(App.S.settings)};App.save();});await p.clock.fastForward(21*3600e3);await p.act('check','.tick').first().click();await run(p,15000);await p.clock.fastForward(2*3600e3);await run(p,9000);A.equal((await p.pet()).poops,1);
  await p.evaluate(()=>{App.S.settings.look.holidays=true;App.S.settings.updatedAt=App.nx(App.S.settings);App.save();App.refresh();});await never(p,'a mess');await p.locator('[data-k=clean]').click();await starts(p,'once it is clean');},
async 'a button or a habit ends it'(){const p=await pet('2027-03-31');await p.clock.fastForward(21*3600e3);await starts(p,'the 1st');await p.act('btnA').first().click();A.ok(!await fool(p),'a button');A.doesNotMatch(await say(p),/letter/);
  const q=await pet('2027-03-31');await q.clock.fastForward(21*3600e3);await starts(q,'the 1st');await q.act('check','.tick').first().click();await run(q,600);A.ok(!await fool(q),'a habit');A.equal(await q.evaluate(()=>App.anim&&App.anim.t!=='fool'),true,'it eats or plays instead');},
async 'once, on two devices'(){const p=await pet('2027-03-31');await p.act('setup').click();await connect(p);if(await p.act('close').count())await p.act('close').first().click();await run(p,3000);await p.clock.fastForward(21*3600e3);await starts(p,'the first one');await run(p,12000);await p.evaluate(()=>Sync.sync());await run(p,2000);
  const q=await device(b,'2027-04-01T06:00:00Z');await connect(q);if(await q.act('close').count())await q.act('close').first().click();await run(q,3000);await q.evaluate(()=>App.refresh());for(let i=0;i<12;i++){await run(q,1000);A.ok(!await fool(q),'not on the other one');}A.equal(await q.evaluate(()=>App.R.pet.name),'Moe');A.equal((await marks(q)).length,1);},
async 'a real goodbye that morning comes first'(){const p=await device(b,'2027-01-01T02:00:00Z');await setup(p,'Moe');await p.evaluate(()=>{const E=App.E,S=App.S;for(let d='2027-01-01';d<'2027-04-01';d=E.add(d,1)){for(const h of E.habits(S))S.logs[h.id+'|'+d]={hid:h.id,date:d,done:true,at:1,updatedAt:1};S.cares['clean|'+d]={date:d,updatedAt:1};}App.save();});
  const at=async d=>{await p.clock.setSystemTime(new Date(d+'T10:00:00+08:00'));await p.evaluate(()=>App.refresh());await run(p,500);};let d='2027-03-31';await at(d);A.ok((await p.pet()).name,'still here the day before');await at('2027-04-01');A.match(await say(p),/Moe has retired, and left you an egg/);
  for(let i=0;i<8;i++){await run(p,500);A.ok(!await fool(p),'not over a real goodbye');}A.deepEqual(await marks(p),[]);const old=await p.evaluate(()=>JSON.stringify(App.R.album));
  await p.act('newegg').click();await p.act('eggnext').click();await p.fill('#eggname','Two');await p.act('eggyes').click();await p.locator('[data-act=sure]').click();
  await starts(p,'the new egg');A.match(await say(p),/Here it comes/i);await run(p,11000);A.equal((await p.pet()).form,'egg');A.equal(await p.evaluate(()=>JSON.stringify(App.R.album)),old);await p.act('check','.tick').first().click();await run(p,9000);A.notEqual((await p.pet()).form,'egg');},
async 'calm: two still pictures'(){const p=await pet('2027-03-31');await p.emulateMedia({reducedMotion:'reduce'});await p.clock.fastForward(21*3600e3);await starts(p,'the 1st');await run(p,400);const s=new Set();for(let i=0;i<13;i++){s.add(await p.evaluate(()=>document.getElementById('lcd').toDataURL()));await run(p,500);}A.equal(s.size,2);}};
const bad=[];await Promise.all(Object.entries(T).map(async([n,f])=>{try{await f();console.log('ok',n);}catch(e){bad.push(n);console.error('Error',n,String(e.message).slice(0,500));}}));
A.deepEqual(errs,[]);await b.close();srv.close();if(bad.length)process.exit(1);console.log('all good');process.exit(0);})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1);});
