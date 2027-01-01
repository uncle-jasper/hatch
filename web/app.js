/* hatch app: the device, the habit list and everything you can press */
(function(root){
'use strict';
const E=root.Engine,SP=root.Sprites,M=root.Moments,Say=root.Lines,Cards=root.Cards,KEY='hatch_state_v1',LKEY='hatch_local',BKEY='hatch_before_reset';
const $=s=>document.querySelector(s),desk=root.desk||null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const read=(k,z)=>{try{return JSON.parse(localStorage.getItem(k))||z;}catch(e){return z;}};
let S=E.norm(read(KEY,null)),L=read(LKEY,{});
const dusk=matchMedia('(prefers-color-scheme:dark)');
const plain=()=>!!(L.exec&&S.root);                          // executive mode, on this device only
const lsave=()=>localStorage.setItem(LKEY,JSON.stringify(L));
const today=()=>E.dk(Date.now());
const T=()=>S.active.hid?S.active:(root.Sync&&Sync.live)||{hid:null,start:null};   // the running timer: hatch's own, or one a linked goal has going in tick
const both=(id,d)=>Bridge.reaches(S,id,d||today());                        // the tick goal this habit shares its log with, if it does
const ours=(id,d)=>!!both(id,d)||!(S.habits[id]&&S.habits[id].link);   // may tick's half of a day be changed here? yes if it goes both ways, or once the habit has left tick
const nx=o=>Math.max(Date.now(),((o&&o.updatedAt)||0)+1);
let saveT,fest={};
function save(){localStorage.setItem(KEY,JSON.stringify(S));clearTimeout(saveT);saveT=setTimeout(()=>Sync.sync(),1200);refresh(true);if(ding){ding=false;plink();}}
function jot(k,x){S.cares[k]={...x,updatedAt:nx(S.cares[k])};localStorage.setItem(KEY,JSON.stringify(S));clearTimeout(saveT);saveT=setTimeout(()=>Sync.sync(),1200);}   // a small thing every device should know, like what has been said

/* ---------- state worth keeping between frames ---------- */
let R=null,view=0,more=false,sel=-1,mode='pet',cur=-1,anim=null,day=today();
const SHELLS={tangerine:'#f08a4b',seafoam:'#6fc0a8',grape:'#8f7bd1',bubblegum:'#ee86ab',lemon:'#eac545',sky:'#6da9dc',brick:'#b9503f',graphite:'#5a5d63'};
const TINTS={classic:['#c3cfa1','#222b1c','#dfe8c3'],grey:['#c6cac6','#23272a','#e4e8e4'],amber:['#e8b65a','#3a2208','#f7d694'],blue:['#a9c8e0','#14273d','#d2e4f2']};
const look=()=>({shell:'tangerine',tint:'classic',petMode:'classic',petColor:'#f2a65a',season:'north',stay:true,holidays:!S.settings.look||S.settings.look.season!=='off',sound:false,frame:'egg',ghost:true,...S.settings.look});
const pal=(p,floating)=>{const t=TINTS[look().tint]||TINTS.classic,c=p&&p.color&&p.color.css;
  return{ink:t[1],body:c||(floating?t[2]:t[0]),light:c?'#fffaf0':t[2],bg:t[0]};};

/* ---------- sleep ---------- */
const mins=s=>{if(!s)return null;const[h,m]=String(s||'').split(':').map(Number);return Number.isFinite(h)?h*60+(m||0):null;};
function night(now){                                    // the evening this night belongs to, or null when awake
  const z={bed:'22:30',wake:'07:00',...S.settings.sleep},d=E.dk(now),x=new Date(now),t=x.getHours()*60+x.getMinutes();
  const bed=q=>{const w=E.dow(q),b=mins((w===5||w===6)&&z.bedWe||z.bed)??1350;return b<720?b+1440:b;},wake=q=>{const w=E.dow(q);return mins((w===0||w===6)&&z.wakeWe||z.wake)??420;};
  if(t>=bed(d))return d;const y=E.add(d,-1);if(t<wake(d)&&t+1440>=bed(y))return y;return null;
}
const lightOff=n=>!(S.cares['lamp|'+n]&&!S.cares['lamp|'+n].deleted);   // off by itself at bedtime. the button turns it on for that night, and off again

function refresh(mine){
  const d=today();if(d!==day){day=d;view=0;more=false;}
  R=E.run(S,Date.now(),d,root.Sync&&Sync.live);fest=M.season(E.add,d,look().season,look().holidays);SP.scarf=fest.scarf;if(fest.patrick&&R.pet)R.pet.color={mode:'green',css:'#58b368',why:'green today'};
  news(mine===true);if(!cover())muse();next();
  const g=T().hid&&running();                       // two beeps the moment the goal is reached, if the app is open
  if(!g)rang=null;else if(rang!==null&&rang[0]===T().start&&!rang[1]&&g.full){if(desk&&!seen&&!isOut())hit={id:'target|'+T().start,at:T().start,text:g.h.name+': '+dur(g.need)+' done'};if(plain())soft('goal');else{beep(1200,120);setTimeout(()=>beep(1600,160),160);}toast('goal reached: '+g.h.name);}
  if(g)rang=[T().start,g.full];
  paint();
  if(root.Setup)root.Setup.askMove();
}

/* ---------- shows: what it does when something gets done, or when it grows ----------
   everything done here plays at once. what was done elsewhere, or while the app was closed, waits in L.q and is caught up on
   once: a meal and a game at most, or just the feast. the mess that follows only appears after that */
const SHOW={eat:4000,play:4000,feast:6000,sweep:2000,grow:3200,hop:1800,fool:9000};
let Q=[],want=null,seen=true;                           // seen: on a computer, whether the window is open
const on=()=>anim&&anim.until>Date.now(),acting=()=>on()&&!!M.SHOWS[anim.t]?anim:null,growing=()=>on()&&anim.t==='grow'?anim:null,fooling=()=>on()&&anim.t==='fool'?anim:null;
const held=()=>!!(R&&R.pet&&R.pet.status==='ok'&&((L.q&&L.q.length)||(anim&&anim.late&&(on()||Q.length)))),poops=()=>held()?[]:R.pet.poops;
const watched=()=>!plain()&&(isOut()||(seen&&!document.hidden&&$('#sheet').hidden&&mode==='pet'));
const free=p=>!!p&&!R.soon&&!p.paused&&p.status==='ok'&&p.form!=='egg'&&!T().hid&&!night(Date.now());
const grown=l=>Say.grow(l,nm())+(l.t==='hatched'&&R.pet?` It\u2019s a ${E.sex(S,R.pet.n)}!`:'');
function news(mine){
  if(!S.root||!R)return;const t=today(),y=E.add(t,-1),now=[y,t].flatMap(d=>E.deeds(S,R.ix||{},d)),old=L.seen,was=JSON.stringify([L.seen,L.q]);
  if(want){const x=now.find(q=>q.id===want.id&&q.d===t&&!(old||[]).includes(q.k));Q=[x?x.t:want.role==='play'?'play':'eat'];if(anim&&!on())anim=null;else if(on()&&anim.t!=='grow')anim=null;want=null;L.q=[];}
  else if(old&&!mine){const f=now.filter(x=>!old.includes(x.k));if(f.length)L.q=[...(L.q||[]),...f.map(x=>({d:x.d,t:x.t}))];}
  L.seen=now.map(x=>x.k);L.q=(L.q||[]).filter(x=>x.d>=y);if(JSON.stringify([L.seen,L.q])!==was)lsave();
}
/* growing up is shown once, on whichever device sees it first */
function grew(p){const l=p.log.events.map((e,i,a)=>({...e,from:e.from||(i?(a.slice(0,i).reverse().find(x=>x.to)||{}).to:'')||'egg'})).filter(e=>['hatched','grew','changed'].includes(e.t)&&E.diff(e.d,today())<=7&&!S.cares[`grew|${p.n}|${e.d}|${e.t}`]);
  if(!l.length)return null;for(const e of l)jot(`grew|${p.n}|${e.d}|${e.t}`,{date:today(),at:Date.now(),line:e===l.at(-1)?{t:e.t,from:e.from,to:e.to}:null});
  const e=l.at(-1);return{from:e.from,to:p.form};}
function begin(t,x){anim={t,from:Date.now(),until:Date.now()+SHOW[t],...x};tellDesk();}
/* once on april 1, on whichever device sees it first, and only when nothing needs anyone. an egg gets its own */
const FOOL=()=>'fool|'+today(),revealed=a=>Date.now()-a.from>=(a.egg?14:13)*300;
function prank(p,egg){if(!fest.fools||day!==today()||S.cares[FOOL()]||!watched()||isOut()||view||(egg?p.form!=='egg'||p.paused||T().hid:p.poops.length))return false;jot(FOOL(),{date:today()});begin('fool',{egg});paint();return true;}
function next(){
  {const a=fooling();if(a&&!a.out&&revealed(a)){a.out=true;paint();}}
  if(on()||cover())return;const p=R&&R.pet,had=anim;
  if(had&&!Q.length&&!(L.q&&L.q.length)&&!(had.t==='sweep')){anim=null;if(M.SHOWS[had.t]||had.t==='grow'||had.t==='fool'){paint();}}
  if(had&&had.t==='sweep')return begin('hop');
  if(!free(p)){Q=[];if(anim&&!on())anim=null;if(p)prank(p,true);return;}
  if(!watched())return;
  const g=grew(p);if(g)L.aloud=isOut();if(g)return begin('grow',{...g,late:had&&had.late});
  if(Q.length)return begin(Q.shift(),{late:had&&had.late});
  if(L.q&&L.q.length){const k=L.q.map(x=>x.t);Q=k.includes('feast')?['feast']:['eat','play'].filter(x=>k.includes(x));L.q=[];lsave();return begin(Q.shift(),{late:true});}
  prank(p,false);
}
const skip=()=>{if(on()&&anim.t!=='hop'){const f=fooling();anim=null;Q=[];if(f)paint();}};

/* ---------- the few things it says ---------- */
const chatty=p=>!!p&&!R.soon&&!p.paused&&(p.status==='ok'||p.status==='sick')&&p.form!=='egg'&&!T().hid&&!night(Date.now());
const seed=()=>E.hash(((S.root&&S.root.id)||'')+'word'+today());
function muse(){                                        // decided once, on one device, and then every device knows
  const p=R&&R.pet;if(!S.root||!p||look().words===false||!chatty(p)||moment()==='nap')return;
  if(!S.cares['word|'+today()]){const w=E.word(S,R.ix||{},p,today());if(w)jot('word|'+today(),{date:today(),...w});}
}
function said(){const w=S.cares['word|'+today()],p=R.pet;if(!w||look().words===false||!chatty(p)||p.rest||(p.status!=='ok'&&w.kind!=='back'))return null;const h=S.habits[w.hid];return Say.word(w,seed(),h?h.name:'');}
function saying(){                                      // the line under the egg: ten minutes from when you first see it
  const p=R.pet,now=Date.now();if(!p)return null;
  const g=E.cares(S,'grew').filter(x=>x.line&&now-x.at<6e5).at(-1);if(g&&!growing())return grown(g.line);if(g)return null;
  const w=said();if(!w||moment()==='nap')return null;
  if((!L.word||L.word.d!==today())&&seen&&!document.hidden){L.word={d:today(),at:now};lsave();}
  return L.word&&L.word.d===today()&&now-L.word.at<6e5?w:null;}
const ASK={smaller:h=>`Maybe a smaller goal for ${h}?`,more:()=>'Ready for more?',easier:()=>'Shall we take it a bit easier?'};
let offR=null,offO=null;
function offered(){const p=R&&R.pet;if(!S.root||!p||R.soon||p.rest||T().hid||night(Date.now()))return null;if(offR!==R){offR=R;offO=E.offer(S,R.ix||{},p,today());}return offO;}

/* ---------- words ---------- */
const nm=()=>(R.pet&&R.pet.name)||'your pet';
const dur=ms=>{const m=Math.floor(ms/60000);return m<60?m+'m':Math.floor(m/60)+'h'+(m%60?' '+String(m%60).padStart(2,'0')+'m':'');};
const andList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' or '+a[a.length-1];
const roleNames=r=>R.pet.facts.list.filter(x=>x.due&&!x.done&&(x.e.role===r)).map(x=>x.h.name);
function words(){
  if(!S.root)return '';if(cover())return 'Updating...';
  if(!R.pet){const w=R.waiting;return w?(w.cause==='neglect'?`${w.name||'Your pet'} is gone. There is an egg here.`:`${w.name||'Your pet'} has retired, and left you an egg.`):'';}
  const p=R.pet,N=nm();
  {const a=fooling();if(a)return revealed(a)?'April fools!':a.egg?'Here it comes...':`${N} packed a bag and left a letter.`;}
  if(R.soon)return `${N} hatches on ${E.nice(p.start)}.`;
  if(p.paused)return `On holiday. ${N} is fine until you're back.`;
  if(p.status==='egg')return 'Something is moving. Do your first habit and it hatches.';
  {const o=offered();if(o&&o.kind==='easier'&&p.status!=='ok')return `${ASK.easier()} ${p.status==='away'?`${N} is away, but wants to come home.`:`${N} is sick.`}`;}
  if(p.status==='away'){const n=p.need-p.backGood;return `${N} packed a bag and left. ${n} more good day${n===1?'':'s'} within ${p.left} will bring it home.`;}
  const hi=p.status==='sick'&&saying();if(hi)return `${hi} ${N} is sick, but ${p.needClean?'a clean and about half of today':p.facts.dueAny?'about half of today':'any habit'} will fix that.`;
  if(p.needClean)return `${N} is sick from the mess. Clean up${p.facts.any?'':', then do about half of today,'} and it gets better.`;
  if(p.status==='sick')return `${N} is sick. ${p.facts.dueAny?`Do about ${E.ruleAt(S,today()).enough===.5?'half':Math.round((E.ruleAt(S,today()).enough||0)*100)+'%'} of today and it gets better.`:'Any habit today is the cure.'}${p.left<=1?' It won\u2019t stay much longer.':''}`;
  if(night(Date.now())){return `${N} is asleep.`;}
  if(T().hid&&S.habits[T().hid]){const r=running(),w=S.habits[T().hid].name;return r&&r.need?`${w}: ${dur(r.ms)} of ${dur(r.need)}${r.wk?' this week':''}. ${r.full?'Goal reached!':N+' is working alongside you.'}`:`${w}. ${N} is working alongside you.`;}
  {const s=saying();if(s)return s;}
  if(poops().length)return p.poops.length>1?`It's a mess in here. Clean up after ${N}.`:`${N} left you something. Clean it up.`;
  const lo=[];if(p.meters.feed&&p.feed<=1)lo.push('feed');if(p.meters.play&&p.play<=1)lo.push('play');
  for(const r of lo){const a=roleNames(r);if(a.length)return `${N} is ${r==='feed'?'hungry':'miserable'}. ${andList(a)} would help.`;}
  {const o=offered();if(o)return ASK[o.kind](o.hid?S.habits[o.hid].name:'');}
  if(party())return `Happy birthday! ${N} made you a cake.`;
  if(fest.fireworks&&p.status==='ok')return `Happy New Year from ${N}.`;
  const nc=newCard();if(nc)return `${N} brought back a postcard. It's in the album.`;
  const v=visitor();if(v)return `${v.name||'An old friend'} dropped by${isOut()?`, but ${N} is out`:` to see ${N}`}.`;
  if(p.stuffed&&p.facts.feasts)return `What a feast. ${N} will be full for days.`;
  const mo=moment();if(mo)return M.say(mo,N);
  const f=roleNames('feed'),y=roleNames('play');
  if(f.length)return `${N} is waiting for ${andList(f)}.`;
  if(y.length)return `${N} wants to play: ${andList(y)}.`;
  const hd=p.hold&&[...new Set([...p.hold.feed,...p.hold.play])].map(i=>S.habits[i]).find(Boolean);if(hd&&p.status==='ok')return `${N} is still hoping for ${hd.name}. The last heart is waiting for it.`;
  const w=p.facts.list.find(x=>x.w&&!x.w.met&&x.e.freq!=='month'&&!E.offDay(x.e,today()))||p.facts.list.find(x=>x.w&&!x.w.met&&E.add(today(),7).slice(0,7)!==today().slice(0,7));   // a monthly one only comes up in the last week
  if(p.rest)return `${N} is resting today.${w?` ${w.h.name} is still open this ${w.e.freq==='month'?'month':'week'}.`:''}`;
  if(w&&!p.facts.dueAny)return `${N} is hoping for ${w.h.name}.`;
  return p.facts.any?`${N} is happy. That's everything for today.`:`${N} is happy. Nothing due today.`;
}
/* something it's up to by itself, if all is well and nobody needs anything */
function moment(){const p=R&&R.pet,now=Date.now();if(!p||R.soon||p.paused||p.status!=='ok'||p.form==='egg'||poops().length||on()||T().hid||night(now))return null;
  if((p.meters.feed&&p.feed<=1)||(p.meters.play&&p.play<=1))return null;if(party()||fest.fireworks||visitor())return null;
  const d=new Date(now);return M.at(E.hash,((S.root&&S.root.id)||'')+p.n,today(),d.getHours()*60+d.getMinutes(),p.form);}
const party=()=>{const p=R&&R.pet;return !!p&&!R.soon&&!p.paused&&p.status==='ok'&&p.form!=='egg'&&E.isBirthday(S,today());};   // the person's birthday, not the pet's
/* a retired pet, dropping by */
function visitor(){const p=R&&R.pet,now=Date.now();if(!p||R.soon||p.paused||p.status!=='ok'||p.form==='egg'||poops().length||on()||T().hid||night(now)||party()||fest.fireworks)return null;
  const old=R.album.filter(x=>x.cause==='retired'&&x.form!=='egg');
  const d=new Date(now),i=M.visit(E.hash,((S.root&&S.root.id)||'')+p.n,today(),d.getHours()*60+d.getMinutes(),old.length);return i<0?null:old[i];}
const newCard=()=>{const c=R.pet&&R.pet.cards.find(x=>x.d===today());return c&&L.card!==c.d?c:null;};   // not looked at yet
const needs=()=>{const p=R.pet;if(!p)return !!R.waiting;if(R.soon||p.paused)return false;
  return p.status==='sick'||p.status==='away'||poops().length>0||(p.meters.feed&&p.feed<=1)||(p.meters.play&&p.play<=1);};

/* ---------- the screen ---------- */
const W=48;let H=32;const lcd=$('#lcd');
/* the screen is worked out first, and only painted if it changed. most frames it hasn't, and that saves battery */
const cx=(()=>{const c=lcd.getContext('2d');let ops=[],was='',pics=0;return{
  set fillStyle(v){ops.push('fillStyle',v);},fillRect(...a){ops.push('fillRect',a);},setTransform(...a){ops.push('setTransform',a);},drawImage(i,...a){i.n=i.n||++pics;ops.push('drawImage',[i,...a]);},
  start(){ops=[];},wipe(){was='';},
  show(){const k=ops.map(o=>Array.isArray(o)?o.map(x=>x&&x.n?'#'+x.n:x).join():o).join('|');if(k===was)return false;was=k;for(let i=0;i<ops.length;i+=2)if(ops[i]==='fillStyle')c.fillStyle=ops[i+1];else c[ops[i]](...ops[i+1]);return true;}};})();
let PX=9,grid=null,gridKey='';const wide=matchMedia('(orientation:landscape) and (min-width:560px) and (max-height:900px)');
/* the screen only ever grows in whole steps, so every pet pixel is the same whole number of real ones. the shell, icons and buttons follow it.
   without the egg, the screen and its two rows of icons are one block, 48 by 59 pet pixels. on the desktop the window snaps to its width (main.js) */
function fit(){cx.wipe();                                         // egg: 48x32. big screen: as wide as the window, and taller
  const big=look().frame==='screen'&&!plain(),st=document.body.style,dpr=root.devicePixelRatio||1,win=document.documentElement.clientWidth;document.body.classList.toggle('big',big);H=big?44:32;let room;document.body.classList.toggle('desk',!!desk);if(desk&&desk.square)desk.square(big);
  if(wide.matches){                                     // turned sideways: pet on the left, list on the right
    const dv=$('#device'),c=getComputedStyle(dv);
    room=big?Math.min((dv.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom))*W/59,innerWidth*.46):216*Math.min(1.9,(innerHeight-24)/386,innerWidth*.55/338);
  }else if(big)room=desk?win:Math.min(440,win);
  else room=216*Math.min((Math.min(440,win)-36)/338,desk?innerHeight*.56/376:1);
  PX=Math.max(2,Math.floor(room*dpr/W+.02));const w=W*PX/dpr,k=w/216;
  lcd.width=W*PX;lcd.height=H*PX;lcd.style.width=w+'px';lcd.style.height=H*PX/dpr+'px';gridKey='';
  st.setProperty('--k',k);st.setProperty('--u',PX/dpr+'px');st.setProperty('--tz',desk?Math.max(.88,Math.min(1,win/376)):1);st.setProperty('--lw',w+'px');st.setProperty('--ic',9*Math.max(1,Math.floor((big?3.65*PX/dpr:20*k)*dpr/9+.02))/dpr+'px');st.setProperty('--dev',(big?Math.ceil(w):Math.round(338*k))+'px');
}
/* a real lcd: every unlit pixel is still faintly there, and a hairline of screen shows between them all */
function ghosts(bg,ink,dark){
  const k=[bg,ink,dark,PX,H].join();if(k!==gridKey){gridKey=k;const g=Math.max(1,Math.round(PX*.1)),mk=(f)=>{const c=document.createElement('canvas');c.width=lcd.width;c.height=lcd.height;f(c.getContext('2d'));return c;};
    grid={under:mk(x=>{x.fillStyle=dark?bg:ink;x.globalAlpha=dark?.07:.065;for(let j=0;j<H;j++)for(let i=0;i<W;i++)x.fillRect(i*PX,j*PX,PX-g,PX-g);}),
      over:mk(x=>{x.fillStyle=bg;x.globalAlpha=dark?.12:.42;for(let i=0;i<W;i++)x.fillRect((i+1)*PX-g,0,g,H*PX);for(let j=0;j<H;j++)x.fillRect(0,(j+1)*PX-g,W*PX,g);})};}
  return grid;
}
const DIG={0:['###','#.#','#.#','#.#','###'],1:['.#.','##.','.#.','.#.','###'],2:['###','..#','###','#..','###'],3:['###','..#','###','..#','###'],4:['#.#','#.#','###','..#','..#'],5:['###','#..','###','..#','###'],6:['###','#..','###','#.#','###'],7:['###','..#','..#','..#','..#'],8:['###','#.#','###','#.#','###'],9:['###','#.#','###','..#','###'],':':['.','#','.','#','.']};
const SIGN={girl:['.###.','#...#','#...#','.###.','..#..','.###.','..#..'],boy:['....###','.....##','.####.#','#...#..','#...#..','#...#..','.###...']};
const AGE=['.#...##.###','#.#.#...#..','###.#.#.##.','#.#.#.#.#..','#.#..##.###'];
function digits(s,x,y,pl){for(const c of s){const g=DIG[c];if(g){SP.draw(cx,g,x,y,PX,pl);x+=g[0].length+1;}}}
/* the running timer: this session on the clock, and everything so far against the goal on the bar */
let rang=null;
function running(){const h=S.habits[T().hid],e=h&&E.entry(h,today());if(!e)return null;const now=Date.now(),wk=e.freq==='total';
  const ms=(wk?E.weekOf(S,R.ix||{},h,e,today()).ms:E.msOn(S,R.ix||{},h,today())),timed=e.log==='timer';
  return{h,wk,ms,run:now-T().start,need:timed?e.minutes*60000:0,full:timed&&ms>=e.minutes*60000};}
function clock(c){const r=running(),s=Math.max(0,Math.floor((Date.now()-T().start)/1000)),two=n=>String(n).padStart(2,'0'),h=Math.floor(s/3600);
  digits(h?h+':'+two(Math.floor(s/60)%60)+':'+two(s%60):Math.floor(s/60)+':'+two(s%60),2,2,c);
  if(!r||!r.need)return;cx.fillStyle=c.ink;cx.fillRect(2*PX,10*PX,44*PX,PX);cx.fillRect(2*PX,8*PX,Math.max(1,Math.round(44*Math.min(1,r.ms/r.need)))*PX,2*PX);}
let frame=0,wx=16,dir=1;
function pose(p){
  if(p.status==='sick')return 'sick';
  if(on())return 'happy';
  if((p.meters.feed&&p.feed<=1)||(p.meters.play&&p.play<=1))return 'sad';
  return p.meters.feed&&p.feed===4&&p.meters.play&&p.play===4&&frame%24>19&&!p.rest&&!moment()?'happy':'walk';   // a hop now and then, but not in the middle of a nap
}
/* ---------- old news: what this device last knew may be hours old. until dropbox answers, three seconds at most, the screen shows three dots instead */
let hold=0,holdT=0,veil=false;                          // veil: the app went to the background, and leaves the dots behind for when it comes back
const cover=()=>veil||hold>Date.now();
function caught(){clearTimeout(holdT);if(!hold)return;hold=0;if(R){refresh();drawLcd();}}
function catchUp(){if(hold||!S.root||!Sync.on||Sync.asking||navigator.onLine===false||Date.now()-Sync.heard<6e4)return;hold=Date.now()+3000;holdT=setTimeout(caught,3000);}
function dots(){const still=matchMedia('(prefers-reduced-motion:reduce)').matches,t=Math.floor(Date.now()/250)%4;[0,1,2].forEach(i=>cx.fillRect((17+i*6)*PX,((H>>1)-(!still&&t===i?3:1))*PX,3*PX,3*PX));}
/* the pet stays in sight while the list scrolls: its screen shrinks into a strip at the top. there is no clock in this. every piece is a straight line against
   the scroll position, so the way up is the way down backwards, and where the browser can (ScrollTimeline) the graphics chip does all of it alone.
   the small screen is a copy of the real one, laid exactly over it until the shrinking starts */
const pin=$('#pin'),bar=$('#bar'),rootEl=document.documentElement;let tracks=[],pinKey='',stale=true;
const pinOn=()=>look().stay!==false&&!plain()&&!wide.matches&&!!S.root&&!isOut()&&!!pin.animate;
function copyLcd(){stale=false;if(pin.width!==lcd.width||pin.height!==lcd.height){pin.width=lcd.width;pin.height=lcd.height;}pin.getContext('2d').drawImage(lcd,0,0);}
const along=(p,s)=>{if(s<=p[0][0])return p[0][1];for(let i=1;i<p.length;i++)if(s<=p[i][0]){const[a,u]=p[i-1],[b,v]=p[i],k=b===a?1:(s-a)/(b-a);return u.map((z,n)=>z+(v[n]-z)*k);}return p[p.length-1][1];};
function unpin(){tracks.forEach(a=>a.cancel());tracks=[];pinKey='';document.body.classList.remove('stay','shrunk');rootEl.style.scrollPaddingTop='';}
/* works out the lines again, but only when something they depend on has moved */
function plan(){
  if(!pinOn()){if(pinKey)unpin();return;}
  const dpr=root.devicePixelRatio||1,r=lcd.getBoundingClientRect(),z0=$('#bezel').getBoundingClientRect(),g0=$('#icons-top').getBoundingClientRect(),big=H>32,y=scrollY,D=Math.round((big?$('#device'):$('#shell')).getBoundingClientRect().bottom+y),max=rootEl.scrollHeight-rootEl.clientHeight;
  document.body.classList.add('stay');const top=parseFloat(getComputedStyle(bar).paddingTop)||0,cell=Math.min(PX,Math.ceil((big?2.6:3)*dpr))/dpr,pad=big?5:9,B=Math.round(top+H*cell+pad*2+4),key=[D,max,PX,H,B,r.left,r.width,r.top+y,innerWidth,calm.matches].join();if(key===pinKey)return;
  tracks.forEach(a=>a.cancel());tracks=[];pinKey=key;copyLcd();bar.style.height=B+'px';pin.style.width=r.width+'px';pin.style.height=r.height+'px';rootEl.style.scrollPaddingTop=B+8+'px';if(max<2)return;
  const rt=r.top+y,t=top+pad,s0=Math.max(1,rt-t),s1=D-B;if(s1<=s0)return unpin();
  let tl=null;try{if(root.ScrollTimeline)tl=new ScrollTimeline({source:document.scrollingElement,axis:'block'});}catch(e){}
  const go=(el,pts,css)=>{const at=[...new Set([0,...pts.map(p=>p[0]).filter(s=>s>0&&s<max),max])].sort((a,b)=>a-b),a=el.animate(at.map(s=>({offset:s/max,...css(along(pts,s))})),tl?{timeline:tl,fill:'both'}:{duration:1000,fill:'both'});if(!tl)a.pause();tracks.push(a);};
  const fade=([o])=>({opacity:o}),on=s=>[[s-.5,[0]],[s,[1]]],off=s=>[[s-.5,[1]],[s,[0]]],mid=r.left+r.width/2,k=W*cell/r.width,pw=W*cell,ph=H*cell,pl=mid-pw/2,put=([x,y,c])=>({transform:`translate(${x}px,${y}px) scale(${c})`}),box=([x,y,w,h])=>({transform:`translate(${x}px,${y}px) scale(${w/100},${h/100})`}),F=$('#frame'),G=$('#glass'),small=[pl-5,t-5,pw+10,ph+10];
  if(calm.matches){                                     // less motion: no shrinking, the strip is just there once the real one has gone
    go(pin,[[0,[pl,t,k]]],put);go(pin,on(s1),fade);go(bar,[[s1-.5,[-B*2]],[s1,[0]]],([y])=>({transform:`translateY(${y}px)`}));if(!big){go(F,[[0,small]],box);go(G,[[0,[pl,t,pw,ph]]],box);go(F,on(s1),fade);go(G,on(s1),fade);}
  }else{
    go(pin,[[0,[r.left,rt,1]],[s0,[r.left,t,1]],[s1,[pl,t,k]]],put);go(pin,on(s0),fade);
    if(big){go(bar,[[s1-.5,[-B*2]],[s1,[0]]],([y])=>({transform:`translateY(${y}px)`}));go(lcd,off(s0),fade);go($('#icons-bot'),[[s0,[1]],[s0+(s1-s0)*.35,[0]]],fade);}   // the device itself is the strip, until its edge gets there
    else{                                               // solid pieces, never see-through: the egg's frame and glass close up over the icons as they shrink
      const b=[z0.left,z0.top+y,z0.width,z0.height],g=[g0.left,g0.top+y,g0.width,z0.height-2*(g0.top-z0.top)],up=q=>[q[0],q[1]-s0,q[2],q[3]];
      go(F,[[0,b],[s0,up(b)],[s1,small]],box);go(G,[[0,g],[s0,up(g)],[s1,[pl,t,pw,ph]]],box);go(F,on(s0),fade);go(G,on(s0),fade);go($('#bezel'),off(s0),fade);
      if(max>=s1)go(bar,[[s1-B*.9,[-B]],[s1,[0]]],([y])=>({transform:`translateY(${y}px)`}));}   // a list too short to go under the strip doesn't need it
  }
  tracks.max=max;tracks.tl=!!tl;tracks.at=s0;scrolled();
}
const calm=matchMedia('(prefers-reduced-motion:reduce)');
function scrolled(){if(!pinKey||!tracks.length)return;if(stale&&scrollY>0)copyLcd();const s=scrollY>tracks.at;if(s!==document.body.classList.contains('shrunk'))document.body.classList.toggle('shrunk',s);
  if(!tracks.tl)for(const a of tracks)a.currentTime=1000*Math.max(0,Math.min(1,scrollY/tracks.max));}
root.addEventListener('scroll',scrolled,{passive:true});calm.addEventListener('change',plan);
function drawLcd(){
  if(plain())return;
  const p=R&&R.pet,c=pal(p),nt=p&&S.root&&!R.soon&&!p.paused&&!['egg','away'].includes(p.status)&&mode!=='status'&&!T().hid&&!isOut()&&night(Date.now()),dark=!!(nt&&lightOff(nt)),gh=look().ghost&&ghosts(c.bg,c.ink,dark);
  cx.start();cx.setTransform(1,0,0,1,0,0);cx.fillStyle=dark?c.ink:c.bg;cx.fillRect(0,0,lcd.width,lcd.height);if(gh)cx.drawImage(gh.under,0,0);
  cx.setTransform(1,0,0,1,0,Math.round((H-32)*(mode==='status'?.5:1))*PX);if(cover()&&S.root){cx.setTransform(1,0,0,1,0,0);cx.fillStyle=dark?c.bg:c.ink;dots();}else scene(p,c);
  cx.setTransform(1,0,0,1,0,0);if(gh)cx.drawImage(gh.over,0,0);
  if(cx.show()){stale=true;if(pinKey&&scrollY>0)copyLcd();}
}
const GLINT=['#.#','.#.','#.#'],headgear=()=>fest.moon?'peel':fest.patrick?'hat':fest.easter?'ears':'';
function petals(c,still){for(let i=0;i<4;i++){const t=still?i*9+4:frame+i*13,y=(t>>1)%34-3,x=(i*13+5+Math.round(Math.sin(t/5)*2)+(t>>4)*3)%46;SP.draw(cx,t>>2&1?M.props.petal:M.props.petal2,x,y,PX,c);}}
function branch(c){const D=(g,x,y)=>SP.draw(cx,g,x,y,PX,c);D(M.props.branch,28,0);D(M.props.bloom,25,3);D(M.props.bloom,33,0);D(M.props.bloom,40,3);D(M.props.bud,35,8);}
function hearts(c,still){[4,21,38].forEach((x,i)=>{if(i===2&&fest.lantern)return;const t=still?[30,52,14][i]:frame+i*27;SP.draw(cx,M.props.love,x+(still?0:Math.round(Math.sin(t/6)*2)),31-(t>>1)%40,PX,c);});}
/* three fireworks, taking turns */
function fireworks(c){const still=matchMedia('(prefers-reduced-motion:reduce)').matches,dot=(x,y)=>{if(x>=0&&x<W&&y>=0)cx.fillRect(Math.round(x)*PX,Math.round(y)*PX,PX,PX);};cx.fillStyle=c.ink;
  [[8,6],[39,5],[24,5]].forEach(([x,y],i)=>{const t=still?6:(frame+i*5)%15;if(t<3)return dot(x,y+9-t*3);const r=t-2;if(r>5)return;
    for(let a=0;a<8;a++){const k=a&1?.71:1,X=Math.cos(a*Math.PI/4)*r,Y=Math.sin(a*Math.PI/4)*r;if(r<5||a&1)dot(x+X,y+Y);if(r===3||r===4)dot(x+X*.5,y+Y*.5);}});}
function scene(p,c){
  const now=Date.now();frame++;
  const P=SP.props,put=(g,x,y,z)=>SP.draw(cx,g,x,y,PX,z||c),f=frame>>1&1;
  if(!S.root){put(SP.make('egg','idle',0,0),16,14+(f?0:1));return;}
  if(!p){const w=R.waiting;if(!w)return;
    if(w.cause==='neglect')put(P.grave,8,18);else{const q=pal(w);put(SP.make(w.form==='egg'?'baby':w.form,'happy',0,0),4,14+(f?0:-1),q);put(P.bag,1,24,q);put(P.sun,38,2);}
    put(SP.make('egg','idle',0,0),30,15+(f?0:-1));return;}
  if(mode==='status'){
    const k=p.risk||{},row=(g,n,y,z=0)=>{put(g,1,y);for(let i=0;i<4;i++)put(SP.heart(n-(f?z:0)-i),13+i*8,y);};   // hearts that go tonight blink
    if(p.meters.feed)row(P.bowl,p.feed,3,k.feed);if(p.meters.play)row(P.note,p.play,p.meters.feed?14:3,k.play);
    const L=E.LIFE[p.life],n=Math.min(46,Math.round(46*Math.min(1,p.age/Math.max(1,E.diff(p.start,p.end)+1))));
    const sign=p.form!=='egg'&&SIGN[E.sex(S,p.n)],l=sign?24:34,b=Math.max(1,Math.round(n*l/46));put(AGE,1,24);if(sign)put(sign,sign[0].length>5?40:41,22);cx.fillStyle=c.ink;cx.fillRect(13*PX,28*PX,l*PX,PX);cx.fillRect(13*PX,26*PX,b*PX,2*PX);return;}
  {const a=fooling();if(a){const n=matchMedia('(prefers-reduced-motion:reduce)').matches;for(const[g,x,y]of M.fool(n?revealed(a)?20:0:Math.min(29,Math.floor((now-a.from)/300)),a.egg?null:(q,d)=>SP.make(p.form,q,0,d)))put(g,x,y);return;}}
  if(fest.moon&&p.status!=='away'&&!T().hid&&!on())put(M.props.moon,35,1);
  const tree=()=>put(f?P.tree:P.tree2,37,17);
  if(R.soon||p.form==='egg'){if(fest.tree)tree();if(fest.fireworks)fireworks(c);put(SP.make('egg',p.status==='egg'&&!R.soon&&frame%8<3?'happy':'idle',0,0),16+(R.soon?0:(frame%8<4?f:0)),14);if(R.soon)digits(String(R.soon),2,2,c);return;}
  if(p.paused){put(P.sun,38,2);put(SP.make(p.form,'cool',0,0),10,15);put(P.bag,30,24);return;}
  if(p.status==='away'){put(P.letter,18,24);for(let i=0;i<p.need;i++)put(i<p.backGood?P.heart:P.hollow,20-p.need*4+i*9+4,6);return;}
  if(isOut()){                                          // nobody home, just the way it went
    [[4,25],[10,28],[16,25],[22,28],[28,25],[34,28],[40,25]].forEach(([x,y])=>{cx.fillStyle=c.ink;cx.fillRect(x*PX,y*PX,2*PX,PX);cx.fillRect((x+2)*PX,(y-1)*PX,PX,PX);});
    const v=!T().hid&&visitor();if(v)put(SP.make(v.form,frame%16<8?'idle':'blink',0,frame%32<16?1:-1),17,8,v.color&&pal(v));
    if(T().hid)clock(c);return;}
  const nt=night(now),off=nt&&lightOff(nt);
  if(nt&&!T().hid){
    if(off){put(P.moon,38,3,{...c,ink:c.bg});if(frame%8<5)put(P.z,22+(frame%8>2?3:0),12-(frame%8>2?5:0),{...c,ink:c.bg});return;}
    if(fest.tree)tree();if(fest.fireworks)fireworks(c);put(SP.make(p.form,'sleep',0,0),14,15);if(frame%8<6)put(P.z,32+(frame%8>2?4:0),10-(frame%8>2?6:0));
  }else if(T().hid){
    put(SP.make(p.form,f?'idle':'work',0,1),12,14);put(P.desk,28,22+(f?0:0));
    clock(c);
  }else{
    const q=pose(p),n=Math.min(3,poops().length),vis=q==='walk'||q==='happy'?visitor():null,fir=(fest.tree||(fest.pumpkin||fest.turkey||fest.patrick||fest.easter)&&!moment())&&!n&&!vis&&!party()&&!on(),max=W-16-(n?n*8:0)-(fir?fest.turkey?20:fest.easter?17:fest.tree?11:16:0);
    const still=matchMedia('(prefers-reduced-motion:reduce)').matches,go=q==='walk'&&!still;
    if(go&&frame%2===0){if(frame%30<18)wx+=dir;if(wx<=0){wx=0;dir=1;}if(wx>=max){wx=max;dir=-1;}if(frame%46===0)dir=-dir;}
    wx=Math.min(wx,max);const moving=go&&frame%30<18;
    const hop=q==='happy'&&f?-2:0;
    if(fest.hearts&&!on()&&q!=='sick')hearts(c,still);if(fest.blossom&&!on()){if(!fest.moon)branch(c);petals(c,still);}   // behind it, so nothing lands on its face
    const t4=on()?Math.floor((now-anim.from)/250):0;
    if(acting()){const o=M.frame(anim.t,still?0:t4);put(SP.make(p.form,o.pose,o.f,o.face),5+(still?0:o.x),15+(still?0:o.y));for(const[g,x,y]of o.props)put(g,5+x,15+y);}
    else if(growing()){const a=still||t4>8||t4%(t4<5?3:2)===0;put(SP.make(a?anim.to:anim.from,t4>8?'happy':'idle',0,0),16,14+(t4>8&&f&&!still?-1:0));if(t4>8)[[8,6],[36,4],[38,16]].forEach(([x,y],i)=>{if((t4+i)%3)put(P.spark,x,y);});}
    else if(on()&&anim.t==='sweep'){const x=still?W:12+t4*5;put(SP.make(p.form,'idle',0,1),0,15);if(!still){put(ICON.clean,x,20);for(let i=0;i<Math.min(3,anim.n);i++)put(P.poop,Math.max(W-8*(i+1),x+8),23);}}
    else if(fest.boat&&!n&&!vis&&!party()&&(q==='walk'||q==='happy')&&!moment()){for(const[g,x,y]of M.boat(SP.make(p.form,q==='happy'?'happy':'idle',0,1),still?0:frame,true,1))if(y<18)put(g,8+x,10+y);put(M.props.wave.map(r=>r.slice(still?0:frame%5)),0,28);}
    else if(party()&&(q==='walk'||q==='happy')&&n<2){const t=still?0:frame%16;put(SP.make(p.form,t<8?'happy':'idle',0,t<8?0:1),6,15+(t<8&&f&&!still?-2:0));put(f?P.cake:P.cake2,27,22);if(t<8)put(P.note,40,6-(t>>1&1));}
    else if(vis){                                       // two of them, catching up
      const t=still?0:frame%40,a=t<10||t>=30,z=pal(vis);
      put(SP.make(p.form,t>=30?'happy':a?'idle':f?'eat':'idle',f,1),4,15+(t>=30&&f?-1:0));put(SP.make(vis.form,t>=30?'happy':a&&f?'eat':'idle',f,-1),28,15+(t>=30&&!f?-1:0),z);
      if(t>=30)put(P.heart,21,5);else if(!still)put(P.note,a?37:8,4-(t>>2&1));}
    else if(q==='walk'&&moment()){const o=M.frame(moment(),still?0:frame>>1);put(SP.make(p.form,o.pose,o.f,o.face),8+(still?0:o.x),15+(still?0:o.y));for(const[g,x,y]of o.props)put(g,8+x,15+y);}
    else if(p.rest&&q==='walk'){                         // a day off: feet up, something hot to drink
      const t=frame%64;put(SP.make(p.form,t>54&&t<61?'yawn':t%16<2||t>52&&t<63?'blink':'idle',0,t>24&&t<36?1:0),8,15);if(n<2&&!fest.turkey&&!fest.pumpkin&&!fest.patrick&&!fest.easter)put(frame>>2&1?P.mug:P.mug2,26,23);}
    else{const w=q==='walk'?(moving?'walk':'idle'):q,d=moving?dir:0,hat=!on()&&!party()&&!moment()&&!p.rest&&q!=='sick'&&headgear();const g=hat?SP.wear(hat==='ears'&&!still&&frame%24<3?'flop':hat,p.form,w,f,d):SP.make(p.form,w,f,d);put(g,wx,31-g.length+hop);}
    if(!acting())for(let i=0;i<n;i++)put(P.poop,W-8*(i+1),23);
    if(fir)fest.tree?tree():fest.turkey?put(still||frame&4?M.props.turkey:M.props.turkey2,29,16):fest.patrick?(put(still||frame&4?M.props.pot:M.props.pot2,33,16),!still&&frame&2&&put(GLINT,frame&4?34:44,frame&4?11:12)):fest.easter?put(still||frame%12<9?M.props.basket:M.props.basket2,32,17):put(still||frame&6?M.props.pumpkin:M.props.pumpkin2,33,18);if(fest.fireworks&&p.status!=='sick')fireworks(c);
    if(fest.lantern&&!vis&&p.status!=='sick'&&!moment())put(P.lantern,38,0);
    if(p.status==='sick'&&frame%6<4)put(P.skull,38,3);
  }
}

/* ---------- icons ---------- */
const ICON={feed:['..#.#.#..','..#.#.#..','..#####..','...###...','....#....','....#....','....#....','....#....','....#....'],
play:['...####..','..#....#.','.#..##..#','.#.#..#.#','.#..##..#','..#....#.','...####..','....##...','....##...'],
clean:['......##.','.....##..','....##...','...##....','.#####...','#######..','#.#.#.#..','#.#.#.#..','#.#.#.#..'],
light:['...###...','..#...#..','.#.....#.','.#.....#.','..#...#..','...###...','...###...','....#....','.........'],
status:['.##...##.','####.####','#########','#########','.#######.','..#####..','...###...','....#....','.........'],
album:['#########','#..#....#','#..#.##.#','#..#.##.#','#..#....#','#..#.##.#','#..#....#','#########','.........'],
setup:['.........','##.######','.........','.........','######.##','.........','.........','###.#####','.........'],
alert:['....#....','...###...','...#.#...','..##.##..','..##.##..','.#######.','.###.###.','#########','.........']};
const ORDER=['feed','play','clean','light','status','album','setup','alert'];
const LABEL={feed:'feed',play:'play',clean:'clean up',light:'light',status:'hearts',album:'album',setup:'setup',alert:'needs you'};
function glyph(rows,size,ink,p){const c=document.createElement('canvas');const k=4;c.width=rows[0].length*k;c.height=rows.length*k;SP.draw(c.getContext('2d'),rows,0,0,k,p||{ink,body:'transparent',light:'transparent'});if(size){c.style.width=size+'px';c.style.height=Math.round(size*rows.length/rows[0].length)+'px';}return c;}
function mountIcons(){fit();for(const[id,a]of[['#icons-top',ORDER.slice(0,4)],['#icons-bot',ORDER.slice(4)]]){const el=$(id);el.textContent='';for(const k of a){const b=document.createElement('button');b.dataset.act='icon';b.dataset.k=k;b.setAttribute('aria-label',LABEL[k]);b.title=LABEL[k];b.append(glyph(ICON[k],0,(TINTS[look().tint]||TINTS.classic)[1]));el.append(b);}}}
function paintIcons(){document.querySelectorAll('.icons button').forEach(b=>{const k=b.dataset.k;b.classList.toggle('sel',sel>=0&&ORDER[sel]===k);b.classList.toggle('lit',k==='alert'&&needs()&&!cover());});}

/* ---------- the list ---------- */
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const vday=()=>E.add(day,-view);
function rowOf(h,d){
  const e=E.entry(h,d);if(!e)return '';
  const ix=R.ix||{},log=S.logs[h.id+'|'+d],done=E.doneOn(S,ix,h,e,d),ms=E.msOn(S,ix,h,d),wk=E.isWeekly(e)?E.weekOf(S,ix,h,e,d):null,due=wk||E.dueOn(e,d);
  let t;const which=e.log==='check'&&log&&log.done&&log.act||'';
  if(e.freq==='total')t=`${dur(wk.ms)} of ${dur(wk.need)}`;
  else if(e.log==='timer')t=`${dur(ms)} of ${dur(e.minutes*60000)}`+(wk?`, ${wk.hits} of ${wk.need} days`:'');
  else if(e.freq==='month')t=(which?which+', ':'')+(wk.met?'done':'not yet');
  else if(wk)t=(which?which+', ':'')+`${wk.hits} of ${wk.need}`;
  else t=done?which||'done':due?(h.acts.length?h.acts.join(', '):'not yet'):'not due';
  const off=isOff(h,d);if(off&&!done)t=e.freq==='total'?(ms>=6e4?`${dur(ms)}, but it won\u2019t count today`:onDays(e.only))+(wk.ms>=6e4?`, ${dur(wk.ms)} of ${dur(wk.need)}`:''):e.freq==='days'?onDays(e.days)+(ms>=6e4?', '+dur(ms):''):t+', not due';
  const met=e.log==='timer'&&(e.freq==='total'||e.freq==='month'?wk.met:done);   // timed, and the time is in. it can still go on
  if(wk&&wk.met&&!(met&&e.freq!=='times'))t+=' \u2713';
  const on=S.active.hid===h.id,far=!view&&!S.active.hid&&T().hid===h.id;
  const c=e.log==='check'?`<button class="tick ${done?'on':''}" data-act="check" data-h="${esc(h.id)}" aria-pressed="${done}" aria-label="${esc(h.name)} done">${done?'\u2713':''}</button>`
    :view?`<button class="run" data-act="time" data-h="${esc(h.id)}">add</button>`:far&&!both(h.id)?`<button class="run on" data-act="intick">in tick</button>`:`<button class="run ${on||far?'on':''}" data-act="timer" data-h="${esc(h.id)}">${on||far?'stop':'start'}</button>`;
  return `<div class="hab${off?' off':''}${met?' met':''}" data-row="${esc(h.id)}"><i data-role="${iconOf(e)}"></i><button class="nm" data-act="${e.log==='timer'?'time':'check'}" data-h="${esc(h.id)}" ${e.log==='check'?'tabindex="-1"':''}><b>${esc(h.name)}</b><small>${met?'<i class="got" role="img" aria-label="target met">\u2713</i>':''}${esc(t)}</small></button>${c}</div>`;
}
const ROLE_G={feed:[SP.props.bowl,24],play:[SP.props.note,15],meal:[SP.props.leg,27],feast:[SP.props.dish,30]},iconOf=e=>{const j=E.isWeekly(e)?E.jobOf(e,{sized:true}):e.role;return j==='meal'&&e.freq==='month'?'feast':j;};
function mountRoles(el){el.querySelectorAll('i[data-role]').forEach(i=>{const ink=getComputedStyle(document.body).color;const[a,w]=ROLE_G[i.dataset.role],g=glyph(a,w,ink);g.setAttribute('aria-hidden','true');g.style.margin='0 '+(24-w)/2+'px';i.replaceWith(g);});}
const maxBack=()=>{const p=R.pet;return R.soon||!S.root?0:p?Math.max(0,Math.min(7,E.diff(p.start,today()))):7;};   // a week, but never into an earlier pet's life
const dayName=v=>v===0?'today':v===1?'yesterday':DOW[E.dow(E.add(day,-v))];
function daysHtml(){const b=(v,t)=>`<button data-act="day" data-v="${v}" aria-pressed="${view===v}">${t}</button>`,m=maxBack();
  return `<div class="days">${b(0,'today')}${m>0?b(1,'yesterday'):''}${m>1?`<button data-act="earlier" aria-expanded="${more}" aria-pressed="${view>1}">earlier</button>`:''}</div>`
    +(more&&m>1?`<div class="days wk">${Array.from({length:m-1},(_,i)=>b(i+2,`${dayName(i+2)} ${+E.add(day,-i-2).slice(8)}`)).join('')}</div>`:'');}
const onDays=ds=>[1,2,3,4,5,6,0].filter(x=>(ds||[]).includes(x)).map(x=>DOW[x]).join(' ');
/* not for this day: a habit on certain days, or a weekly goal that only counts on some */
const isOff=(h,d)=>{const e=E.entry(h,d);return!!e&&(E.isWeekly(e)?E.offDay(e,d):!E.dueOn(e,d));},resting=(h,d)=>isOff(h,d)&&!E.doneOn(S,R.ix||{},h,E.entry(h,d),d);
/* the list in four parts: today's, then what has until sunday or the end of the month, then what isn't for today. a part only gets a header if it has something in it */
const groupOf=(h,d)=>{const e=E.entry(h,d);return resting(h,d)?'off':!E.isWeekly(e)?'day':e.freq==='month'?'month':'week';},GROUP=()=>view?{week:'that week',month:'that month',off:'not for that day'}:{week:'this week',month:'this month',off:'off today'};
function shownHabits(){const d=vday(),l=E.habits(S).filter(h=>E.entry(h,d));return['day','week','month','off'].flatMap(g=>l.filter(h=>groupOf(h,d)===g));}
function paint(){
  if(!pinOn())plan();
  document.documentElement.classList.toggle('exec',plain());document.documentElement.classList.toggle('night',plain()&&(L.tone?L.tone==='dark':dusk.matches));{const n=plain()?'Habits':'hatch';if(document.title!==n)document.title=n;}
  if(plain()){for(const k of['--shell','--lcd','--lcd-ink'])document.documentElement.style.removeProperty(k);const m=$('meta[name=theme-color]');m.content=getComputedStyle(document.body).backgroundColor;root.Exec.paint();return tellDesk();}
  const k=look(),t=TINTS[k.tint]||TINTS.classic,rs=document.documentElement.style,p=R.pet;
  rs.setProperty('--shell',k.shell==='match'&&p&&p.color&&p.color.css||SHELLS[k.shell]||(/^#[0-9a-f]{6}$/i.test(k.shell)?k.shell:SHELLS.tangerine));
  rs.setProperty('--lcd',t[0]);rs.setProperty('--lcd-ink',t[1]);
  const m=$('meta[name=theme-color]'),bg=getComputedStyle(document.body).backgroundColor;if(m&&bg)m.content=k.frame==='screen'?t[0]:bg;
  $('#say').textContent=words().replace(/^./,c=>c.toUpperCase());const lo=$('#letout');lo.hidden=!(desk&&canOut());lo.textContent=isOut()?'call it back':'let it out';{const o=p&&!cover()&&offered();if(o&&o.fresh)jot('offer|'+today(),{date:today(),kind:o.kind,hid:o.hid||null});$('#offer').hidden=!o;}
  const el=$('#list'),hs=S.root?shownHabits():[];
  let h='';
  if(S.root){
    if(!p&&R.waiting&&!cover())h=`<div class="btns" style="justify-content:center;margin:6px 0 20px"><button data-act="record" data-n="${R.waiting.n}">its story</button><button class="go" data-act="newegg">take the egg</button></div>`;
    if(p&&p.paused&&!R.soon&&!cover())h+='<div class="btns" style="justify-content:center;margin:6px 0 20px"><button class="go" data-act="pause">I\u2019m back</button></div>';
    h+=daysHtml();
    {let was='day';h+=hs.map(x=>{const g=groupOf(x,vday()),t=g!==was?`<p class="offs">${GROUP()[g]}</p>`:'';was=g;return t+rowOf(x,vday());}).join('');}if(!hs.length)h+=`<p class="dim">${view?'Nothing was set up yet.':R.soon&&E.habits(S).length?`Your habits start on ${E.nice(R.pet.start)}.`:'No habits yet. Add one in setup.'}</p>`;
  }
  el.innerHTML=h;mountRoles(el);
  if(cur>=0&&cur<hs.length)el.querySelector(`[data-row="${CSS.escape(hs[cur].id)}"]`)?.classList.add('cur');
  $('#foot').innerHTML=S.root?`<span>${esc(Sync.line)}${Sync.err?': '+esc(Sync.err):''}</span>${root.App.update?`<button class="r" data-act="setup">update to ${esc(root.App.update)}</button>`:''}<button ${root.App.update?'':'class="r"'} data-act="progress">progress</button><button data-act="setup">setup</button>`:'';
  plan();
  paintIcons();if(S.root)tellDesk();
}

/* ---------- doing things ---------- */
let audio,quiet;const speak=()=>{audio=audio||new (root.AudioContext||root.webkitAudioContext)();if(audio.state==='suspended')audio.resume();clearTimeout(quiet);quiet=setTimeout(()=>audio.suspend(),2500);return audio;};   // asleep again as soon as it's quiet
/* executive mode's own sounds: one glassy plink for something done, a higher one that fades away for the last of the day, a gentle chime for a target reached. nothing else makes a noise. [pitch, when, how long, how loud] */
const TONES={last:[[1568,0,.5,.12],[4320,0,.07,.02],[1568,.11,.5,.035],[1568,.22,.6,.018],[1568,.35,.8,.009]],done:[[1175,0,.32,.12],[3240,0,.07,.022]],goal:[[659,0,1.1,.1],[988,.15,1.5,.08],[1319,.3,1.7,.04]]};
function play(c,k,t0){for(const[f,at,len,v]of TONES[k]){const o=c.createOscillator(),g=c.createGain(),t=t0+at;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.012,len*.012));g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(c.destination);o.start(t);o.stop(t+len);}}
let ding=false;const plink=()=>soft(root.Exec.rose()?'last':'done');
function soft(k){if(!look().sound)return;try{const c=speak();play(c,k,c.currentTime);}catch(e){}}
function beep(f=880,ms=60){if(!look().sound||plain())return;try{speak();const o=audio.createOscillator(),g=audio.createGain();o.type='square';o.frequency.value=f;g.gain.value=.04;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+ms/1000);}catch(e){}}
let tt;function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600);}
function cheer(h,d){const e=E.entry(h,d);if(!e||d!==today()||!R.pet||R.pet.status==='away')return;want={id:h.id,role:iconOf(e)==='feast'?'meal':iconOf(e)};mode='pet';if(plain())return void(ding=e.log==='check');beep(1200,80);setTimeout(()=>beep(1600,90),110);}
function setCheck(id,d,done,act){const k=id+'|'+d,o=S.logs[k],x=S.ext[k];if(!done&&ours(id,d)&&x&&x.done)S.ext[k]={...x,done:false,updatedAt:nx(x)};S.logs[k]={hid:id,date:d,done,act:act||null,at:Date.now(),updatedAt:nx(o)};if(done)cheer(S.habits[id],d);save();}
function addTime(id,d,ms,s0,e0,days){const n=Date.now(),g=both(id,d);if(g&&!s0){[s0,e0]=Bridge.place(d,ms,n);days=E.splitDays(s0,e0);var own=true;}
  const t=g&&!own,k=t?Bridge.tid(s0,g):'s'+rid();S.sessions[k]={id:k,hid:id,...(t?{tick:g}:{}),start:s0||n,end:e0||n,days:days||{[d]:ms},updatedAt:n};return k;}
/* stop a timer that was started in tick. a very short one is thrown away, there too */
function stopFar(l){const n=Date.now(),k=addTime(l.hid,today(),n-l.start,l.start,n,E.splitDays(l.start,n)),h=S.habits[l.hid];
  if(n-l.start<10000){S.sessions[k].deleted=true;toast('under 10 seconds, not counted');}else if(h)cheer(h,today());}
function stop(){const a=S.active;if(!a.hid)return;const n=Date.now(),h=S.habits[a.hid],ms=n-a.start;S.active={hid:null,start:null,updatedAt:nx(a)};
  if(ms<10000){toast('under 10 seconds, not counted');if(both(a.hid)){const k=addTime(a.hid,today(),ms,a.start,n,{});S.sessions[k].deleted=true;}return save();}
  const k=addTime(a.hid,today(),ms,a.start,n,E.splitDays(a.start,n));if(h)cheer(h,today());save();
  if(ms>4*36e5){view=0;timeSheet(a.hid,'That ran for '+dur(ms)+'. If you forgot to stop it, remove it and add the real time.');}
}
function start(id){if(S.active.hid)stop();else{const l=T();if(l.hid&&both(l.hid))stopFar(l);}S.active={hid:id,start:Date.now(),updatedAt:nx(S.active)};mode='pet';beep();save();}
function clean(){const p=R.pet;if(!p||!p.poops.length)return toast('nothing to clean');for(const q of p.poops){const k='clean|'+q.d;S.cares[k]={date:today(),updatedAt:nx(S.cares[k])};}const n=poops().length;anim=null;Q=[];if(p.status==='ok')begin('sweep',{n});beep(700);save();}
function light(){const n=night(Date.now());if(!n)return toast(nm()+' isn\u2019t sleepy');const k='lamp|'+n,o=S.cares[k];S.cares[k]={date:n,deleted:!!(o&&!o.deleted),updatedAt:nx(o)};beep(400);save();}
function pause(){
  const d=today(),on=Object.entries(S.pauses).find(([,x])=>!x.deleted&&d>=x.from&&(!x.to||d<=x.to));
  if(on){const[k,x]=on;S.pauses[k]=x.from===d?{...x,deleted:true,updatedAt:nx(x)}:{...x,to:E.add(d,-1),updatedAt:nx(x)};toast('welcome back');}
  else{const k='p'+rid();S.pauses[k]={from:d,to:null,updatedAt:Date.now()};toast('paused. nothing is lost until you\u2019re back');}
  save();
}

/* ---------- sheets ---------- */
let back=null;
function sheet(html,o={}){const s=$('#sheet'),c=$('#card');if(s.hidden)back=document.activeElement;s.hidden=false;s.classList.toggle('full',!!o.full);s.dataset.lock=o.lock?1:'';c.innerHTML=html;if(!o.keep)c.scrollTop=0;mountRoles(c);const h=c.querySelector('h1,h2');if(h&&!o.keep){h.tabIndex=-1;h.style.outline='none';h.focus();}return c;}
function close(){$('#sheet').hidden=true;$('#card').textContent='';if(back&&back.isConnected)back.focus();back=null;}
function ask(title,text,yes,fn,bad){sheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="btns"><button data-act="close">cancel</button><button class="${bad?'bad':'go'}" data-act="askyes">${esc(yes)}</button></div>`);ask.fn=fn;}
function actSheet(id,d){const h=S.habits[id];sheet(`<h2>${esc(h.name)}</h2><p class="dim">Which one?</p><div class="chips">${h.acts.map((a,i)=>`<button data-act="act" data-h="${esc(id)}" data-d="${d}" data-i="${i}">${esc(a)}</button>`).join('')}</div><div class="btns"><button data-act="close">cancel</button></div>`);}
function timeSheet(id,note){
  const h=S.habits[id],d=vday(),ss=Object.values(S.sessions).filter(s=>!s.deleted&&s.hid===id&&s.days&&s.days[d]).sort((a,b)=>a.start-b.start),ex=S.ext[id+'|'+d];
  sheet(`<h2>${esc(h.name)}, ${view<2?dayName(view):E.nice(d)}</h2>${note?`<p>${esc(note)}</p>`:''}
  ${ss.map(s=>`<div class="row"><span>${dur(s.days[d])}</span><button class="link bad" data-act="rmtime" data-s="${esc(s.id)}" data-h="${esc(id)}">remove</button></div>`).join('')||'<p class="dim">No time logged here.</p>'}
  ${ex&&ex.ms&&!h.link?`<p class="dim">${dur(E.msOn(S,R.ix||{},h,d))} in all.</p>`:ex&&ex.ms&&both(id,d)?`<p class="dim">${dur(E.msOn(S,R.ix||{},h,d))} in all, here and in tick. To change something you timed in tick, edit it there.</p>`:ex&&ex.ms?`<p class="dim">tick has ${dur(ex.ms)}. ${ex.iv?'Both count, and time running in both at once counts once.':'The larger of the two counts.'}</p>`:''}
  ${both(id,d)?'<p class="dim">Time you add here shows up in tick too.</p>':h.link?'<p class="dim petonly">Time you add here counts for the pet, but tick won\u2019t see it.</p>':''}
  <label class="f" for="mins">Add minutes</label><div class="chips">${[15,30,45,60].map(m=>`<button data-act="addtime" data-h="${esc(id)}" data-m="${m}">${m}</button>`).join('')}</div>
  <div class="two" style="margin-top:10px"><input type="number" id="mins" min="1" max="1440" inputmode="numeric" placeholder="other"><button class="run" data-act="addtime" data-h="${esc(id)}">add</button></div>
  <div class="btns">${plain()&&!view&&T().hid!==id?`<button data-act="startnow" data-h="${esc(id)}">start the timer</button>`:''}<button data-act="close">done</button></div>`);
}
/* a portrait stands on a little screen of its own, so the dark outline shows on a dark page too */
const portrait=(rows,size,p)=>{const c=glyph(rows,size,null,pal(p,true));c.className='portrait';c.style.background=(TINTS[look().tint]||TINTS.classic)[0];return c;},pic=(p,size)=>portrait(SP.make(p.form,p.status==='dead'?'idle':'happy',0,0,false),size,p);
const cardArt=(c,p,w)=>glyph(Cards.art(c.s),w,null,{...pal(p),bg:TINTS.classic[0]});
const cardsHtml=p=>p.cards.length?`<h3>postcards</h3><div class="cards">${p.cards.map(c=>`<button data-act="card" data-n="${p.n}" data-d="${c.d}" aria-label="${esc(Cards.name(c.s))}, ${E.nice(c.d)}"></button>`).join('')}</div>`:'';
function mountCards(el,ps){el.querySelectorAll('.cards button').forEach(b=>{const p=ps.find(x=>x.n===+b.dataset.n),c=p&&p.cards.find(x=>x.d===b.dataset.d);if(c)b.append(cardArt(c,p));});}
function cardSheet(n,d){const p=[...R.album,R.pet].find(x=>x&&x.n===n),c=p&&p.cards.find(x=>x.d===d);if(!c)return;
  const el=sheet(`<h2>${esc(Cards.name(c.s))}</h2><div id="cd"></div><p>${E.nice(c.d)}. ${esc(p.name||'It')} brought this back from ${esc(c.what)}.</p><div class="btns"><button class="go" data-act="${p===R.pet?'album':'record'}" data-n="${n}">back</button></div>`);
  el.querySelector('#cd').append(cardArt(c,p));}
/* saved data keeps two old spellings, since 1.0.0 reads them: 'colour' on a handmade page, and 'grey' for the gray screen */
/* a page someone put in the album by hand, from a file: its own drawing and words, and nothing to do with the rules */
const keeps=()=>Object.entries(S.cares).filter(([k,x])=>k.startsWith('keep|')&&x.keep&&!x.deleted).map(([id,x])=>({id,...x.keep})),keepPic=(k,w)=>portrait(k.art,w,{color:{css:k.colour}});
function keepsake(id){const k=keeps().find(x=>x.id===id);if(!k)return;const c=sheet(`<i id="rp"></i><h2 style="margin-top:12px">${esc(k.name)}</h2><p class="dim">${esc(k.note)}</p><div class="story">${k.text.map(x=>`<p>${esc(x)}</p>`).join('')}</div>${k.cards&&k.cards.length?`<h3>postcards</h3><div class="cards">${k.cards.map(s=>`<button data-act="keepcard" data-n="${esc(k.id)}" data-s="${+s}" aria-label="${esc(Cards.name(s))}"></button>`).join('')}</div>`:''}<div class="btns"><button data-act="album">album</button><button class="go" data-act="close">close</button></div>`);c.querySelector('#rp').replaceWith(keepPic(k,112));c.querySelectorAll('.cards button').forEach(b=>b.append(cardArt({s:+b.dataset.s},{color:{css:k.colour}})));}
function keepCard(id,s){const k=keeps().find(x=>x.id===id);if(!k||!(k.cards||[]).includes(s))return;sheet(`<h2>${esc(Cards.name(s))}</h2><div id="cd"></div><p>${esc(k.name)} brought this back.</p><div class="btns"><button class="go" data-act="keepsake" data-n="${esc(id)}">back</button></div>`).querySelector('#cd').append(cardArt({s},{color:{css:k.colour}}));}
function album(){
  {const c=newCard();if(c){L.card=c.d;lsave();paint();}}
  const a=R.album.slice().reverse(),ks=keeps();
  const c=sheet(`<h2>album</h2>${a.length?a.map(p=>`<button class="row" data-act="record" data-n="${p.n}"><i data-pic="${p.n}"></i><span><b>${esc(p.name||'unnamed')}</b><br><small class="dim">${E.nice(p.start)} to ${E.nice(p.ended)} ${p.ended.slice(0,4)}, ${p.cause==='neglect'?'lost':'retired'}</small></span></button>`).join(''):ks.length?'':`<p>Nobody here yet. When ${esc(nm())} retires, its story is kept here.</p>`}${ks.map(k=>`<button class="row" data-act="keepsake" data-n="${esc(k.id)}"><i data-keep="${esc(k.id)}"></i><span><b>${esc(k.name)}</b><br><small class="dim">${esc(k.note)}</small></span></button>`).join('')}${R.pet&&!R.soon&&R.pet.status!=='egg'?`<h3>${esc(nm())} so far</h3>${facts(R.pet)}${growth(R.pet)}${cardsHtml(R.pet)}`:''}<div class="btns"><button data-act="close">close</button></div>`);
  a.forEach(p=>c.querySelector(`[data-pic="${p.n}"]`).replaceWith(pic(p,48)));ks.forEach(k=>c.querySelector(`[data-keep="${CSS.escape(k.id)}"]`).replaceWith(keepPic(k,48)));if(R.pet)mountCards(c,[R.pet]);
}
const AGES={baby:'a baby',child:'a child',teen:'a teenager',body:'sporty',mind:'bookish',craft:'crafty',home:'homely',allround:'an all-rounder',scruffy:'scruffy'};
const growth=p=>{const l=p.log.events.filter(e=>['hatched','grew','changed'].includes(e.t));return l.length>1?`<h3>growing up</h3><table>${l.map(e=>`<tr><td>${E.nice(e.d)}</td><td>${e.t==='hatched'?'hatched, a '+E.sex(S,p.n):e.t==='changed'?'turned '+(AGES[e.to.split('-')[0]]||e.to):AGES[e.to.split('-')[0]]?(['child','teen'].includes(e.to)?'became ':'grew up ')+AGES[e.to.split('-')[0]]:e.to}</td></tr>`).join('')}</table>`:'';};
const facts=p=>`<table>${Object.values(p.log.habits).filter(h=>h.due||h.days).map(h=>`<tr><td>${esc(h.name)}</td><td>${h.due?`${h.done} of ${h.due} ${(h.unit||'day')+'s'}`:h.days+' days'}${h.ms>=6e4?'<br><small class="dim">'+dur(h.ms)+'</small>':''}</td></tr>`).join('')}<tr><td>Overall</td><td>${Math.round(p.rates.overall*100)}%</td></tr><tr><td>Times sick</td><td>${p.log.sick}</td></tr>${p.color&&p.color.why?`<tr><td>Color</td><td>${esc(p.color.why)}</td></tr>`:''}</table>`;
function record(n){const p=R.album.find(x=>x.n===+n);if(!p)return;
  const c=sheet(`<i id="rp"></i><h2 style="margin-top:12px">${esc(p.name||'unnamed')}</h2><p class="dim">${E.nice(p.start)} to ${E.nice(p.ended)}, ${p.ended.slice(0,4)}</p><div class="story">${p.story.map(x=>`<p>${esc(x)}</p>`).join('')}</div><h3>its record</h3>${facts(p)}${growth(p)}${cardsHtml(p)}<div class="btns"><button data-act="copystory" data-n="${p.n}">copy story</button><button data-act="album">album</button><button class="go" data-act="close">close</button></div>`);
  c.querySelector('#rp').replaceWith(pic(p,112));mountCards(c,[p]);}

/* ---------- how it's going ---------- */
const WEEKS=13;
function progress(){
  const rs=E.progress(S,Date.now(),today(),WEEKS,Sync.live),skip=rs.length?Math.floor(Math.min(...rs.map(r=>r.days.findIndex(x=>x.s!=='off')))/7):0,pc=(a,b)=>b?Math.round(a/b*100)+'%':'',live=rs.filter(r=>r.e),old=rs.filter(r=>!r.e&&!r.h.hidden);
  const seven=E.add(today(),-6),last=rs.flatMap(r=>r.days.filter(x=>x.d>=seven&&x.s==='done')).length,days=new Set(rs.flatMap(r=>r.days.filter(x=>x.s==='done').map(x=>x.d))).size;
  const say={done:'done',some:'some time',miss:'not done',rest:'not due',pause:'paused',open:'still open',off:'not tracked'};
  const one=r=>{const n=r.days.filter(x=>x.s==='done').length,u=r.unit;
    return `<section class="pg"><b>${esc(r.h.name)}</b><span class="dim">${r.due?`${r.done} of ${r.due} ${u}s, ${pc(r.done,r.due)}${r.unit==='day'&&r.due>28&&r.due4?`. Last four weeks ${pc(r.done4,r.due4)}`:''}`:n?`${n} so far`:'just started'}</span>${r.acts.length?`<span class="dim acts">${esc(r.acts.map(x=>x.join(' ')).join(', '))}</span>`:''}
    <div class="grid" role="img" aria-label="${esc(r.h.name)}: done on ${n} days in the last ${WEEKS} weeks">${r.days.slice(skip*7).map(x=>`<i class="${x.s}" title="${E.nice(x.d)}: ${say[x.s]}"></i>`).join('')}</div></section>`;};
  const ms=[];for(let i=skip;i<WEEKS;i++){const m=E.add(E.add(E.monday(today()),-7*(WEEKS-1)),7*i),w=E.nice(m).slice(0,3);ms.push(ms.includes(w)?'':w);}
  sheet(`<h2>progress</h2>${rs.length?`<p>${last?`You did ${last} thing${last===1?'':'s'} in the last seven days.`:'A quiet week. Whatever you do next counts.'}${days>7?` Since ${E.nice(rs.reduce((a,r)=>{const f=r.days.find(x=>x.s!=='off').d;return f<a?f:a;},today()))}, you showed up on ${days} days.`:''}</p><p class="dim key"><i class="done"></i> done <i class="some"></i> some time <i class="open"></i> today</p><div class="grid mo" aria-hidden="true">${ms.map(w=>`<span>${w}</span>`).join('')}</div>${live.map(one).join('')}${old.length?`<h3>retired</h3>${old.map(one).join('')}`:''}`:'<p>Nothing to show yet. Check back after your first few days.</p>'}<div class="btns"><button class="petonly" data-act="album">album</button><button class="go" data-act="close">close</button></div>`);
}


/* ---------- buttons ---------- */
function pressIcon(k){
  skip();sel=ORDER.indexOf(k);beep();
  if(!S.root||(cover()&&['clean','light','status','alert'].includes(k)))return;
  if(k==='feed'||k==='play'){mode='pet';view=0;const hs=shownHabits(),i=hs.findIndex(h=>{const e=E.entry(h,day);return!isOff(h,day)&&(k==='play'?e.role==='play':e.role!=='play')&&!(E.isWeekly(e)?E.weekOf(S,R.ix,h,e,day).met||e.freq==='month':E.doneOn(S,R.ix,h,e,day));});
    if(i<0)toast(k==='feed'?'fed for today':'played out for today');else{cur=i;paint();document.querySelector('.hab.cur')?.scrollIntoView({block:'nearest'});}return;}
  if(k==='clean')clean();else if(k==='light')light();else if(k==='status'){mode=mode==='status'?'pet':'status';drawLcd();}
  else if(k==='album')album();else if(k==='setup')Setup.settings();else toast(needs()?words():'all is well');
  paintIcons();
}
const act={
  top:()=>root.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}),
  icon:b=>pressIcon(b.dataset.k),
  btnA(){skip();beep();mode='pet';const n=S.root?shownHabits().length:0;if(cur>=0&&n){cur=(cur+1)%n;paint();}else{sel=(sel+1)%ORDER.length;paintIcons();}},
  btnB(){skip();if(cur>=0){const h=shownHabits()[cur];if(h){const e=E.entry(h,vday());e.log==='timer'?act.timer({dataset:{h:h.id}}):act.check({dataset:{h:h.id}});}return;}if(sel>=0)pressIcon(ORDER[sel]);else pressIcon('status');},
  btnC(){skip();beep(500);cur=-1;sel=-1;mode='pet';paint();},
  day(b){view=+b.dataset.v;more=view>1;cur=-1;paint();document.querySelector('.days [aria-pressed=true]')?.focus({preventScroll:true});},
  earlier(){more=!more;if(!more&&view>1)view=0;cur=-1;paint();$('[data-act=earlier]')?.focus({preventScroll:true});},
  intick:()=>toast('running in tick. stop it there'),progress,card:b=>cardSheet(+b.dataset.n,b.dataset.d),
  check(b){const id=b.dataset.h,h=S.habits[id],d=vday(),l=S.logs[id+'|'+d];if(l&&l.done)return setCheck(id,d,false);
    if(!(l&&l.done)&&S.ext[id+'|'+d]&&S.ext[id+'|'+d].done)return ours(id,d)?setCheck(id,d,false):toast('checked off in tick');
    if(h.acts.length>1)return actSheet(id,d);setCheck(id,d,true,h.acts[0]);},
  act(b){close();setCheck(b.dataset.h,b.dataset.d,true,S.habits[b.dataset.h].acts[+b.dataset.i]);},
  timer(b){const l=T();S.active.hid===b.dataset.h?stop():!S.active.hid&&l.hid===b.dataset.h&&both(l.hid)?(stopFar(l),save()):start(b.dataset.h);},
  time:b=>timeSheet(b.dataset.h),
  addtime(b){const m=Math.round(+(b.dataset.m||$('#mins').value));if(!(m>0&&m<=1440))return toast('minutes, 1 to 1440');const h=S.habits[b.dataset.h],d=vday(),e=E.entry(h,d),was=E.doneOn(S,R.ix,h,e,d);addTime(h.id,d,m*60000);cheer(h,d);save();if(plain()&&!was&&E.doneOn(S,R.ix,h,e,d))plink();timeSheet(b.dataset.h);},
  rmtime(b){const s=S.sessions[b.dataset.s];if(ours(s.hid))for(const[d,x,y]of E.slices(s.start,s.end)){const k=s.hid+'|'+d,o=S.ext[k],iv=o&&o.iv&&o.iv.filter(v=>v[0]!==x||v[1]!==y);if(iv&&iv.length<o.iv.length)S.ext[k]={...o,iv,ms:iv.reduce((a,v)=>a+v[1]-v[0],0),updatedAt:nx(o)};}S.sessions[b.dataset.s]={...s,deleted:true,updatedAt:nx(s)};save();timeSheet(b.dataset.h);},
  
  tidy:()=>clean(),plain(b){close();setPlain(b.dataset.v==='1');},startnow(b){close();act.timer(b);},
  offer(){const o=offered();if(o)Setup.offer(o);},
  letout(){if(desk)desk.out(!outside);},
  pause,setup:()=>Setup.settings(),album,record:b=>record(b.dataset.n),keepsake:b=>keepsake(b.dataset.n),keepcard:b=>keepCard(b.dataset.n,+b.dataset.s),
  copystory(b){const p=R.album.find(x=>x.n===+b.dataset.n);navigator.clipboard.writeText((p.name||'unnamed')+'\n\n'+p.story.join('\n\n')).then(()=>toast('copied'),()=>toast('could not copy'));},
  close,askyes(){const f=ask.fn;close();f&&f();}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){const f=act[b.dataset.act];if(f)f(b,e);}else if(e.target.id==='sheet'&&!e.target.dataset.lock)close();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden&&!$('#sheet').dataset.lock)close();
  if(e.key==='Tab'&&!$('#sheet').hidden){const f=[...$('#card').querySelectorAll('button,input,select')].filter(x=>x.offsetParent);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus();}}});

/* ---------- the desktop pet ---------- */
let outside=false;                                      // on a computer it can leave the egg. there's only ever one of it
const canOut=()=>{const p=R&&R.pet;return!!(p&&!plain()&&!R.soon&&p.form!=='egg'&&!['egg','away'].includes(p.status));},isOut=()=>!!desk&&outside&&canOut();
if(desk&&desk.onClean)desk.onClean(()=>{if(R)clean();});if(desk&&desk.onNoted)desk.onNoted(()=>{note=hit=null;if(R)tellDesk();});
if(desk&&desk.onSeen){seen=false;desk.onSeen(v=>{seen=v;if(v&&R){again();refresh();next();drawLcd();}});}
function again(){catchUp();if(hold)Sync.sync();}
if(desk&&desk.onRest)desk.onRest(v=>{if(!v&&R&&seen){again();refresh();drawLcd();}});
/* a right-click on a habit in today's list, on a computer: the menu offers to edit it */
let aim=null;document.addEventListener('contextmenu',e=>{const r=e.target.closest&&e.target.closest('[data-row],#plain .r'),h=r&&(r.dataset.row||r.querySelector('[data-h]').dataset.h);aim=h&&!view&&$('#sheet').hidden?h:null;});
if(desk&&desk.onEdit)desk.onEdit(id=>{if(S.habits[id]&&$('#sheet').hidden)act.habit({dataset:{h:id,back:'1'}});});
if(desk&&desk.onPlain)desk.onPlain(v=>{if(S.root)setPlain(v);});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key==='.'&&S.root&&$('#sheet').hidden){e.preventDefault();setPlain(!plain());}});
if(desk)desk.onOut(v=>{outside=v;if(R){paint();drawLcd();tellDesk();}});
/* still something to be reminded of today? a habit added today counts too, though missing it costs nothing yet */
const todo=y=>y.w?!(y.w.met||y.hit||E.offDay(y.e,today())):!!(y.due||y.fresh)&&!y.done;
/* why a reminder set now won't come today, for the habit's page */
const whyNot=id=>{const y=R.pet&&!R.soon&&R.pet.facts&&R.pet.facts.list.find(y=>y.h.id===id);return !y?'':y.w&&y.w.met?`Done for this ${y.e.freq==='month'?'month':'week'}.`:y.hit||y.done||y.extra?`Done for today, so it starts ${y.e.freq==='days'?'next time':'tomorrow'}.`:'';};
const once=h=>h.id+'@'+h.remind;                          // a reminder comes once a day, and a new time is a new reminder
function reminder(){                                    // at most one bubble per unfinished habit per day
  const p=R.pet;if(!p||R.soon||p.paused||T().hid||night(Date.now()))return null;
  const d=today(),x=new Date(),t=x.getHours()*60+x.getMinutes();
  if(L.said&&L.said.d===d&&L.said.now&&Date.now()-L.said.at<20000)return L.said.now;
  if(!L.said||L.said.d!==d)L.said={d,ids:[]};
  if(party()&&!L.said.ids.includes('birthday')){L.said={...L.said,ids:[...L.said.ids,'birthday'],now:'Happy birthday!',at:Date.now()};lsave();return L.said.now;}
  {const g=L.aloud&&E.cares(S,'grew').filter(x=>x.line&&Date.now()-x.at<6e5).at(-1),s=g?!growing()&&grown(g.line):moment()!=='nap'&&said(),k=g?'grew'+g.at:'word';
    if(s&&!L.said.ids.includes(k)){L.said={...L.said,ids:[...L.said.ids,k],now:s,at:Date.now()};lsave();return s;}}
  for(const y of p.facts.list){const m=mins(y.h.remind);if(m===null||t<m||t>m+180||L.said.ids.includes(once(y.h)))continue;if(!todo(y))continue;
    L.said={...L.said,ids:[...L.said.ids,once(y.h)],now:y.h.name+'?',at:Date.now()};lsave();return L.said.now;}
  return null;
}
/* with no pet out on the desktop to say it, a habit's reminder is a small card in the corner of the screen. it's up until the desktop says it's gone, or there's no more need for it */
let note=null,hit=null;              // hit: a timer that got to its target with the window closed and no pet out to cheer
function remind(){
  if(!R.pet||R.soon||R.pet.paused||T().hid)return note=null;const d=today(),x=new Date(),t=x.getHours()*60+x.getMinutes();if(!L.said||L.said.d!==d)L.said={d,ids:[]};
  if(note&&note.id.endsWith('|'+d)&&R.pet.facts.list.some(y=>once(y.h)+'|'+d===note.id&&todo(y)))return note;note=null;
  for(const y of R.pet.facts.list){const m=mins(y.h.remind);if(m===null||t<m||t>m+180||L.said.ids.includes(once(y.h))||!todo(y))continue;
    L.said={...L.said,ids:[...L.said.ids,once(y.h)]};lsave();return note={id:once(y.h)+'|'+d,text:y.h.name};}
  return null;
}
function setPlain(v){L.exec=!!v;lsave();if(!v&&root.Exec)root.Exec.wipe();anim=null;Q=[];mode='pet';view=0;more=false;cur=-1;fit();if(!v)mountIcons();refresh();drawLcd();document.body.scrollTop=document.documentElement.scrollTop=0;}
function tellDesk(){
  if(!desk)return;if(hit&&(seen||isOut()||T().start!==hit.at))hit=null;if(plain())return desk.state({note:hit||remind(),name:'',plain:true,tone:L.tone||'',form:'egg',pose:'idle',poops:0,still:true,hidden:true,bubble:null});
  const p=R.pet,w=R.waiting,o={note:isOut()?note=null:hit||remind(),name:nm(),pal:pal(p||w,true),bubble:null,still:false,form:'egg',pose:'idle',poops:0,hidden:!canOut()};
  if(!p){o.still=true;if(w&&w.cause==='neglect')o.prop='grave';}
  else{o.form=R.soon||p.form==='egg'?'egg':p.form;o.poops=Math.min(1,poops().length);if(on()&&anim.t==='sweep')o.sweep=anim.from;
    if(o.form==='egg')o.still=true;else if(p.status==='away'){o.prop='letter';o.still=true;}
    else if(T().hid){o.work=true;o.still=true;const r=running();if(r&&r.need){const m=Math.floor(r.ms/60000);o.timer=r.wk||r.need>=36e5?dur(r.ms)+' / '+dur(r.need):m+' / '+dur(r.need);o.full=r.full;}}else if(night(Date.now())||p.paused){o.pose='sleep';o.still=true;}
    else if(p.status==='sick'){o.pose='sick';o.still=true;}else if((p.meters.feed&&p.feed<=1)||(p.meters.play&&p.play<=1))o.pose='sad';
    else if(acting()){o.mo=anim.t;o.show=anim.from;}else if(growing()){o.grow={from:anim.from,to:anim.to};o.show=anim.from;}else if(on())o.pose='happy';
    {const up=o.pose!=='sleep'&&!o.work&&!o.prop&&o.form!=='egg';o.cake=party()&&up;o.corner=o.prop||o.form==='egg'?null:['tree','lantern','pumpkin','turkey','patrick','easter','blossom'].find(k=>fest[k])||null;o.fw=up&&o.pose!=='sick'&&(fest.fireworks?'fireworks':fest.hearts?'hearts':'');o.peel=up&&o.pose!=='sick'?headgear():'';}o.scarf=SP.scarf;o.rest=!!p.rest&&o.pose==='idle'&&!o.still;o.mo=o.show?o.mo||null:o.pose==='idle'&&!o.still?moment():null;
    o.boat=!!fest.boat&&!o.poops&&!o.cake&&!o.rest&&!o.mo&&!o.grow&&!o.still&&(o.pose==='idle'||o.pose==='happy');
    o.bubble=isOut()?reminder():null;}
  desk.state(o);
}

/* ---------- start ---------- */
root.App={get plain(){return plain();},aimed:()=>aim&&S.habits[aim]?{id:aim,name:S.habits[aim].name}:null,setPlain,x:{cover,T,whyNot,both,resting,groupOf,running,vday,maxBack,shown:shownHabits,view:()=>view,vis:()=>desk?seen:!document.hidden},get S(){return S;},set S(x){S=x;},get R(){return R;},get fest(){return fest;},get L(){return L;},E,SP,esc,rid,nx,today,save,lsave,refresh,sheet,close,ask,toast,act,look,soft,play,SHELLS,TINTS,mountIcons,glyph,iconOf,pal,dur,desk,KEY,BKEY,beep,fit,draw:drawLcd,offered,get anim(){return on()?anim:null;},still(){anim=null;Q=[];L.q=[];mode='pet';view=0;more=false;cur=-1;}};
const host={get:()=>S,set(x){S=E.norm(x);E.upgrade(S,today());localStorage.setItem(KEY,JSON.stringify(S));mountIcons();refresh();},
  onHeard:caught,onSync(all){if(R)all?refresh():paint();},onChoice:far=>Setup.choose(far)};
/* a new version shows up by itself: looked for whenever the app is opened or comes back, and the page reloads into it unless you're in the middle of something */
function updates(){
  const sw=navigator.serviceWorker,had=!!sw.controller;let reg=null,at=0,due=false;
  const look=()=>{if(reg&&!document.hidden&&Date.now()-at>30000){at=Date.now();reg.update().catch(()=>{});}},go=()=>{if(due&&$('#sheet').hidden){due=false;location.reload();}};
  sw.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;at=Date.now();}).catch(()=>{});
  sw.addEventListener('controllerchange',()=>{if(had){due=true;go();}});
  document.addEventListener('visibilitychange',()=>{look();go();});setInterval(()=>{if(!document.hidden)go();},5000);
}
async function boot(){
  fit();mountIcons();
  const joined=await Sync.returning();
  Sync.start(host);if(!joined)catchUp();refresh();
  if(S.root)live();                                       // it's here, so show it. news from dropbox can come in a moment later
  if(joined||Sync.on){await Sync.sync(true);refresh();}
  if(E.upgrade(S,today()))save();
  if(!S.root)Setup.wizard();else if(joined&&!Sync.asking){Setup.settings();toast('dropbox connected');}
  live();
}
let alive=false;
function live(){
  if(alive)return;alive=true;
  let n=0;drawLcd();setInterval(()=>{if(plain())return;const v=desk?seen:!document.hidden;n++;if(!v&&!desk)return;if(R&&(v||on()||Q.length||n%4===0))next();if(v)drawLcd();},250);   // nobody looking, nothing drawn
  setInterval(()=>{if(desk||!document.hidden)refresh();},15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){veil=false;catchUp();refresh();drawLcd();}else if(!desk&&S.root&&Sync.on){veil=true;paint();drawLcd();}});
  root.addEventListener('resize',()=>{fit();drawLcd();plan();});root.addEventListener('orientationchange',()=>setTimeout(()=>{fit();drawLcd();},350));
  dusk.addEventListener('change',()=>paint());
  root.addEventListener('storage',e=>{if(e.key===KEY){S=E.norm(read(KEY,null));refresh();}});
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))updates();
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
root.addEventListener('DOMContentLoaded',boot);
})(window);
