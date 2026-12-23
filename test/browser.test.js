/* drives the real app in a browser against a pretend dropbox. run: node test/browser.test.js */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),A=require('assert');
const W=path.join(__dirname,'../web'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f.endsWith('/'))f+='index.html';const p=path.join(W,f);if(!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':T[path.extname(p)]||''});r.end(fs.readFileSync(p));});
const files={},writes=[];let rev=1;                      // the pretend dropbox
async function fake(ctx){await ctx.route(/dropbox(api)?\.com/,async rt=>{const q=rt.request(),u=q.url(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-expose-headers':'dropbox-api-result'};
  const ok=(b,h={})=>rt.fulfill({status:200,headers:{...cors,...h},body:typeof b==='string'?b:JSON.stringify(b)}),no=()=>rt.fulfill({status:409,headers:cors,body:'{"error_summary":"path/not_found/"}'});
  if(q.method()==='OPTIONS')return ok('');
  if(u.includes('oauth2/authorize')){const p=new URL(u).searchParams;return rt.fulfill({status:302,headers:{location:p.get('redirect_uri')+'?code=abc'}});}
  if(u.includes('oauth2/token'))return ok({access_token:'t',refresh_token:'r',expires_in:14400});
  const a=JSON.parse(q.headers()['dropbox-api-arg']||q.postData()||'{}'),f=files[a.path];
  if(u.includes('get_metadata'))return f?ok({rev:f.rev}):no();
  if(u.includes('/download'))return f?ok(f.body,{'dropbox-api-result':JSON.stringify({rev:f.rev})}):no();
  if(u.includes('/upload')){writes.push(a.path);if(a.mode['.tag']==='add'?f:(!f||a.mode.update!==f.rev))return rt.fulfill({status:409,headers:cors,body:'{"error_summary":"path/conflict/"}'});files[a.path]={body:q.postData(),rev:'r'+(++rev)};return ok({rev:'r'+rev});}
  no();});}
const errs=[];
async function device(b,t){const c=await b.newContext({viewport:{width:375,height:720},timezoneId:'Asia/Singapore',acceptDownloads:true,serviceWorkers:'block'});await fake(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:new Date(t)});await p.goto(URL0);
  p.act=(x,o='')=>p.locator(`[data-act=${x}]${o}:visible`);p.state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hatch_state_v1')));p.pet=()=>p.evaluate(()=>{App.refresh();const r=App.R,q=r.pet;return q?{name:q.name,status:q.status,feed:q.feed,play:q.play,form:q.form,poops:q.poops.length}:{gone:true};});return p;}
async function setup(p,name){await p.act('wnext').click();await p.act('wnext').click();await p.act('wnext').click();await p.act('wnext').click();await p.fill('#w-name',name);await p.act('wnext').click();}
async function connect(p){await p.act('connect').first().click();await p.fill('#d-key','key');await p.act('conn').click();await p.waitForFunction(()=>window.Sync&&Sync.on&&/synced|choose/.test(Sync.line));}
let URL0;
(async()=>{
  await new Promise(r=>srv.listen(0,r));URL0=`http://localhost:${srv.address().port}/`;const b=await chromium.launch(),T0='2027-01-04T09:00:00+08:00';
  files['/tick.json']={rev:'t1',body:JSON.stringify({goals:{g1:{id:'g1',name:'write',kind:'timer',order:1,created:'2026-12-01',history:[{from:'2026-12-01',minutes:60,days:[0,6]}]},g2:{id:'g2',name:'study',kind:'check',order:0,created:'2026-12-01',history:[{from:'2026-12-01',minutes:0,days:[1]}]}},sessions:{s1:{id:'s1',goalId:'g1',start:Date.parse('2027-01-04T07:00:00+08:00'),end:Date.parse('2027-01-04T09:00:00+08:00'),updatedAt:1}},checks:{'g2|2027-01-04':{id:'g2|2027-01-04',goalId:'g2',date:'2027-01-04',done:true,updatedAt:5}},active:{},meta:{}})};
  const tick0=files['/tick.json'].body;
  const p=await device(b,T0);await setup(p,'Mo');A.equal((await p.pet()).status,'egg');
  await p.locator('.tick').first().click();A.equal((await p.pet()).form,'baby');
  await p.act('setup').click();await connect(p);A.ok(files['/hatch.json']);console.log('ok connect and first upload');
  /* second device picks the pet up without setting one up */
  const q=await device(b,T0);await connect(q);A.equal((await q.pet()).name,'Mo');if(await q.act('close').count())await q.act('close').click();
  await q.locator('.tick').nth(1).click();await q.act('act').first().click();await q.evaluate(()=>Sync.sync(true));
  await p.evaluate(()=>Sync.sync(true));A.equal(Object.values((await p.state()).logs).filter(x=>x.done).length,2);console.log('ok both devices share one pet');
  /* a race: both change before either syncs */
  await p.evaluate(()=>{const S=App.S;S.eggs[1]={...S.eggs[1],name:'Moe',updatedAt:Date.now()+5};App.save();});await q.evaluate(()=>{App.S.cares['clean|2027-01-04']={date:'2027-01-04',updatedAt:Date.now()};App.save();});
  await Promise.all([p.evaluate(()=>Sync.sync(true)),q.evaluate(()=>Sync.sync(true))]);await p.evaluate(()=>Sync.sync(true));await q.evaluate(()=>Sync.sync(true));
  for(const x of[p,q]){const s=await x.state();A.equal(s.eggs[1].name,'Moe');A.ok(s.cares['clean|2027-01-04']);}console.log('ok simultaneous changes both survive');
  /* tick link */
  const row=p.locator('[data-act=habit]').filter({hasText:'Deep writing'});await row.click();await p.selectOption('#h-tick','g1');await p.act('edsave').click();
  await p.waitForFunction(()=>Object.keys(App.S.ext).length>0);await p.evaluate(()=>App.refresh());
  A.equal(await p.evaluate(()=>App.R.pet.facts.meals),1);A.equal(files['/tick.json'].body,tick0);A.ok(writes.every(x=>x==='/hatch.json'));console.log('ok tick time feeds the pet; tick\'s file untouched after',writes.length,'uploads');
  const before=JSON.stringify(await p.state());await p.evaluate(async()=>{try{await Sync.begin('k','/tick.json','/tick.json');}catch(e){window.x=e.message;}});A.ok(await p.evaluate(()=>window.x));A.ok(await p.evaluate(()=>Sync.on),'a typo keeps the connection');A.equal(JSON.stringify(await p.state()),before);
  /* a third device with its own pet gets asked */
  const r=await device(b,T0);await setup(r,'Zed');await r.act('setup').click();await connect(r);await r.locator('[data-act=keep][data-v=dropbox]').click();await r.waitForFunction(()=>App.R.pet.name==='Moe');console.log('ok a second pet asks before replacing');
  /* share and reuse a setup */
  await r.act('setup').click();const[dl]=await Promise.all([r.waitForEvent('download'),r.act('expset').click()]);const txt=fs.readFileSync(await dl.path(),'utf8');A.ok(!/token|refresh|"r"|g1|logs|sessions|Moe/.test(txt),txt);
  const n=await device(b,T0);await n.setInputFiles('#file',{name:'s.json',mimeType:'application/json',buffer:Buffer.from(txt)});await n.waitForSelector('text=your habits');A.equal(await n.act('whabit').count(),4);await n.act('wnext').click();await n.act('wnext').click();await n.fill('#w-name','New');await n.act('wnext').click();A.equal((await n.pet()).name,'New');console.log('ok shared setup carries habits only');
  const evil=JSON.stringify({app:'hatch-setup',habits:[{name:'<img src=x onerror=window.pwn=1>',acts:['<b onclick=1>'],kind:'zz',freq:'weird'}],look:{shell:'red;}</style>',petColor:'javascript:1'}});await n.setInputFiles('#file',{name:'s.json',mimeType:'application/json',buffer:Buffer.from(evil)});await n.act('askyes').click();await n.act('close').click();await n.clock.runFor(600);A.ok(!(await n.evaluate(()=>window.pwn)));console.log('ok hostile setup file is harmless');
  /* backup restores */
  await n.act('setup').click();const[d2]=await Promise.all([n.waitForEvent('download'),n.act('expall').click()]);const bk=fs.readFileSync(await d2.path(),'utf8');A.ok(!/refresh/.test(bk));await n.act('over').click();await n.act('askyes').click();await n.waitForSelector('text=Start from');await n.setInputFiles('#file',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(bk)});await n.waitForFunction(()=>App.R.pet&&App.R.pet.name==='New');console.log('ok start over, then restore');
  /* pause, timer, buttons, pet leaving, dying, new egg */
  const z=await device(b,T0);await setup(z,'Ash');await z.act('btnA').click();await z.act('btnB').click();await z.act('btnB').click();A.equal(Object.values((await z.state()).logs).filter(l=>l.done).length,1);console.log('ok three buttons log a habit');
  await z.act('btnC').click();await z.act('timer').click();await z.clock.runFor(65e3);await z.evaluate(()=>App.refresh());A.match(await z.innerText('#say'),/Deep writing: 1m of 2h this week/);if(process.argv[2])await z.screenshot({path:process.argv[2]+'/timer.png'});await z.clock.fastForward(3600e3-65e3);await z.act('timer').click();A.equal(Object.values((await z.state()).sessions).length,1);
  await z.clock.fastForward(3600e3*24);await z.act('pause').click();await z.clock.fastForward(864e5*20);await z.evaluate(()=>App.refresh());A.equal((await z.pet()).status,'ok');await z.act('pause').click();
  for(let i=0;i<3;i++)await z.clock.fastForward(864e5*10);A.ok((await z.pet()).gone);await z.act('record').click();console.log(await z.locator('.story').innerText());await z.act('close').click();await z.act('newegg').click();await z.fill('#eggname','Two');await z.act('eggyes').click();A.equal((await z.pet()).name,'Two');console.log('ok pause holds, neglect kills, new egg starts');
  /* catching it at something */
  {const c=await p.evaluate(()=>{const D0=Date.now(),b=JSON.stringify(App.S);let n=0;const M=Moments,k=App.S.root.id+App.R.pet.n;for(let m=480;m<1200;m++)if(M.at(Engine.hash,k,App.today(),m,App.R.pet.form)){n=m;break;}return{n,b};});
  if(c.n){const v=await device(b,T0);await v.evaluate(s=>{App.S=JSON.parse(s);App.save();},c.b);await v.clock.setFixedTime(new Date(Date.parse('2027-01-04T00:00:00+08:00')+c.n*6e4));await v.evaluate(()=>App.refresh());console.log('  caught:',await v.innerText('#say'));A.match(await v.innerText('#say'),/^Moe (is|dozed|made)/);A.equal(await v.evaluate(()=>JSON.stringify(App.S)),c.b);await v.context().close();}console.log('ok small moments change nothing');}
  /* retire and bring back */
  {const row=()=>p.locator('[data-act=habit]').filter({hasText:'Move'}),old=await p.evaluate(()=>JSON.stringify(Object.values(App.S.habits).find(h=>h.name==='Move').history.at(-1)));if(await p.act('close').count())await p.act('close').click();await p.act('setup').click();const n=await p.act('habit').count();await row().click();await p.act('edgone').click();await p.act('askyes').click();A.equal(await p.act('habit').count(),n-1);
  if(process.argv[2])await p.screenshot({path:process.argv[2]+'/retired.png'});await p.act('back').click();A.equal(await p.act('habit').count(),n);A.equal(await p.act('back').count(),0);const now=await p.evaluate(()=>Object.values(App.S.habits).find(h=>h.name==='Move').history.at(-1));A.deepEqual({...now,from:0,on:0},{...JSON.parse(old),from:0,on:0});console.log('ok habits retire and come back');
  await p.locator('[data-act=habit][data-h=""]').click();await p.locator('#h-name').pressSequentially('Long run');A.match(await p.innerText('#hint'),/big one: 1x a week, big meal/);A.equal(await p.locator('[data-k=freq][data-v=daily]').getAttribute('aria-pressed'),'true','only a suggestion');if(process.argv[2])await p.screenshot({path:process.argv[2]+'/hint.png'});
  await p.act('useguess').click();A.equal(await p.locator('[data-k=role][data-v=meal]').getAttribute('aria-pressed'),'true');A.equal(await p.inputValue('#h-name'),'Long run');A.match(await p.innerText('#hint'),/Good fit/);await p.act('edcancel').click();{const stamp=await p.evaluate(()=>Math.max(...Object.values(App.S.habits).map(h=>h.updatedAt)));for(let i=0;i<40&&!files['/hatch.json'].body.includes(stamp);i++){await p.evaluate(()=>Sync.sync(true));await p.waitForTimeout(100);}A.ok(files['/hatch.json'].body.includes(stamp),'synced');}console.log('ok suggests from the name');}
  /* test mode: a sandbox that can't reach the real pet */
  const real=JSON.stringify(await p.state()),nw=writes.length,lab=(k,v)=>p.locator(`[data-act=lab][data-k=${k}]`+(v===undefined?'':`[data-v="${v}"]`)).first().click();
  const open=async()=>{if(await p.act('close').count())await p.act('close').click();await p.act('setup').click();await Promise.all([p.waitForEvent('load'),p.act('labgo').click()]);await p.waitForSelector('#lab');};
  await open();A.equal(await p.evaluate(()=>Sync.on),false);
  for(const[v,w]of[['sick','sick'],['away','away'],['ok','ok'],['egg','egg']]){await lab('stage',v);A.equal((await p.pet()).status,w,v);}
  await lab('stage','dead');A.equal(await p.evaluate(()=>App.R.waiting.cause),'neglect');await lab('stage','retired');A.equal(await p.evaluate(()=>App.R.waiting.cause),'retired');
  await lab('stage','ok');const d0=await p.evaluate(()=>App.today());await lab('skip',7*864e5);A.equal(await p.evaluate(d=>Engine.diff(d,App.today()),d0),7);A.equal((await p.pet()).status,'ok');
  await lab('fill','none');await lab('skip',7*864e5);A.notEqual((await p.pet()).status,'ok');await lab('stage','ok');
  await p.selectOption('[data-lab=form]','scruffy');A.equal((await p.pet()).form,'scruffy');await p.selectOption('[data-lab=form]','');await lab('night');A.match(await p.innerText('#say'),/asleep/);
  if(process.argv[2]){await p.evaluate(()=>document.activeElement.blur());await p.screenshot({path:process.argv[2]+'/lab.png',fullPage:true});}
  A.equal(JSON.stringify(await p.state()),real);
  await Promise.all([p.waitForEvent('load'),lab('leave')]);await p.waitForFunction(()=>window.App&&App.R&&App.R.pet);A.equal(await p.locator('#lab').count(),0);A.equal((await p.pet()).name,'Moe');A.ok(await p.evaluate(()=>Sync.on));
  const S1=JSON.parse(real),S2=await p.state();A.deepEqual([S2.logs,S2.sessions,S2.eggs,S2.habits],[S1.logs,S1.sessions,S1.eggs,S1.habits]);A.equal(writes.length,nw);console.log('ok test mode bends time and leaves the real pet alone');
  A.deepEqual(errs,[]);await b.close();srv.close();console.log('all good');
})().catch(e=>{console.error(e);process.exit(1);});
