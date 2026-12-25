/* hatch app: the device, the habit list and everything you can press */
(function(root){
'use strict';
const E=root.Engine,SP=root.Sprites,M=root.Moments,Cards=root.Cards,Lab=root.Lab||{on:false,key:k=>k,html:()=>'',dress(){}},KEY=Lab.key('hatch_state_v1'),LKEY=Lab.key('hatch_local'),BKEY=Lab.key('hatch_before_reset');
const $=s=>document.querySelector(s),desk=root.desk||null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const read=(k,z)=>{try{return JSON.parse(localStorage.getItem(k))||z;}catch(e){return z;}};
let S=E.norm(read(KEY,null)),L=read(LKEY,{});
const lsave=()=>localStorage.setItem(LKEY,JSON.stringify(L));
const today=()=>E.dk(Date.now());
const T=()=>S.active.hid?S.active:(root.Sync&&Sync.live)||{hid:null,start:null};   // the running timer: hatch's own, or one a linked goal has going in tick
const nx=o=>Math.max(Date.now(),((o&&o.updatedAt)||0)+1);
let saveT,fest={};
function save(){localStorage.setItem(KEY,JSON.stringify(S));clearTimeout(saveT);saveT=setTimeout(()=>Sync.sync(),1200);refresh();}

/* ---------- state worth keeping between frames ---------- */
let R=null,view=0,more=false,sel=-1,mode='pet',cur=-1,anim=null,day=today();
const SHELLS={tangerine:'#f08a4b',seafoam:'#6fc0a8',grape:'#8f7bd1',bubblegum:'#ee86ab',lemon:'#eac545',sky:'#6da9dc',brick:'#b9503f',graphite:'#5a5d63'};
const TINTS={classic:['#c3cfa1','#222b1c','#dfe8c3'],grey:['#c6cac6','#23272a','#e4e8e4'],amber:['#e8b65a','#3a2208','#f7d694'],blue:['#a9c8e0','#14273d','#d2e4f2']};
const look=()=>({shell:'tangerine',tint:'classic',petMode:'classic',petColor:'#f2a65a',season:'north',holidays:!S.settings.look||S.settings.look.season!=='off',sound:false,frame:'egg',ghost:true,...S.settings.look});
const pal=(p,floating)=>{const t=TINTS[look().tint]||TINTS.classic,c=p&&p.colour&&p.colour.css;
  return{ink:t[1],body:c||(floating?t[2]:t[0]),light:c?'#fffaf0':t[2],bg:t[0]};};

/* ---------- sleep ---------- */
const mins=s=>{if(!s)return null;const[h,m]=String(s||'').split(':').map(Number);return Number.isFinite(h)?h*60+(m||0):null;};
function night(now){                                    // the evening this night belongs to, or null when awake
  const z={bed:'22:30',wake:'07:00',...S.settings.sleep},d=E.dk(now),x=new Date(now),t=x.getHours()*60+x.getMinutes();
  const bed=q=>{const w=E.dow(q),b=mins((w===5||w===6)&&z.bedWe||z.bed)??1350;return b<720?b+1440:b;},wake=q=>{const w=E.dow(q);return mins((w===0||w===6)&&z.wakeWe||z.wake)??420;};
  if(t>=bed(d))return d;const y=E.add(d,-1);if(t<wake(d)&&t+1440>=bed(y))return y;return null;
}
const lightOff=n=>!!(S.cares['light|'+n]&&!S.cares['light|'+n].deleted);

function refresh(){
  const d=today();if(d!==day){day=d;view=0;more=false;}
  R=E.run(S,Date.now(),d,root.Sync&&Sync.live);Lab.dress(R);fest=M.season(E.add,d,look().season,look().holidays);SP.scarf=fest.scarf;if(['tree','fireworks'].includes(Lab.mo))fest[Lab.mo]=true;
  const p=R.pet;
  if(p){const k=p.n+':'+p.form+':'+(p.status==='away'?'away':'');
    if(L.last&&L.last!==k&&!p.dressed&&p.status==='ok'&&L.last.split(':')[0]===String(p.n)&&p.form!=='egg'){anim={t:'spark',until:Date.now()+4000};}
    if(L.last!==k){L.last=k;lsave();}}
  const g=T().hid&&running();                       // two beeps the moment the goal is reached, if the app is open
  if(!g)rang=null;else if(rang!==null&&rang[0]===T().start&&!rang[1]&&g.full){beep(1200,120);setTimeout(()=>beep(1600,160),160);toast('goal reached: '+g.h.name);}
  if(g)rang=[T().start,g.full];
  paint();
}

/* ---------- words ---------- */
const nm=()=>(R.pet&&R.pet.name)||'your pet';
const dur=ms=>{const m=Math.floor(ms/60000);return m<60?m+'m':Math.floor(m/60)+'h'+(m%60?' '+String(m%60).padStart(2,'0')+'m':'');};
const andList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' or '+a[a.length-1];
const roleNames=r=>R.pet.facts.list.filter(x=>x.due&&!x.done&&(x.e.role===r)).map(x=>x.h.name);
function words(){
  if(!S.root)return '';
  if(!R.pet){const w=R.waiting;return w?(w.cause==='neglect'?`${w.name||'Your pet'} is gone. There is an egg here.`:`${w.name||'Your pet'} has retired, and left you an egg.`):'';}
  const p=R.pet,N=nm();
  if(R.soon)return `${N} hatches on ${E.nice(p.start)}.`;
  if(p.paused)return `On holiday. ${N} is fine until you're back.`;
  if(p.status==='egg')return 'Something is moving. Do your first habit and it hatches.';
  if(p.status==='away'){const n=p.need-p.backGood;return `${N} packed a bag and left. ${n} more good day${n===1?'':'s'} within ${p.left} will bring it home.`;}
  if(p.needClean)return `${N} is sick from the mess. Clean up${p.facts.any?'':', then do about half of today,'} and it gets better.`;
  if(p.status==='sick')return `${N} is sick. ${p.facts.dueAny?`Do about ${E.ruleAt(S,today()).enough===.5?'half':Math.round((E.ruleAt(S,today()).enough||0)*100)+'%'} of today and it gets better.`:'Any habit today is the cure.'}${p.left<=1?' It won\u2019t stay much longer.':''}`;
  if(night(Date.now())){return `${N} is asleep.`;}
  if(T().hid&&S.habits[T().hid]){const r=running(),w=S.habits[T().hid].name;return r&&r.need?`${w}: ${dur(r.ms)} of ${dur(r.need)}${r.wk?' this week':''}. ${r.full?'Goal reached!':N+' is working alongside you.'}`:`${w}. ${N} is working alongside you.`;}
  if(p.poops.length)return p.poops.length>1?`It's a mess in here. Clean up after ${N}.`:`${N} left you something. Clean it up.`;
  const lo=[];if(p.meters.feed&&p.feed<=1)lo.push('feed');if(p.meters.play&&p.play<=1)lo.push('play');
  for(const r of lo){const a=roleNames(r);if(a.length)return `${N} is ${r==='feed'?'hungry':'miserable'}. ${andList(a)} would help.`;}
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
  const w=p.facts.list.find(x=>x.w&&!x.w.met&&x.e.freq!=='month')||p.facts.list.find(x=>x.w&&!x.w.met&&E.add(today(),7).slice(0,7)!==today().slice(0,7));   // a monthly one only comes up in the last week
  if(p.rest)return `${N} is resting today.${w?` ${w.h.name} is still open this ${w.e.freq==='month'?'month':'week'}.`:''}`;
  if(w&&!p.facts.dueAny)return `${N} is hoping for ${w.h.name}.`;
  return p.facts.any?`${N} is happy. That's everything for today.`:`${N} is happy. Nothing due today.`;
}
/* something it's up to by itself, if all is well and nobody needs anything */
function moment(){const p=R&&R.pet,now=Date.now();if(!p||R.soon||p.paused||p.status!=='ok'||p.form==='egg'||p.poops.length||T().hid||night(now)||Lab.pose)return null;
  if((p.meters.feed&&p.feed<=1)||(p.meters.play&&p.play<=1))return null;if(Lab.mo)return M.KINDS.includes(Lab.mo)?Lab.mo:null;if(party()||fest.fireworks||visitor())return null;
  const d=new Date(now);return M.at(E.hash,((S.root&&S.root.id)||'')+p.n,today(),d.getHours()*60+d.getMinutes(),p.form);}
const party=()=>{const p=R&&R.pet;return !!p&&!R.soon&&!p.paused&&p.status==='ok'&&p.form!=='egg'&&(Lab.mo==='birthday'||E.isBirthday(S,today()));};   // the person's birthday, not the pet's
/* a retired pet, dropping by */
function visitor(){const p=R&&R.pet,now=Date.now();if(!p||R.soon||p.paused||p.status!=='ok'||p.form==='egg'||p.poops.length||T().hid||night(now)||Lab.pose||party()||fest.fireworks||(Lab.mo&&Lab.mo!=='visit'))return null;
  const old=R.album.filter(x=>x.cause==='retired'&&x.form!=='egg');if(Lab.mo==='visit')return old.at(-1)||{name:'An old friend',form:'mind',colour:{}};
  const d=new Date(now),i=M.visit(E.hash,((S.root&&S.root.id)||'')+p.n,today(),d.getHours()*60+d.getMinutes(),old.length);return i<0?null:old[i];}
const newCard=()=>{const c=R.pet&&R.pet.cards.find(x=>x.d===today());return c&&L.card!==c.d?c:null;};   // not looked at yet
const needs=()=>{const p=R.pet;if(!p)return !!R.waiting;if(R.soon||p.paused)return false;
  return p.status==='sick'||p.status==='away'||p.poops.length>0||(p.meters.feed&&p.feed<=1)||(p.meters.play&&p.play<=1);};

/* ---------- the screen ---------- */
const W=48;let H=32;const lcd=$('#lcd'),cx=lcd.getContext('2d');
let PX=9,grid=null,gridKey='';const wide=matchMedia('(orientation:landscape) and (min-width:560px) and (max-height:900px)');
function fit(){                                         // egg: 48x32. big screen: as wide as the window, and taller
  const big=look().frame==='screen';document.body.classList.toggle('big',big);H=big?44:32;
  let w=big?Math.min(440,document.documentElement.clientWidth):216;
  if(wide.matches){                                     // turned sideways: pet on the left, list on the right
    const dv=$('#device'),c=getComputedStyle(dv);
    if(big){const room=dv.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom)-88;   // less the two rows of icons
      w=Math.floor(Math.min(room*W/H,innerWidth*.46));}
    const z=big?1:Math.min(1.5,(innerHeight-24)/386);$('#shell').style.zoom=z===1?'':z;document.body.style.setProperty('--dev',(big?w:Math.round(338*z))+'px');
  }else $('#shell').style.zoom='';
  PX=Math.max(5,Math.round(w*(root.devicePixelRatio||1)/W));lcd.width=W*PX;lcd.height=H*PX;lcd.style.width=w+'px';lcd.style.height=w*H/W+'px';gridKey='';
}
/* a real lcd: every unlit pixel is still faintly there, and a hairline of screen shows between them all */
function ghosts(bg,ink,dark){
  const k=[bg,ink,dark,PX,H].join();if(k!==gridKey){gridKey=k;const g=Math.max(1,Math.round(PX*.1)),mk=(f)=>{const c=document.createElement('canvas');c.width=lcd.width;c.height=lcd.height;f(c.getContext('2d'));return c;};
    grid={under:mk(x=>{x.fillStyle=dark?bg:ink;x.globalAlpha=dark?.07:.065;for(let j=0;j<H;j++)for(let i=0;i<W;i++)x.fillRect(i*PX,j*PX,PX-g,PX-g);}),
      over:mk(x=>{x.fillStyle=bg;x.globalAlpha=dark?.12:.42;for(let i=0;i<W;i++)x.fillRect((i+1)*PX-g,0,g,H*PX);for(let j=0;j<H;j++)x.fillRect(0,(j+1)*PX-g,W*PX,g);})};}
  return grid;
}
const DIG={0:['###','#.#','#.#','#.#','###'],1:['.#.','##.','.#.','.#.','###'],2:['###','..#','###','#..','###'],3:['###','..#','###','..#','###'],4:['#.#','#.#','###','..#','..#'],5:['###','#..','###','..#','###'],6:['###','#..','###','#.#','###'],7:['###','..#','..#','..#','..#'],8:['###','#.#','###','#.#','###'],9:['###','#.#','###','..#','###'],':':['.','#','.','#','.']};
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
  if(Lab.pose)return Lab.pose;
  if(p.status==='sick')return 'sick';
  if(anim&&anim.until>Date.now()){if(anim.t==='eat')return 'eat';return 'happy';}
  if((p.meters.feed&&p.feed<=1)||(p.meters.play&&p.play<=1))return 'sad';
  return p.meters.feed&&p.feed===4&&p.meters.play&&p.play===4&&frame%24>19&&!p.rest&&!moment()?'happy':'walk';   // a hop now and then, but not in the middle of a nap
}
function drawLcd(){
  const p=R&&R.pet,c=pal(p),nt=p&&S.root&&!R.soon&&!p.paused&&!['egg','away'].includes(p.status)&&mode!=='status'&&!T().hid&&!isOut()&&night(Date.now()),dark=!!(nt&&lightOff(nt)),gh=look().ghost&&ghosts(c.bg,c.ink,dark);
  cx.setTransform(1,0,0,1,0,0);cx.fillStyle=dark?c.ink:c.bg;cx.fillRect(0,0,lcd.width,lcd.height);if(gh)cx.drawImage(gh.under,0,0);
  cx.setTransform(1,0,0,1,0,Math.round((H-32)*(mode==='status'?.5:1))*PX);scene(p,c);
  cx.setTransform(1,0,0,1,0,0);if(gh)cx.drawImage(gh.over,0,0);
}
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
    cx.fillStyle=c.ink;cx.fillRect(PX,27*PX,46*PX,PX);cx.fillRect(PX,25*PX,Math.max(1,n)*PX,2*PX);return;}
  const tree=()=>put(f?P.tree:P.tree2,37,17);
  if(R.soon||p.form==='egg'){if(fest.tree)tree();if(fest.fireworks)fireworks(c);put(SP.make('egg',p.status==='egg'&&!R.soon&&frame%8<3?'happy':'idle',0,0),16+(R.soon?0:(frame%8<4?f:0)),14);if(R.soon)digits(String(R.soon),2,2,c);return;}
  if(p.paused){put(P.sun,38,2);put(SP.make(p.form,'happy',0,0),10,15);put(P.shades,p.form==='child'||p.form==='teen'?14:15,18+(p.form==='baby'?6:3));put(P.bag,30,24);return;}
  if(p.status==='away'){put(P.letter,18,24);for(let i=0;i<p.need;i++)put(i<p.backGood?P.heart:P.hollow,20-p.need*4+i*9+4,6);return;}
  if(isOut()){                                          // nobody home, just the way it went
    [[4,25],[10,28],[16,25],[22,28],[28,25],[34,28],[40,25]].forEach(([x,y])=>{cx.fillStyle=c.ink;cx.fillRect(x*PX,y*PX,2*PX,PX);cx.fillRect((x+2)*PX,(y-1)*PX,PX,PX);});
    const v=!T().hid&&visitor();if(v)put(SP.make(v.form,frame%16<8?'idle':'blink',0,frame%32<16?1:-1),17,8,v.colour&&pal(v));
    if(T().hid)clock(c);return;}
  const nt=night(now),off=nt&&lightOff(nt);
  if(nt&&!T().hid){
    if(off){put(P.moon,38,3,{...c,ink:c.bg});if(frame%8<5)put(P.z,22+(frame%8>2?3:0),12-(frame%8>2?5:0),{...c,ink:c.bg});return;}
    if(fest.tree)tree();if(fest.fireworks)fireworks(c);put(SP.make(p.form,'sleep',0,0),14,15);if(frame%8<6)put(P.z,32+(frame%8>2?4:0),10-(frame%8>2?6:0));
  }else if(T().hid){
    put(SP.make(p.form,f?'idle':'work',0,1),12,14);put(P.desk,28,22+(f?0:0));
    clock(c);
  }else{
    const q=pose(p),n=Math.min(3,p.poops.length),vis=q==='walk'||q==='happy'?visitor():null,fir=fest.tree&&!n&&!vis&&!party()&&!(anim&&anim.t==='eat'&&anim.until>now),max=W-16-(n?n*8:0)-(fir?11:0);
    const still=matchMedia('(prefers-reduced-motion:reduce)').matches,go=q==='walk'&&!still;
    if(go&&frame%2===0){if(frame%30<18)wx+=dir;if(wx<=0){wx=0;dir=1;}if(wx>=max){wx=max;dir=-1;}if(frame%46===0)dir=-dir;}
    wx=Math.min(wx,max);const moving=go&&frame%30<18;
    const hop=q==='happy'&&f?-2:0;
    if(anim&&anim.t==='eat'&&anim.until>now){put(SP.make(p.form,'eat',f,1),10,15);put(P.bowl,28,24);}
    else if(party()&&(q==='walk'||q==='happy')&&n<2){const t=still?0:frame%16;put(SP.make(p.form,t<8?'happy':'idle',0,t<8?0:1),6,15+(t<8&&f&&!still?-2:0));put(f?P.cake:P.cake2,27,22);if(t<8)put(P.note,40,6-(t>>1&1));}
    else if(vis){                                       // two of them, catching up
      const t=still?0:frame%40,a=t<10||t>=30,z=pal(vis);
      put(SP.make(p.form,t>=30?'happy':a?'idle':f?'eat':'idle',f,1),4,15+(t>=30&&f?-1:0));put(SP.make(vis.form,t>=30?'happy':a&&f?'eat':'idle',f,-1),28,15+(t>=30&&!f?-1:0),z);
      if(t>=30)put(P.heart,21,5);else if(!still)put(P.note,a?37:8,4-(t>>2&1));}
    else if(q==='walk'&&moment()){const o=M.frame(moment(),still?0:frame>>1);put(SP.make(p.form,o.pose,o.f,o.face),8+(still?0:o.x),15+(still?0:o.y));for(const[g,x,y]of o.props)put(g,8+x,15+y);}
    else if(p.rest&&q==='walk'){                         // a day off: feet up, something hot to drink
      const t=frame%64;put(SP.make(p.form,t>54&&t<61?'yawn':t%16<2||t>52&&t<63?'blink':'idle',0,t>24&&t<36?1:0),8,15);if(n<2)put(frame>>2&1?P.mug:P.mug2,26,23);}
    else put(SP.make(p.form,q==='walk'?(moving?'walk':'idle'):q,f,moving?dir:0),wx,15+hop);
    for(let i=0;i<n;i++)put(P.poop,W-8*(i+1),23);
    if(fir)tree();if(fest.fireworks&&p.status!=='sick')fireworks(c);
    if(fest.lantern&&!vis&&p.status!=='sick'&&!moment())put(P.lantern,38,0);
    if(p.status==='sick'&&frame%6<4)put(P.skull,38,3);
    if(anim&&anim.t==='spark'&&anim.until>now)[[4,3],[22,1],[38,6]].forEach(([x,y],i)=>{if((frame+i)%3)put(P.spark,x,y);});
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
function paintIcons(){document.querySelectorAll('.icons button').forEach(b=>{const k=b.dataset.k;b.classList.toggle('sel',sel>=0&&ORDER[sel]===k);b.classList.toggle('lit',k==='alert'&&needs());});}

/* ---------- the list ---------- */
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const vday=()=>E.add(day,-view);
function rowOf(h,d){
  const e=E.entry(h,d);if(!e)return '';
  const ix=R.ix||{},log=S.logs[h.id+'|'+d],done=E.doneOn(S,ix,h,e,d),ms=E.msOn(S,ix,h,d),wk=E.isWeekly(e)?E.weekOf(S,ix,h,e,d):null,due=wk||E.dueOn(e,d);
  let t;
  if(e.freq==='total')t=`${dur(wk.ms)} of ${dur(wk.need)} this week`;
  else if(e.log==='timer')t=`${dur(ms)} of ${dur(e.minutes*60000)}`+(wk?`, ${wk.hits} of ${wk.need} this week`:'');
  else if(e.freq==='month')t=wk.met?'done this month':'once this month';
  else if(wk)t=`${wk.hits} of ${wk.need} this week`;
  else t=done?(log&&log.act?log.act:'done'):due?(h.acts.length?h.acts.join(', '):'not yet'):'not due';
  if(!due&&!done&&e.log==='timer')t+=', not due';
  if(wk&&wk.met)t+=' \u2713';
  const on=S.active.hid===h.id,far=!view&&!S.active.hid&&T().hid===h.id;
  const c=e.log==='check'?`<button class="tick ${done?'on':''}" data-act="check" data-h="${esc(h.id)}" aria-pressed="${done}" aria-label="${esc(h.name)} done">${done?'\u2713':''}</button>`
    :view?`<button class="run" data-act="time" data-h="${esc(h.id)}">add</button>`:far?`<button class="run on" data-act="intick">in tick</button>`:`<button class="run ${on?'on':''}" data-act="timer" data-h="${esc(h.id)}">${on?'stop':'start'}</button>`;
  return `<div class="hab" data-row="${esc(h.id)}"><i data-role="${e.role}"></i><button class="nm" data-act="${e.log==='timer'?'time':'check'}" data-h="${esc(h.id)}" ${e.log==='check'?'tabindex="-1"':''}><b>${esc(h.name)}</b><small>${esc(t)}</small></button>${c}</div>`;
}
const ROLE_G={feed:SP.props.bowl,play:SP.props.note,meal:SP.props.heart};
function mountRoles(el){el.querySelectorAll('i[data-role]').forEach(i=>{const ink=getComputedStyle(document.body).color;const g=glyph(ROLE_G[i.dataset.role],i.dataset.role==='play'?15:24,ink);g.setAttribute('aria-hidden','true');g.style.margin=i.dataset.role==='play'?'0 4.5px':'0';i.replaceWith(g);});}
const maxBack=()=>{const p=R.pet;return R.soon||!S.root?0:p?Math.max(0,Math.min(7,E.diff(p.start,today()))):7;};   // a week, but never into an earlier pet's life
const dayName=v=>v===0?'today':v===1?'yesterday':DOW[E.dow(E.add(day,-v))];
function daysHtml(p){const b=(v,t)=>`<button data-act="day" data-v="${v}" aria-pressed="${view===v}">${t}</button>`,m=maxBack();
  return `<div class="days">${b(0,'today')}${m>0?b(1,'yesterday'):''}${m>1?`<button data-act="earlier" aria-expanded="${more}" aria-pressed="${view>1}">earlier</button>`:''}${view===0&&p&&!R.soon?`<button class="r" data-act="pause">${p.paused?'I\u2019m back':'pause'}</button>`:''}</div>`
    +(more&&m>1?`<div class="days wk">${Array.from({length:m-1},(_,i)=>b(i+2,`${dayName(i+2)} ${+E.add(day,-i-2).slice(8)}`)).join('')}</div>`:'');}
function shownHabits(){return E.habits(S).filter(h=>E.entry(h,vday()));}
function paint(){
  const k=look(),t=TINTS[k.tint]||TINTS.classic,rs=document.documentElement.style,p=R.pet;
  rs.setProperty('--shell',k.shell==='match'&&p&&p.colour&&p.colour.css||SHELLS[k.shell]||(/^#[0-9a-f]{6}$/i.test(k.shell)?k.shell:SHELLS.tangerine));
  rs.setProperty('--lcd',t[0]);rs.setProperty('--lcd-ink',t[1]);
  const m=$('meta[name=theme-color]'),bg=getComputedStyle(document.body).backgroundColor;if(m&&bg)m.content=k.frame==='screen'?t[0]:bg;
  $('#say').textContent=words().replace(/^./,c=>c.toUpperCase());const lo=$('#letout');lo.hidden=!(desk&&canOut());lo.textContent=isOut()?'call it back':'let it out';
  const el=$('#list'),hs=S.root?shownHabits():[];
  let h='';
  if(S.root){
    if(!p&&R.waiting)h=`<div class="btns" style="justify-content:center;margin:6px 0 20px"><button data-act="record" data-n="${R.waiting.n}">its story</button><button class="go" data-act="newegg">take the egg</button></div>`;
    h+=daysHtml(p);
    h+=hs.map(x=>rowOf(x,vday())).join('')||`<p class="dim">${view?'Nothing was set up yet.':R.soon&&E.habits(S).length?`Your habits start on ${E.nice(R.pet.start)}.`:'No habits yet. Add one in setup.'}</p>`;
  }
  const open=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.lab;
  if(!open||!Lab.on){el.innerHTML=(S.root?Lab.html():'')+h;mountRoles(el);}
  if(cur>=0&&cur<hs.length)el.querySelector(`[data-row="${CSS.escape(hs[cur].id)}"]`)?.classList.add('cur');
  $('#foot').innerHTML=S.root?`<span>${esc(Sync.line)}${Sync.err?': '+esc(Sync.err):''}</span>${root.App.update?`<button class="r" data-act="setup">update to ${esc(root.App.update)}</button>`:''}<button ${root.App.update?'':'class="r"'} data-act="progress">progress</button><button data-act="setup">setup</button>`:'';
  paintIcons();if(S.root)tellDesk();
}

/* ---------- doing things ---------- */
let audio;function beep(f=880,ms=60){if(!look().sound)return;try{audio=audio||new (root.AudioContext||root.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type='square';o.frequency.value=f;g.gain.value=.04;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+ms/1000);}catch(e){}}
let tt;function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600);}
function cheer(h,d){const e=E.entry(h,d);if(!e||d!==today()||!R.pet||['away','egg'].includes(R.pet.status))return;anim={t:e.role==='play'?'hop':'eat',until:Date.now()+3500};mode='pet';beep(1200,80);setTimeout(()=>beep(1600,90),110);}
function setCheck(id,d,done,act){const k=id+'|'+d,o=S.logs[k];S.logs[k]={hid:id,date:d,done,act:act||null,at:Date.now(),updatedAt:nx(o)};if(done)cheer(S.habits[id],d);save();}
function addTime(id,d,ms,s0,e0,days){const k='s'+rid();const n=Date.now();S.sessions[k]={id:k,hid:id,start:s0||n,end:e0||n,days:days||{[d]:ms},updatedAt:n};return k;}
function stop(){const a=S.active;if(!a.hid)return;const n=Date.now(),h=S.habits[a.hid],ms=n-a.start;S.active={hid:null,start:null,updatedAt:nx(a)};
  if(ms<10000){toast('under 10 seconds, not counted');return save();}
  const k=addTime(a.hid,today(),ms,a.start,n,E.splitDays(a.start,n));if(h)cheer(h,today());save();
  if(ms>4*36e5){view=0;timeSheet(a.hid,'That ran for '+dur(ms)+'. If you forgot to stop it, remove it and add the real time.');}
}
function start(id){if(S.active.hid)stop();S.active={hid:id,start:Date.now(),updatedAt:nx(S.active)};mode='pet';beep();save();}
function clean(){const p=R.pet;if(!p||!p.poops.length)return toast('nothing to clean');for(const q of p.poops){const k='clean|'+q.d;S.cares[k]={date:today(),updatedAt:nx(S.cares[k])};}anim={t:'hop',until:Date.now()+2000};beep(700);save();}
function light(){const n=night(Date.now());if(!n)return toast(nm()+' isn\u2019t sleepy');const k='light|'+n,o=S.cares[k];S.cares[k]={date:n,deleted:!!(o&&!o.deleted),updatedAt:nx(o)};beep(400);save();}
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
  ${ex&&ex.ms?`<p class="dim">tick has ${dur(ex.ms)}. ${ex.iv?'Both count, and time running in both at once counts once.':'The larger of the two counts.'}</p>`:''}
  ${h.link?'<p class="dim">Time you add here counts for the pet, but tick won\u2019t see it.</p>':''}
  <label class="f" for="mins">Add minutes</label><div class="chips">${[15,30,45,60].map(m=>`<button data-act="addtime" data-h="${esc(id)}" data-m="${m}">${m}</button>`).join('')}</div>
  <div class="two" style="margin-top:10px"><input type="number" id="mins" min="1" max="1440" inputmode="numeric" placeholder="other"><button class="run" data-act="addtime" data-h="${esc(id)}">add</button></div>
  <div class="btns"><button data-act="close">done</button></div>`);
}
const pic=(p,size)=>glyph(SP.make(p.form,p.status==='dead'?'idle':'happy',0,0,false),size,null,pal(p,true));
const cardArt=(c,p,w)=>glyph(Cards.art(c.s),w,null,{...pal(p),bg:TINTS.classic[0]});
const cardsHtml=p=>p.cards.length?`<h3>postcards</h3><div class="cards">${p.cards.map(c=>`<button data-act="card" data-n="${p.n}" data-d="${c.d}" aria-label="${esc(Cards.name(c.s))}, ${E.nice(c.d)}"></button>`).join('')}</div>`:'';
function mountCards(el,ps){el.querySelectorAll('.cards button').forEach(b=>{const p=ps.find(x=>x.n===+b.dataset.n),c=p&&p.cards.find(x=>x.d===b.dataset.d);if(c)b.append(cardArt(c,p));});}
function cardSheet(n,d){const p=[...R.album,R.pet].find(x=>x&&x.n===n),c=p&&p.cards.find(x=>x.d===d);if(!c)return;
  const el=sheet(`<h2>${esc(Cards.name(c.s))}</h2><div id="cd"></div><p>${E.nice(c.d)}. ${esc(p.name||'It')} brought this back from ${esc(c.what)}.</p><div class="btns"><button class="go" data-act="${p===R.pet?'album':'record'}" data-n="${n}">back</button></div>`);
  el.querySelector('#cd').append(cardArt(c,p));}
function album(){
  {const c=newCard();if(c){L.card=c.d;lsave();paint();}}
  const a=R.album.slice().reverse();
  const c=sheet(`<h2>album</h2>${a.length?a.map(p=>`<button class="row" data-act="record" data-n="${p.n}"><i data-pic="${p.n}"></i><span><b>${esc(p.name||'unnamed')}</b><br><small class="dim">${E.nice(p.start)} to ${E.nice(p.ended)} ${p.ended.slice(0,4)}, ${p.cause==='neglect'?'lost':'retired'}</small></span></button>`).join(''):`<p>Nobody here yet. When ${esc(nm())} retires, its story is kept here.</p>`}${R.pet&&!R.soon&&R.pet.status!=='egg'?`<h3>${esc(nm())} so far</h3>${facts(R.pet)}${cardsHtml(R.pet)}`:''}<div class="btns"><button data-act="close">close</button></div>`);
  a.forEach(p=>c.querySelector(`[data-pic="${p.n}"]`).replaceWith(pic(p,48)));if(R.pet)mountCards(c,[R.pet]);
}
const facts=p=>`<table>${Object.values(p.log.habits).filter(h=>h.due||h.days).map(h=>`<tr><td>${esc(h.name)}</td><td>${h.due?`${h.done} of ${h.due} ${(h.unit||'day')+'s'}`:h.days+' days'}${h.ms>=6e4?'<br><small class="dim">'+dur(h.ms)+'</small>':''}</td></tr>`).join('')}<tr><td>Overall</td><td>${Math.round(p.rates.overall*100)}%</td></tr><tr><td>Times sick</td><td>${p.log.sick}</td></tr>${p.colour&&p.colour.why?`<tr><td>Colour</td><td>${esc(p.colour.why)}</td></tr>`:''}</table>`;
function record(n){const p=R.album.find(x=>x.n===+n);if(!p)return;
  const c=sheet(`<i id="rp"></i><h2 style="margin-top:12px">${esc(p.name||'unnamed')}</h2><p class="dim">${E.nice(p.start)} to ${E.nice(p.ended)}, ${p.ended.slice(0,4)}</p><div class="story">${p.story.map(x=>`<p>${esc(x)}</p>`).join('')}</div><h3>its record</h3>${facts(p)}${cardsHtml(p)}<div class="btns"><button data-act="copystory" data-n="${p.n}">copy story</button><button data-act="album">album</button><button class="go" data-act="close">close</button></div>`);
  c.querySelector('#rp').replaceWith(pic(p,112));mountCards(c,[p]);}

/* ---------- how it's going ---------- */
const WEEKS=13;
function progress(){
  const rs=E.progress(S,Date.now(),today(),WEEKS,Sync.live),skip=rs.length?Math.floor(Math.min(...rs.map(r=>r.days.findIndex(x=>x.s!=='off')))/7):0,pc=(a,b)=>b?Math.round(a/b*100)+'%':'',live=rs.filter(r=>r.e),old=rs.filter(r=>!r.e);
  const seven=E.add(today(),-6),last=rs.flatMap(r=>r.days.filter(x=>x.d>=seven&&x.s==='done')).length,days=new Set(rs.flatMap(r=>r.days.filter(x=>x.s==='done').map(x=>x.d))).size;
  const say={done:'done',some:'some time',miss:'not done',rest:'not due',pause:'paused',open:'still open',off:'not tracked'};
  const one=r=>{const n=r.days.filter(x=>x.s==='done').length,u=r.unit;
    return `<section class="pg"><b>${esc(r.h.name)}</b><span class="dim">${r.due?`${r.done} of ${r.due} ${u}s, ${pc(r.done,r.due)}${r.unit==='day'&&r.due>28&&r.due4?`. Last four weeks ${pc(r.done4,r.due4)}`:''}`:n?`${n} so far`:'just started'}</span>
    <div class="grid" role="img" aria-label="${esc(r.h.name)}: done on ${n} days in the last ${WEEKS} weeks">${r.days.slice(skip*7).map(x=>`<i class="${x.s}" title="${E.nice(x.d)}: ${say[x.s]}"></i>`).join('')}</div></section>`;};
  const ms=[];for(let i=skip;i<WEEKS;i++){const m=E.add(E.add(E.monday(today()),-7*(WEEKS-1)),7*i),w=E.nice(m).slice(0,3);ms.push(ms.includes(w)?'':w);}
  sheet(`<h2>progress</h2>${rs.length?`<p>${last?`You did ${last} thing${last===1?'':'s'} in the last seven days.`:'A quiet week. Whatever you do next counts.'}${days>7?` Since ${E.nice(rs.reduce((a,r)=>{const f=r.days.find(x=>x.s!=='off').d;return f<a?f:a;},today()))}, you showed up on ${days} days.`:''}</p><p class="dim key"><i class="done"></i> done <i class="some"></i> some time <i class="open"></i> today</p><div class="grid mo" aria-hidden="true">${ms.map(w=>`<span>${w}</span>`).join('')}</div>${live.map(one).join('')}${old.length?`<h3>retired</h3>${old.map(one).join('')}`:''}`:'<p>Nothing to show yet. Check back after your first few days.</p>'}<div class="btns"><button data-act="album">album</button><button class="go" data-act="close">close</button></div>`);
}

function newEgg(){sheet(`<h2>a new egg</h2><label class="f" for="eggname">What will you call it?</label><input type="text" id="eggname" maxlength="16" autocomplete="off"><p class="dim">Your habits and settings stay the same.</p><div class="btns"><button data-act="close">not yet</button><button class="go" data-act="eggyes">start</button></div>`);$('#eggname').focus();}

/* ---------- buttons ---------- */
function pressIcon(k){
  sel=ORDER.indexOf(k);beep();
  if(!S.root)return;
  if(k==='feed'||k==='play'){mode='pet';view=0;const hs=shownHabits(),i=hs.findIndex(h=>{const e=E.entry(h,day);return(k==='play'?e.role==='play':e.role!=='play')&&!(E.isWeekly(e)?E.weekOf(S,R.ix,h,e,day).met||e.freq==='month':E.doneOn(S,R.ix,h,e,day));});
    if(i<0)toast(k==='feed'?'fed for today':'played out for today');else{cur=i;paint();document.querySelector('.hab.cur')?.scrollIntoView({block:'nearest'});}return;}
  if(k==='clean')clean();else if(k==='light')light();else if(k==='status'){mode=mode==='status'?'pet':'status';drawLcd();}
  else if(k==='album')album();else if(k==='setup')Setup.settings();else toast(needs()?words():'all is well');
  paintIcons();
}
const act={
  icon:b=>pressIcon(b.dataset.k),
  btnA(){beep();mode='pet';const n=S.root?shownHabits().length:0;if(cur>=0&&n){cur=(cur+1)%n;paint();}else{sel=(sel+1)%ORDER.length;paintIcons();}},
  btnB(){if(cur>=0){const h=shownHabits()[cur];if(h){const e=E.entry(h,vday());e.log==='timer'?act.timer({dataset:{h:h.id}}):act.check({dataset:{h:h.id}});}return;}if(sel>=0)pressIcon(ORDER[sel]);else pressIcon('status');},
  btnC(){beep(500);cur=-1;sel=-1;mode='pet';paint();},
  day(b){view=+b.dataset.v;more=view>1;cur=-1;paint();document.querySelector('.days [aria-pressed=true]')?.focus({preventScroll:true});},
  earlier(){more=!more;if(!more&&view>1)view=0;cur=-1;paint();$('[data-act=earlier]')?.focus({preventScroll:true});},
  intick:()=>toast('running in tick. stop it there'),progress,card:b=>cardSheet(+b.dataset.n,b.dataset.d),
  check(b){const id=b.dataset.h,h=S.habits[id],d=vday(),l=S.logs[id+'|'+d];if(l&&l.done)return setCheck(id,d,false);
    if(!(l&&l.done)&&S.ext[id+'|'+d]&&S.ext[id+'|'+d].done)return toast('checked off in tick');
    if(h.acts.length>1)return actSheet(id,d);setCheck(id,d,true,h.acts[0]);},
  act(b){close();setCheck(b.dataset.h,b.dataset.d,true,S.habits[b.dataset.h].acts[+b.dataset.i]);},
  timer(b){S.active.hid===b.dataset.h?stop():start(b.dataset.h);},
  time:b=>timeSheet(b.dataset.h),
  addtime(b){const m=Math.round(+(b.dataset.m||$('#mins').value));if(!(m>0&&m<=1440))return toast('minutes, 1 to 1440');addTime(b.dataset.h,vday(),m*60000);cheer(S.habits[b.dataset.h],vday());save();timeSheet(b.dataset.h);},
  rmtime(b){const s=S.sessions[b.dataset.s];S.sessions[b.dataset.s]={...s,deleted:true,updatedAt:nx(s)};save();timeSheet(b.dataset.h);},
  lab:b=>Lab.act&&Lab.act(b),labgo:()=>Lab.enter&&Lab.enter(!!S.root),
  letout(){if(desk)desk.out(!outside);},
  pause,setup:()=>Setup.settings(),album,record:b=>record(b.dataset.n),newegg:newEgg,
  eggyes(){const n=R.next,o=R.waiting,d=today(),st=o&&d<=o.ended?E.add(o.ended,1):d;S.eggs[n]={start:st,name:$('#eggname').value.trim(),updatedAt:Date.now()};close();save();},
  copystory(b){const p=R.album.find(x=>x.n===+b.dataset.n);navigator.clipboard.writeText((p.name||'unnamed')+'\n\n'+p.story.join('\n\n')).then(()=>toast('copied'),()=>toast('could not copy'));},
  close,askyes(){const f=ask.fn;close();f&&f();}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){const f=act[b.dataset.act];if(f)f(b,e);}else if(e.target.id==='sheet'&&!e.target.dataset.lock)close();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden&&!$('#sheet').dataset.lock)close();
  if(e.key==='Tab'&&!$('#sheet').hidden){const f=[...$('#card').querySelectorAll('button,input,select')].filter(x=>x.offsetParent);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus();}}});

/* ---------- the desktop pet ---------- */
let outside=false;                                      // on a computer it can leave the egg. there's only ever one of it
const canOut=()=>{const p=R&&R.pet;return!!(p&&!R.soon&&p.form!=='egg'&&!['egg','away'].includes(p.status));},isOut=()=>!!desk&&outside&&canOut();
if(desk&&desk.onClean)desk.onClean(()=>{if(R)clean();});
if(desk)desk.onOut(v=>{outside=v;if(R){paint();drawLcd();tellDesk();}});
function reminder(){                                    // at most one bubble per unfinished habit per day
  const p=R.pet;if(!p||R.soon||p.paused||T().hid||night(Date.now()))return null;
  const d=today(),x=new Date(),t=x.getHours()*60+x.getMinutes();
  if(L.said&&L.said.d===d&&L.said.now&&Date.now()-L.said.at<20000)return L.said.now;
  if(!L.said||L.said.d!==d)L.said={d,ids:[]};
  if(party()&&!L.said.ids.includes('birthday')){L.said={...L.said,ids:[...L.said.ids,'birthday'],now:'Happy birthday!',at:Date.now()};lsave();return L.said.now;}
  for(const y of p.facts.list){const m=mins(y.h.remind);if(m===null||t<m||t>m+180||L.said.ids.includes(y.h.id))continue;if(y.w?(y.w.met||y.hit):(!y.due||y.done))continue;
    L.said={...L.said,ids:[...L.said.ids,y.h.id],now:y.h.name+'?',at:Date.now()};lsave();return L.said.now;}
  return null;
}
function tellDesk(){
  if(!desk)return;const p=R.pet,w=R.waiting,o={name:nm(),pal:pal(p||w,true),bubble:null,still:false,form:'egg',pose:'idle',poops:0,hidden:!canOut()};
  if(!p){o.still=true;if(w&&w.cause==='neglect')o.prop='grave';}
  else{o.form=R.soon||p.form==='egg'?'egg':p.form;o.poops=Math.min(1,p.poops.length);
    if(o.form==='egg')o.still=true;else if(p.status==='away'){o.prop='letter';o.still=true;}
    else if(T().hid){o.work=true;o.still=true;const r=running();if(r&&r.need){const m=Math.floor(r.ms/60000);o.timer=r.wk||r.need>=36e5?dur(r.ms)+' / '+dur(r.need):m+' / '+dur(r.need);o.full=r.full;}}else if(night(Date.now())||p.paused){o.pose='sleep';o.still=true;}
    else if(p.status==='sick'){o.pose='sick';o.still=true;}else if((p.meters.feed&&p.feed<=1)||(p.meters.play&&p.play<=1))o.pose='sad';
    else if(anim&&anim.until>Date.now())o.pose='happy';
    {const up=o.pose!=='sleep'&&!o.work&&!o.prop&&o.form!=='egg';o.cake=party()&&up;o.tree=!!fest.tree&&!o.prop&&o.form!=='egg';o.fw=!!fest.fireworks&&up&&o.pose!=='sick';}o.scarf=SP.scarf;o.rest=!!p.rest&&o.pose==='idle'&&!o.still;o.mo=o.pose==='idle'&&!o.still?moment():null;
    o.bubble=isOut()?Lab.say||reminder():null;if(Lab.pose&&o.form!=='egg'&&!o.prop){o.pose=Lab.pose==='walk'?'idle':Lab.pose;o.still=Lab.pose!=='walk';}}
  desk.state(o);
}

/* ---------- start ---------- */
root.App={get S(){return S;},set S(x){S=x;},get R(){return R;},get L(){return L;},E,SP,esc,rid,nx,today,save,lsave,refresh,sheet,close,ask,toast,act,look,SHELLS,TINTS,mountIcons,glyph,pal,dur,desk,KEY,BKEY,beep,fit,still(){anim=null;mode='pet';view=0;more=false;cur=-1;}};
const host={get:()=>S,set(x){S=E.norm(x);E.upgrade(S,today());localStorage.setItem(KEY,JSON.stringify(S));mountIcons();refresh();},
  onSync(all){if(R)all?refresh():paint();},onChoice:far=>Setup.choose(far)};
async function boot(){
  fit();mountIcons();
  const joined=await Sync.returning();
  Sync.start(host);refresh();
  if(joined||Sync.on){await Sync.sync(true);refresh();}
  if(E.upgrade(S,today()))save();
  if(!S.root)Setup.wizard();else if(joined&&!Sync.asking){Setup.settings();toast('dropbox connected');}
  drawLcd();setInterval(()=>{if(desk||!document.hidden)drawLcd();},250);
  setInterval(()=>{if(desk||!document.hidden)refresh();},15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  root.addEventListener('resize',()=>{fit();drawLcd();});root.addEventListener('orientationchange',()=>setTimeout(()=>{fit();drawLcd();},350));
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>paint());
  root.addEventListener('storage',e=>{if(e.key===KEY){S=E.norm(read(KEY,null));refresh();}});
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
root.addEventListener('DOMContentLoaded',boot);
})(window);
