/* hatch engine: the rules, with no screen and no storage.
   the pet is never saved. it is worked out, day by day, from the habit log, care taps and the date,
   so two devices with the same log always show the same pet. */
(function(root){
'use strict';

/* ---------- the numbers. add a new version instead of editing one, so past days keep their rules ---------- */
const RULES={1:{
  gentle:  {start:4,gain:3,loss:1,weekLoss:1,sickAfter:4,leaveAfter:5,backDays:2,backWindow:10,scruffy:8},
  classic: {start:4,gain:2,loss:1,weekLoss:1,sickAfter:2,leaveAfter:3,backDays:3,backWindow:7, scruffy:5},
  strict:  {start:3,gain:2,loss:2,weekLoss:2,sickAfter:1,leaveAfter:2,backDays:3,backWindow:5, scruffy:3}
}};
/* 2: doing some of a row's habits now earns a heart, and several missed weekly goals cost no more than one. having more habits shouldn't hurt */
RULES[2]=Object.fromEntries(Object.entries(RULES[1]).map(([k,r])=>[k,{...r,some:1,oneWeekLoss:true}]));
/* 3: an empty row, or a sick pet, only gets worse on days that had something scheduled */
RULES[3]=Object.fromEntries(Object.entries(RULES[2]).map(([k,r])=>[k,{...r,restDays:true}]));
/* 4: messes left lying around make it sick, and a day with everything done never counts towards being sick.
   a habit's first day, when it's added or brought back partway through a life, can help but not hurt */
RULES[4]=Object.fromEntries(Object.entries(RULES[3]).map(([k,r])=>[k,{...r,perfect:true,firstDay:true,messSick:{gentle:4,classic:3,strict:2}[k]}]));
const RV=4, MAX=4;
const STAGE={baby:.03,child:.15,teen:.38};          // share of a lifetime at which each stage ends
const LIFE={month:{m:1,days:30,carry:7},quarter:{m:3,days:90,carry:21},year:{m:12,days:365,carry:84}};
const POOP_DELAY=90*60000, TOUCH_MS=10*60000;       // 10 logged minutes is enough to count as "you showed up"
const KINDS=['body','mind','craft','home'];

/* ---------- dates: plain YYYY-MM-DD strings, so time zones and daylight saving can't shift a day ---------- */
const p2=n=>String(n).padStart(2,'0');
const toN=s=>{const[y,m,d]=s.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5);};
const fromN=n=>new Date(n*864e5).toISOString().slice(0,10);
const add=(s,n)=>fromN(toN(s)+n);
const diff=(a,b)=>toN(b)-toN(a);
const dow=s=>(toN(s)+4)%7;                          // 0 = sunday
const monday=s=>add(s,-((dow(s)+6)%7));
const dk=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());};
function periodEnd(d,life){const L=LIFE[life]||LIFE.quarter,[y,m]=d.split('-').map(Number);
  const e=Math.floor((m-1)/L.m)*L.m+L.m;return new Date(Date.UTC(y,e,0)).toISOString().slice(0,10);}
function lifeEnd(start,life){const L=LIFE[life]||LIFE.quarter,e=periodEnd(start,life);
  return diff(start,e)+1<=L.carry?periodEnd(add(e,1),life):e;}

/* ---------- habits ---------- */
// h.history: [{from,on,log,freq,days,times,minutes,role,kind}]; the entry in force on a day is the latest one started by then
const entry=(h,d)=>{let e=null;for(const x of h.history||[])if(x.from<=d)e=x;return e&&e.on!==false?e:null;};
const isWeekly=e=>e.freq==='times'||e.freq==='total';
const dueOn=(e,d)=>e.freq==='daily'||(e.freq==='days'&&e.days.includes(dow(d)));

function index(S,now){                                // minutes per habit per day
  const ix={},put=(h,d,ms)=>{(ix[h]||(ix[h]={}))[d]=(ix[h][d]||0)+ms;};
  for(const s of Object.values(S.sessions||{}))if(!s.deleted)for(const[d,ms]of Object.entries(s.days||{}))put(s.hid,d,ms);
  const a=S.active;if(a&&a.hid&&a.start&&now>a.start)for(const[d,ms]of Object.entries(splitDays(a.start,now)))put(a.hid,d,ms);
  return ix;
}
function splitDays(a,b){const o={};while(a<b){const x=new Date(a),n=new Date(x.getFullYear(),x.getMonth(),x.getDate()+1).getTime(),e=Math.min(b,n);o[dk(a)]=(o[dk(a)]||0)+e-a;a=e;}return o;}
const msOn=(S,ix,h,d)=>{const x=(S.ext||{})[h.id+'|'+d];return Math.max((ix[h.id]&&ix[h.id][d])||0,(x&&x.ms)||0);};
function doneOn(S,ix,h,e,d){                          // did this habit reach its mark that day?
  const x=(S.ext||{})[h.id+'|'+d];if(x&&x.done&&e.freq!=='total')return true;
  if(e.log==='check'){const l=(S.logs||{})[h.id+'|'+d];return !!(l&&l.done);}
  return msOn(S,ix,h,d)>=Math.max(1,e.minutes||1)*60000;
}
const touched=(S,ix,h,e,d)=>e.log==='check'||e.freq!=='total'?doneOn(S,ix,h,e,d)||msOn(S,ix,h,d)>=TOUCH_MS:msOn(S,ix,h,d)>=Math.min(TOUCH_MS,(e.minutes||1)*60000);
function weekOf(S,ix,h,e,d){                          // progress monday..d for a weekly habit
  const m=monday(d);let hits=0,ms=0;
  for(let i=0;i<=diff(m,d);i++){const x=add(m,i),ex=entry(h,x);if(!ex)continue;ms+=msOn(S,ix,h,x);if(e.freq==='times'&&doneOn(S,ix,h,e,x))hits++;}
  return e.freq==='times'?{hits,need:e.times||1,met:hits>=(e.times||1)}:{ms,need:(e.minutes||1)*60000,met:ms>=(e.minutes||1)*60000};
}
const habits=S=>Object.values(S.habits||{}).filter(h=>!h.deleted&&h.history&&h.history.length).sort((a,b)=>(a.order||0)-(b.order||0)||(a.id<b.id?-1:1));
const paused=(S,d)=>Object.values(S.pauses||{}).some(p=>!p.deleted&&d>=p.from&&(!p.to||d<=p.to));
function ruleAt(S,d){let r=null;for(const x of (S.settings&&S.settings.rules)||[])if(!r||x.from<=d)r=x;
  r=r||{diff:'classic',life:'quarter',v:RV};return{...(RULES[r.v]||RULES[RV])[r.diff]||RULES[RV].classic,life:r.life||'quarter'};}

/* ---------- one day ---------- */
function dayFacts(S,ix,d,start){
  const f={feed:{due:0,done:0},play:{due:0,done:0},bonus:{feed:0,play:0},meals:0,any:false,possible:false,plan:{feed:[0,0],play:[0,0],all:[0,0]},dueAny:0,doneAny:0,ate:false,list:[]};
  for(const h of habits(S)){
    const e=entry(h,d);if(!e)continue;
    const t=touched(S,ix,h,e,d);if(t)f.any=true;
    if(!isWeekly(e))for(const r of[e.role==='play'?'play':'feed','all'])f.plan[r][0]++;
    if(isWeekly(e)){
      const w=weekOf(S,ix,h,e,d),prev=d>monday(d)&&d>start?weekOf(S,ix,h,e,add(d,-1)):{met:false};
      const hit=e.freq==='times'?doneOn(S,ix,h,e,d):t;
      if(!w.met||!prev.met){f.possible=true;for(const r of e.role==='meal'?['feed','play','all']:[e.role,'all'])f.plan[r][1]++;}
      if(e.role==='meal'){if(w.met&&!prev.met){f.meals++;f.ate=true;}}
      else if(hit){f.bonus[e.role]++;if(e.role==='feed')f.ate=true;}
      f.list.push({h,e,w,hit,first:w.met&&!prev.met});
    }else if(dueOn(e,d)){
      const dn=doneOn(S,ix,h,e,d),r=e.role==='play'?'play':'feed';
      if(!dn&&d>start&&!entry(h,add(d,-1))&&ruleAt(S,d).firstDay){f.list.push({h,e,fresh:true,done:false});continue;}
      f.possible=true;f.dueAny++;f[r].due++;if(dn){f[r].done++;f.doneAny++;if(r==='feed')f.ate=true;}
      f.list.push({h,e,due:true,done:dn});
    }else if(doneOn(S,ix,h,e,d)){f.any=true;f.bonus[e.role==='play'?'play':'feed']++;f.list.push({h,e,extra:true});}   // an unscheduled day still counts for something
  }
  return f;
}
/* was this a day the row (or the pet) could have been looked after? a row with only weekly goals counts until they're met */
const counted=(f,r)=>f.plan[r][0]?(r==='all'?f.dueAny:f[r].due)>0:f.plan[r][1]>0;
function meters(S,d){                                 // which hearts this setup uses
  const o={feed:false,play:false};
  for(const h of habits(S)){const e=entry(h,d);if(!e)continue;if(e.role==='meal')o.feed=o.play=true;else o[e.role==='play'?'play':'feed']=true;}
  return o;
}
function backNeed(S,d,R){                             // good days needed to win it back; never more than the setup allows
  const s=new Set();let times=0,open=false;
  for(const h of habits(S)){const e=entry(h,d);if(!e)continue;
    if(e.freq==='daily'||e.freq==='total')open=true;else if(e.freq==='times')times=Math.max(times,e.times||1);else e.days.forEach(x=>s.add(x));}
  return Math.max(1,open?R.backDays:Math.min(R.backDays,Math.max(s.size,times)));
}

const clamp=n=>Math.max(0,Math.min(MAX,n));
function newLife(S,n,egg){
  const R=ruleAt(S,egg.start),L=LIFE[R.life]||LIFE.quarter,b=f=>Math.max(1,Math.round(L.days*f));
  const p={n,had:[],wears:null,name:egg.name||'',start:egg.start,end:lifeEnd(egg.start,R.life),life:R.life,
    status:'egg',stage:'egg',form:'egg',age:0,feed:R.start,play:R.start,empty:0,sickDays:0,awayDays:0,backGood:0,mistakes:0,
    baby:b(STAGE.baby),poops:[],recent:[],kinds:{},adult:null,ended:null,cause:null,
    log:{days:0,good:0,habits:{},events:[],sick:0,left:0,returned:0,pausedDays:0,meals:0,mealsMissed:0,cleaned:0,run:0,bestRun:0,months:{}}};
  p.child=Math.max(p.baby+1,b(STAGE.child));p.teen=Math.max(p.child+1,b(STAGE.teen));
  return p;
}
function setStage(p,d,R){
  const s=p.age<p.baby?'baby':p.age<p.child?'child':p.age<p.teen?'teen':'adult';
  if(s===p.stage)return;
  p.stage=s;
  if(s==='adult'){p.adult=adultForm(p,R);if(p.adult==='allround')p.wears=wears(p);p.form=p.adult+(p.wears?'-'+p.wears:'');}else p.form=s;
  p.log.events.push({d,t:s==='baby'?'hatched':'grew',to:p.form});
}
const rateOf=k=>k&&k.due?k.done/k.due:0;
function rates(p){let due=0,done=0,best=null,bv=-1;
  for(const k of KINDS){const x=p.kinds[k];if(!x||!x.due)continue;due+=x.due;done+=x.done;const v=rateOf(x);if(v>bv+1e-9){bv=v;best=k;}}
  return{overall:due?done/due:0,best};}
function adultForm(p,R){
  const r=rates(p),ks=KINDS.filter(k=>p.kinds[k]&&p.kinds[k].due);
  if(!r.best||p.mistakes>=R.scruffy||r.overall<.4)return 'scruffy';
  if(ks.length>1&&ks.every(k=>rateOf(p.kinds[k])>=.8))return 'allround';
  return r.best;
}
/* an all-rounder dresses for its strongest kind. when it's close, for one that no earlier all-rounder wore */
function wears(p){
  const ks=KINDS.filter(k=>p.kinds[k]&&p.kinds[k].due).sort((a,b)=>rateOf(p.kinds[b])-rateOf(p.kinds[a])),top=rateOf(p.kinds[ks[0]]);
  return ks.find(k=>top-rateOf(p.kinds[k])<=.05+1e-9&&!p.had.includes(k))||ks[0];}
const dirty=(p,d)=>p.poops.some(q=>q.d<d&&!(q.clean&&q.clean<=d));   // an older mess still lying there
function gains(p,f,R,d){                                // the good a day did. used live today and at the close of past days
  for(const r of['feed','play']){
    const m=f[r];
    if(m.due&&m.done===m.due)p[r]=clamp(p[r]+R.gain);else if(m.done&&R.some)p[r]=clamp(p[r]+R.some);
    if(f.bonus[r])p[r]=clamp(p[r]+R.gain);
  }
  if(f.meals){p.feed=p.play=MAX;}
  if(p.status==='sick'&&f.any&&!(p.messy&&dirty(p,d))){p.status='ok';p.messy=false;p.sickDays=p.empty=0;p.feed=Math.max(1,p.feed);p.play=Math.max(1,p.play);return 'cured';}
  return null;
}
function comeBack(p,d){p.messy=false;p.status='ok';p.feed=p.play=2;p.empty=p.sickDays=p.awayDays=p.backGood=0;p.log.returned++;p.log.events.push({d,t:'returned'});}

function closeDay(S,ix,p,d){                          // everything that happens when day d ends
  const R=ruleAt(S,d),pz=paused(S,d),f=dayFacts(S,ix,d,p.start),M=meters(S,d),L=p.log;
  if(p.status==='egg'){p.status='ok';setStage(p,d,R);}
  /* tally */
  L.days++;if(pz)L.pausedDays++;
  const mo=L.months[d.slice(0,7)]||(L.months[d.slice(0,7)]={due:0,done:0});
  const tally=(k,due,done)=>{const x=p.kinds[k]||(p.kinds[k]={due:0,done:0});x.due+=due;x.done+=done;mo.due+=due;mo.done+=done;p.recent.push([d,k,due,done]);};
  const sunday=dow(d)===0,m0=monday(d);
  let wholeWeek=m0>=p.start;if(sunday&&wholeWeek)for(let i=0;i<7;i++)if(paused(S,add(m0,i)))wholeWeek=false;
  let mealLost=false;
  for(const x of f.list){
    const h=x.h,e=x.e,a=L.habits[h.id]||(L.habits[h.id]={name:h.name,kind:e.kind,role:e.role,weekly:isWeekly(e),due:0,done:0,days:0,ms:0,run:0,best:0});
    a.name=h.name;a.kind=e.kind;a.role=e.role;a.weekly=isWeekly(e);
    a.ms+=msOn(S,ix,h,d);if(touched(S,ix,h,e,d))a.days++;
    const score=ok=>{a.due++;if(ok){a.done++;a.run++;a.best=Math.max(a.best,a.run);}else a.run=0;tally(e.kind,1,ok?1:0);};
    if(x.due){if(x.done||!pz)score(x.done);}
    else if(x.w&&sunday){
      const s=entry(h,m0),same=s&&s.freq===e.freq;       // a week you started halfway through can't be failed
      if(x.w.met)score(true);
      else if(wholeWeek&&same){score(false);
        if(p.status==='ok'||p.status==='sick'){
          if(e.role==='meal'){L.mealsMissed++;if(!(mealLost&&R.oneWeekLoss)){p.feed=clamp(p.feed-R.weekLoss);p.play=clamp(p.play-R.weekLoss);p.mistakes++;}mealLost=true;}
          else p[e.role]=clamp(p[e.role]-R.weekLoss*(e.freq==='times'?x.w.need-x.w.hits:1));
        }}
    }
  }
  L.meals+=f.meals;
  const allDone=f.dueAny>0&&f.doneAny===f.dueAny;
  if(allDone){L.good++;L.run++;L.bestRun=Math.max(L.bestRun,L.run);}else if(f.dueAny&&!pz)L.run=0;
  /* gone: only showing up brings it back */
  if(p.status==='away'){
    if(f.any)p.backGood++;
    if(p.backGood>=backNeed(S,d,R)){comeBack(p,d);}
    else if(!pz&&++p.awayDays>=R.backWindow){p.status='dead';p.ended=d;p.cause='neglect';L.events.push({d,t:'died'});}
  }else{
    const was=p.status;
    if(gains(p,f,R,d)==='cured')L.events.push({d,t:'cured'});
    if(!pz){
      for(const r of['feed','play'])if(f[r].due&&!f[r].done&&!f.meals)p[r]=clamp(p[r]-R.loss);
      /* a mess left past the end of the next day */
      for(const q of p.poops)if(!q.clean&&!q.cost&&d>q.d){q.cost=true;if(M.play)p.play=clamp(p.play-1);}
      const zero=(M.feed&&p.feed===0)||(M.play&&p.play===0),bad=!(R.perfect&&allDone)&&(!R.restDays||['feed','play'].some(r=>M[r]&&p[r]===0&&counted(f,r)));
      if(p.status==='sick'){if(was==='sick'&&!(p.messy&&f.any)&&(R.restDays?counted(f,'all'):f.possible)&&++p.sickDays>=R.leaveAfter){p.status='away';p.awayDays=p.backGood=0;L.left++;L.events.push({d,t:'left'});}}
      else{p.empty=zero?p.empty+(bad?1:0):0;if(bad&&p.empty>=R.sickAfter){p.status='sick';p.sickDays=0;p.mistakes++;L.sick++;L.events.push({d,t:'sick'});}}
    }
    if(f.ate&&p.status!=='away')addPoop(S,p,d);
    if(!pz&&R.messSick&&p.status==='ok'&&p.poops.filter(q=>!(q.clean&&q.clean<=d)).length>=R.messSick){p.status='sick';p.messy=true;p.sickDays=0;p.mistakes++;L.sick++;L.events.push({d,t:'sick',of:'mess'});}
  }
  for(const q of p.poops)if(q.clean&&q.clean<=d&&!q.seen){q.seen=true;L.cleaned++;}
  p.poops=p.poops.filter(q=>!(q.clean&&q.clean<=d));
  if(p.status==='away')p.poops=[];
  p.recent=p.recent.filter(x=>diff(x[0],d)<28);
  if(!pz&&p.status!=='dead'&&p.status!=='away'){p.age++;setStage(p,add(d,1),R);}
  if(p.status!=='dead'&&!pz&&d>=p.end){                // a full life
    p.cause=p.status==='away'?'away':'retired';p.status='retired';p.ended=d;L.events.push({d,t:'retired'});
  }
}
function addPoop(S,p,d){if(p.poops.some(q=>q.d===d))return;const c=(S.cares||{})['clean|'+d];p.poops.push({d,clean:c&&!c.deleted?c.date:null});}

/* ---------- colour ---------- */
const HUES={body:14,mind:212,craft:276,home:96};
const RANDOM=[0,18,36,52,90,140,168,190,212,236,268,300,330];
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return h>>>0;}
function recentRate(p){let due=0,done=0;const k={};for(const[,kd,a,b]of p.recent){due+=a;done+=b;const x=k[kd]||(k[kd]={due:0,done:0});x.due+=a;x.done+=b;}
  let best=null,bv=-1;for(const n of KINDS)if(k[n]){const v=rateOf(k[n]);if(v>bv+1e-9){bv=v;best=n;}}
  return{rate:due?done/due:null,n:due,best};}
function colourOf(S,p){
  const L=(S.settings&&S.settings.look)||{},mode=L.petMode||'classic';
  if(mode==='pick')return{mode,css:L.petColor||'#f2a65a'};
  if(mode==='random'){const x=hash(((S.root&&S.root.id)||'')+'#'+p.n);return{mode,css:`hsl(${RANDOM[x%RANDOM.length]} ${58+(x>>8)%25}% ${62+(x>>14)%12}%)`};}
  if(mode==='earned'){
    const r=recentRate(p);if(r.rate===null||r.n<3)return{mode,css:'#e9e6da',why:'too new to have a colour yet'};
    const pc=Math.round(r.rate*100);
    if(r.rate>=.95&&r.n>=14)return{mode,css:'#f5c02b',why:`gold: ${pc}% of the last four weeks`};
    return{mode,css:`hsl(${HUES[r.best]} ${Math.round(8+r.rate*80)}% ${Math.round(82-r.rate*20)}%)`,why:`${r.best} is strongest, ${pc}% done over four weeks`};
  }
  return{mode,css:null};
}

/* ---------- run the whole history ---------- */
function run(S,now,today){
  today=today||dk(now);
  const ix=index(S,now),album=[];let n=1;
  for(;;){
    const egg=(S.eggs||{})[n];
    if(!egg)return{pet:null,album,today,waiting:album.length?album[album.length-1]:null,next:n,ix};
    const p=newLife(S,n,egg);p.had=album.map(x=>x.wears).filter(Boolean);
    if(today<egg.start)return{pet:finish(S,ix,p,today,now),album,today,ix,next:n+1,soon:diff(today,egg.start)};
    let d=egg.start;
    while(d<today&&p.status!=='dead'&&p.status!=='retired'){closeDay(S,ix,p,d);d=add(d,1);}
    if(p.status==='dead'||p.status==='retired'){p.colour=colourOf(S,p);p.rates=rates(p);p.story=story(p);album.push(p);n++;continue;}
    return{pet:finish(S,ix,p,today,now),album,today,ix,next:n+1};
  }
}
function finish(S,ix,p,today,now){                    // today, still open: the good shows at once, the bad waits for midnight
  const R=ruleAt(S,today),started=today>=p.start;
  p.meters=meters(S,today);p.paused=started&&paused(S,today);p.facts=dayFacts(S,ix,today,p.start);
  if(started){
    if(p.status==='egg'){if(p.facts.any){p.status='ok';setStage(p,today,R);p.justHatched=true;}}
    else if(p.status==='away'){p.need=backNeed(S,today,R);if(p.facts.any){p.backGood++;if(p.backGood>=p.need)comeBack(p,today);}p.left=R.backWindow-p.awayDays;}
    else gains(p,p.facts,R,today);
    p.risk={feed:0,play:0};                              // what midnight will take if nothing more gets done
    if(!paused(S,today)&&(p.status==='ok'||p.status==='sick'))for(const r of['feed','play']){const f=p.facts;if(f[r].due&&!f[r].done&&!f.meals)p.risk[r]=Math.min(p[r],R.loss);}
    p.needClean=p.status==='sick'&&!!p.messy&&dirty(p,today);
    p.rest=p.status==='ok'&&!p.paused&&!p.facts.dueAny&&p.facts.plan.all[0]>0;   // nothing scheduled today
    if(p.status==='sick')p.left=R.leaveAfter-p.sickDays;
    if(p.facts.ate&&p.status==='ok')addPoop(S,p,today);
  }
  const eatenAt=lastMeal(S,p,today);
  p.poops=p.poops.filter(q=>!q.clean&&(q.d<today||(eatenAt&&now-eatenAt>=POOP_DELAY)));
  p.colour=colourOf(S,p);p.rates=rates(p);
  return p;
}
function lastMeal(S,p,d){let t=0;for(const x of p.facts.list){if(x.e.role==='play'||!(x.done||x.hit||x.first))continue;
  const l=(S.logs||{})[x.h.id+'|'+d];if(l&&l.done)t=Math.max(t,l.at||l.updatedAt||0);
  const ex=(S.ext||{})[x.h.id+'|'+d];if(ex)t=Math.max(t,ex.at||ex.updatedAt||0);
  for(const s of Object.values(S.sessions||{}))if(!s.deleted&&s.hid===x.h.id&&s.days&&s.days[d])t=Math.max(t,s.end||0);}
  return t;}

/* ---------- the life story ---------- */
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const nice=d=>{const[,m,x]=d.split('-').map(Number);return MON[m-1]+' '+x;};
const pl=(n,w)=>n+' '+w+(n===1?'':'s');
const hrs=ms=>{const m=Math.round(ms/60000);return m<60?pl(m,'minute'):pl(Math.round(m/6)/10,'hour');};
const FORM={body:'a strong-legged one',mind:'a quiet, thoughtful one',craft:'a maker, always busy with its hands',home:'a homebody, warm and steady',allround:'a rare all-rounder',scruffy:'a scruffy one, a little wild around the edges'};
const WEARS={body:', headband and all',mind:' in little glasses',craft:' in a beret',home:' in a cook\u2019s hat'};
function story(p){
  const L=p.log,N=p.name||'It',hs=Object.values(L.habits).filter(h=>h.due||h.days),out=[];
  const ev=t=>L.events.filter(e=>e.t===t),r=h=>h.due?h.done/h.due:0;
  const h0=ev('hatched')[0];
  out.push(`${N} hatched on ${nice(h0?h0.d:p.start)} and stayed ${pl(L.days,'day')}.`+(p.adult?` It grew up to be ${FORM[p.adult]}${p.wears?WEARS[p.wears]:''}.`:` It never got past being a ${p.stage==='egg'?'hatchling':p.stage}.`));
  const ranked=hs.filter(h=>h.due>0).sort((a,b)=>r(b)-r(a)||b.done-a.done);
  if(ranked.length){
    const b=ranked[0],w=ranked[ranked.length-1],unit=h=>h.weekly?'week':'day';
    if(b.done){
      let s=(r(b)>=.3?`What it knew best was ${b.name}: `:`${b.name} came around most, which wasn't often: `)+`${b.done} of ${pl(b.due,unit(b))}`;
      if(b.ms>=36e5)s+=`, ${hrs(b.ms)} in all`;
      s+='.';if(b.best>=3)s+=` The longest run was ${pl(b.best,unit(b))} without a miss.`;
      out.push(s);
    }else out.push(`It waited for ${b.name}, and it never came.`);
    const mid=ranked.slice(1,-1).filter(h=>h.done).slice(0,2).map(h=>`${h.name} (${h.done} of ${pl(h.due,unit(h))}${h.ms>=36e5?', '+hrs(h.ms):''})`);
    if(mid.length)out.push(`There was ${mid.join(' and ')}, too.`);
    if(w!==b)out.push(r(w)>=.8?`Even ${w.name}, the one it saw least, turned up ${w.done} of ${pl(w.due,unit(w))}${w.ms>=36e5?', '+hrs(w.ms)+' in all':''}.`
      :w.done?`${w.name} came around less often: ${w.done} of ${pl(w.due,unit(w))}${w.ms>=36e5?', '+hrs(w.ms)+' in all':''}.`:`${w.name} never quite happened.`);
  }
  const ms=Object.entries(L.months).filter(([,x])=>x.due>=5).map(([m,x])=>[m,x.done/x.due]).sort((a,b)=>b[1]-a[1]);
  if(ms.length>1&&ms[0][1]-ms[ms.length-1][1]>=.15)out.push(`${MON[+ms[0][0].slice(5)-1]} was the good month. ${MON[+ms[ms.length-1][0].slice(5)-1]} was the hard one.`);
  const s=L.sick,left=ev('left');
  if(!s)out.push(p.cause==='neglect'?'':`It was never sick a day.`);
  else if(left.length){out.push(`It fell ill ${s===1?'once':s===2?'twice':s+' times'}, and on ${nice(left[0].d)} it packed a bag and went.`+(L.returned?` You showed up, and it came home on ${nice(ev('returned')[0].d)}.`:''));}
  else out.push(`It fell ill ${s===1?'once':s===2?'twice':s+' times'}, and you brought it round each time.`);
  if(L.pausedDays)out.push(`You took ${pl(L.pausedDays,'day')} away together. It didn't mind.`);
  if(p.cause==='neglect')out.push(`It waited as long as it could. It was gone by ${nice(p.ended)}.`);
  else if(p.cause==='away')out.push(`Its time came on ${nice(p.ended)}, while it was still away.`);
  else out.push(`On ${nice(p.ended)} it retired, ${p.rates.overall>=.8?'fat and happy':p.rates.overall>=.5?'content':'a bit thin, but still here'}, and left you an egg.`);
  return out.filter(Boolean);
}

/* ---------- merging two devices ---------- */
const MAPS=['habits','logs','sessions','cares','pauses','eggs','ext'];
const newer=(x,y)=>!x?y:!y?x:((y.updatedAt||0)>(x.updatedAt||0)?y:x);
const mergeMap=(a,b)=>{const o={};for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})]))o[k]=newer((a||{})[k],(b||{})[k]);return o;};
function merge(a,b){
  if(a.root&&b.root&&a.root.id!==b.root.id)return b.root.at>a.root.at?b:a;   // someone started over: the newer pet wins whole
  const o={v:1,root:a.root||b.root||null};
  for(const k of MAPS)o[k]=mergeMap(a[k],b[k]);
  o.active=newer(a.active,b.active);o.settings=newer(a.settings,b.settings);
  return o;
}
const isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),isD=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x);
const num=(x,a,b,z)=>Number.isFinite(+x)?Math.max(a,Math.min(b,+x)):z;
const one=(x,l,z)=>l.includes(x)?x:z;
function cleanEntry(e,from){                            // anything read from a file goes through here
  e=isO(e)?e:{};let freq=one(e.freq,['daily','days','times','total'],'daily'),log=one(e.log,['check','timer'],'check'),role=one(e.role,['feed','play','meal'],'feed');
  if(freq==='total'){log='timer';role='meal';}
  if(role==='meal'&&freq!=='times'&&freq!=='total')role='feed';
  const days=Array.isArray(e.days)?[...new Set(e.days.map(Number).filter(x=>x>=0&&x<=6&&Number.isInteger(x)))].sort():[];
  if(freq==='days'&&!days.length)freq='daily';
  const o={from:isD(e.from)?e.from:from,log,freq,role,kind:one(e.kind,KINDS,'mind')};
  if(freq==='days')o.days=days;if(freq==='times')o.times=Math.round(num(e.times,1,7,3));if(log==='timer')o.minutes=Math.round(num(e.minutes,1,10080,30));
  if(e.on===false)o.on=false;return o;
}
function norm(o){
  o=isO(o)?o:{};const s={v:1,root:isO(o.root)&&o.root.id?{id:String(o.root.id),at:+o.root.at||0}:null};
  for(const k of MAPS){s[k]={};if(isO(o[k]))for(const[i,x]of Object.entries(o[k]))if(isO(x)&&i!=='__proto__')s[k][i]=x;}
  for(const[i,h]of Object.entries(s.habits)){
    if(!Array.isArray(h.history)||!h.history.length){delete s.habits[i];continue;}
    s.habits[i]={...h,id:i,name:String(h.name||'habit').slice(0,40),acts:Array.isArray(h.acts)?h.acts.map(x=>String(x).slice(0,24)).slice(0,8):[],
      history:h.history.filter(x=>isO(x)&&isD(x.from)).map(x=>cleanEntry(x,x.from)).sort((a,b)=>a.from<b.from?-1:1)};
  }
  for(const[i,e]of Object.entries(s.eggs))if(!isD(e.start))delete s.eggs[i];
  for(const[i,e]of Object.entries(s.pauses))if(!isD(e.from))delete s.pauses[i];
  const a=isO(o.active)?o.active:{};s.active={hid:a.hid||null,start:a.start||null,updatedAt:a.updatedAt||0};
  const t=isO(o.settings)?o.settings:{};
  s.settings={...t,look:isO(t.look)?t.look:{},sleep:isO(t.sleep)?t.sleep:{},updatedAt:t.updatedAt||0,
    rules:(Array.isArray(t.rules)?t.rules:[]).filter(r=>isO(r)&&isD(r.from)).sort((a,b)=>a.from<b.from?-1:1)};
  return s;
}

/* move a running pet onto the newest rules from today. days already lived keep the rules they had.
   the stamp only goes up by one, so any real change made on another device still wins */
function upgrade(S,d){const s=S.settings,l=s&&s.rules&&s.rules.at(-1);if(!S.root||!l||l.v===RV||l.v>RV)return false;
  const rs=s.rules.filter(r=>r.from<d||r.from>d&&r!==l);S.settings={...s,rules:[...rs,{...l,from:l.from>d?l.from:d,v:RV}],updatedAt:(s.updatedAt||0)+1};return true;}
const api={upgrade,RULES,RV,MAX,LIFE,KINDS,MAPS,dk,add,diff,dow,monday,toN,fromN,lifeEnd,entry,isWeekly,dueOn,index,splitDays,msOn,doneOn,weekOf,habits,paused,ruleAt,run,merge,norm,cleanEntry,colourOf,story,hash,nice};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.Engine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
