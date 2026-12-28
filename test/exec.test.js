/* executive mode: the same habits with no trace of the pet. run: node test/exec.test.js [folder for pictures] */
const K=require('./kit'),{A,srv,errs}=K,OUT=process.argv[2];
const PET=/\bpet\b|hatch|heart|meal|feast|feeds|plays with|hungry|egg|album|postcard|mess\b|Mo\b|bedtime|difficulty|lifetime/i;
(async()=>{await K.open();const b=await K.chromium.launch(),p=await K.device(b,'2027-01-08T09:00');p.setDefaultTimeout(5000);
  const shot=async n=>{if(OUT)await p.screenshot({path:`${OUT}/ex-${n}.png`});},plain=()=>p.innerText('#plain'),q=s=>p.locator('#plain '+s),wide=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  await K.setup(p,'Mo');await p.waitForTimeout(100);if(await p.act('close').count())await p.act('close').first().click();
  await p.evaluate(()=>{const S=App.S,ids=Object.keys(S.habits);ids.slice(4).forEach(i=>delete S.habits[i]);const mk=(i,n,e)=>{S.habits[i]={id:i,name:n,acts:[],remind:'',link:null,updatedAt:1,history:[{from:'2027-01-01',role:'feed',kind:'mind',...e}]};};for(const i in S.habits)delete S.habits[i];
    mk('a','Study',{log:'check',freq:'daily'});mk('b','Reading',{log:'timer',freq:'daily',minutes:35});mk('c','Exercise',{log:'check',freq:'daily',role:'play',kind:'body'});mk('d','Writing',{log:'timer',freq:'total',minutes:120,role:'meal',kind:'craft'});mk('e','Budget',{log:'check',freq:'days',days:[0]});
    const g=Object.values(S.eggs)[0];g.start='2027-01-01';for(let i=1;i<8;i++)for(const h of['a','c'])S.logs[h+'|2027-01-0'+i]={hid:h,date:'2027-01-0'+i,done:true,at:Date.parse('2027-01-0'+i+'T10:00:00+08:00'),updatedAt:1};
    S.sessions.x={id:'x',hid:'b',start:Date.now()-36*6e4,end:Date.now(),days:{'2027-01-08':36*6e4},updatedAt:1};S.sessions.y={id:'y',hid:'d',start:Date.now()-864e5,end:Date.now()-864e5+80*6e4,days:{'2027-01-07':80*6e4},updatedAt:1};App.save();});
  /* on, from setup: the pet is gone, from the title down */
  await p.act('setup').last().click();await p.act('plain','[data-v="1"]').click();await shot('0');
  for(const s of['#device','#say','#list','#foot','#letout'])A.equal(await p.locator(s).isVisible(),false,s);A.equal(await p.title(),'Habits');
  let t=await plain();A.match(t,/Friday/);A.match(t,/1 of 3 done/);A.match(t,/This week[\s\S]*1h 20m of 2h/);A.match(t,/Not due today/);A.ok(!PET.test(t),t);
  /* one press does what it says, and the pet hears about it */
  await q('.c[data-h=a]').click();await p.waitForTimeout(50);A.match(await plain(),/2 of 3 done/);A.equal(await p.evaluate(()=>App.S.logs['a|2027-01-08'].done),true);A.equal(await p.evaluate(()=>document.activeElement.dataset.h),'a','the keyboard stays put');
  await q('.c[data-h=a]').click();A.match(await plain(),/1 of 3 done/);await q('.c[data-h=a]').click();
  A.match(await plain(),/1 thing to clear/,'a mess is a line of its own');A.ok(!/clear/i.test(await q('.rs').first().innerText()));await shot('list');
  await q('[data-act=tidy]').click();A.ok(!/to clear/.test(await plain()));A.equal(await p.evaluate(()=>App.R.pet.poops.length),0);
  /* the timer: a clock, a bar, what's left, and past the target */
  await q('.c[data-h=d]').click();await p.clock.runFor(9*6e4+24900);A.match(await q('.big').innerText(),/^9:2[345]$/);t=await q('.now').innerText();A.match(t,/1h 29m of 2h/);A.match(t,/31m to go/);A.ok(!/of 2h/.test(await q('.r',{}).filter({hasText:'Writing'}).innerText()),'said once');await shot('timer');
  await p.emulateMedia({colorScheme:'dark'});await p.waitForTimeout(50);await shot('dark');await p.emulateMedia({colorScheme:'light'});
  await p.clock.fastForward(32*6e4);await p.clock.runFor(16e3);A.match(await q('.now').innerText(),/Target met/);A.match(await plain(),/2 of 3 done/);A.ok(await q('.r').filter({hasText:'Writing'}).evaluate(x=>x.classList.contains('hit')&&!!x.querySelector('svg')),'its check comes at the target');await q('.stop').click();A.equal(await q('.w:not(.bye)').count(),0);await q('.bye').waitFor({state:'detached'});A.match(await plain(),/2h 0[12]m of 2h/);await shot('met');
  /* a finished one opens its time, and can go on from there */
  await q('.c[data-h=b]').click();t=await p.innerText('#card');A.match(t,/36m/);A.ok(!PET.test(t),t);await shot('time');await p.act('startnow').click();A.equal(await p.evaluate(()=>App.S.active.hid),'b');await p.clock.runFor(2e4);await q('.stop').click();
  /* earlier days */
  await q('nav button').first().click();A.match(await plain(),/Thursday[\s\S]*Yesterday, 2 of 3|Thursday[\s\S]*Yesterday, \d of \d/);await shot('yesterday');await q('nav button').last().click();
  /* progress, settings and the editor */
  await q('[data-act=progress]').click();t=await p.innerText('#card');A.ok(!PET.test(t),t);await shot('progress');await p.act('close').first().click();
  await q('footer [data-act=setup]').last().click();t=await p.innerText('#card');A.ok(!PET.test(t),t);if(OUT){await p.setViewportSize({width:375,height:1500});await shot('settings');await p.setViewportSize({width:375,height:720});}
  for(const[h,x]of[['a',0],['b',1],['d',3]]){await p.locator('#card [data-act=habit]').nth(x).click();t=await p.innerText('#card');A.ok(!PET.test(t),h+t);if(h==='b')await shot('edit');await p.act('edcancel').click();}
  await p.locator('#card [data-act=habit]').last().click();await p.fill('#h-name','Stretching');A.ok(!PET.test(await p.innerText('#card')));await p.act('edsave').click();A.match(await p.innerText('#card'),/Stretching/);await p.act('close').first().click();A.match(await plain(),/Stretching/);
  /* nothing is redrawn when nothing changed */
  await p.evaluate(()=>{window.n=0;new MutationObserver(m=>{n+=m.length;}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true});window.d=0;const f=CanvasRenderingContext2D.prototype.fillRect;CanvasRenderingContext2D.prototype.fillRect=function(){d++;return f.apply(this,arguments);};});await p.clock.runFor(6e4);A.deepEqual(await p.evaluate(()=>[n,d]),[0,0],'still for a whole minute');
  /* sounds: soft, only when something is done, and the sound system goes back to sleep */
  const heard=await p.evaluate(()=>{const o=[];window.AudioContext=class{constructor(){this.currentTime=0;this.state='running';this.destination={};}createOscillator(){const x={type:'sine',frequency:{},connect:y=>y,start(){o.push(x.type+x.frequency.value);},stop(){}};return x;}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect:y=>y};}resume(){}suspend(){o.push('sleep');}};window.o=o;const S=App.S;S.settings.look={...App.look(),sound:true};const z=Object.values(S.habits).find(h=>h.name==='Stretching');S.logs[z.id+'|2027-01-08']={hid:z.id,date:'2027-01-08',done:true,at:Date.now(),updatedAt:1};App.save();return 1;});A.ok(heard);
  await q('.c[data-h=c]').click();await p.clock.runFor(4e3);A.deepEqual((await p.evaluate(()=>o)).filter(x=>x!=='sleep'),['sine1568','sine4320','sine1568','sine1568','sine1568'],'the last of the day');
  /* the last one ripples, the others don't, undoing is quiet, and nothing moves on another day or by itself */
  const cls=h=>q(`.c[data-h=${h}]`).evaluate(x=>x.parentNode.className);A.match(await cls('c'),/hit last/);await p.evaluate(()=>{o.length=0;});await q('.c[data-h=c]').click();A.ok(!/hit/.test(await cls('c')));A.deepEqual((await p.evaluate(()=>o)).filter(x=>x!=='sleep'),[]);
  await q('.c[data-h=a]').click();await q('.c[data-h=a]').click();A.match(await cls('a'),/hit/);A.ok(!/last/.test(await cls('a')));A.deepEqual((await p.evaluate(()=>o)).filter(x=>x!=='sleep'),['sine1175','sine3240']);
  await q('nav button').first().click();A.equal(await q('.hit').count(),0);await q('nav button').last().click();A.equal(await q('.hit').count(),0);
  await p.emulateMedia({reducedMotion:'reduce'});await q('.c[data-h=c]').click();A.equal(await q('.c[data-h=c]').evaluate(x=>getComputedStyle(x).animationName),'none');await p.emulateMedia({reducedMotion:'no-preference'});
  await p.evaluate(()=>{o.length=0;delete App.S.sessions.x;App.save();});await q('.c[data-h=b]').click();await p.clock.runFor(2e4);await q('.stop').click();await p.clock.runFor(3e3);A.deepEqual(await p.evaluate(()=>o.filter(x=>x!=='sleep')),[],'stopping short is silent');await q('.n[data-h=b]').click();await p.locator('#card [data-m="45"]').click();await p.act('close').first().click();A.equal(await p.evaluate(()=>o.filter(x=>x!=='sleep')[0]),'sine1568','time added by hand can finish the day too');
  A.equal(await p.evaluate(()=>document.documentElement.style.getPropertyValue('--shell')),'');
  /* narrow, sideways, and after a reload it's still on, with no flash of the pet */
  for(const[w,h]of[[288,600],[320,568],[812,375],[1100,800]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(40);A.ok(await wide()<=0,w+' fits');await shot('w'+w);}
  await p.setViewportSize({width:375,height:720});await p.reload({waitUntil:'commit'});await p.waitForSelector('#shell',{state:'attached'});A.equal(await p.locator('#device').isVisible(),false,'no flash');await p.waitForFunction(()=>window.App&&App.R);A.match(await plain(),/Friday/);
  /* and back, by the keyboard and from settings */
  await p.keyboard.press('Control+.');A.equal(await p.locator('#device').isVisible(),true);A.equal(await p.title(),'hatch');A.equal(await p.innerText('#plain'),'');await shot('back');await p.keyboard.press('Control+.');await q('footer [data-act=setup]').last().click();await p.act('plain','[data-v="0"]').click();A.equal(await p.locator('#lcd').isVisible(),true);A.ok(await p.evaluate(()=>App.R.pet.name==='Mo'));
  A.deepEqual(errs,[]);await b.close();srv.close();console.log('all good');process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
