/* executive mode on the desktop: no pet, no name, a plain icon and menu, and it's remembered. run: xvfb-run -a node test/plain.test.js [pictures] */
const{_electron}=require('playwright'),A=require('assert'),fs=require('fs'),os=require('os'),path=require('path'),OUT=process.argv[2];
const wait=ms=>new Promise(r=>setTimeout(r,ms)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'hatch-'));
const until=async(f,n=60)=>{for(let i=0;i<n;i++){if(await f())return;await wait(100);}A.fail('never: '+f);};
async function go(){const app=await _electron.launch({executablePath:require('electron'),args:['--no-sandbox','--user-data-dir='+dir,path.join(__dirname,'..')],env:{...process.env,HATCH_TEST:'1'}});let p;for(let i=0;i<80&&!p;i++){p=app.windows().find(x=>x.url().endsWith('index.html'));await wait(100);}await p.waitForFunction(()=>window.App&&App.E);
  return{app,p,look:()=>app.evaluate(()=>{const w=hatch.wins();return{title:w.panel.getTitle(),pet:w.pet.isVisible(),tree:w.tree.isVisible(),mess:w.mess.isVisible(),out:hatch.peek().out,menu:hatch.menu().items.map(i=>i.label).filter(Boolean)};})};}
(async()=>{let{app,p,look}=await go();await p.waitForSelector('text=Start with');for(let i=0;i<4;i++)await p.locator('[data-act=wnext]').click();await p.fill('#w-name','Mo');await p.locator('[data-act=wnext]').click();await wait(200);
  await p.evaluate(()=>{const g=Object.values(App.S.eggs)[0],d=App.today();g.start=App.E.add(d,-9);const S=App.S;S.settings.sleep={bed:'03:00',wake:'03:01',bedWe:'03:00',wakeWe:'03:01'};for(const h in S.habits)S.habits[h].history[0].from=g.start;for(let i=0;i<9;i++)for(const h in S.habits)S.logs[h+'|'+App.E.add(g.start,i)]={hid:h,date:App.E.add(g.start,i),done:true,at:Date.now()-864e5*(9-i),updatedAt:1};App.save();});
  await p.evaluate(()=>App.close());await app.evaluate(()=>hatch.out(true));await until(async()=>(await look()).pet);let q=await look();A.ok(q.menu.includes('Executive mode')&&q.menu.some(x=>/Mo/.test(x)));
  /* a right-click in the window: the same menu without 'open', and cut and paste in a text field */
  const right=async(sel)=>{await app.evaluate(({Menu})=>{global.popped=null;if(!global.pop0){global.pop0=Menu.prototype.popup;Menu.prototype.popup=function(){global.popped=this.items.map(i=>i.label||i.role).filter(Boolean);};}});await p.locator(sel).first().click({button:'right'});await until(()=>app.evaluate(()=>!!global.popped));return app.evaluate(()=>global.popped);};
  let r=await right('.hab');A.ok(r.includes('Executive mode')&&r.includes('Chase the cursor')&&!r.some(x=>/^Open/.test(x)),r.join());
  await p.evaluate(()=>App.act.setup());await p.evaluate(()=>{const i=document.createElement('input');i.id='zz';document.querySelector('#card').prepend(i);});r=await right('#zz');A.ok(/paste/i.test(r.join())&&!/Executive/.test(r.join()),r.join());await p.evaluate(()=>App.close());
  /* on: from the menu, with the pet out and about */
  await app.evaluate(()=>hatch.menu().items.find(i=>i.label==='Executive mode').click());await until(async()=>!(await look()).pet&&(await look()).title==='Habits');q=await look();A.deepEqual([q.tree,q.mess],[false,false]);A.equal(q.menu[0],'Open');A.ok(!/Mo|egg|Hatch|Wander|cursor|timer|Clean/.test(q.menu.join()),q.menu.join());A.ok(q.menu.includes('Classic look'));
  A.equal(JSON.parse(fs.readFileSync(path.join(dir,'desktop.json'))).plain,true);A.ok(await p.locator('#plain').isVisible());await wait(200);if(OUT)await p.screenshot({path:OUT+'/plain-desk.png'});
  r=await right('#plain');A.ok(r.includes('Classic look')&&!/Mo|egg|Hatch|Wander|cursor|Open/.test(r.join()),r.join());
  /* a reminder is a small card of its own, in the corner, that never takes the keyboard. one at a time, once a day */
  await app.evaluate(({powerMonitor})=>{global.idle=0;powerMonitor.getSystemIdleTime=()=>global.idle;const o=global.setInterval;global.setInterval=(f,ms)=>o(f,ms===2000?50:ms);});
  const card=()=>app.evaluate(({BrowserWindow,screen})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('note.html'));if(!w||!w.isVisible())return null;const b=w.getBounds(),a=screen.getPrimaryDisplay().workArea;return{corner:a.x+a.width-b.x-b.width<=8&&a.y+a.height-b.y-b.height<=8,focus:w.isFocusable(),top:w.isAlwaysOnTop()};});
  const page=()=>app.windows().find(x=>x.url().endsWith('note.html')),text=()=>page().locator('#t').innerText(),up=()=>until(async()=>!!await card()),down=()=>until(async()=>!await card());
  const due=(names,o)=>p.evaluate(([names,o])=>{const S=App.S,n=new Date(),at=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'),t=App.today();Object.values(S.habits).forEach((h,i)=>{S.habits[h.id]={...h,name:names[i]||h.name,remind:i<names.length?at:'',history:[{...h.history[0],freq:'daily',log:'check'}]};});for(const k in S.logs)if(k.endsWith(t))delete S.logs[k];App.L.said=null;Object.assign(S.active,{hid:null},o||{});App.save();App.refresh();},[names,o]);
  const long='Write '+'a very long name '.repeat(3);
  await app.evaluate(()=>{global.idle=999;hatch.wins().panel.hide();});await due(['Read <b>x</b>',long.trim().slice(0,40)]);await up();A.deepEqual(await card(),{corner:true,focus:false,top:true});await until(async()=>(await text())==='Read <b>x</b>');
  if(OUT)for(const c of['light','dark']){await page().emulateMedia({colorScheme:c});await page().screenshot({path:OUT+'/note-'+c+'.png',omitBackground:true});}
  await wait(2600);await p.evaluate(()=>App.refresh());A.ok(await card(),'nobody there: it waits');A.equal(await text(),'Read <b>x</b>');
  await app.evaluate(()=>{global.idle=0;});await until(async()=>{const q=page();return q&&/^Write/.test(await text().catch(()=>''));});A.ok(await page().evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#x').getBoundingClientRect().right<=innerWidth-10),'a long name fits');
  await page().locator('#x').click().catch(e=>{if(!/closed/.test(e.message))throw e;});await down();await p.evaluate(()=>App.refresh());await wait(300);A.equal(await card(),null,'once a day');A.equal(await app.evaluate(()=>hatch.wins().panel.isVisible()),false);
  await app.evaluate(()=>{global.idle=999;});
  /* gone when it's done, and a click opens the list */
  await app.evaluate(()=>hatch.fresh());await due(['Walk']);await up();await p.evaluate(()=>{const h=Object.values(App.S.habits)[0],d=App.today();App.S.logs[h.id+'|'+d]={hid:h.id,date:d,done:true,at:Date.now(),updatedAt:Date.now()};App.save();});await down();
  await app.evaluate(()=>hatch.fresh());await due(['Walk']);await up();await page().locator('#t').click().catch(e=>{if(!/closed/.test(e.message))throw e;});await down();await until(()=>app.evaluate(()=>hatch.wins().panel.isVisible()));
  /* never while a timer runs */
  await app.evaluate(()=>hatch.fresh());const id=await p.evaluate(()=>Object.keys(App.S.habits)[1]);await due(['Walk'],{hid:id,start:Date.now()});await wait(500);A.equal(await card(),null);await due([]);
  /* the windows taskbar button: its icon is a real file, and it follows the look */
  const bar=await app.evaluate(({app},[])=>{const w=hatch.wins().panel,o=[],p=process.platform;w.setAppDetails=x=>o.push(x);Object.defineProperty(process,'platform',{value:'win32'});hatch.dress();Object.defineProperty(process,'platform',{value:p});return o[0];},[]);
  A.equal(bar.relaunchDisplayName,'Habits');A.ok(bar.appIconPath.startsWith(dir)&&!/hatch/i.test(bar.appId+path.basename(bar.appIconPath)));A.deepEqual(fs.readFileSync(bar.appIconPath),fs.readFileSync(path.join(__dirname,'../desktop/plain.ico')));
  /* quitting and starting again: still on, from the first moment */
  await app.close();({app,p,look}=await go());q=await look();A.equal(q.title,'Habits');A.equal(q.pet,false);A.ok(!/Mo|Hatch/.test(q.menu.join()));
  /* and off again: it comes straight back out, where it was */
  await app.evaluate(()=>hatch.menu().items.find(i=>i.label==='Classic look').click());await until(async()=>(await look()).pet);q=await look();A.equal(q.title,'Hatch');A.ok(q.out);await app.close();fs.rmSync(dir,{recursive:true,force:true});console.log('all good');process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
