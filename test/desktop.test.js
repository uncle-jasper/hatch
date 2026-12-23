/* runs the real desktop app on a virtual screen. run: xvfb-run -a node test/desktop.test.js */
const{_electron}=require('playwright'),A=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hatch-')),out=process.argv[2];
  const go=()=>_electron.launch({executablePath:require('electron'),args:['--no-sandbox','--user-data-dir='+dir,path.join(__dirname,'..')],env:{...process.env,HATCH_TEST:'1'}});
  let app=await go();const errs=[];
  const wins=async()=>{for(let i=0;i<60;i++){const w=app.windows();const a=w.find(x=>x.url().endsWith('pet.html')),b=w.find(x=>x.url().endsWith('index.html'));if(a&&b)return[a,b];await wait(100);}throw new Error('windows did not open');};
  let[pet,panel]=await wins();for(const w of[pet,panel])w.on('pageerror',e=>errs.push(e.message));
  const peek=()=>app.evaluate(()=>{const p=global.hatch.peek(),w=global.hatch.wins();return{...p,pet:w.pet.isVisible(),panel:w.panel.isVisible(),b:w.pet.getBounds(),top:w.pet.isAlwaysOnTop()};});
  const mode=m=>app.evaluate((_,m)=>global.hatch.mode(m),m);
  await panel.waitForSelector('text=Start from');await wait(500);let s=await peek();A.ok(s.panel,'setup opens on first run');A.ok(!s.pet,'no pet until there is one');
  await panel.locator('[data-act=wnext]').click();await panel.locator('[data-act=wnext]').click();await panel.locator('[data-act=wnext]').click();await panel.fill('#z-bed','23:59');await panel.fill('#z-wake','00:00');await panel.locator('[data-act=wnext]').click();await panel.fill('#w-name','Mo');await panel.locator('[data-k=petMode][data-v=pick]').click();await panel.locator('[data-act=wnext]').click();await wait(600);
  s=await peek();A.ok(!s.pet);A.ok(await panel.locator('#letout').isHidden(),'an unhatched egg stays in');console.log('ok starts inside the device');
  await panel.locator('.tick').first().click();await wait(4500);await panel.evaluate(()=>App.refresh());await wait(300);s=await peek();A.ok(!s.pet,'hatched, still in the egg');const ink=()=>panel.evaluate(()=>{const c=document.querySelector('#lcd'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<90)n++;return n;});const full=await ink();
  await panel.locator('#letout').click();await wait(400);s=await peek();A.ok(s.pet&&s.top);const x0=s.x;await wait(300);A.equal(await panel.innerText('#letout'),'call it back');A.notEqual(await ink(),full);if(out)await panel.screenshot({path:out+'/d-out.png'});console.log('ok let out: on the desktop, gone from the egg');await wait(3500);
  s=await peek();A.equal(s.st.form,'baby');A.notEqual(s.x,x0);const x1=s.x;A.ok(await pet.locator('#b').isHidden(),'no bubble when it has nothing to say');console.log('ok hatched and wandering',Math.round(x0),'to',Math.round(x1),'window',s.b.width+'x'+s.b.height);
  await panel.evaluate(()=>{const S=App.S,E=Engine;for(const h of Object.values(S.habits))h.history[0].from=E.add(App.today(),-60);S.eggs[1].start=E.add(App.today(),-60);S.settings.rules[0].from=E.add(App.today(),-60);for(let i=1;i<60;i++){const d=E.add(App.today(),-i);for(const h of Object.values(S.habits)){if(h.history[0].log==='check')S.logs[h.id+'|'+d]={hid:h.id,date:d,done:true,updatedAt:1};else S.sessions['z'+i]={hid:h.id,days:{[d]:36e5},updatedAt:1};}S.cares['clean|'+d]={date:d,updatedAt:1};}App.save();});
  await mode('chase');await wait(5000);s=await peek();const c=await app.evaluate(({screen})=>screen.getCursorScreenPoint());A.ok(Math.hypot(c.x-s.x-40,c.y-s.y-40)<130,'near the cursor');console.log('ok chases the cursor');
  const acts=new Set();for(let i=0;i<12;i++){acts.add((await peek()).act);await wait(60);}   // it may already have cheered, so drive each one
  const show=async n=>{await app.evaluate((_,n)=>global.hatch.play(n),n);await wait(n==='cheer'?380:260);if(out)await pet.screenshot({path:out+'/act-'+n+'.png',omitBackground:true});A.equal((await peek()).act,n);};
  await mode('corner');await wait(4500);await show('nap');await wait(1000);A.equal((await peek()).act,'nap','sleeps on while the cursor is away');for(const n of['yawn','look','hop','tap','cheer'])await show(n);await wait(2600);const seen=new Set();for(let i=0;i<60;i++){seen.add((await peek()).act);await wait(100);}A.ok([...seen].some(Boolean),'fidgets by itself');console.log('ok fidgets in the corner:',[...seen].filter(Boolean).join(' '));
  await mode('chase');let got=false;for(let i=0;i<110&&!got;i++){got=(await peek()).act==='cheer';await wait(80);}A.ok(got,'cheers when it gets there');console.log('ok celebrates catching the cursor');
  if(out)await pet.screenshot({path:out+'/d-chase.png'});
  await mode('wander');await panel.locator('[data-act=timer]').click();await wait(5000);s=await peek();const a=await app.evaluate(({screen})=>screen.getPrimaryDisplay().workArea);A.ok(s.st.work);A.ok(Math.abs(s.x-(a.x+a.width-88))<8);const px=s.x;await wait(900);A.equal((await peek()).x,px);console.log('ok timer sends it to the corner to work, and it stays');
  if(out)await pet.screenshot({path:out+'/d-work.png'});
  await panel.locator('[data-act=timer]').click();
  await panel.evaluate(()=>{const h=Object.values(App.S.habits).find(h=>h.name==='Move'),n=new Date();h.remind=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');App.save();});await wait(600);s=await peek();A.equal(s.st.bubble,'Move?');A.equal(s.b.width,220);if(out)await pet.screenshot({path:out+'/d-say.png'});
  await panel.evaluate(()=>{App.L.said.at=0;App.refresh();});await wait(400);s=await peek();A.equal(s.st.bubble,null);A.equal(s.b.width,80);await panel.evaluate(()=>App.refresh());A.equal((await peek()).st.bubble,null);console.log('ok one reminder bubble, then quiet');
  await app.evaluate(()=>global.hatch.wins().panel.close());A.ok(!(await peek()).panel);await pet.mouse.click(40,40);await wait(400);A.ok((await peek()).panel);console.log('ok clicking it opens the device, closing only hides it');
  await panel.locator('#letout').click();await wait(300);A.ok(!(await peek()).pet);if(out)await panel.screenshot({path:out+'/d-in.png'});await panel.locator('#letout').click();await mode('corner');await wait(300);A.ok((await peek()).pet);console.log('ok called back in, and out again');
  const bad=await panel.evaluate(()=>desk.fetch('https://example.com/',{headers:{},body:''}).then(()=>'went',e=>'refused'));A.equal(bad,'refused');console.log('ok only dropbox can be reached');
  if(out)await panel.screenshot({path:out+'/d-panel.png'});
  await panel.locator('[data-act=setup]').click();await panel.locator('[data-act=labgo]').click();await panel.waitForSelector('#lab');await panel.locator('[data-act=lab][data-k=say]').click();await wait(300);s=await peek();A.equal(s.st.bubble,'hello!');
  await panel.selectOption('[data-lab=form]','mind');await wait(300);A.equal((await peek()).st.form,'mind');await panel.locator('[data-act=lab][data-k=leave]').click();await panel.waitForSelector('#lab',{state:'detached'});await wait(500);A.notEqual((await peek()).st.bubble,'hello!');console.log('ok test mode works on the desktop');
  await app.close();app=await go();[pet,panel]=await wins();await wait(900);s=await peek();A.equal(s.mode,'corner');A.ok(s.out&&s.pet);A.equal(s.st.name,'Mo');A.ok(!s.panel);console.log('ok remembers everything after a restart');
  A.deepEqual(errs,[]);await app.close();fs.rmSync(dir,{recursive:true,force:true});console.log('all good');
})().catch(e=>{console.error(e);process.exit(1);});
