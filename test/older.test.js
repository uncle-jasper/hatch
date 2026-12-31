/* updating one device at a time, against the real 0.10.6. needs its tag: git fetch --tags. run: node test/older.test.js */
const {chromium,A,srv,files,writes,errs,device,connect,open}=require('./kit'),{execFileSync}=require('child_process'),http=require('http'),path=require('path');
const old=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f==='/')f='/index.html';let b;try{b=execFileSync('git',['show','v0.10.6:web'+f],{cwd:path.join(__dirname,'..'),maxBuffer:1e8,stdio:['ignore','pipe','ignore']});}catch(e){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'}[path.extname(f)]||''});r.end(b);});
const D1='2026-12-24',D2='2026-12-25',T0=D2+'T10:00:00+08:00',store=p=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),sync=p=>p.evaluate(()=>Sync.sync(true)),line=p=>p.evaluate(()=>[Sync.line,Sync.err].join(' ')),up=()=>JSON.parse(files['/hatch.json'].body);
const log=(p,h,d)=>p.evaluate(([h,d])=>{App.S.logs[h+'|'+d]={hid:h,date:d,done:true,at:Date.now(),updatedAt:Date.now()};App.save();},[h,d]);
(async()=>{const URL1=await open();await new Promise(r=>old.listen(0,r));const URL2=`http://localhost:${old.address().port}/`,b=await chromium.launch();
  const a=await device(b,T0,URL2);A.equal(await a.evaluate(()=>[App.E.SCHEMA,App.E.RV].join()),'2,5');
  await connect(a);await a.evaluate(()=>{const E=App.E,f='2026-12-23',S=E.norm({root:{id:'z',at:1},settings:{rules:[{from:f,diff:'classic',life:'quarter',v:5}],updatedAt:1}});for(const[i,r]of[['x','feed'],['y','play']])S.habits[i]={id:i,name:i,acts:[],order:0,history:[E.cleanEntry({from:f,log:'check',freq:'daily',role:r,kind:'mind'},f)],updatedAt:1};S.eggs[1]={start:f,name:'Mo',updatedAt:1};App.S=S;App.save();App.close();});
  await log(a,'x','2026-12-23');await log(a,'x',D1);await sync(a);A.equal(up().v,2);
  const c=await device(b,T0,URL2,await store(a));await sync(c);await log(c,'y',D1);await sync(c);await sync(a);A.equal(Object.keys(up().logs).length,3);const before=await a.evaluate(()=>{App.refresh();const p=App.R.pet;return[p.name,p.status];});
  /* one of them updates */
  const s1=await store(c);await c.context().close();const n=await device(b,T0,URL1,s1);await sync(n);A.equal(up().v,3);A.equal(Object.keys(up().logs).length,3,'nothing lost');for(let i=0;i<60&&up().settings.rules.at(-1).v!==await n.evaluate(()=>App.E.RV);i++){await n.waitForTimeout(100);await sync(n);}A.equal(up().settings.rules.at(-1).v,await n.evaluate(()=>App.E.RV));A.equal(up().settings.rules.at(-1).from,D2);A.deepEqual(await n.evaluate(()=>{App.refresh();const p=App.R.pet;return[p.name,p.status];}),before);
  await n.evaluate(()=>{const h=App.S.habits.x;h.history.at(-1).effort=3;h.updatedAt=Date.now();App.save();});await sync(n);A.equal(up().habits.x.history.at(-1).effort,3);
  /* the other hasn't: it says so, sends nothing, and keeps what's logged on it */
  const w=writes.length,body=files['/hatch.json'].body;await log(a,'y',D2);await sync(a);await sync(a);A.match(await line(a),/update this one/);A.equal(writes.length,w);A.equal(files['/hatch.json'].body,body);A.ok((await a.state()).logs['y|'+D2]);
  /* then it updates as well */
  await log(n,'x',D2);await sync(n);const s2=await store(a);await a.context().close();const m=await device(b,T0,URL1,s2);await sync(m);await sync(n);A.match(await line(m),/^synced/);
  for(const q of[up(),await m.state(),await n.state()]){A.equal(Object.keys(q.logs).length,5);A.equal(q.habits.x.history.at(-1).effort,3,'sizes survive');}
  A.deepEqual(errs,[]);await b.close();srv.close();old.close();console.log('ok devices can be updated one at a time\nall good');})().catch(e=>{console.error(e);process.exit(1);});
