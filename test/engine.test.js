const test=require('node:test'),A=require('node:assert/strict');
const E=require('../web/engine.js'),ST=[...require('../web/starters.js')].sort((a,b)=>(b.id==='writer')-(a.id==='writer'));
const at=(d,h=12)=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x,h).getTime();};
let u=1;
function mk(hs,start='2027-01-01',o={}){const S=E.norm({root:{id:'r1',at:1},settings:{rules:[{from:start,diff:o.diff||'classic',life:o.life||'quarter',v:o.v||5}]}});
  hs.forEach((h,i)=>{const id='h'+i;S.habits[id]={id,name:h.name,acts:h.acts||[],order:i,history:[E.cleanEntry({...h,from:start},start)],updatedAt:u++};});
  S.eggs[1]={start,name:'Mo',updatedAt:u++};return S;}
const check=(S,h,d,done=true)=>S.logs[h+'|'+d]={hid:h,date:d,done,at:at(d,8),updatedAt:u++};
const time=(S,h,d,min)=>{const id='s'+u;S.sessions[id]={id,hid:h,start:at(d,9),end:at(d,9)+min*6e4,days:{[d]:min*6e4},updatedAt:u++};};
const clean=(S,d,on=d)=>S.cares['clean|'+d]={date:on,updatedAt:u++};
function doDay(S,d){for(const h of E.habits(S)){const e=E.entry(h,d);if(!e)continue;
  if(e.freq==='total'){if(E.dow(d)===6)time(S,h.id,d,e.minutes);}
  else if(e.freq==='times'){if(((E.dow(d)+6)%7)<e.times)e.log==='timer'?time(S,h.id,d,e.minutes):check(S,h.id,d);}
  else if(E.dueOn(e,d))e.log==='timer'?time(S,h.id,d,e.minutes):check(S,h.id,d);}clean(S,d);}
const range=(S,a,b)=>{for(let d=a;d<=b;d=E.add(d,1))doDay(S,d);};
const see=(S,d,h=20)=>E.run(S,at(d,h),d);
const W=ST[0].habits;

test('a perfect quarter retires happy with an all-rounder and a story',()=>{
  const S=mk(W);range(S,'2027-01-01','2027-03-31');
  const r=see(S,'2027-04-01');A.equal(r.pet,null);A.equal(r.album.length,1);
  const p=r.album[0];A.equal(p.cause,'retired');A.equal(p.ended,'2027-03-31');A.equal(p.adult,'allround');A.equal(p.log.sick,0);A.equal(p.log.mealsMissed,0);
  A.equal(p.log.habits.h0.done,90);console.log(p.story.join('\n'));
});
test('every starter survives a perfect quarter',()=>{for(const s of ST.slice(0,4)){const S=mk(s.habits);range(S,'2027-01-01','2027-03-31');const p=see(S,'2027-04-01').album[0];A.equal(p.cause,'retired',s.id);A.equal(p.log.sick,0,s.id);A.equal(p.adult!=='scruffy',true,s.id);}});
test('one missed day costs one heart each, no illness',()=>{
  const S=mk(W);range(S,'2027-01-01','2027-01-11');const p=see(S,'2027-01-13').pet;   // 12th missed
  A.equal(p.feed,3);A.equal(p.play,3);A.equal(p.status,'ok');});
test('today: gains show at once, nothing is lost before midnight',()=>{
  const S=mk(W);range(S,'2027-01-01','2027-01-11');let p=see(S,'2027-01-13').pet;A.equal(p.feed,3);
  check(S,'h0','2027-01-13');p=see(S,'2027-01-13').pet;A.equal(p.feed,4);A.equal(p.play,3);});
test('missed writing week costs a heart each and a mistake; first partial week is free',()=>{
  const S=mk(W);for(let d='2027-01-01';d<='2027-01-10';d=E.add(d,1)){check(S,'h0',d);check(S,'h1',d);clean(S,d);}
  let p=see(S,'2027-01-04').pet;A.equal(p.mistakes,0);
  p=see(S,'2027-01-11').pet;A.equal(p.mistakes,1);A.equal(p.log.mealsMissed,1);});
test('writing split over the week still counts, and pays out the day it is met',()=>{
  const S=mk(W);time(S,'h2','2027-01-05',60);A.equal(see(S,'2027-01-05').pet.facts.meals,0);time(S,'h2','2027-01-07',60);
  const p=see(S,'2027-01-07').pet;A.equal(p.facts.meals,1);A.equal(p.feed,4);});
test('neglect: sick, leaves, comes back',()=>{
  const S=mk(W);let seen=[];for(let d='2027-01-01';d<='2027-01-20';d=E.add(d,1)){const r=see(S,d);seen.push(d.slice(8)+':'+(r.pet?r.pet.status:'dead'));}
  console.log(seen.join(' '));A.ok(seen.some(x=>/sick/.test(x))&&seen.some(x=>/away/.test(x))&&/dead/.test(seen.at(-1)));
  const first=seen.find(x=>/away/.test(x)).slice(0,2),d0='2027-01-'+first;
  for(let i=0;i<3;i++)check(S,'h1',E.add(d0,i));
  const p=see(S,E.add(d0,2)).pet;A.equal(p.status,'ok');A.equal(p.feed>=2,true);A.equal(see(S,E.add(d0,3)).pet.status,'ok');});
test('total neglect from full hearts takes about two weeks to kill',()=>{const S=mk(W);let d='2027-01-01';while(see(S,d).pet)d=E.add(d,1);const n=E.diff('2027-01-01',d);console.log('days',n);A.ok(n>=13&&n<=17);const p=see(S,d).album[0];A.equal(p.cause,'neglect');console.log(p.story.join('\n'));
  S.eggs[2]={start:d,name:'Two',updatedAt:u++};A.equal(see(S,d).pet.n,2);A.equal(see(S,d).pet.status,'egg');});
test('sick is cured by any habit',()=>{const S=mk(W);let d='2027-01-01';while(see(S,d).pet.status!=='sick')d=E.add(d,1);check(S,'h1',d);A.equal(see(S,d).pet.status,'ok');A.equal(see(S,E.add(d,1)).pet.status,'ok');});
test('pause freezes losses and age',()=>{const S=mk(W);range(S,'2027-01-01','2027-01-10');S.pauses.a={from:'2027-01-11',to:'2027-01-31',updatedAt:1};
  const a=see(S,'2027-01-11').pet,p=see(S,'2027-02-01').pet;A.equal(p.feed,a.feed);A.equal(p.play,a.play);A.equal(p.age,a.age);A.equal(p.mistakes,a.mistakes);});
test('poop appears 90 minutes after eating, costs a heart if left past the next day',()=>{
  const S=mk(W);check(S,'h0','2027-01-01');A.equal(see(S,'2027-01-01',9).pet.poops.length,0);A.equal(see(S,'2027-01-01',11).pet.poops.length,1);
  const T=mk(W);range(T,'2027-01-01','2027-01-03');for(const d of['2027-01-02','2027-01-03'])delete T.cares['clean|'+d];
  T.logs['h1|2027-01-04']={done:true,updatedAt:1};T.logs['h0|2027-01-04']={done:true,updatedAt:1};
  A.equal(see(T,'2027-01-04').pet.play,4);});
test('lazy life grows up scruffy, single-minded life takes its kind',()=>{
  const S=mk(W);for(let d='2027-01-01';d<='2027-03-31';d=E.add(d,1)){if(E.toN(d)%3===0)check(S,'h1',d);}
  const r=see(S,'2027-03-31');A.equal((r.pet||r.album[0]).adult||'none',(r.pet||r.album[0]).adult==='scruffy'?'scruffy':'none');
  const T=mk(W);for(let d='2027-01-01';d<='2027-03-01';d=E.add(d,1)){check(T,'h1',d);if(E.toN(d)%2)check(T,'h0',d);if(E.dow(d)===6)time(T,'h2',d,E.toN(d)%2?120:30);clean(T,d);}
  A.equal(see(T,'2027-03-01').pet.adult,'body');});
test('one habit only: the other meter is off',()=>{const S=mk([{name:'x',kind:'mind',role:'feed',freq:'daily',log:'check'}]);range(S,'2027-01-01','2027-02-20');const p=see(S,'2027-02-21').pet;A.deepEqual(p.meters,{feed:true,play:false});A.equal(p.status,'ok');A.equal(p.adult,'mind');});
test('sparse setups can always win the pet back',()=>{
  const S=mk([{name:'x',kind:'home',role:'feed',freq:'days',days:[6],log:'check'}]);let d='2027-01-01',st=new Set();
  while(E.diff('2027-01-01',d)<85){const r=see(S,d);if(!r.pet)break;st.add(r.pet.status);if(r.pet.status==='away'){A.equal(r.pet.need,1);let x=d;while(E.dow(x)!==6)x=E.add(x,1);check(S,'h0',x);A.equal(see(S,x).pet.status,'ok');break;}d=E.add(d,1);}
  A.ok(st.has('away'));});
test('eight habits',()=>{const S=mk(Array.from({length:8},(_,i)=>({name:'h'+i,kind:E.KINDS[i%4],role:i%2?'play':'feed',freq:['daily','days','times','total'][i%4],days:[1,3,5],times:2,minutes:30,log:i%4===3?'timer':'check'})));range(S,'2027-01-01','2027-03-31');A.equal(see(S,'2027-04-01').album[0].cause,'retired');});
test('editing a habit never changes past days',()=>{const S=mk(W);range(S,'2027-01-01','2027-01-20');const a=JSON.stringify(see(S,'2027-01-20').pet.log);
  S.habits.h0.history.push(E.cleanEntry({from:'2027-01-20',freq:'days',days:[1],role:'play',log:'timer',minutes:90,kind:'home'},'2027-01-20'));
  S.settings.rules.push({from:'2027-01-20',diff:'strict',life:'month',v:1});
  A.equal(JSON.stringify(see(S,'2027-01-20').pet.log),a);A.equal(see(S,'2027-01-21').pet.end,'2027-03-31');});
test('late-quarter egg carries over; month and year ends',()=>{A.equal(E.lifeEnd('2027-03-15','quarter'),'2027-06-30');A.equal(E.lifeEnd('2027-03-01','quarter'),'2027-03-31');A.equal(E.lifeEnd('2027-12-20','quarter'),'2028-03-31');A.equal(E.lifeEnd('2027-02-01','month'),'2027-02-28');A.equal(E.lifeEnd('2027-12-01','year'),'2028-12-31');});
test('merge is order-free and keeps both devices',()=>{const S=mk(W),B=JSON.parse(JSON.stringify(S));check(S,'h0','2027-01-01');check(B,'h1','2027-01-01');check(B,'h0','2027-01-02');check(S,'h0','2027-01-02',false);
  const x=E.merge(S,B),y=E.merge(B,S);const key=s=>JSON.stringify(see(s,'2027-01-03').pet.log)+see(s,'2027-01-03').pet.feed;A.equal(key(x),key(y));A.equal(x.logs['h0|2027-01-02'].done,false);A.ok(x.logs['h1|2027-01-01'].done);});
test('starting over: the newer pet wins',()=>{const S=mk(W),B=mk(W);B.root={id:'r2',at:9};A.equal(E.merge(S,B).root.id,'r2');A.equal(E.merge(B,S).root.id,'r2');});
test('garbage in a file does not crash',()=>{for(const g of[null,[],{habits:{a:1,b:{history:'x'},c:{history:[{from:'nope'}]},d:{history:[{from:'2027-01-01',freq:'days',days:['z']}]}},eggs:{1:{start:'2027-01-01'}},settings:{rules:[{from:'2027-01-01',diff:'zzz'}]},logs:{x:3}}]){const S=E.norm(g);E.run(S,at('2027-01-20'),'2027-01-20');}});
test('color: earned goes gold when near perfect, random is stable',()=>{const S=mk(W);S.settings.look={petMode:'earned'};range(S,'2027-01-01','2027-02-01');A.equal(see(S,'2027-02-02').pet.color.css,'#f5c02b');S.settings.look={petMode:'random'};A.equal(see(S,'2027-02-02').pet.color.css,see(S,'2027-01-15').pet.color.css);});
test('time zones: a saved session keeps its day',()=>{const S=mk(W);time(S,'h2','2027-01-02',120);for(const z of['Asia/Singapore','Asia/Tokyo','America/Los_Angeles']){process.env.TZ=z;A.equal(E.run(S,Date.UTC(2027,0,5),'2027-01-05').pet.log.meals,1);}});
test('the pet is quick to work out',()=>{const S=mk(W);range(S,'2027-01-01','2027-12-31');for(const[i,d]of['2027-04-01','2027-07-01','2027-10-01'].entries())S.eggs[i+2]={start:d,name:'n'+i,updatedAt:1};const t=performance.now();const r=see(S,'2027-12-31');console.log('ms',(performance.now()-t).toFixed(1));A.equal(r.album.length,3);});
test('test mode is gone by 1.0.0',()=>{const fs=require('fs'),v=require('../package.json').version;if(+v.split('.')[0]>=1){A.ok(!fs.existsSync(__dirname+'/../web/lab.js'),'remove web/lab.js before releasing 1.0.0');A.ok(!/lab\.js/.test(fs.readFileSync(__dirname+'/../web/index.html','utf8')));}});
test('doing some of a row earns a heart, so extra habits are no trap',()=>{
  const X=[...W,{name:'Read',kind:'mind',role:'feed',freq:'daily',log:'timer',minutes:30}];
  const go=v=>{const S=mk(X,'2027-01-01',{v});range(S,'2027-01-01','2027-01-02');for(const d of['2027-01-05','2027-01-06'])check(S,'h0',d);return[see(S,'2027-01-05').pet.feed,see(S,'2027-01-06').pet.feed];};   // two days off, then half
  A.deepEqual(go(2),[3,4]);A.deepEqual(go(1),[2,2]);});
test('two missed weekly goals cost no more than one',()=>{const m=n=>({name:n,kind:'craft',role:'meal',freq:'times',times:1,log:'check'});
  const S=mk([W[0],W[1],m('a'),m('b')],'2027-01-04');for(let d='2027-01-04';d<='2027-01-10';d=E.add(d,1)){check(S,'h0',d);check(S,'h1',d);clean(S,d);}
  const p=see(S,'2027-01-11').pet;A.equal(p.mistakes,1);A.equal(p.log.mealsMissed,2);A.equal(p.feed,3);A.equal(p.play,3);});
test('new rules start today and leave past days alone',()=>{const S=mk(W,'2027-01-01',{v:1});S.settings.updatedAt=5;range(S,'2027-01-01','2027-01-09');const a=JSON.stringify(see(S,'2027-01-10').pet.log);
  A.ok(E.upgrade(S,'2027-01-10'));A.ok(!E.upgrade(S,'2027-01-10'));A.deepEqual(S.settings.rules.map(r=>[r.from,r.v]),[['2027-01-01',1],['2027-01-10',E.RV]]);A.equal(S.settings.updatedAt,6);A.equal(JSON.stringify(see(S,'2027-01-10').pet.log),a);
  const T=mk(W,'2027-02-01',{v:1});E.upgrade(T,'2027-01-10');A.deepEqual(T.settings.rules.map(r=>[r.from,r.v]),[['2027-02-01',E.RV]]);});
test('days with nothing scheduled never make it worse',()=>{
  const wk=[{name:'s',kind:'mind',role:'feed',freq:'days',days:[1,2,3,4,5],log:'check'},{name:'m',kind:'body',role:'play',freq:'days',days:[1,2,3,4,5],log:'check'},W[2]];
  const T=mk(wk,'2027-01-08',{v:3});T.settings.rules[0].diff='strict';                    // strict: 3 hearts, 2 a miss. friday 1, weekend holds, monday 0
  const seen=['2027-01-09','2027-01-10','2027-01-11','2027-01-12'].map(d=>see(T,d).pet).map(p=>p.feed+p.status);console.log(seen.join(' '));A.deepEqual(seen,['1ok','1ok','1ok','0sick']);
  const days=v=>{const S=mk(wk,'2027-01-05',{v});const q=[];for(let d='2027-01-08';d<='2027-01-18';d=E.add(d,1)){const r=see(S,d);q.push(r.pet?r.pet.status:'gone');}return q;};
  console.log(days(2).join(' '));console.log(days(3).join(' '));   // tue-fri missed: empty on friday
  A.equal(days(3)[3],'ok');A.equal(days(2)[2],'sick');A.equal(days(3)[4],'sick');});
test('weekly-only setups can still get into trouble',()=>{const S=mk([{name:'w',kind:'craft',role:'meal',freq:'times',times:1,log:'check'}],'2027-01-04');let d='2027-01-04';while(see(S,d).pet&&E.diff('2027-01-04',d)<80)d=E.add(d,1);console.log('weekly only gone after',E.diff('2027-01-04',d));A.equal(see(S,d).pet,null);});
test('hearts that go tonight are known, and midnight takes exactly those',()=>{const S=mk(W);range(S,'2027-01-01','2027-01-11');let p=see(S,'2027-01-12').pet;A.deepEqual(p.risk,{feed:1,play:1});const n=see(S,'2027-01-13').pet;A.equal(p.feed-p.risk.feed,n.feed);
  check(S,'h0','2027-01-12');A.deepEqual(see(S,'2027-01-12').pet.risk,{feed:0,play:1});S.pauses.a={from:'2027-01-12',to:'2027-01-12',updatedAt:1};A.deepEqual(see(S,'2027-01-12').pet.risk,{feed:0,play:0});});
test('messes pile up into sickness, and cleaning plus a habit cures it in either order',()=>{
  for(const[diff,n]of[['gentle',4],['classic',3],['strict',2]]){const S=mk(W,'2027-01-04',{diff});let d='2027-01-04';for(let i=0;i<n;i++){A.equal(see(S,d).pet.status==='sick',false,diff+i);check(S,'h0',d);check(S,'h1',d);d=E.add(d,1);}
    let p=see(S,d).pet;A.equal(p.status,'sick',diff);A.ok(p.needClean);A.equal(p.poops.length,n);
    const all=(T,on)=>{for(let x='2027-01-04';x<on;x=E.add(x,1))clean(T,x,on);},a=structuredClone(S),b=structuredClone(S);
    check(a,'h0',d);A.equal(see(a,d).pet.status,'sick');all(a,d);A.equal(see(a,d).pet.status,'ok');A.equal(see(a,E.add(d,1)).pet.status,'ok');
    all(b,d);A.equal(see(b,d).pet.status,'sick');A.ok(!see(b,d).pet.needClean);check(b,'h1',d);A.equal(see(b,d).pet.status,'ok');}});
test('doing the habits but not the cleaning never makes it leave',()=>{const S=mk(W,'2027-01-04');let d='2027-01-04';for(let i=0;i<20;i++){check(S,'h0',d);check(S,'h1',d);d=E.add(d,1);}A.equal(see(S,d).pet.status,'sick');A.equal(see(S,d).pet.log.left,0);});
test('a day with everything done never ends in sickness',()=>{const hs=[W[0],{name:'gym',kind:'body',role:'play',freq:'times',times:3,log:'check'}];
  const go=v=>{const S=mk(hs,'2027-01-04',{v});let out=0;for(let d='2027-01-04';d<'2027-02-15';d=E.add(d,1)){check(S,'h0',d);clean(S,d);if(see(S,E.add(d,1)).pet.status==='sick')out++;}return out;};A.ok(go(3)>0);A.equal(go(4),0);});
test('rest days are known',()=>{const S=mk([{...W[0],freq:'days',days:[1,2,3,4,5]},W[2]],'2027-01-04');range(S,'2027-01-04','2027-01-08');A.equal(see(S,'2027-01-08').pet.rest,false);A.equal(see(S,'2027-01-09').pet.rest,true);A.equal(see(S,'2027-01-11').pet.rest,false);
  A.equal(see(mk([W[2]],'2027-01-04'),'2027-01-06').pet.rest,false);});
test('a habit added or brought back partway can help on its first day, not hurt',()=>{const S=mk(W,'2027-01-04');range(S,'2027-01-04','2027-01-09');const n={...W[0],name:'Read'};
  S.habits.n={id:'n',name:'Read',acts:[],history:[E.cleanEntry({...n,from:'2027-01-11'},'2027-01-11')],updatedAt:1};
  let p=see(S,'2027-01-11').pet;A.equal(p.facts.feed.due,1);check(S,'h0','2027-01-11');check(S,'h1','2027-01-11');p=see(S,'2027-01-12').pet;A.equal(p.log.habits.n.due,0);A.equal(p.facts.feed.due,2);
  check(S,'n','2027-01-11');A.equal(see(S,'2027-01-11').pet.facts.feed.done,2);
  S.habits.n.history.push({...S.habits.n.history[0],from:'2027-01-13',on:false});A.equal(see(S,'2027-01-14').pet.facts.feed.due,1);
  S.habits.n.history.push({...S.habits.n.history[0],from:'2027-01-20',on:true});A.equal(see(S,'2027-01-20').pet.facts.feed.due,1);A.equal(see(S,'2027-01-21').pet.facts.feed.due,2);
  A.equal(see(mk(W,'2027-01-04'),'2027-01-04').pet.facts.dueAny,2);});
test('suggestions from a habit name',()=>{const g=require('../web/guess.js'),t=(n,m)=>{const x=g(n,m);return x?[x.role,x.kind,x.freq,x.times||x.minutes||''].join(' ').trim():null;};
  for(const[n,w]of Object.entries({'Read 30 minutes':'feed mind daily 30','30 min reading':'feed mind daily 30','Stoic practice':'feed mind daily','Exercise':'play body times 3','Morning walk':'play body daily','Gym 3x a week':'play body times 3','Long writing session':'meal craft total 120','Weekend writing':'meal craft total 120','Exercise 3-5x a week':'play body times 3','Workout 3 to 5 times a week':'play body times 3','No alcohol':'feed body daily','Tennis on Tuesdays':'play body days','Meditate twice a day':'feed mind daily','Deep work 3 hours':'meal craft total 180','Long run':'meal body times 1','Quick tidy':'feed home daily','Proper clean':'meal home times 1','Daily writing':'feed craft daily','Drink water':'feed body daily','Photo walk':'play craft times 1','Call mom once a week':'play home times 1','Reading 1 hour a week':'meal mind total 60','Weekly review':'feed mind times 1','Study Chinese':'feed mind daily','Journal':'feed mind daily','Half an hour of guitar':'play craft daily 30','Weekend reading 20 min':'feed mind days 20','Bread':null,'xyzzy':null,'':null,'Ready':null}))A.equal(t(n),w,n);
  A.equal(t('Long run',2),'play body times 1');A.equal(g('Study weekdays').days.length,5);
  for(const[n,m]of Object.entries({'1 hour 30 minutes':90,'1h30':90,'1h 30m':90,'an hour and a half':90,'two and a half hours':150,'1 1/2 hours':90,'1:30 hours':90,'half an hour':30,'1/2 hour':30,'90 min':90,'1.5h':90,'20-30 min':20}))for(const[often,f,x]of[['daily','daily'],['once a week','times',1],['3x a week','times',3],['3-5x a week','times',3],['5 days a week','times',5],['mon wed fri','days']])for(const w of[`Zorbing ${m?n:''} ${often}`,`${n} reading ${often}`]){const j=g.judge(w);A.deepEqual([j.minutes,j.freq,j.times],[m,f,x],w);if(x>=3||f==='daily')A.notEqual(j.role,'meal',w);if(x===1)A.equal(j.role==='meal',m>=60,w);}
  for(const[n,w]of Object.entries({'Read a book':'feed mind daily','Finish a book':'meal mind month','Finish reading my book':'meal mind month','Finish a good book':'meal mind month','Complete a novel':'meal mind month','Finish a book a week':'meal mind times 1','Finish a chapter':'feed mind daily','Finish an online course':'meal mind month','Finish a course lesson':'feed mind daily','Complete a project':'meal craft month','Finish my painting':'meal craft month','Publish a blog post':'meal craft month','Publish a blog post every week':'meal craft times 1','Finish an audiobook':'meal mind month','Finish my homework':'feed mind daily','Finish writing my book':'feed craft daily','Read a book a month':'meal mind month','Deep breathing':'feed mind daily','Get some sun':'play body daily','Swim on Sun':'play body days','Lose weight':'play body daily','Put phone away at dinner':'feed mind daily','Phone grandma':'play home daily',Excercise:'play body times 3',Meditaiton:'feed mind daily',Strech:'play body daily','No nicotine':'feed body daily',Pickleball:'play body times 3',Calligraphy:'play craft daily'}))A.equal(t(n),w,n);
  A.equal(g.judge('Read 1 hour 9 pm').minutes,60);
  const E2=E;for(const n of['Long run','Deep work 3 hours','Read 30 minutes','Weekend reading 20 min']){const x=g(n),c=E2.cleanEntry({...x,from:'2027-01-01'},'2027-01-01');A.equal(c.role,x.role);A.equal(c.freq,x.freq);}});
test('the recommendation weighs length, how often and the rest of the list, and never overrules you',()=>{const j=require('../web/guess.js').judge,L=(f,p,m=0)=>[...Array(f).fill({role:'feed'}),...Array(p).fill({role:'play'}),...Array(m).fill({role:'meal'})];
  A.equal(j('Court time',{log:'timer',minutes:90,freq:'times',times:2}).why,'90 minutes, twice a week: big meal.');A.equal(j('Run 90 minutes twice a week').role,'meal');A.equal(j('Run 90 minutes twice a week',{},L(0,0,2)).role,'play');A.equal(j('Exercise 3-5x a week').why,'3 times a week, medium effort: plays with it.');
  A.equal(j('Tidy up',{},L(2,0)).role,'play');A.match(j('Tidy up',{},L(2,0)).why,/because nothing else on your list does yet/);A.equal(j('Read',{},L(2,1)).role,'feed');A.equal(j('Gym',{},L(0,2)).role,'play','sport keeps its job');
  A.equal(j('xyzzy',{},L(2,0)).role,'play');A.equal(j('xyzzy').sure,false);A.equal(j('ab'),null);A.equal(j('',{}),null);
  const f={freq:'days',days:[1],role:'feed',kind:'home',log:'check',effort:1},r=j('Marathon training 3 hours',f);for(const k in f)A.deepEqual(r[k],f[k],k);A.equal(j('Read',{freq:'total',role:'play'}).role,'play','a job you picked is kept');
  for(const n of['Read 20 minutes','Long run','Send the newsletter','Exercise','Weekend writing','xyzzy','\u8dd1\u6b65 30','No phone','Yoga 0 min','Gym 99x a week','9999999 minutes'])for(const l of[[],L(3,0),L(0,3),L(1,1,3)]){const x=j(n,{},l),c=E.cleanEntry({...x,from:'2027-01-01'},'2027-01-01');for(const k of['role','freq','log','kind'])A.equal(c[k],x[k],n+' '+k);}});
test('small moments: a few a day, the same everywhere, never for an egg',()=>{require('../web/sprites.js');const M=require('../web/moments.js');let n=0,on=0;const kinds=new Set();
  for(let i=0;i<200;i++){const d=E.add('2027-01-01',i);let was=null;for(let m=420;m<1320;m++){const k=M.at(E.hash,'a1',d,m,'mind');A.equal(k,M.at(E.hash,'a1',d,m,'mind'));if(k){on++;kinds.add(k);if(!was)n++;}was=k;}}
  A.ok(n/200>2&&n/200<5,'per day '+n/200);A.ok(on/200/900<.15);A.equal(kinds.size,7);A.equal(M.at(E.hash,'a1','2027-01-01',600,'egg'),null);
  for(const k of M.KINDS){A.ok(M.say(k,'Mo').startsWith('Mo '));for(let t=0;t<48;t++){const o=M.frame(k,t);for(const f of['baby','child','body','mind']){A.equal(Sprites.make(f,o.pose,o.f,o.face).length,16);}for(const[g,x,y]of o.props){A.ok(g.every(r=>r.length===g[0].length),k);A.ok(8+x+g[0].length<=48&&15+y>=0&&15+y+g.length<=32,k+' '+t);}}}});
test('all-rounders dress for their strongest kind, and vary when it is close',()=>{
  const H=[{name:'Read',log:'check',freq:'daily',role:'feed',kind:'mind'},{name:'Walk',log:'check',freq:'daily',role:'play',kind:'body'},{name:'Draw',log:'check',freq:'daily',role:'play',kind:'craft'}];
  const S=mk(H,'2027-01-01',{life:'month'});let s='2027-01-01';const got=[];
  for(let n=1;n<=4;n++){S.eggs[n]={start:s,name:'P'+n,updatedAt:u++};const e=E.lifeEnd(s,'month');range(S,s,e);s=E.add(e,1);}
  const r=see(S,s);A.equal(r.album.length,4);for(const p of r.album){A.equal(p.adult,'allround');A.equal(p.form,p.wears?'allround-'+p.wears:'allround');got.push(p.wears);}A.equal(got.shift(),null,'the original comes first');
  A.deepEqual([...got.slice(0,3)].sort(),['body','craft','mind'],got.join());A.match(r.album[1].story[0],/rare all-rounder.*(headband|glasses|beret)/);
  const Z=mk(H,'2027-01-01');range(Z,'2027-01-01','2027-02-20');for(const d of['2027-01-05','2027-01-12','2027-01-19','2027-01-26']){check(Z,'h0',d,false);check(Z,'h1',d,false);}
  A.equal(see(Z,'2027-02-21').pet.wears,'craft');
  for(const d of['2027-01-03','2027-01-07','2027-01-10','2027-01-14','2027-01-17','2027-01-21','2027-01-24','2027-01-28'])check(Z,'h0',d,false);A.equal(see(Z,'2027-02-21').pet.form,'craft');});

test('the grown form is looked at again each month: it can improve, or slip',()=>{
  const H=[W[0],W[1]],half=(S,a,b,n)=>{for(let d=a;d<=b;d=E.add(d,1))if(E.toN(d)%n===0){check(S,'h0',d);check(S,'h1',d);clean(S,d);}else clean(S,d);};
  const S=mk(H,'2027-01-01');half(S,'2027-01-01','2027-02-08',3);A.equal(see(S,'2027-02-09').pet.adult,'scruffy');range(S,'2027-02-09','2027-03-31');
  const p=see(S,'2027-04-01').album[0];A.notEqual(p.adult,'scruffy');A.match(p.story.join(' '),/scruffy at first/);console.log(p.story.join('\n'));
  const Z=mk(H,'2027-01-01');range(Z,'2027-01-01','2027-02-10');A.equal(see(Z,'2027-02-11').pet.adult,'allround');for(let d='2027-02-11';d<'2027-04-01';d=E.add(d,1)){clean(Z,d);if(E.toN(d)%2)check(Z,'h0',d);if(E.toN(d)%3===0)check(Z,'h1',d);}A.notEqual(see(Z,'2027-04-01').album[0].adult,'allround');
  const O=mk(H,'2027-01-01',{v:4});half(O,'2027-01-01','2027-02-08',3);range(O,'2027-02-09','2027-03-31');A.equal(see(O,'2027-04-01').album[0].adult,'scruffy','old days keep old rules');});
const FEAST={name:'Newsletter',kind:'craft',role:'meal',freq:'month',log:'check'};
test('a monthly goal is a feast',()=>{const S=mk([W[0],W[1],FEAST],'2027-01-01');range(S,'2027-01-01','2027-01-10');const e=E.entry(S.habits.h2,'2027-01-10');A.equal(e.role,'meal');A.equal(e.freq,'month');
  A.ok(see(S,'2027-01-12').pet.feed<4);check(S,'h2','2027-01-12');let p=see(S,'2027-01-12').pet;A.equal(p.feed,4);A.equal(p.play,4);A.ok(p.stuffed);A.deepEqual(p.risk,{feed:0,play:0});
  p=see(S,'2027-01-16').pet;A.equal(p.feed,4,'full for three more days');A.equal(see(S,'2027-01-17').pet.feed,3);
  const M=mk([W[0],W[1],FEAST],'2027-01-01');for(let d='2027-01-01';d<='2027-02-01';d=E.add(d,1)){check(M,'h0',d);check(M,'h1',d);clean(M,d);}
  A.deepEqual(see(M,'2027-01-30').pet.risk,{feed:0,play:0});{const Q=structuredClone(M);delete Q.logs['h0|2027-01-31'];delete Q.logs['h1|2027-01-31'];A.deepEqual(see(Q,'2027-01-31').pet.risk,{feed:2,play:2},'blinks on the last day');}A.equal(see(M,'2027-02-01').pet.log.mealsMissed,1);
  const L=mk([W[0],W[1]],'2027-01-01');L.habits.n={id:'n',name:'N',acts:[],history:[E.cleanEntry({...FEAST,from:'2027-01-20'},'2027-01-20')],updatedAt:1};for(let d='2027-01-01';d<='2027-02-01';d=E.add(d,1)){check(L,'h0',d);check(L,'h1',d);clean(L,d);}A.equal(see(L,'2027-02-01').pet.log.mealsMissed,0,'started partway through');});
test('a forgotten long weekend can be logged late without a mess',()=>{const S=mk(W,'2027-01-04');range(S,'2027-01-04','2027-01-07');const now=at('2027-01-12',9);
  for(const d of['2027-01-08','2027-01-09','2027-01-10','2027-01-11'])for(const h of['h0','h1'])S.logs[h+'|'+d]={hid:h,date:d,done:true,at:now,updatedAt:u++};
  const p=see(S,'2027-01-12').pet;A.equal(p.status,'ok');A.ok(p.poops.length<=1);A.equal(p.log.good,8);A.equal(p.log.sick,0);});
test('time in both apps adds up, and overlap counts once',()=>{const S=mk(W,'2027-01-04'),d='2027-01-05',t=at(d,9),m=6e4,h=S.habits.h2;
  S.sessions.a={id:'a',hid:'h2',start:t,end:t+60*m,days:{[d]:60*m},updatedAt:1};S.sessions.b={id:'b',hid:'h2',start:t+500*m,end:t+500*m,days:{[d]:15*m},updatedAt:1};
  const ms=(ext,live)=>{S.ext={['h2|'+d]:ext};return E.msOn(S,E.index(S,at(d,20),live),h,d)/m;};
  A.equal(ms({ms:30*m,iv:[[t+120*m,t+150*m]]}),105);A.equal(ms({ms:30*m,iv:[[t+45*m,t+75*m]]}),90);A.equal(ms({ms:60*m,iv:[[t,t+60*m]]}),75);A.equal(ms({ms:30*m}),75);
  A.equal(ms({ms:0,iv:[]},{hid:'h2',start:at(d,20)-10*m}),85);});
const G=(x={})=>({id:'g',name:'write',kind:'timer',order:1,created:'2026-12-01',history:[{from:'2026-12-01',minutes:60,days:[0,1,2,3,4,5,6]}],...x});
const LK=(S,from,role='feed')=>{S.habits.h0.link={app:'tick',goalId:'g',from,follow:from,looks:[{from,role,kind:'craft'}]};return S.habits.h0;};
test('a linked habit takes its shape from tick, including later changes',()=>{const S=mk([W[0]],'2027-01-04'),h=LK(S,'2027-01-10'),f=(g,d)=>E.entry({history:E.follow(h,g)},d);
  A.equal(f(G(),'2027-01-05').log,'check','the past stays');A.deepEqual({...f(G(),'2027-01-10')},{from:'2027-01-10',log:'timer',freq:'daily',role:'feed',kind:'craft',minutes:60});
  const g=G({history:[{from:'2026-12-01',minutes:60,days:[1,2,3,4,5]},{from:'2027-02-01',minutes:90,days:[0,6],pool:true},{from:'2027-03-01',minutes:20,days:[0,1,2,3,4,5,6],times:3}],off:[{from:'2027-02-10',to:'2027-02-20'},{from:'2027-04-01',to:null}]});
  A.deepEqual(f(g,'2027-01-12').days,[1,2,3,4,5]);let e=f(g,'2027-02-03');A.equal(e.freq,'total');A.deepEqual(e.only,[0,6]);A.equal(e.role,'meal');A.equal(f(g,'2027-02-15'),null);A.equal(f(g,'2027-02-21').freq,'total');e=f(g,'2027-03-02');A.equal(e.freq,'times');A.equal(e.times,3);A.equal(e.role,'feed');A.equal(f(g,'2027-04-01'),null);
  A.equal(E.entry({history:E.follow(h,G({kind:'check',history:[{from:'2026-12-01',minutes:0,days:[1]}]}))},'2027-01-11').log,'check');
  const n=E.norm(JSON.parse(JSON.stringify(S)));A.deepEqual(n.habits.h0.link,h.link);});
test('a weekly total in tick only counts its chosen days',()=>{const S=mk([W[2]],'2027-01-04');S.habits.h0.history[0].only=[0,6];time(S,'h0','2027-01-06',200);A.equal(E.weekOf(S,E.index(S,at('2027-01-10')),S.habits.h0,S.habits.h0.history[0],'2027-01-10').ms,0);time(S,'h0','2027-01-09',50);A.equal(see(S,'2027-01-10').pet.facts.list[0].w.ms,50*6e4);
  A.equal(E.cleanEntry({freq:'total',minutes:60,days:[1,2]},'2027-01-01').only,undefined);});
test('a year of habits coming and going: past days never move, and nobody dies of it',()=>{
  let r=9;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,pool=[W[0],W[1],W[2],FEAST,{name:'Gym',kind:'body',role:'play',freq:'times',times:3,log:'check'},{name:'Read',kind:'mind',role:'feed',freq:'daily',log:'timer',minutes:30},{name:'Call',kind:'home',role:'play',freq:'days',days:[0],log:'check'},{name:'Tidy',kind:'home',role:'feed',freq:'days',days:[1,3,5],log:'check'}];
  const S=mk([W[0],W[1],W[2]]);let n=3,changes=0,k=1;const key=x=>JSON.stringify(x.pet?[x.pet.status,x.pet.feed,x.pet.play,x.pet.mistakes,x.pet.form,x.pet.log]:x.album.length);
  for(let d='2027-01-01';d<'2028-01-01';d=E.add(d,1)){
    if(see(S,d,1).pet===null)S.eggs[++k]={start:d,name:'P'+k,updatedAt:u++};
    if(E.toN(d)%11===0){const y=E.add(d,-1),had=d>'2027-01-02'&&key(see(S,y,23)),live=E.habits(S).filter(h=>E.entry(h,d));changes++;const c=rnd();
      if(c<.4&&live.length<8){const id='h'+n++;S.habits[id]={id,name:pool[n%8].name+n,acts:[],order:n,history:[E.cleanEntry({...pool[n%8],from:d},d)],updatedAt:u++};}
      else{const h=live[Math.floor(rnd()*live.length)];if(c<.7&&live.length>2)h.history=[...h.history.filter(x=>x.from<d),{...h.history.at(-1),from:d,on:false}];else h.history=[...h.history.filter(x=>x.from<d),E.cleanEntry({...pool[Math.floor(rnd()*8)],from:d},d)];}
      if(had)A.equal(key(see(S,y,23)),had,'yesterday moved on '+d);}
    if(rnd()<.85)doDay(S,d);else clean(S,d);if(E.dow(d)===6)for(const h of E.habits(S)){const e=E.entry(h,d);if(e&&e.freq==='month'&&+d.slice(8)>20)check(S,h.id,d);}
  }
  const a=see(S,'2028-01-01').album;console.log(changes+' changes, '+n+' habits:',a.map(p=>`${p.cause} ${p.form} ${Math.round(p.rates.overall*100)}% sick ${p.log.sick}`).join(' | '));A.equal(a.length,4);A.ok(a.every(p=>p.cause==='retired'));for(const p of a)A.ok(p.story.length>3);});
test('progress: a grid of real days, with rest days and first days left alone',()=>{const S=mk([{...W[0],freq:'days',days:[1,2,3,4,5]},W[1],W[2]],'2027-01-04');range(S,'2027-01-04','2027-01-14');const g=E.progress(S,at('2027-01-18'),'2027-01-18',13),a=g[0],s=d=>a.days.find(x=>x.d===d).s;
  A.equal(a.days.length,85);A.equal(s('2027-01-05'),'done');A.equal(s('2027-01-09'),'rest');A.equal(s('2027-01-15'),'miss');A.equal(s('2027-01-18'),'open');A.equal(s('2027-01-01'),'off');A.equal(a.done,9);A.equal(a.due,10);A.equal(g[2].unit,'week');A.equal(g[2].done,1);A.equal(g[2].due,2);});
test('postcards come from walks, the same ones everywhere, and never repeat early',()=>{const C=require('../web/cards.js');A.equal(C.N,E.CARDS);for(let i=0;i<C.N;i++){A.equal(C.art(i).length,20);A.ok(C.art(i).every(r=>r.length===32&&/^[#ow.]+$/.test(r)));}
  const S=mk([W[0],{name:'Walk',kind:'body',role:'play',freq:'daily',log:'check'}],'2027-01-01',{life:'year'});range(S,'2027-01-01','2027-12-30');const c=see(S,'2027-12-31').pet.cards;console.log('postcards in a year of daily walks',c.length);A.ok(c.length>60&&c.length<130);A.equal(new Set(c.slice(0,16).map(x=>x.s)).size,16);A.deepEqual(see(S,'2027-12-31',9).pet.cards,c);
  const N=mk([W[0]]);range(N,'2027-01-01','2027-03-01');A.equal(see(N,'2027-03-02').pet.cards.length,0);});
test('a postcard never changes its picture: old days pick from the sixteen there were then',()=>{const C=require('../web/cards.js');
  for(const k of['gentle','classic','strict'])A.equal(E.RULES[E.RV][k].deck,C.N,'a new postcard needs a new rules version with its own deck');for(let v=1;v<9;v++)A.ok(!E.RULES[v].classic.deck,'past versions keep theirs');
  let moved=0,crossed=0;for(let i=0;i<40;i++){const S=mk([{name:'Walk',kind:'body',role:'play',freq:'daily',log:'check'}],'2026-10-15',{life:'year'});S.root.id='r'+i;S.settings.rules[0].v=8;range(S,'2026-10-15','2027-08-20');const c=see(S,'2027-08-21').pet.cards,ref=[];
    for(const x of c){const D=x.d<'2026-12-31'?16:17,h=E.hash('r'+i+'card'+x.d)>>>4,seen=new Set(ref.slice(Math.floor(ref.length/D)*D));let n=h%D;while(seen.has(n))n=(n+1)%D;ref.push(n);if(D===16&&h%16!==h%17)moved++;}
    A.deepEqual(c.map(x=>x.s),ref);A.ok(c.filter(x=>x.d<'2026-12-31').every(x=>x.s<16));if(c.length>16&&c[16].d>='2026-12-31')crossed++,A.equal(new Set(c.slice(0,17).map(x=>x.s)).size,17,'all of them once, across the change');}
  A.ok(moved>100&&crossed>5,moved+' '+crossed);});
test('more postcards: from the day after the update, and none that came before it change',()=>{let later=0,same=0;
  for(let i=0;i<60;i++){const S=mk([{name:'Walk',kind:'body',role:'play',freq:'daily',log:'check'}],'2027-01-01',{life:'year',v:8});S.root.id='u'+i;const up=E.add('2027-01-10',i%30);range(S,'2027-01-01','2027-10-01');
    const was=see(S,up).pet.cards.map(x=>x.d+x.s);A.ok(E.upgrade(S,up));A.deepEqual(see(S,up).pet.cards.map(x=>x.d+x.s),was);if(was.some(x=>x.startsWith(up)))same++;
    const c=see(S,'2027-10-02').pet.cards;A.deepEqual(c.slice(0,was.length).map(x=>x.d+x.s),was);if(c.some(x=>x.s>16))later++;A.ok(c.length<22||new Set(c.slice(0,22).map(x=>x.s)).size===22);}
  A.ok(same>5&&later===60,same+' '+later);
  const N=mk([{name:'Walk',kind:'body',role:'play',freq:'daily',log:'check'}],'2027-02-01',{life:'year',v:9});range(N,'2027-02-01','2027-12-01');A.equal(new Set(see(N,'2027-12-02').pet.cards.slice(0,22).map(x=>x.s)).size,22);});
test('american spelling everywhere',()=>{const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),bad=/\w*(?:colour|favour|flavour|behaviour|neighbour|honour|humour|centre|grey|travell|cancell(?!ation)|labell|organis|realis|recognis|customis|minimis|maximis|apologis|practis(?!e\b)|whilst|cosy|pyjama|catalogue|programme\b)\w*/gi,found=[];
  /* saved data that 1.0.0 still reads, and a word people may type */
  const ok={'web/app.js':{'k.colour':3,"'colour'":1,'grey:[':1,"'grey'":1},'web/setup.js':{'colour:/^':1,'o.colour':2,"grey:'gray'":2}};
  for(const f of[...['web','desktop'].flatMap(d=>fs.readdirSync(path.join(root,d)).filter(x=>/\.(js|html|css|webmanifest|json)$/.test(x)).map(x=>d+'/'+x)),'README.md']){let s=fs.readFileSync(path.join(root,f),'utf8');for(const[k,n]of Object.entries(ok[f]||{})){A.equal(s.split(k).length-1,n,f+' '+k);s=s.split(k).join(' ');}for(const m of s.match(bad)||[])found.push(f+': '+m);}
  A.deepEqual(found,[]);});
test('visits are rare and seasons turn',()=>{const M=require('../web/moments.js');let n=0;for(let i=0;i<365;i++){const d=E.add('2027-01-01',i);let on=0;for(let m=0;m<1440;m+=5)if(M.visit(E.hash,'a',d,m,3)>=0){on=1;A.ok(m>=570&&m<1220);}n+=on;}A.ok(n>45&&n<105,'visits '+n);A.equal(M.visit(E.hash,'a','2027-01-01',700,0),-1);
  const s=(d,w)=>M.season(E.add,d,w);A.ok(s('2027-01-05').scarf);A.ok(!s('2027-07-05').scarf);A.ok(s('2027-07-05','south').scarf);A.ok(!s('2027-02-04').lantern);A.ok(s('2027-02-05').lantern&&s('2027-02-20').lantern&&!s('2027-02-21').lantern);A.deepEqual(s('2027-02-06','off'),{});});
test('monthly names suggest a feast',()=>{const g=require('../web/guess.js');A.equal(g('Send the newsletter').freq,'month');A.equal(g('Monthly budget').freq,'month');A.notEqual(g('Weekly newsletter draft').freq,'month');});

test('a missed goal always shows, whatever else got done, and blinks on the last day',()=>{
  const S=mk(W,'2027-01-04');for(let d='2027-01-04';d<='2027-02-07';d=E.add(d,1)){check(S,'h0',d);check(S,'h1',d);clean(S,d);}   // every daily habit, no writing
  A.deepEqual(see(S,'2027-01-09').pet.risk,{feed:0,play:0});let p=see(S,'2027-01-10').pet;A.equal(p.feed,4);A.deepEqual(p.risk,{feed:1,play:1});p=see(S,'2027-01-11',1);
  const n=structuredClone(S);delete n.logs['h0|2027-01-11'];delete n.logs['h1|2027-01-11'];p=see(n,'2027-01-11').pet;A.equal(p.feed,3);A.equal(p.play,3);
  time(S,'h2','2027-01-10',120);A.deepEqual(see(S,'2027-01-10').pet.risk,{feed:0,play:0},'met in time');
  const M=mk([W[0],W[1],FEAST],'2027-01-01');for(let d='2027-01-01';d<='2027-01-31';d=E.add(d,1)){check(M,'h0',d);check(M,'h1',d);clean(M,d);}A.deepEqual(see(M,'2027-01-30').pet.risk,{feed:0,play:0});A.deepEqual(see(M,'2027-01-31').pet.risk,{feed:1,play:1});p=see(M,'2027-02-01').pet;A.equal(p.feed,3);A.equal(p.play,3);A.equal(p.log.mealsMissed,1);
  const T=mk([W[0],{name:'Gym',kind:'body',role:'play',freq:'times',times:3,log:'check'}],'2027-01-04');for(let d='2027-01-04';d<='2027-01-10';d=E.add(d,1)){check(T,'h0',d);clean(T,d);}check(T,'h1','2027-01-09');check(T,'h1','2027-01-10');A.equal(see(T,'2027-01-10').pet.risk.play,1);A.equal(see(T,'2027-01-11').pet.play,3);
  const O=mk(W,'2027-01-04',{v:4});for(let d='2027-01-04';d<='2027-01-10';d=E.add(d,1)){check(O,'h0',d);check(O,'h1',d);clean(O,d);}A.equal(see(O,'2027-01-11').pet.feed,4,'days already lived keep their rules');});

test('birthdays: once a year, no year kept, nonsense ignored',()=>{const n=b=>E.norm({root:{id:'r',at:1},settings:{birthday:b}});A.ok(E.isBirthday(n('05-09'),'2027-05-09'));A.ok(!E.isBirthday(n('05-09'),'2027-05-10'));A.ok(E.isBirthday(n('02-29'),'2027-02-28'));A.ok(!E.isBirthday(n('02-29'),'2028-02-28'));A.ok(E.isBirthday(n('02-29'),'2028-02-29'));for(const b of['1990-05-09','<b>',5,undefined])A.equal(n(b).settings.birthday,'');A.ok(!E.isBirthday(n(''),'2027-05-09'));});

test('holidays come and go on time, with their own switch',()=>{const M=require('../web/moments.js'),s=(d,w='north',h)=>M.season(E.add,d,w,h);
  A.ok(!s('2026-12-19').tree);A.ok(s('2026-12-20').tree&&s('2026-12-31').tree);A.ok(!s('2027-01-01').tree&&s('2027-01-01').fireworks);A.ok(!s('2027-01-02').fireworks);
  A.deepEqual(s('2027-01-01','north',false),{scarf:true,blossom:false});A.deepEqual(s('2027-01-01','off',true),{lantern:false,boat:false,moon:false,pumpkin:false,tree:false,fireworks:true,hearts:false,patrick:false,easter:false,fools:false,turkey:false});A.deepEqual(s('2027-01-01','off'),{});
  A.ok(s('2027-02-14').hearts&&!s('2027-02-13').hearts&&!s('2027-02-15').hearts);A.ok(!s('2027-02-14','north',false).hearts);
  for(const d of['2026-11-26','2027-11-25','2028-11-23','2029-11-22','2030-11-28','2031-11-27'])A.ok(s(d).turkey,d);for(const d of['2027-11-18','2027-11-24','2027-11-26','2028-11-30'])A.ok(!s(d).turkey,d);A.ok(!s('2027-11-25','north',false).turkey);});
test('st. patrick\'s is one day, easter runs from good friday to sunday, and the cherry blossoms make way for it',()=>{const M=require('../web/moments.js'),s=(d,w='north',h)=>M.season(E.add,d,w,h);
  for(let y=2027;y<2037;y++){A.ok(s(y+'-03-17').patrick&&!s(y+'-03-16').patrick&&!s(y+'-03-18').patrick);A.ok(!s(y+'-03-17','north',false).patrick);
    const a=y%19,b=y/100|0,c=y%100,h=(19*a+b-(b>>2)-((b-((b+8)/25|0)+1)/3|0)+15)%30,l=(32+2*(b%4)+2*(c>>2)-h-c%4)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114,sun=y+'-0'+(n/31|0)+'-'+String(n%31+1).padStart(2,'0');   // worked out the long way
    for(const[i,on]of[[-3,0],[-2,1],[-1,1],[0,1],[1,0]]){const d=E.add(sun,i),o=s(d);A.equal(!!o.easter,!!on,d);if(on)A.ok(!o.blossom,d);A.ok(!s(d,'north',false).easter,d);}}
  A.ok(s('2027-03-25').blossom&&!s('2027-03-26').blossom&&s('2027-03-29').blossom);A.ok(s('2027-03-28','north',false).blossom,'holidays off: the blossoms stay');A.deepEqual(Object.keys(s('2027-03-28','off')),[]);});
test('april fools is one day, everyone fits on the screen, and the egg ends up whole',()=>{const S=require('../web/sprites.js'),M=require('../web/moments.js'),s=(d,h)=>M.season(E.add,d,'north',h);
  A.ok(s('2027-04-01').fools&&!s('2027-03-31').fools&&!s('2027-04-02').fools&&!s('2027-04-01',false).fools);
  for(const f of S.FORMS)for(let t=0;t<30;t++){const l=M.fool(t,f==='egg'?null:(q,d)=>S.make(f,q,0,d));A.ok(l.length);for(const[g,x,y]of l){A.ok(g.every(r=>r.length===g[0].length),f+t);A.ok(x>=0&&x+g[0].length<=48&&y>=0,f+' '+t+' '+x+' '+y);}}
  A.deepEqual(M.fool(29,null),[[S.make('egg','idle',0,0),16,14]]);});
test('the top hat and the bunny ears fit every version and leave the plain one alone',()=>{const S=require('../web/sprites.js'),MO={baby:12,child:10,teen:8,body:9,mind:7,craft:9,home:11,scruffy:10,allround:10};
  for(const form of S.FORMS)if(form!=='egg')for(const q of['idle','walk','happy','sad','blink','yawn','tap','held','held2'])for(const f of[0,1])for(const face of[-1,0,1]){const m=S.make(form,q,f,face),at=[form,q,f,face].join(' ');
    for(const k of['hat','ears','flop']){const g=S.wear(k,form,q,f,face);A.equal(g.length,22,at);A.ok(g.every(r=>r.length===16),at);A.notDeepEqual(g.slice(6),m,at);const t=MO[form.split('-')[0]]+1+6;A.deepEqual(g.slice(t+1),m.slice(t-5),at+' below the mouth');if(k==='hat')A.deepEqual(g.slice(13+(form==='baby'?1:0)),m.slice(7+(form==='baby'?1:0)),at+' face');
      if(k!=='hat'&&!/yawn|held2/.test(q))A.ok(g[t].includes('ww'),at+' buck teeth');}A.deepEqual(S.make(form,q,f,face),m,at);}
  A.deepEqual(S.wear('peel','teen','idle',0,0),S.peel('teen','idle',0,0));});
test('everyone fits in the dragon boat, facing either way',()=>{const S=require('../web/sprites.js'),M=require('../web/moments.js');for(const f of S.FORMS)if(f!=='egg')for(const t of[0,1,3,4,7,9])for(const face of[1,-1])for(const[g,x,y]of M.boat(S.make(f,'idle',0,1,false),t,true,face)){A.ok(x>=0&&x+Math.max(...g.map(r=>r.length))<=31,[f,t,face,x].join());A.ok(y>=0&&y+g.length<=20);}
  for(const k of['tree','lantern','pumpkin','turkey','blossom','patrick','easter'])for(const f of[0,1]){const g=M.corner(k,f);A.ok(g.every(r=>r.length===g[0].length),k);A.ok(k==='turkey'?g[0].length===19&&g.length===15:k==='blossom'?g[0].length===18&&g.length===19:k==='pumpkin'?g[0].length===15&&g.length===13:k==='patrick'?g[0].length===15&&g.length===15:k==='easter'?g[0].length===16&&g.length===14:g[0].length<=11&&g.length<=14,k);}});
test('the balance nudge speaks only when a list is lopsided',()=>{const e=(role,freq='daily')=>({role,freq}),F=e('feed'),P=e('play'),M=e('meal','total'),n=(...x)=>E.nudge(x);
  A.equal(n(),'');A.equal(n(F,P,M),'');A.match(n(F,F,P),/^One big weekly goal/);A.match(n(F,P),/^A gentle start/);A.equal(n(F,F,F,P,P,M),'');A.equal(n(F,P,M,M),'');A.equal(n(F,P,M,M,e('meal','month')),'','a feast is not a big meal');
  A.match(n(F),/plays with it, so the happy hearts stay switched off/);A.match(n(P,M),/feeds it day to day, so only big meals fill the food hearts/);A.match(n(M),/feeds it or plays with it day to day.*fill the hearts/);
  A.match(n(F,F,F,P),/Only one habit plays with it/);A.match(n(F,P,P,P,M,M,M),/Only one habit feeds it/);A.match(n(F,P,M,M,M),/^3 big meals/);
  for(const s of require('../web/starters.js'))A.equal(E.nudge(s.habits),'',s.id);});

/* ---------- version 6: effort ---------- */
const six=(hs,o={})=>{const S=mk(hs,o.start||'2027-01-04',{v:6,...o});if(!o.dirty)for(let i=0;i<100;i++)clean(S,E.add('2027-01-04',i));return S;};
const T=(name,role,minutes,x={})=>({name,role,kind:role==='play'?'body':'mind',log:'timer',minutes,freq:'daily',...x}),C6=(name,role,x={})=>({name,role,kind:role==='play'?'body':'mind',log:'check',freq:'daily',...x});
const WEEKLY={name:'Write',role:'meal',kind:'craft',log:'timer',freq:'total',minutes:180};
const H6=[T('Study','feed',60),T('Stretch','feed',10),T('Walk','play',30)];
/* bring the food row down to 1, then try one day */
function dayOf(study,stretch,diff='classic'){const S=six(H6,{diff});for(let d='2027-01-04';d<='2027-01-06';d=E.add(d,1)){time(S,'h2',d,30);if(diff==='strict'&&d<'2027-01-06'){time(S,'h0',d,60);time(S,'h1',d,10);}}
  const a=see(S,'2027-01-07',1).pet.feed;time(S,'h2','2027-01-07',30);if(study)time(S,'h0','2027-01-07',study);if(stretch)time(S,'h1','2027-01-07',stretch);return see(S,'2027-01-08',1).pet.feed-a;}
test('6: a harder habit weighs more, and half of a timed one counts as half',()=>{
  A.equal(dayOf(60,10),1);A.equal(dayOf(60,0),.5);A.equal(dayOf(30,10),0);A.equal(dayOf(0,10),-.5);A.equal(dayOf(0,0),-1);A.equal(dayOf(29,10),-.5);});
test('6: a size only counts on untimed habits, and starts at medium',()=>{
  A.equal(E.sizeOf(E.cleanEntry({log:'check',effort:3},'2027-01-01')),3);A.equal(E.sizeOf(E.cleanEntry({log:'check'},'2027-01-01')),2);A.equal(E.sizeOf(E.cleanEntry({log:'check',effort:9},'2027-01-01')),2);
  A.equal(E.cleanEntry({log:'timer',minutes:10,effort:3},'2027-01-01').effort,undefined);A.deepEqual([19,20,44,45].map(minutes=>E.sizeOf({log:'timer',minutes})),[1,2,2,3]);});
test('6: a big goal adds two, halfway costs a little, less costs a heart from each',()=>{
  const go=min=>{const S=six([...H6,WEEKLY]);for(let d='2027-01-04';d<='2027-01-10';d=E.add(d,1)){time(S,'h0',d,60);time(S,'h1',d,10);time(S,'h2',d,30);}if(min)time(S,'h3','2027-01-09',min);const p=see(S,'2027-01-11',1).pet;return[p.feed,p.play,p.mistakes];};
  A.deepEqual(go(180),[4,4,0]);A.deepEqual(go(90),[3.5,3.5,0]);A.deepEqual(go(80),[3,3,1]);A.deepEqual(go(0),[3,3,1]);
  const S=six([...H6,WEEKLY]);time(S,'h3','2027-01-09',180);const b=see(S,'2027-01-09',1).pet,a=see(S,'2027-01-10',1).pet;A.ok(a.feed-b.feed<=2);});
test('6: shrugging off a big goal twice keeps the last hearts empty until it is halfway again',()=>{
  const S=six([...H6,WEEKLY]);const all=(a,b)=>{for(let d=a;d<=b;d=E.add(d,1)){time(S,'h0',d,60);time(S,'h1',d,10);time(S,'h2',d,30);}};all('2027-01-04','2027-01-22');
  let p=see(S,'2027-01-15',1).pet;A.equal(p.feed,4,'one bad week heals');p=see(S,'2027-01-22').pet;A.equal(p.feed,3);A.equal(p.play,3);A.deepEqual(p.hold.feed,['h3']);A.equal(p.status,'ok');
  time(S,'h3','2027-01-22',90);p=see(S,'2027-01-22').pet;A.deepEqual(p.hold.feed,[]);A.equal(p.feed,4);});
test('6: a habit ignored for two weeks shows, and one go brings the heart back',()=>{
  const S=six([T('A','feed',30),T('B','feed',30),T('C','feed',10),T('D','play',30)]);for(let d='2027-01-04';d<='2027-01-20';d=E.add(d,1))for(const h of['h0','h1','h3'])time(S,h,d,30);
  A.deepEqual(see(S,'2027-01-15').pet.hold.feed,[]);let p=see(S,'2027-01-19').pet;A.deepEqual(p.hold.feed,['h2']);A.equal(p.feed,3);A.equal(p.play,4);A.equal(p.log.sick,0);
  time(S,'h2','2027-01-19',10);p=see(S,'2027-01-19').pet;A.deepEqual(p.hold.feed,[]);A.equal(p.feed,4);});
test('6: one easy habit neither cures it, brings it back, nor lets it die',()=>{
  const S=six([T('A','feed',60),T('B','feed',60),T('C','feed',10),T('D','play',45)]);for(let d='2027-01-04';d<='2027-03-10';d=E.add(d,1))time(S,'h2',d,10);
  const p=see(S,'2027-03-10').pet;A.equal(p.status,'away');A.equal(p.log.left,1);A.equal(p.log.returned,0);
  for(const d of['2027-03-11','2027-03-12','2027-03-13']){time(S,'h0',d,60);time(S,'h3',d,45);}A.equal(see(S,'2027-03-14').pet.status,'ok');});
test('6: doing nothing at all still ends it, at every difficulty',()=>{for(const diff of['gentle','classic','strict']){const r=see(six(H6,{diff}),'2027-03-15');A.equal(r.album[0].cause,'neglect',diff);}});
test('6: one terrible week makes nobody leave on classic, and no day costs more than two hearts',()=>{
  for(const diff of['classic','strict']){const S=six([...H6,WEEKLY],{diff});let last=null;for(let d='2027-01-04';d<='2027-03-20';d=E.add(d,1)){const bad=d>='2027-02-01'&&d<='2027-02-07';if(!bad){time(S,'h0',d,60);time(S,'h1',d,10);time(S,'h2',d,30);if(E.dow(d)===6)time(S,'h3',d,180);}
      clean(S,d);const p=see(S,E.add(d,1),1).pet;if(last&&p.status!=='away'){A.ok(last.feed-p.feed<=2&&last.play-p.play<=2,diff+d);}last=p;}
    if(diff==='classic')A.equal(last.log.left,0);A.equal(last.status,'ok');}});
test('6: hearts always stay in quarters, and moving onto version 6 leaves lived days alone',()=>{
  const S=mk([...H6,WEEKLY],'2027-01-04',{v:5});for(let d='2027-01-04';d<='2027-02-20';d=E.add(d,1)){if(d.charCodeAt(9)%3)time(S,'h0',d,40);if(d.charCodeAt(9)%2)time(S,'h1',d,10);if(d.charCodeAt(9)%4)time(S,'h2',d,30);}
  const a=see(S,'2027-02-01',1).pet;A.equal(E.upgrade(S,'2027-02-01'),true);A.equal(E.ruleAt(S,'2027-02-01').flow,true);A.equal(E.ruleAt(S,'2027-01-31').flow,undefined);
  const b=see(S,'2027-02-01',1).pet;A.deepEqual([b.feed,b.play,b.mistakes,b.age],[a.feed,a.play,a.mistakes,a.age]);
  for(let d='2027-02-01';d<='2027-02-20';d=E.add(d,1)){const p=see(S,d).pet;for(const r of['feed','play']){A.equal(p[r]*4%1,0);A.equal(p.risk[r]*4%1,0);A.ok(p[r]>=0&&p[r]<=4);}}});
test("6: a goal for other days isn't today's business",()=>{const S=six([T('A','feed',30),{...WEEKLY,only:[5,6,0]}]);let f=see(S,'2027-01-07').pet.facts;A.equal(f.plan.all[1],0);f=see(S,'2027-01-08').pet.facts;A.equal(f.plan.all[1],1);});
test('the pages and the apps carry the same version',()=>{const w={};new Function('self',require('fs').readFileSync(__dirname+'/../web/version.js','utf8'))(w);A.equal(w.HATCH_VERSION,require('../package.json').version);});
test('the lunar holidays match the calendar, and stay put until 2036',()=>{const M=require('../web/moments.js'),f=new Intl.DateTimeFormat('en-u-ca-chinese',{month:'numeric',day:'numeric',timeZone:'UTC'}),on=d=>f.formatToParts(new Date(d+'T04:00:00Z')).filter(x=>['month','day'].includes(x.type)).map(x=>x.value).join('/');
  for(const d of M.NEWYEAR)A.equal(on(d),{'2027-02-06':'12/30','2030-02-03':'1/2'}[d]||'1/1',d);   // those two new moons fall minutes from midnight in beijing, and this calendar rounds them the wrong way
  for(const d of M.LUNAR.boat)A.equal(on(d),'5/5',d);for(const d of M.LUNAR.moon)A.equal(on(d),'8/15',d);for(const l of[M.NEWYEAR,M.LUNAR.boat,M.LUNAR.moon])A.deepEqual(l.map(d=>+d.slice(0,4)),[2027,2028,2029,2030,2031,2032,2033,2034,2035,2036]);
  const s=(d,w='north',h)=>M.season(E.add,d,w,h);A.ok(s('2027-06-08').boat&&s('2027-06-09').boat&&!s('2027-06-10').boat);A.ok(s('2027-03-25').blossom&&!s('2027-03-25','south').blossom&&s('2027-09-20','south').blossom);A.ok(s('2027-10-31').pumpkin&&!s('2027-11-01').pumpkin&&!s('2027-10-31','north',false).pumpkin);});
test('every line fits the desktop bubble',()=>{const L=require('../web/lines.js'),N='Metal Gear 0';for(const[k,l]of Object.entries(L.WORDS))for(let i=0;i<l.length;i++)A.ok(L.word({kind:k,n:100},i,'Reading').length<=44,k+i);
  for(const to of Object.keys(L.GROW))A.ok(L.grow({t:'grew',to},N).length<=41,to);for(const[from,to]of[['mind','scruffy'],['scruffy','mind'],['mind','allround'],['mind','body']])A.ok(L.grow({t:'changed',from,to},N).length<=44);});
test('a file from before sizes opens whole, and is marked so an older hatch leaves it alone',()=>{
  const S=mk(W,'2027-01-01',{v:5});range(S,'2027-01-01','2027-01-05');const f=JSON.parse(JSON.stringify({...S,v:2})),o=E.norm(f);A.equal(o.v,3);A.equal(E.SCHEMA,3);
  for(const k of['habits','logs','sessions','cares','eggs','pauses'])A.deepEqual(o[k],E.norm(S)[k],k);A.deepEqual(o.settings.rules,E.norm(S).settings.rules);});
test('nothing done before it hatched counts: not daily, weekly, monthly, from hatch or from tick, nor for a second pet',()=>{
  const daily={name:'Read',log:'check',freq:'daily',role:'feed',kind:'mind'},week={name:'Write',log:'timer',freq:'total',minutes:120,role:'meal',kind:'craft'},times={name:'Run',log:'check',freq:'times',times:2,role:'meal',kind:'body'},month={name:'Letter',log:'check',freq:'month',times:1,role:'meal',kind:'craft'};
  const born=(start,v,early)=>{const S=mk([daily,week,times,month],early,{v});S.settings.rules[0].from=early;S.eggs[1].start=start;return S;};
  const facts=(S,d)=>see(S,d).pet.facts.meals,ext=(S,h,d,min,done)=>{S.ext[h+'|'+d]={ms:min*6e4,iv:min?[[at(d,9),at(d,9)+min*6e4]]:[],done:!!done,at:at(d,9),updatedAt:u++};};
  for(const v of[6,7]){                                    // hatches on a friday, with the week and the month already under way
    const S=born('2027-01-15',v,'2027-01-01');ext(S,'h1','2027-01-12',130);check(S,'h2','2027-01-11');check(S,'h2','2027-01-13');check(S,'h3','2027-01-05');check(S,'h0','2027-01-14');
    A.equal(facts(S,'2027-01-15'),v===7?0:3,'version '+v);const p=see(S,'2027-01-15').pet;A.equal(p.stage,'egg','still waiting for its first habit');}
  const S=born('2027-01-15',7,'2027-01-01');ext(S,'h1','2027-01-14',100);ext(S,'h1','2027-01-15',60);const w=d=>E.weekOf(S,E.index(S,at(d,20)),S.habits.h1,S.habits.h1.history[0],d).ms/6e4;A.equal(w('2027-01-14'),100,'before it, as it was');A.equal(w('2027-01-15'),60,'only its own');
  ext(S,'h1','2027-01-17',60);A.equal(w('2027-01-17'),120);A.equal(facts(S,'2027-01-17'),1,'and its own work still feeds it');A.equal(w('2027-01-18'),0);
  const q=see(born('2027-01-15',7,'2027-01-01'),'2027-01-19').pet;A.equal(q.mistakes,0,'a week it was only partly there for costs nothing');
  const T=born('2027-01-15',7,'2027-01-01');T.eggs[2]={start:'2027-01-20',name:'Bo',updatedAt:u++};ext(T,'h1','2027-01-18',130);A.equal(E.weekOf(T,E.index(T,at('2027-01-20',20)),T.habits.h1,T.habits.h1.history[0],'2027-01-20').ms,0,'nor what the last pet was fed');
});
test('progress counts which one it was',()=>{const S=mk([{...W[0],acts:['walk','run']},W[1]],'2027-01-04');let u=9;const put=(h,d,done,act)=>{S.logs[h+'|'+d]={hid:h,date:d,done,act,at:u,updatedAt:u++};};
  put('h0','2027-01-04',true,'walk');put('h0','2027-01-05',true,'run');put('h0','2027-01-06',true,'run');put('h0','2027-01-07',false,'walk');put('h0','2027-01-08',true,null);put('h0','2026-12-30',true,'walk');put('h1','2027-01-04',true,null);
  const at=()=>E.progress(S,Date.parse('2027-01-10T08:00:00Z'),'2027-01-10',13).map(r=>r.acts);A.deepEqual(at(),[[['run',2],['walk',1]],[]]);S.habits.h0.history.push({...S.habits.h0.history[0],from:'2027-01-09',on:false});A.deepEqual(at()[0],[['run',2],['walk',1]],'retired ones keep theirs');});
test('every version with legs walks with both of them',()=>{const S=require('../web/sprites.js'),low=(g,a)=>g[15].slice(a,a+8)!=='........';
  for(const form of S.FORMS)for(const scarf of[false,true])for(const face of[-1,1]){if(form==='egg')continue;const a=S.make(form,'walk',0,face,scarf),b=S.make(form,'walk',1,face,scarf),still=S.make(form,'idle',0,face,scarf),at=[form,scarf,face].join(' ');
    if(form==='baby'){A.deepEqual(a,b,at);A.deepEqual(a,still,at);continue;}
    if(scarf){A.deepEqual([low(a,8),low(b,8)],[true,false],at);A.ok(/^(\.{8}|\.{5}#\.\.)$/.test(a[15].slice(0,8)),at+' only the end of the scarf may hang there');}
    else{A.deepEqual([low(still,0),low(still,8)],[true,true],at+' stands on both');A.deepEqual([low(a,0),low(a,8),low(b,0),low(b,8)],[false,true,true,false],at+' takes turns');}
    for(const g of[a,b])A.deepEqual(g.slice(0,14),still.slice(0,14),at+' only the legs move');
    A.deepEqual(S.make(form,'tap',0,face,scarf),still,at);A.deepEqual(S.make(form,'tap',1,face,scarf),b,at+' taps one foot');}});
test('every version goes oh when it is picked up, with small eyes and big ones',()=>{const S=require('../web/sprites.js');
  for(const form of S.FORMS)if(form!=='egg')for(const f of[0,1])for(const[shut,oh]of[['held','held2'],['held3','held4']]){const a=S.make(form,shut,f,0,false),b=S.make(form,oh,f,0,false);A.notDeepEqual(a,b,form+' '+oh);A.notDeepEqual(S.make(form,'held',f,0,false),S.make(form,'held3',f,0,false),form+' eyes');}});
test('the moon festival peel fits every version, keeps its face, and goes no higher than three rows up',()=>{const S=require('../web/sprites.js');
  for(const form of S.FORMS)if(form!=='egg')for(const q of['idle','walk','happy','sad','sleep','blink'])for(const f of[0,1])for(const face of[-1,0,1]){const g=S.peel(form,q,f,face),m=S.make(form,q,f,face),at=[form,q,f,face].join(' '),eyes={baby:9,child:7,teen:5,body:6,mind:4,craft:6,home:8,scruffy:7}[form]||6;
    A.equal(g.length,19,at);A.ok(g.every(r=>r.length===16),at);A.deepEqual(g.slice(eyes+3),m.slice(eyes),at+' face');A.ok(g.slice(0,eyes+3).join('').split('w').length>8,at+' white');A.deepEqual(S.make(form,q,f,face),m,at+' the plain one is untouched');}});
test('sunglasses go on every version, and the usual glasses come off',()=>{const S=require('../web/sprites.js');A.deepEqual(S.make('allround-mind','cool',0,0,false),S.make('allround','cool',0,0,false));
  for(const form of S.FORMS)if(form!=='egg')A.notDeepEqual(S.make(form,'cool',0,0,false),S.make(form,'happy',0,0,false),form);});
test('a sad face is its own face on every version, with a tear on the body and not on white',()=>{const S=require('../web/sprites.js'),n=(g,c)=>g.join('').split(c).length;
  for(const form of S.FORMS)for(const face of[-1,0,1]){if(form==='egg')continue;const sad=S.make(form,'sad',0,face,false),at=form+' '+face;for(const q of['idle','happy','sick','sleep'])A.notDeepEqual(sad,S.make(form,q,0,face,false),at+' '+q);}
  for(const form of['baby','child','teen','body','craft','home','scruffy'])A.equal(n(S.make(form,'sad',0,0,false),'w')-n(S.make(form,'idle',0,0,false),'w'),2,form+' has one tear');});
test('a girl or a boy: the same everywhere, for good, and about even',()=>{
  let g=0;for(let i=0;i<4000;i++){const S={root:{id:'r'+i.toString(36)}};const a=E.sex(S,1);A.ok(['girl','boy'].includes(a));A.equal(E.sex({root:{id:S.root.id}},1),a);g+=a==='girl';}A.ok(g>1850&&g<2150,String(g));
  for(let n=1;n<=12;n++){let k=0;for(let i=0;i<4000;i++)k+=E.sex({root:{id:'q'+i.toString(36)}},n)==='girl';A.ok(k>1850&&k<2150,'egg '+n+' '+k);}
  {let same=0;for(let i=0;i<4000;i++){const S={root:{id:'z'+i.toString(36)}};same+=E.sex(S,1)===E.sex(S,2);}A.ok(same>1850&&same<2150,'the last one says nothing about the next '+same);}
  const S={root:{id:'k3x'}};A.ok(new Set(Array.from({length:12},(_,n)=>E.sex(S,n+1))).size===2,'the next pet gets its own');});
