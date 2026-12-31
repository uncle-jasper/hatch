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
/* 5: the grown-up form is looked at again at the end of every month, and a month without a care mistake forgives half of the old ones.
   a once-a-month goal is a feast: it keeps the pet full for a few days. days logged late feed it but leave no mess.
   a missed weekly or monthly goal is taken after the day's gains, so it always shows */
RULES[5]=Object.fromEntries(Object.entries(RULES[4]).map(([k,r])=>[k,{...r,review:true,goalsLast:true,lateClean:true,feastDays:3}]));
/* 6: hearts move by how much of the day's effort got done, in quarters, around a break-even point.
   even: the share that keeps a row where it is. enough: the share that counts as looking after it, for getting better, not leaving and coming back.
   up, down: what a full day adds and an empty one takes. big: what a met weekly goal adds to each row. most: no row loses more than this in a day */
const V6={gentle:{even:.4,enough:.4,gain:1.5,loss:1,weekLoss:1,big:3,leaveAfter:7},classic:{even:.6,enough:.5,gain:1,loss:1,weekLoss:1,big:2,leaveAfter:5},strict:{even:.7,enough:.6,gain:1,loss:1.5,weekLoss:1.5,big:2,leaveAfter:3,sickAfter:2}};
RULES[6]=Object.fromEntries(Object.entries(RULES[5]).map(([k,r])=>[k,{...r,...V6[k],flow:true,near:.5,most:2,anyCard:true}]));
/* 7: a weekly or monthly goal starts counting on the day the pet hatches. what was done before it was there isn't its food */
RULES[7]=Object.fromEntries(Object.entries(RULES[6]).map(([k,r])=>[k,{...r,born:true}]));
/* 8: weekly and monthly goals are weighed by how much work they are, not by how often they come round */
RULES[8]=Object.fromEntries(Object.entries(RULES[7]).map(([k,r])=>[k,{...r,sized:true}]));
/* 9: five more postcards to pick from. nothing else changes */
RULES[9]=Object.fromEntries(Object.entries(RULES[8]).map(([k,r])=>[k,{...r,deck:22}]));
const RV=9, MAX=4;
const STAGE={baby:.03,child:.15,teen:.38};          // share of a lifetime at which each stage ends
const LIFE={month:{m:1,days:30,carry:7},quarter:{m:3,days:90,carry:21},year:{m:12,days:365,carry:84}};
const POOP_DELAY=90*60000, TOUCH_MS=10*60000;       // 10 logged minutes is enough to count as "you showed up"
const KINDS=['body','mind','craft','home'];

/* ---------- dates: plain YYYY-MM-DD strings, so time zones and daylight saving can't shift a day ---------- */
const p2=n=>String(n).padStart(2,'0');
const NS=new Map(),toN=s=>{let n=NS.get(s);if(n===undefined){const[y,m,d]=s.split('-').map(Number);n=Math.round(Date.UTC(y,m-1,d)/864e5);if(NS.size>5000)NS.clear();NS.set(s,n);}return n;};   // asked for the same few days over and over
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
const isWeekly=e=>e.freq==='times'||e.freq==='total'||e.freq==='month';   // has a goal that builds up over a week, or a month
const month1=d=>d.slice(0,8)+'01',monthEnd=d=>add(d,1).slice(8)==='01';
const spanStart=(e,d)=>e.freq==='month'?month1(d):monday(d),spanEnds=(e,d)=>e.freq==='month'?monthEnd(d):dow(d)===0;
const dueOn=(e,d)=>e.freq==='daily'||(e.freq==='days'&&e.days.includes(dow(d)));

/* minutes per habit per day, from hatch and from tick together. time that was running in both at once is counted once.
   live: a timer that's running in tick right now, {hid,start} */
const ENDS=new WeakMap();                              // when the last of a day's time was logged, found once for every day
function index(S,now,live){
  const ix={},own={},ends=new Map(),cut=(a,b)=>{const o={};for(const[d,x,y]of slices(a,b))o[d]=[x,y];return o;};
  const put=(h,d,ms)=>{(ix[h]||(ix[h]={}))[d]=(ix[h][d]||0)+ms;},ran=(h,a,b)=>(own[h]||(own[h]=[])).push([a,b]);
  for(const s of Object.values(S.sessions||{}))if(!s.deleted){for(const[d,ms]of Object.entries(s.days||{})){put(s.hid,d,ms);if(ms){const k=s.hid+'|'+d;ends.set(k,Math.max(ends.get(k)||0,s.end||0));}}if(s.end>s.start)ran(s.hid,s.start,s.end);}
  const a=S.active;if(a&&a.hid&&a.start&&now>a.start){for(const[d,ms]of Object.entries(splitDays(a.start,now)))put(a.hid,d,ms);ran(a.hid,a.start,now);}
  const far={};for(const[k,x]of Object.entries(S.ext||{})){if(!x.ms)continue;const i=k.lastIndexOf('|');far[k]={h:k.slice(0,i),d:k.slice(i+1),ms:x.ms,iv:Array.isArray(x.iv)?x.iv:null};}
  if(live&&live.start&&now>live.start)for(const[d,v]of Object.entries(cut(live.start,now))){const k=live.hid+'|'+d,o=far[k]||(far[k]={h:live.hid,d,ms:0,iv:[]});o.ms+=v[1]-v[0];if(o.iv)o.iv=[...o.iv,v];}
  for(const{h,d,ms,iv}of Object.values(far)){
    const mine=(ix[h]&&ix[h][d])||0;if(!mine){put(h,d,ms);continue;}
    if(!iv){ix[h][d]=Math.max(mine,ms);continue;}           // copied in before times of day were kept
    let both=0,last=-1;for(const[x,y]of iv.map(v=>v.slice()).sort((p,q)=>p[0]-q[0])){const f=Math.max(x,last);if(y>f)for(const[u,w]of own[h]||[])both+=Math.max(0,Math.min(y,w)-Math.max(f,u));last=Math.max(last,y);}
    ix[h][d]=mine+ms-Math.min(both,mine,ms);
  }
  ENDS.set(ix,ends);return ix;
}
function slices(a,b){const o=[];while(a<b){const x=new Date(a),n=new Date(x.getFullYear(),x.getMonth(),x.getDate()+1).getTime(),e=Math.min(b,n);o.push([dk(a),a,e]);a=e;}return o;}   // cut at midnight
function splitDays(a,b){const o={};for(const[d,x,y]of slices(a,b))o[d]=(o[d]||0)+y-x;return o;}
const msOn=(S,ix,h,d)=>(ix[h.id]&&ix[h.id][d])||0;
function doneOn(S,ix,h,e,d){                          // did this habit reach its mark that day?
  const x=(S.ext||{})[h.id+'|'+d];if(x&&x.done&&e.freq!=='total')return true;
  if(e.log==='check'){const l=(S.logs||{})[h.id+'|'+d];return !!(l&&l.done);}
  return msOn(S,ix,h,d)>=Math.max(1,e.minutes||1)*60000;
}
const touched=(S,ix,h,e,d)=>e.log==='check'||e.freq!=='total'?doneOn(S,ix,h,e,d)||msOn(S,ix,h,d)>=TOUCH_MS:msOn(S,ix,h,d)>=Math.min(TOUCH_MS,(e.minutes||1)*60000);
function bornBy(S,d){let b='';for(const x of Object.values(S.eggs||{}))if(!x.deleted&&x.start<=d&&x.start>b)b=x.start;return b&&ruleAt(S,b).born?b:'';}   // when the pet of that day hatched
function weekOf(S,ix,h,e,d){                          // progress so far, up to d, for a weekly or monthly habit
  const s=spanStart(e,d),b=bornBy(S,d),m=b>s?b:s;let hits=0,ms=0;
  for(let i=0;i<=diff(m,d);i++){const x=add(m,i),ex=entry(h,x);if(!ex)continue;if(!e.only||e.only.includes(dow(x)))ms+=msOn(S,ix,h,x);if(e.freq!=='total'&&doneOn(S,ix,h,e,x))hits++;}
  return e.freq!=='total'?{hits,need:e.times||1,met:hits>=(e.times||1)}:{ms,need:(e.minutes||1)*60000,met:ms>=(e.minutes||1)*60000};
}
const habits=S=>Object.values(S.habits||{}).filter(h=>!h.deleted&&h.history&&h.history.length).sort((a,b)=>(a.order||0)-(b.order||0)||(a.id<b.id?-1:1));
const paused=(S,d)=>Object.values(S.pauses||{}).some(p=>!p.deleted&&d>=p.from&&(!p.to||d<=p.to));
function ruleAt(S,d){let r=null;for(const x of (S.settings&&S.settings.rules)||[])if(!r||x.from<=d)r=x;
  r=r||{diff:'classic',life:'quarter',v:RV};return{...(RULES[r.v]||RULES[RV])[r.diff]||RULES[RV].classic,life:r.life||'quarter'};}

/* ---------- how big a weekly or monthly goal is, and what that makes it (version 8) ---------- */
const MINS=[10,30,60],q4=x=>Math.round(x*4)/4;                                            // what small, medium and big stand for
const eachOf=(e,z)=>e.log==='timer'?e.minutes:MINS[(e.effort||z)-1],wholeOf=e=>eachOf(e,3)*(e.freq==='times'?e.times||1:1);
/* an hour or more, once or twice a week: a big meal. something big once a month: a feast */
const bigGoal=e=>e.freq==='month'?(e.effort||3)===3:e.freq==='total'?e.minutes>=60:e.freq==='times'&&e.times<=2&&eachOf(e,2)>=60;
const jobOf=(e,R)=>!R.sized?(e.freq==='total'||e.freq==='month'?'meal':e.role):e.role!=='meal'?e.role:(e.freq==='month'?(e.effort||3)===3:wholeOf(e)>=60)?'meal':e.kind==='body'?'play':'feed';   // something small called a big meal is still small
/* what it's worth: the hearts for doing it, for missing it, and for getting halfway. a big meal and a feast go to both rows */
function worth(e,R){
  const job=jobOf(e,R),L=x=>q4(x*R.weekLoss);
  if(job==='meal'){if(e.freq==='month')return{job,feast:true,gain:MAX,loss:L(1),near:L(1)};
    const w=wholeOf(e),i=w<120?0:w<180?1:2,loss=L([.5,.75,1][i]);return{job,gain:q4([1,1.5,2][i]*R.big/2),loss,near:q4(loss/2)};}
  const m=eachOf(e,2),x=m<20?.25:m<45?.5:m<120||(e.freq==='times'&&e.times>2)?1:m<180?1.5:2;return{job,gain:q4(x*R.gain),loss:L(x),near:q4(L(x)/2)};
}

/* ---------- effort (version 6) ---------- */
const sizeOf=e=>e.log==='timer'?(e.minutes<20?1:e.minutes<45?2:3):e.effort||2;            // small, medium, big
const partOf=(S,ix,h,e,d)=>doneOn(S,ix,h,e,d)?1:e.log==='timer'&&msOn(S,ix,h,d)>=e.minutes*30000?.5:0;   // half of a timed habit counts as half
const offDay=(e,d)=>!!(e.only&&!e.only.includes(dow(d)));                                  // a weekly goal that isn't for today
const share=(f,r)=>{const w=r?f.w[r]:[f.w.feed[0]+f.w.play[0],f.w.feed[1]+f.w.play[1]];return w[0]?w[1]/w[0]:null;};
function shift(f,r,R){const x=share(f,r);if(x===null)return 0;return Math.round(4*(x>=R.even?R.gain*(x-R.even)/(1-R.even):-R.loss*(R.even-x)/R.even))/4;}
const enough=(f,R)=>{const x=share(f);return f.meals>0||(x===null?f.any:x>=R.enough-1e-9);};
const reached=(e,w)=>(e.freq==='total'?w.ms:w.hits)/w.need;
/* the last heart in a row stays empty while a habit is being ignored: a daily one untouched for two weeks that the others would hide,
   or a big goal that fell short of half twice running. it comes back as soon as that habit is picked up again */
function holds(S,ix,p,d){
  const R=ruleAt(S,d),o={feed:[],play:[]},days={feed:[],play:[]};
  for(const h of habits(S)){const e=entry(h,d);if(!e)continue;
    if(!isWeekly(e))days[e.role==='play'?'play':'feed'].push(h);
    else if(jobOf(e,R)==='meal'&&(p.short[h.id]||0)>=2&&reached(e,weekOf(S,ix,h,e,d))<.5){o.feed.push(h.id);o.play.push(h.id);}}
  for(const r of['feed','play'])if(days[r].length>1)for(const h of days[r]){let due=0,ok=true;
    for(let i=0;i<14&&ok;i++){const x=add(d,-i),e=entry(h,x);if(x<p.start||!e||isWeekly(e)||partOf(S,ix,h,e,x)>0)ok=false;else if(dueOn(e,x)&&!paused(S,x))due++;}
    if(ok&&due)o[r].push(h.id);}
  return o;
}

/* ---------- one day ---------- */
function dayFacts(S,ix,d,start){
  const R=ruleAt(S,d),flow=R.flow,f={add:{feed:0,play:0},mealGain:0,w:{feed:[0,0],play:[0,0]},feed:{due:0,done:0},play:{due:0,done:0},bonus:{feed:0,play:0},meals:0,feasts:0,any:false,possible:false,plan:{feed:[0,0],play:[0,0],all:[0,0]},dueAny:0,doneAny:0,ate:false,list:[]};
  for(const h of habits(S)){
    const e=entry(h,d);if(!e)continue;
    const t=touched(S,ix,h,e,d);if(t)f.any=true;
    if(!isWeekly(e))for(const r of[e.role==='play'?'play':'feed','all'])f.plan[r][0]++;
    if(isWeekly(e)){
      const v=R.sized?worth(e,R):null,job=jobOf(e,R),w=weekOf(S,ix,h,e,d),prev=d>spanStart(e,d)&&d>start?weekOf(S,ix,h,e,add(d,-1)):{met:false};
      const hit=e.freq!=='total'?doneOn(S,ix,h,e,d):t;
      if((!w.met||!prev.met)&&e.freq!=='month'&&!(flow&&offDay(e,d))){f.possible=true;for(const r of job==='meal'?['feed','play','all']:[job,'all'])f.plan[r][1]++;}
      if(job==='meal'){if(w.met&&!prev.met){f.meals++;f.ate=true;if(e.freq==='month')f.feasts++;else if(v)f.mealGain+=v.gain;}}
      else if(!v){if(hit){f.bonus[job]++;if(job==='feed')f.ate=true;}}
      else if(e.freq==='times'?hit:w.met&&!prev.met){f.add[job]+=v.gain;if(job==='feed')f.ate=true;}
      f.list.push({h,e,w,hit,job,first:w.met&&!prev.met});
    }else if(dueOn(e,d)){
      const dn=doneOn(S,ix,h,e,d),r=e.role==='play'?'play':'feed';
      if(!dn&&d>start&&!entry(h,add(d,-1))&&ruleAt(S,d).firstDay){f.list.push({h,e,fresh:true,done:false});continue;}
      f.possible=true;f.dueAny++;f[r].due++;f.w[r][0]+=sizeOf(e);f.w[r][1]+=sizeOf(e)*partOf(S,ix,h,e,d);if(dn){f[r].done++;f.doneAny++;if(r==='feed')f.ate=true;}
      f.list.push({h,e,due:true,done:dn});
    }else if(doneOn(S,ix,h,e,d)){f.any=true;f.bonus[e.role==='play'?'play':'feed']++;f.list.push({h,e,extra:true});}   // an unscheduled day still counts for something
  }
  return f;
}
/* was this a day the row (or the pet) could have been looked after? a row with only weekly goals counts until they're met */
const counted=(f,r)=>f.plan[r][0]?(r==='all'?f.dueAny:f[r].due)>0:f.plan[r][1]>0;
function meters(S,d){                                 // which hearts this setup uses
  const o={feed:false,play:false},R=ruleAt(S,d);
  for(const h of habits(S)){const e=entry(h,d);if(!e)continue;const j=isWeekly(e)?jobOf(e,R):e.role;if(j==='meal')o.feed=o.play=true;else o[j==='play'?'play':'feed']=true;}
  return o;
}
function backNeed(S,d,R){                             // good days needed to win it back; never more than the setup allows
  const s=new Set();let times=0,open=false;
  for(const h of habits(S)){const e=entry(h,d);if(!e)continue;
    if(e.freq==='daily'||e.freq==='total')open=true;else if(e.freq==='times')times=Math.max(times,e.times||1);else if(e.freq==='days')e.days.forEach(x=>s.add(x));}
  return Math.max(1,open?R.backDays:Math.min(R.backDays,Math.max(s.size,times)));
}

const clamp=n=>Math.max(0,Math.min(MAX,n));
function newLife(S,n,egg){
  const R=ruleAt(S,egg.start),L=LIFE[R.life]||LIFE.quarter,b=f=>Math.max(1,Math.round(L.days*f));
  const p={n,had:[],wears:null,short:{},hold:null,name:egg.name||'',start:egg.start,end:lifeEnd(egg.start,R.life),life:R.life,
    status:'egg',stage:'egg',form:'egg',age:0,feed:R.start,play:R.start,empty:0,sickDays:0,awayDays:0,backGood:0,mistakes:0,slips:0,low:0,full:null,cards:[],
    baby:b(STAGE.baby),poops:[],recent:[],kinds:{},adult:null,ended:null,cause:null,
    log:{days:0,good:0,habits:{},events:[],sick:0,left:0,returned:0,pausedDays:0,meals:0,feasts:0,mealsMissed:0,cleaned:0,run:0,bestRun:0,months:{}}};
  p.child=Math.max(p.baby+1,b(STAGE.child));p.teen=Math.max(p.child+1,b(STAGE.teen));
  return p;
}
function setStage(p,d,R){
  const s=p.age<p.baby?'baby':p.age<p.child?'child':p.age<p.teen?'teen':'adult';
  if(s===p.stage)return;
  p.stage=s;
  if(s==='adult'){p.adult=adultForm(p,R);grown(p);}else p.form=s;
  p.log.events.push({d,t:s==='baby'?'hatched':'grew',to:p.form});
}
/* the end of a month: who has it been so far? */
function forgive(p){                                    // half the old mistakes, after a month without a new one
  if(p.slips===p.mistakes)p.mistakes=Math.floor(p.mistakes/2);p.slips=p.mistakes;
}
function regrow(p,d,R){const was=p.adult;p.adult=adultForm(p,R);grown(p);if(p.adult!==was)p.log.events.push({d,t:'changed',from:was,to:p.adult});}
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
  const near=ks.filter(k=>top-rateOf(p.kinds[k])<=.05+1e-9);
  if(!p.wears&&near.length===ks.length&&!p.had.includes('plain'))return null;   // all neck and neck: no favourite, so it's the original, the first time
  return near.includes(p.wears)?p.wears:near.find(k=>!p.had.includes(k))||ks[0];}
const grown=p=>{p.wears=p.adult==='allround'?wears(p):null;p.form=p.adult+(p.wears?'-'+p.wears:'');};
const dirty=(p,d)=>p.poops.some(q=>q.d<d&&!(q.clean&&q.clean<=d));   // an older mess still lying there
function gains(p,f,R,d){                                // the good a day did. used live today and at the close of past days
  for(const r of['feed','play']){
    const m=f[r];
    if(R.flow)p[r]=clamp(p[r]+Math.max(0,shift(f,r,R)));
    else if(m.due&&m.done===m.due)p[r]=clamp(p[r]+R.gain);else if(m.done&&R.some)p[r]=clamp(p[r]+R.some);
    if(f.bonus[r])p[r]=clamp(p[r]+R.gain);if(f.add[r])p[r]=clamp(p[r]+f.add[r]);
  }
  if(f.meals){if(R.big&&!f.feasts){const g=R.sized?f.mealGain:R.big;p.feed=clamp(p.feed+g);p.play=clamp(p.play+g);}else p.feed=p.play=MAX;}
  if(R.flow&&p.hold)for(const r of['feed','play'])if(p.hold[r].length)p[r]=Math.min(p[r],MAX-1);
  if(f.feasts&&R.feastDays)p.full=add(d,R.feastDays);
  if(p.status==='sick'&&f.any&&(!R.flow||enough(f,R))&&!(p.messy&&dirty(p,d))){p.status='ok';p.messy=false;p.sickDays=p.empty=0;p.feed=Math.max(1,p.feed);p.play=Math.max(1,p.play);return 'cured';}
  return null;
}
function comeBack(p,d){p.messy=false;p.status='ok';p.feed=p.play=2;p.empty=p.sickDays=p.awayDays=p.backGood=0;p.log.returned++;p.log.events.push({d,t:'returned'});}

function closeDay(S,ix,p,d){                          // everything that happens when day d ends
  const R=ruleAt(S,d),pz=paused(S,d),f=dayFacts(S,ix,d,p.start),M=meters(S,d),L=p.log;
  if(p.status==='egg'){p.status='ok';setStage(p,d,R);}
  const before={feed:p.feed,play:p.play};
  /* tally */
  L.days++;if(pz)L.pausedDays++;
  const mo=L.months[d.slice(0,7)]||(L.months[d.slice(0,7)]={due:0,done:0});
  const tally=(k,due,done)=>{const x=p.kinds[k]||(p.kinds[k]={due:0,done:0});x.due+=due;x.done+=done;mo.due+=due;mo.done+=done;p.recent.push([d,k,due,done]);};
  const whole=e=>{const m=spanStart(e,d);if(m<p.start)return false;let off=0;for(let x=m;x<=d;x=add(x,1))if(paused(S,x))off++;return off<=(e.freq==='month'?7:0);};   // a week with a pause in it, or a month with more than a week of it, can't be failed
  let mealLost=0;const owed={feed:0,play:0,slip:0};
  for(const x of f.list){
    const h=x.h,e=x.e,a=L.habits[h.id]||(L.habits[h.id]={name:h.name,kind:e.kind,role:e.role,weekly:isWeekly(e),unit:e.freq==='month'?'month':isWeekly(e)?'week':'day',due:0,done:0,days:0,ms:0,run:0,best:0});
    a.name=h.name;a.kind=e.kind;a.role=x.job||e.role;a.weekly=isWeekly(e);a.unit=e.freq==='month'?'month':a.weekly?'week':'day';
    a.ms+=msOn(S,ix,h,d);if(touched(S,ix,h,e,d))a.days++;
    const score=ok=>{a.due++;if(ok){a.done++;a.run++;a.best=Math.max(a.best,a.run);}else a.run=0;tally(e.kind,1,ok?1:0);};
    if(x.due){if(x.done||!pz)score(x.done);}
    else if(x.w&&spanEnds(e,d)){
      const s=entry(h,spanStart(e,d)),same=s&&s.freq===e.freq;   // a week or month you started halfway through can't be failed
      const near=R.flow&&!x.w.met&&reached(e,x.w)>=.5;
      if(x.w.met||near)delete p.short[h.id];else if(same&&whole(e))p.short[h.id]=(p.short[h.id]||0)+1;
      if(x.w.met)score(true);
      else if(same&&whole(e)){score(false);
        if(p.status==='ok'||p.status==='sick'){
          const v=R.sized?worth(e,R):null;
          if(x.job==='meal'){L.mealsMissed++;const c=v?near?v.near:v.loss:near?R.near:R.weekLoss;if(!near)owed.bad=true;if(!R.oneWeekLoss){p.feed=clamp(p.feed-c);p.play=clamp(p.play-c);p.mistakes++;}else mealLost=Math.max(mealLost,c);}
          else if(v)owed[x.job]+=e.freq==='times'?v.loss*(x.w.need-x.w.hits):near?v.near:v.loss;
          else owed[x.job]+=R.weekLoss*(e.freq==='times'?x.w.need-x.w.hits:1);
        }}
    }
  }
  if(mealLost){owed.feed+=mealLost;owed.play+=mealLost;owed.slip=owed.bad?1:0;}   // several missed at once cost no more than the biggest
  const settle=()=>{p.feed=clamp(p.feed-owed.feed);p.play=clamp(p.play-owed.play);p.mistakes+=owed.slip;};
  if(!R.goalsLast)settle();
  if(R.flow)p.hold=holds(S,ix,p,d);
  L.meals+=f.meals;L.feasts+=f.feasts;
  const allDone=f.dueAny>0&&f.doneAny===f.dueAny;
  if(allDone){L.good++;L.run++;L.bestRun=Math.max(L.bestRun,L.run);}else if(f.dueAny&&!pz)L.run=0;
  /* gone: only showing up brings it back */
  if(p.status==='away'){
    if(R.flow?f.any&&enough(f,R):f.any)p.backGood++;
    if(p.backGood>=backNeed(S,d,R)){comeBack(p,d);}
    else if(!pz&&!(R.flow&&f.any)&&++p.awayDays>=R.backWindow){p.status='dead';p.ended=d;p.cause='neglect';L.events.push({d,t:'died'});}
  }else{
    const was=p.status;
    if(gains(p,f,R,d)==='cured')L.events.push({d,t:'cured'});if(R.goalsLast)settle();card(S,p,f,d);
    if(!pz){
      const stuffed=p.full&&d<=p.full;                 // still full from a feast
      for(const r of['feed','play'])if(!f.meals&&!stuffed){if(R.flow)p[r]=clamp(p[r]-Math.max(0,-shift(f,r,R)));else if(f[r].due&&!f[r].done)p[r]=clamp(p[r]-R.loss);}
      /* a mess left past the end of the next day */
      for(const q of p.poops)if(!q.clean&&!q.cost&&d>q.d){q.cost=true;if(M.play&&!stuffed)p.play=clamp(p.play-1);}
      if(R.most)for(const r of['feed','play'])p[r]=Math.max(p[r],before[r]-R.most);
      const zero=(M.feed&&p.feed===0)||(M.play&&p.play===0),bad=!(R.perfect&&allDone)&&(!R.restDays||['feed','play'].some(r=>M[r]&&p[r]===0&&counted(f,r)));
      if(p.status==='sick'){if(was==='sick'&&!(p.messy&&f.any)&&(R.restDays?counted(f,'all'):f.possible)&&!(R.flow&&enough(f,R))&&++p.sickDays>=R.leaveAfter){p.status='away';p.awayDays=p.backGood=0;L.left++;L.events.push({d,t:'left'});}}
      else{p.empty=zero?p.empty+(bad?1:0):0;if(bad&&p.empty>=R.sickAfter){p.status='sick';p.sickDays=0;p.mistakes++;L.sick++;L.events.push({d,t:'sick'});}}
    }
    if(f.ate&&p.status!=='away'&&!(R.lateClean&&late(S,ix,f,d)))addPoop(S,p,d);
    if(!pz&&R.messSick&&p.status==='ok'&&p.poops.filter(q=>!(q.clean&&q.clean<=d)).length>=R.messSick){p.status='sick';p.messy=true;p.sickDays=0;p.mistakes++;L.sick++;L.events.push({d,t:'sick',of:'mess'});}
  }
  for(const q of p.poops)if(q.clean&&q.clean<=d&&!q.seen){q.seen=true;L.cleaned++;}
  p.poops=p.poops.filter(q=>!(q.clean&&q.clean<=d));
  if(p.status==='away')p.poops=[];
  p.recent=p.recent.filter(x=>diff(x[0],d)<28);
  p.recent21=[...(p.recent21||[]),!pz&&(p.status==='sick'||p.status==='away')?1:0].slice(-21);p.low=p.recent21.reduce((a,x)=>a+x,0);
  if(!pz&&p.status!=='dead'&&p.status!=='away'){p.age++;setStage(p,add(d,1),R);}
  if(R.review&&monthEnd(d)&&(p.status==='ok'||p.status==='sick')){forgive(p);if(p.stage==='adult')regrow(p,d,R);}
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
function run(S,now,today,live){
  today=today||dk(now);
  const ix=index(S,now,live),album=[];let n=1;
  for(;;){
    const egg=(S.eggs||{})[n];
    if(!egg)return{pet:null,album,today,waiting:album.length?album[album.length-1]:null,next:n,ix};
    const p=newLife(S,n,egg);p.had=album.filter(x=>x.adult==='allround').map(x=>x.wears||'plain');
    if(today<egg.start)return{pet:finish(S,ix,p,today,now),album,today,ix,next:n+1,soon:diff(today,egg.start)};
    let d=egg.start;
    while(d<today&&p.status!=='dead'&&p.status!=='retired'){closeDay(S,ix,p,d);d=add(d,1);}
    if(p.status==='dead'||p.status==='retired'){p.colour=colourOf(S,p);p.rates=rates(p);p.story=story(p);album.push(p);n++;continue;}
    return{pet:finish(S,ix,p,today,now),album,today,ix,next:n+1};
  }
}
function finish(S,ix,p,today,now){                    // today, still open: the good shows at once, the bad waits for midnight
  const R=ruleAt(S,today),started=today>=p.start,trial=started?structuredClone(p):null;
  p.meters=meters(S,today);p.paused=started&&paused(S,today);p.facts=dayFacts(S,ix,today,p.start);
  if(started){
    if(R.flow)p.hold=holds(S,ix,p,today);
    if(p.status==='egg'){if(p.facts.any){p.status='ok';setStage(p,today,R);p.justHatched=true;}}
    else if(p.status==='away'){p.need=backNeed(S,today,R);if(R.flow?p.facts.any&&enough(p.facts,R):p.facts.any){p.backGood++;if(p.backGood>=p.need)comeBack(p,today);}p.left=R.backWindow-p.awayDays;}
    else gains(p,p.facts,R,today);
    p.risk={feed:0,play:0};                              // what midnight will take if nothing more gets done: close the day on a copy, and look
    if(!p.paused&&(p.status==='ok'||p.status==='sick')){const q=trial;closeDay(S,ix,q,today);if(q.status!=='retired'&&q.status!=='away')for(const r of['feed','play'])p.risk[r]=Math.max(0,p[r]-q[r]);}
    p.needClean=p.status==='sick'&&!!p.messy&&dirty(p,today);
    p.rest=p.status==='ok'&&!p.paused&&!p.facts.dueAny&&p.facts.plan.all[0]>0;   // nothing scheduled today
    if(p.status==='sick')p.left=R.leaveAfter-p.sickDays;
    if(p.facts.ate&&p.status==='ok')addPoop(S,p,today);
    if(p.status==='ok'||p.status==='sick')card(S,p,p.facts,today);
    p.stuffed=!!(p.full&&today<=p.full&&p.status==='ok');
  }
  const eatenAt=lastMeal(S,ix,p.facts,today);
  p.poops=p.poops.filter(q=>!q.clean&&(q.d<today||(eatenAt&&now-eatenAt>=POOP_DELAY)));
  p.colour=colourOf(S,p);p.rates=rates(p);
  return p;
}
function lastMeal(S,ix,f,d){let t=0;const ends=ENDS.get(ix);for(const x of f.list){if((x.job||x.e.role)==='play'||!(x.done||x.hit||x.first))continue;
  const l=(S.logs||{})[x.h.id+'|'+d];if(l&&l.done)t=Math.max(t,l.at||l.updatedAt||0);
  const ex=(S.ext||{})[x.h.id+'|'+d];if(ex)t=Math.max(t,ex.at||ex.updatedAt||0);
  t=Math.max(t,ends.get(x.h.id+'|'+d)||0);}
  return t;}

const late=(S,ix,f,d)=>lastMeal(S,ix,f,d)>(toN(d)+1)*864e5+432e5;   // logged well after the day was over

/* ---------- what got finished on a day, for showing it: k is the deed, t what the pet does about it ---------- */
function deeds(S,ix,d){
  const o=[],R=ruleAt(S,d);for(const h of habits(S)){const e=entry(h,d);if(!e)continue;
    if(isWeekly(e)){const j=jobOf(e,R),w=weekOf(S,ix,h,e,d),y=add(d,-1),was=y>=spanStart(e,d)&&weekOf(S,ix,h,e,y).met;
      if(w.met&&!was)o.push({k:h.id+'|'+d+'|goal',id:h.id,d,t:j==='meal'?'feast':j==='play'?'play':'eat'});
      else if(e.freq==='times'&&doneOn(S,ix,h,e,d))o.push({k:h.id+'|'+d,id:h.id,d,t:j==='play'?'play':'eat'});
    }else if(doneOn(S,ix,h,e,d))o.push({k:h.id+'|'+d,id:h.id,d,t:e.role==='play'?'play':'eat'});}
  return o;
}

/* ---------- something worth saying: a milestone, coming back, or once in a rough stretch. rare on purpose ---------- */
const cares=(S,k)=>Object.entries(S.cares||{}).filter(([i,x])=>i.startsWith(k+'|')&&!x.deleted).map(([,x])=>x).sort((a,b)=>a.date<b.date?-1:1);
const DAYS=[10,30,50,100,150,200,250,300,365],HOURS=[10,20,30,40,50,60,80,100];
function word(S,ix,p,today){
  if(!p||!['ok','sick'].includes(p.status)||p.rest||p.paused)return null;
  const said=cares(S,'word'),since=k=>{const l=said.filter(x=>!k||x.kind===k).at(-1);return l?diff(l.date,today):999;};if(since()<1)return null;
  const did=d=>deeds(S,ix,d).length>0,now=deeds(S,ix,today);
  if(p.age>=8&&since('back')>=7){let i=1;while(i<60&&add(today,-i)>=p.start&&!did(add(today,-i)))i++;if(i>=5&&add(today,-i)>=p.start)return{kind:'back'};}   // four days or more with nothing
  if(since()<5||p.status!=='ok')return null;
  for(const x of now){const h=S.habits[x.id];let n=0,ms=0,a=h.history[0].from;
    for(let d=a;d<=today;d=add(d,1)){const e=entry(h,d);if(e&&doneOn(S,ix,h,e,d))n++;}
    if(DAYS.includes(n))return{kind:'days',hid:h.id,n};
    const day=msOn(S,ix,h,today);for(let d=today.slice(0,8)+'01';d<=today;d=add(d,1))ms+=msOn(S,ix,h,d);
    const c=HOURS.find(q=>ms>=q*36e5&&ms-day<q*36e5);if(c)return{kind:'hours',hid:h.id,n:c};}
  const week=Array.from({length:7},(_,i)=>add(today,i-6));if(week[0]<p.start)return null;
  const fs=week.map(d=>dayFacts(S,ix,d,p.start));
  if(now.length&&since('week')>=28&&fs.every(f=>f.dueAny?f.doneAny===f.dueAny:true)&&fs.filter(f=>f.dueAny).length>=5)return{kind:'week'};
  if(!now.length&&p.facts.dueAny&&p.log.days>=10&&since('rough')>=21){const w=fs.slice(0,6).map(f=>share(f)).filter(x=>x!==null);if(w.length>=4&&w.reduce((a,x)=>a+x,0)/w.length<.4)return{kind:'rough'};}
  return null;
}

/* ---------- a suggestion, at most once in four weeks. it never changes anything by itself ---------- */
function offer(S,ix,p,today){
  if(!p||p.paused||p.status==='egg')return null;
  const l=cares(S,'offer').at(-1);if(l&&!l.done&&diff(l.date,today)<=3&&(l.kind!=='smaller'||entry(S.habits[l.hid]||{history:[]},today)))return l;
  if(l&&diff(l.date,today)<28)return null;
  const big=Object.entries(p.short).find(([i,n])=>n>=4&&S.habits[i]&&entry(S.habits[i],today));if(big)return{kind:'smaller',hid:big[0],fresh:true};
  if(p.low>=14)return{kind:'easier',fresh:true};
  const from=add(today,-28);if(p.status!=='ok'||from<p.start)return null;
  let due=0,done=0;for(let d=from;d<today;d=add(d,1)){if(paused(S,d))return null;const f=dayFacts(S,ix,d,p.start);for(const r of['feed','play']){due+=f.w[r][0];done+=f.w[r][1];}}
  if(!due||done/due<.9||Object.keys(p.short).length)return null;
  return{kind:'more',fresh:true};
}
/* the next target up or down, in numbers a person would pick */
function step(e,up){
  const near=(n,q)=>Math.max(q,Math.round(n/q)*q);
  if(e.freq==='total'){const n=up?near(e.minutes*1.25,30):near(e.minutes*2/3,30);return n===e.minutes?up?{minutes:n+30}:n>30?{minutes:n-30}:null:{minutes:n};}
  if(e.freq==='times'&&e.log==='check'){const n=e.times+(up?1:-1);return n>=1&&n<=7?{times:n}:null;}
  if(e.log==='timer'){const n=near(e.minutes*(up?4/3:2/3),5);return n===e.minutes?up?{minutes:n+5}:n>5?{minutes:n-5}:null:up===(n>e.minutes)?{minutes:n}:null;}
  return null;
}

/* ---------- postcards: sometimes it brings one back after a body habit, whatever that's called. up to version 5, only from walks and the like. only for the album, never part of the rules ---------- */
/* only the day is worked out again each time, so how many there are to pick from must never change for a day gone by, or old postcards change their picture.
   there were 16 until 1.0.0. to add more: a new rules version with its own deck, and CARDS to match.
   it counts from the day after an update, since one may have come that morning */
const CARDS=22,deck=(S,d)=>ruleAt(S,add(d,-1)).deck||(d<'2026-12-31'?16:17),OUT=/\b(walk|run|jog|hik|stroll|ramble|outside|bike|biking|cycl|steps|marathon|beach|park)/i;
function card(S,p,f,d){
  if(p.cards.some(c=>c.d===d))return;
  for(const x of f.list){if(x.e.kind!=='body'||!(x.done||x.hit||x.extra))continue;
    const l=(S.logs||{})[x.h.id+'|'+d],what=l&&l.done&&l.act||x.h.name,any=ruleAt(S,d).anyCard;if(!any&&!OUT.test(what))continue;
    const h=hash(((S.root&&S.root.id)||'')+'card'+d);if(h%(any?5:4))return;
    const D=deck(S,d),from=Math.floor(p.cards.length/D)*D,seen=new Set(p.cards.slice(from).map(c=>c.s));let s=(h>>>4)%D;while(seen.has(s))s=(s+1)%D;   // no repeats until it has them all
    p.cards.push({d,s,what});return;}
}

/* ---------- how it's going: every day of the last few weeks for each habit, straight from the log ---------- */
function progress(S,now,today,weeks,live){
  const ix=index(S,now,live),born=Object.values(S.eggs||{}).map(e=>e.start).sort()[0]||today,from=add(monday(today),-7*(weeks-1)),out=[];
  const acts={};for(const l of Object.values(S.logs||{}))if(l.done&&l.act&&l.date>=from&&l.date>=born&&l.date<=today){const m=acts[l.hid]=acts[l.hid]||new Map();m.set(l.act,(m.get(l.act)||0)+1);}   // which one it was, for habits where any of a few counts
  for(const h of habits(S)){
    const r={h,acts:[...(acts[h.id]||[])].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)),days:[],due:0,done:0,due4:0,done4:0,e:entry(h,today),unit:'day'},four=add(today,-27);
    const score=(d,ok)=>{r.due++;r.done+=ok;if(d>=four){r.due4++;r.done4+=ok;}};
    for(let d=from;d<=today;d=add(d,1)){
      const e=d<born?null:entry(h,d);if(!e){r.days.push({d,s:'off'});continue;}
      const did=isWeekly(e)?(e.freq==='total'?msOn(S,ix,h,d)>0:doneOn(S,ix,h,e,d)):doneOn(S,ix,h,e,d),some=!did&&msOn(S,ix,h,d)>0,pz=paused(S,d),open=d===today;let s=did?'done':some?'some':'rest';
      if(isWeekly(e)){r.unit=e.freq==='month'?'month':'week';
        if(spanEnds(e,d)||open){const m=spanStart(e,d),b=entry(h,m),met=weekOf(S,ix,h,e,d).met;let off=0;for(let x=m;x<=d;x=add(x,1))if(paused(S,x))off++;
          if(met)score(d,1);else if(!open&&m>=born&&b&&b.freq===e.freq&&off<=(e.freq==='month'?7:0))score(d,0);}
      }else if(dueOn(e,d)){const fresh=!did&&d>born&&!entry(h,add(d,-1));
        if(did)score(d,1);else if(pz)s=some?'some':'pause';else if(open)s=some?'some':'open';else if(!fresh){score(d,0);s=some?'some':'miss';}}
      r.days.push({d,s});
    }
    if(r.days.some(x=>x.s!=='off'))out.push(r);
  }
  return out;
}

/* ---------- following a tick goal: its days, target and breaks, rewritten as a habit's own history ---------- */
function follow(h,g){
  const L=h.link,F=L.follow||L.from,looks=(L.looks&&L.looks.length?L.looks:[{from:F,role:'feed',kind:'mind'}]),pre=h.history.filter(x=>x.from<F);
  const at=(l,p)=>{let o=null;for(const x of l)if(x.from<=p&&(!o||x.from>=o.from))o=x;return o;};
  const pts=[...new Set([F,g.created||F,...(g.history||[]).map(x=>x.from),...(g.off||[]).flatMap(o=>o.to?[o.from,add(o.to,1)]:[o.from]),...looks.map(x=>x.from)])].filter(p=>isD(p)&&p>=F).sort(),out=[];
  for(const p of pts){
    const t=at(g.history||[],p),lk=at(looks,p)||looks[0],off=(g.off||[]).some(o=>o.from<=p&&(!o.to||p<=o.to)),timed=g.kind!=='check';
    let e=null;const began=t&&p>=(g.created||F);
    if(began){
      const all=!t.days||t.days.length>=7;
      e=cleanEntry({log:timed?'timer':'check',minutes:t.minutes||1,times:t.times,days:t.days,only:t.days,freq:t.times>0?'times':t.pool&&timed?'total':all?'daily':'days',role:lk.role,kind:lk.kind,effort:lk.effort,auto:lk.auto||(!lk.pick&&t.pool&&timed&&!(t.times>0)?lk.role==='play'||lk.kind==='body'?'play':'feed':null)},p);
    }
    const last=out.length?out[out.length-1]:pre[pre.length-1];
    if(!e||off||(timed&&!(t.minutes>0)&&!t.times)){if(last?last.on===false:!e)continue;e={...(last||e),from:p,on:false};}
    if(out.length&&JSON.stringify({...e,from:0})===JSON.stringify({...last,from:0}))continue;
    out.push(e);
  }
  return out.length?[...pre,...out]:null;
}

/* ---------- the life story ---------- */
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const nice=d=>{const[,m,x]=d.split('-').map(Number);return MON[m-1]+' '+x;};
const pl=(n,w)=>n+' '+w+(n===1?'':'s');
const hrs=ms=>{const m=Math.round(ms/60000);return m<60?pl(m,'minute'):pl(Math.round(m/6)/10,'hour');};
const FORM={body:'a strong-legged one',mind:'a quiet, thoughtful one',craft:'a maker, always busy with its hands',home:'a homebody, warm and steady',allround:'a rare all-rounder',scruffy:'a scruffy one, a little wild around the edges'};
const SHORT={body:'sporty',mind:'bookish',craft:'crafty',home:'homely',allround:'good at everything',scruffy:'scruffy'};
const WEARS={body:', headband and all',mind:' in little glasses',craft:' in a beret',home:' in a cook\u2019s hat'};
function story(p){
  const L=p.log,N=p.name||'It',hs=Object.values(L.habits).filter(h=>h.due||h.days),out=[];
  const ev=t=>L.events.filter(e=>e.t===t),r=h=>h.due?h.done/h.due:0;
  const h0=ev('hatched')[0];
  out.push(`${N} hatched on ${nice(h0?h0.d:p.start)} and stayed ${pl(L.days,'day')}.`+(p.adult?` It grew up to be ${FORM[p.adult]}${p.wears?WEARS[p.wears]:''}.`:` It never got past being a ${p.stage==='egg'?'hatchling':p.stage}.`));
  const ch=ev('changed');if(ch.length)out.push(`It didn't start out that way. It was ${SHORT[ch[0].from]} at first`+(ch.length>1?`, ${SHORT[ch[ch.length-1].from]} for a while`:'')+`, and by the end of ${MON[+ch[ch.length-1].d.slice(5,7)-1]} it was ${SHORT[ch[ch.length-1].to]}.`);
  const ranked=hs.filter(h=>h.due>0).sort((a,b)=>r(b)-r(a)||b.done-a.done);
  if(ranked.length){
    const b=ranked[0],w=ranked[ranked.length-1],unit=h=>h.unit||(h.weekly?'week':'day');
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
  if(L.feasts)out.push(L.feasts===1?'There was a feast, once.':`There were ${L.feasts} feasts.`);
  if(p.cards.length)out.push(`It brought back ${pl(p.cards.length,'postcard')} from its outings.`);
  if(L.pausedDays)out.push(`You took ${pl(L.pausedDays,'day')} away together. It didn't mind.`);
  if(p.cause==='neglect')out.push(`It waited as long as it could. It was gone by ${nice(p.ended)}.`);
  else if(p.cause==='away')out.push(`Its time came on ${nice(p.ended)}, while it was still away.`);
  else out.push(`On ${nice(p.ended)} it retired, ${p.rates.overall>=.8?'fat and happy':p.rates.overall>=.5?'content':'a bit thin, but still here'}, and left you an egg.`);
  return out.filter(Boolean);
}

/* ---------- merging two devices ---------- */
const SCHEMA=3;                                         // goes up when an older hatch would misread the file
const MAPS=['habits','logs','sessions','cares','pauses','eggs','ext'];
const flatStr=x=>x&&typeof x==='object'?Array.isArray(x)?'['+x.map(flatStr).join()+']':'{'+Object.keys(x).sort().map(k=>k+':'+flatStr(x[k])).join()+'}':JSON.stringify(x)||'';
/* the newer one wins. on a tie every device has to pick the same one, or they'd overwrite each other for ever */
const newer=(x,y)=>{if(!x||!y||x===y)return x||y;const d=(y.updatedAt||0)-(x.updatedAt||0);return d?d>0?y:x:flatStr(y)>flatStr(x)?y:x;};
const mergeMap=(a,b)=>{const o={};for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})]))o[k]=newer((a||{})[k],(b||{})[k]);return o;};
function merge(a,b){
  if(a.root&&b.root&&a.root.id!==b.root.id)return b.root.at>a.root.at?b:a;   // someone started over: the newer pet wins whole
  const o={v:SCHEMA,root:a.root||b.root||null};
  for(const k of MAPS)o[k]=mergeMap(a[k],b[k]);
  o.active=newer(a.active,b.active);o.settings=newer(a.settings,b.settings);
  return o;
}
const isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),isD=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x);
const num=(x,a,b,z)=>Number.isFinite(+x)?Math.max(a,Math.min(b,+x)):z;
const one=(x,l,z)=>l.includes(x)?x:z;
function cleanEntry(e,from){                            // anything read from a file goes through here
  e=isO(e)?e:{};let freq=one(e.freq,['daily','days','times','total','month'],'daily'),log=one(e.log,['check','timer'],'check'),role=one(e.role,['feed','play','meal'],'feed');
  if(freq==='total')log='timer';
  if(freq==='month')log='check';
  if(role==='meal'&&freq!=='month'&&freq!=='times'&&freq!=='total')role='feed';
  const days=Array.isArray(e.days)?[...new Set(e.days.map(Number).filter(x=>x>=0&&x<=6&&Number.isInteger(x)))].sort():[];
  if(freq==='days'&&!days.length)freq='daily';
  const o={from:isD(e.from)?e.from:from,log,freq,role,kind:one(e.kind,KINDS,'mind')};
  if(freq==='days')o.days=days;
  if(freq==='total'&&Array.isArray(e.only)){const y=[...new Set(e.only.map(Number).filter(x=>x>=0&&x<=6&&Number.isInteger(x)))].sort();if(y.length&&y.length<7)o.only=y;}
  if(freq==='times')o.times=Math.round(num(e.times,1,7,3));if(log==='timer')o.minutes=Math.round(num(e.minutes,1,10080,30));
  if(log==='check'&&[1,2,3].includes(e.effort))o.effort=e.effort;
  /* auto: nobody picked its job, so that follows its size. it holds the row for when it's small */
  const auto=one(e.auto,['feed','play'],null);if(auto){o.auto=auto;o.role=bigGoal(o)?'meal':auto;}
  if(e.on===false)o.on=false;return o;
}
function norm(o){
  o=isO(o)?o:{};const s={v:SCHEMA,root:isO(o.root)&&o.root.id?{id:String(o.root.id),at:+o.root.at||0}:null};
  for(const k of MAPS){s[k]={};if(isO(o[k]))for(const[i,x]of Object.entries(o[k]))if(isO(x)&&i!=='__proto__')s[k][i]=x;}
  for(const[i,h]of Object.entries(s.habits)){
    if(!Array.isArray(h.history)||!h.history.length){delete s.habits[i];continue;}
    s.habits[i]={...h,id:i,name:String(h.name||'habit').slice(0,40),acts:Array.isArray(h.acts)?h.acts.map(x=>String(x).slice(0,24)).slice(0,8):[],
      link:isO(h.link)&&h.link.app==='tick'&&h.link.goalId?{app:'tick',goalId:String(h.link.goalId),from:isD(h.link.from)?h.link.from:h.history[0].from,...(isD(h.link.follow)?{follow:h.link.follow}:{}),...(Array.isArray(h.link.looks)?{looks:h.link.looks.filter(x=>isO(x)&&isD(x.from)).map(x=>({from:x.from,role:one(x.role,['feed','play','meal'],'feed'),kind:one(x.kind,KINDS,'mind'),...([1,2,3].includes(x.effort)?{effort:x.effort}:{}),...(one(x.auto,['feed','play'],null)?{auto:x.auto}:{}),...(x.pick===true?{pick:true}:{})}))}:{})}:null,
      history:h.history.filter(x=>isO(x)&&isD(x.from)).map(x=>cleanEntry(x,x.from)).sort((a,b)=>a.from<b.from?-1:1)};
  }
  for(const[i,e]of Object.entries(s.eggs))if(!isD(e.start))delete s.eggs[i];
  for(const[i,e]of Object.entries(s.pauses))if(!isD(e.from))delete s.pauses[i];
  const a=isO(o.active)?o.active:{};s.active={hid:a.hid||null,start:a.start||null,updatedAt:a.updatedAt||0};
  const t=isO(o.settings)?o.settings:{};
  const by=typeof t.birthday==='string'&&/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(t.birthday)?t.birthday:'';   // month and day, never a year
  s.settings={...t,birthday:by,look:isO(t.look)?t.look:{},sleep:isO(t.sleep)?t.sleep:{},updatedAt:t.updatedAt||0,
    rules:(Array.isArray(t.rules)?t.rules:[]).filter(r=>isO(r)&&isD(r.from)).sort((a,b)=>a.from<b.from?-1:1)};
  return s;
}

/* move a running pet onto the newest rules from today. days already lived keep the rules they had.
   the stamp only goes up by one, so any real change made on another device still wins */
function upgrade(S,d){const s=S.settings,l=s&&s.rules&&s.rules.at(-1);if(!S.root||!l||l.v===RV||l.v>RV)return false;
  const rs=s.rules.filter(r=>r.from<d||r.from>d&&r!==l);S.settings={...s,rules:[...rs,{...l,from:l.from>d?l.from:d,v:RV}],updatedAt:(s.updatedAt||0)+1};return true;}
const isBirthday=(S,d)=>{const b=S.settings&&S.settings.birthday;return !!b&&(d.slice(5)===b||(b==='02-29'&&d.slice(5)==='02-28'&&add(d,1).slice(5)==='03-01'));};
/* a quiet word about a lopsided list, or nothing. never a rule. es: the entries on the list, whatever day they're due */
function nudge(es){
  const n=r=>es.filter(e=>{const j=isWeekly(e)?jobOf(e,{sized:true}):e.role;return(j==='play'||j==='meal'?j:'feed')===r;}),f=n('feed').length,p=n('play').length,m=n('meal'),big=m.filter(e=>e.freq!=='month').length;
  if(!es.length)return '';
  if(!f||!p){const no=[!f&&'feeds it',!p&&'plays with it'].filter(Boolean).join(' or '),row=!f&&!p?'the hearts':!f?'the food hearts':'the happy hearts';
    return m.length?`Nothing here ${no} day to day, so only big meals fill ${row}.`:`Nothing here ${no}, so ${row} stay switched off.`;}
  if((f===1&&p>=3)||(p===1&&f>=3))return `Only one habit ${f===1?'feeds it':'plays with it'}, so ${f===1?'the food hearts':'the happy hearts'} rest on that one. You could switch another over.`;
  if(big>=3)return `${big} big meals is a lot for one week. One or two is easier on you both.`;
  if(es.length<3)return 'A gentle start. Three or four keeps it interesting.';
  if(!m.length)return 'One big weekly goal would give it something to look forward to.';
  return '';
}
/* a girl or a boy: chance, the same on every device, and only for fun */
const sex=(S,n)=>hash(((S.root&&S.root.id)||'')+'sex'+n)>>7&1?'girl':'boy';
const api={sex,worth,jobOf,bigGoal,deeds,word,offer,step,cares,sizeOf,partOf,share,offDay,reached,nudge,isBirthday,SCHEMA,CARDS,progress,follow,slices,upgrade,RULES,RV,MAX,LIFE,KINDS,MAPS,dk,add,diff,dow,monday,toN,fromN,lifeEnd,entry,isWeekly,dueOn,index,splitDays,msOn,doneOn,weekOf,habits,paused,ruleAt,run,merge,norm,cleanEntry,colourOf,story,hash,nice};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.Engine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
