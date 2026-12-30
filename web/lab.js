/* TEMPORARY: goes away at 1.0.0. to remove it: delete this file, its <script> line in index.html, its name in sw.js,
   the test mode parts of README.md and test/. everything else runs without it.

   hatch test mode: a sandbox with its own pet and its own clock. loaded first, because it has to bend time before anything reads it.
   while it's on, the real pet is not read, written or synced. */
(function(root){
'use strict';
const FKEY='hatch_test_mode';
let F=null;try{F=JSON.parse(localStorage.getItem(FKEY));}catch(e){}
const on=!!F,keep=()=>localStorage.setItem(FKEY,JSON.stringify(F));
if(on){const D=Date,off=()=>F.off||0;
  const T=new Proxy(D,{construct:(t,a)=>a.length?new D(...a):new D(D.now()+off()),apply:()=>new D(D.now()+off()).toString(),get:(t,k)=>k==='now'?()=>D.now()+off():Reflect.get(t,k)});root.Date=T;}
const A=()=>root.App,E=()=>root.Engine,DAY=864e5;
const FORMS=['','egg','baby','child','teen','body','mind','craft','home','allround-body','allround-mind','allround-craft','allround-home','scruffy'],POSES=['','walk','happy','sad','sleep','sick','eat'];

function enter(copy){localStorage.setItem(FKEY,JSON.stringify({off:0,fill:'all',form:'',pose:'',mo:''}));
  if(copy)localStorage.setItem('hatch_test_state',JSON.stringify(A().S));else localStorage.removeItem('hatch_test_state');localStorage.removeItem('hatch_test_local');location.reload();}
function leave(){for(const k of[FKEY,'hatch_test_state','hatch_test_local','hatch_test_before'])localStorage.removeItem(k);location.reload();}

/* do a day's habits: all of them, about half, or none */
function fill(S,d,how){
  if(how==='none')return;const e_=E(),yes=()=>how==='all'||Math.random()<.5,at=e_.toN(d)*DAY;
  for(const h of e_.habits(S)){const e=e_.entry(h,d),k=h.id+'|'+d,ms=m=>{S.sessions['t'+k]={id:'t'+k,hid:h.id,start:at,end:at,days:{[d]:m*6e4},updatedAt:Date.now()};};if(!e)continue;
    const w=(e_.dow(d)+6)%7;if(!(e.freq==='month'?d.slice(8)==='15':e.freq==='total'?w===5:e.freq==='times'?w<e.times:e_.dueOn(e,d))||!yes())continue;
    if(e.log==='timer')ms(e.minutes);else if(!(S.logs[k]&&S.logs[k].done))S.logs[k]={hid:h.id,date:d,done:true,act:h.acts[0]||null,at:Date.now(),updatedAt:Date.now()};}
  if(yes())S.cares['clean|'+d]={date:d,updatedAt:Date.now()};
}
function skip(ms){
  const S=A().S,e=E();if(S.active.hid)S.active={hid:null,start:null,updatedAt:A().nx(S.active)};
  const n=Math.floor(ms/DAY);
  for(let i=0;i<n;i++){fill(S,e.dk(Date.now()),F.fill);const d=new Date();d.setDate(d.getDate()+1);F.off+=d.getTime()-Date.now();}
  if(ms%DAY)F.off+=ms%DAY;
  keep();A().still();A().save();
}
/* rebuild the past so the pet is in a given state right now */
function stage(want){
  const a=A(),e=E(),now=e.dk(Date.now()),base=JSON.parse(JSON.stringify(a.S)),rule=(base.settings.rules.at(-1)||{diff:'classic',life:'quarter'});
  const life=e.LIFE[rule.life]?rule.life:'quarter',name=(a.R.pet||a.R.waiting||{}).name||'Test';
  const live=e.habits(base).filter(h=>{const x=h.history.at(-1);return x&&x.on!==false;});if(!live.length)return a.toast('add a habit first');
  const make=(start,till,how)=>{const S=e.norm({root:base.root,settings:{...base.settings,rules:[{...rule,from:start}]}});
    for(const h of live)S.habits[h.id]={...h,created:start,history:[{...h.history.at(-1),from:start}]};
    S.eggs[1]={start,name,updatedAt:Date.now()};for(let d=start;d<till;d=e.add(d,1))fill(S,d,how);return S;};
  let got=null;
  if(want==='egg')got=make(now,now,'none');
  else if(want==='retired'){                            // move the clock to the morning after a full life
    const end=e.lifeEnd(now,life),d=new Date();d.setDate(d.getDate()+e.diff(now,end)+1);got=make(now,e.add(end,1),'all');F.off+=d.getTime()-Date.now();
  }else for(const lf of[life,'year']){                  // the lifetime must not run out before today; a year always fits
    let span=60;while(span>0&&e.lifeEnd(e.add(now,-span),lf)<=e.add(now,1))span--;
    const start=e.add(now,-span);rule.life=lf;
    for(let g=span;g>=0&&!got;g--){const S=make(start,e.add(start,g),'all');
      const r=e.run(S,Date.now(),now),s=r.pet?r.pet.status:r.waiting&&r.waiting.cause==='neglect'?'dead':'';if(s===want)got=S;}
    if(got)break;}
  if(!got)return a.toast('these habits can\u2019t reach that in 60 days');
  keep();a.S=got;a.L.last='';a.still();a.save();
}
const btn=(k,v,t)=>`<button data-act="lab" data-k="${k}" data-v="${v}">${t}</button>`,chip=(k,v,t)=>`<button data-act="lab" data-k="${k}" data-v="${v}" aria-pressed="${F[k]===v}">${t}</button>`;
const sel=(k,l,o)=>`<label>${l} <select data-lab="${k}">${o.map(x=>`<option value="${x}" ${F[k]===x?'selected':''}>${x||'as it is'}</option>`).join('')}</select></label>`;
function html(){
  if(!on)return '';const p=A().R&&A().R.pet,d=new Date();
  const facts=p?[['status',p.status],['age',p.age+' of '+(E().diff(p.start,p.end)+1)+' days'],['food / happy',p.feed+' / '+p.play],['days on empty',p.empty],['days sick',p.sickDays],['days gone',p.awayDays+(p.status==='away'?`, ${p.backGood} good`:'')],['care mistakes',p.mistakes],['done overall',Math.round(p.rates.overall*100)+'%'],['colour',p.colour.why||p.colour.mode]]:[];
  return `<section id="lab" aria-label="test mode"><div class="labtop"><b>test mode</b><button class="link" data-act="lab" data-k="leave">leave</button></div>
  <p>${d.toDateString()}, ${d.toTimeString().slice(0,5)}. Your real pet is untouched.</p>
  <h4>skip ahead</h4><div class="chips">${btn('skip',36e5,'1 hour')}${btn('skip',DAY,'1 day')}${btn('skip',7*DAY,'1 week')}${btn('skip',28*DAY,'4 weeks')}${btn('night',1,'bedtime')}</div>
  <h4>habits done on skipped days</h4><div class="chips">${chip('fill','all','all')}${chip('fill','half','about half')}${chip('fill','none','none')}</div>
  <h4>jump to</h4><div class="chips">${btn('stage','egg','egg')}${btn('stage','ok','healthy')}${btn('stage','sick','sick')}${btn('stage','away','left')}${btn('stage','dead','dead')}${btn('stage','retired','retired')}</div>
  <h4>dress up</h4><div class="labsel">${sel('form','body',FORMS)}${sel('pose','pose',POSES)}${sel('mo','up to',['',...root.Moments.KINDS,'visit','birthday','tree','fireworks','lantern','blossom','boat','moon','pumpkin','turkey','hearts'])}</div>
  <div class="chips" style="margin-top:10px">${btn('poop',1,'make a mess')}${btn('card',1,'a postcard')}${root.desk?btn('say',1,'speech bubble'):''}${btn('fresh',1,'start fresh')}</div>
  ${facts.length?`<details ${F.open?'open':''}><summary>what the pet is thinking</summary><table>${facts.map(x=>`<tr><td>${x[0]}</td><td>${A().esc(x[1])}</td></tr>`).join('')}</table></details>`:''}</section>`;
}
function act(b){const{k,v}=b.dataset,a=A();
  if(k==='leave')return leave();
  if(k==='fresh')return enter(false);
  if(k==='skip')return skip(+v);if(k==='stage')return stage(v);
  if(k==='night'){const d=new Date(),h=d.getHours();d.setHours(23,30,0,0);if(h>=23)d.setDate(d.getDate()+1);F.off+=Math.max(0,d.getTime()-Date.now());keep();a.still();return a.refresh();}
  if(k==='say'){F.say=Date.now()+8000;keep();return a.refresh();}
  if(k==='card'){F.card=F.card?0:1;a.L.card=null;keep();a.still();return a.refresh();}
  if(k==='poop'){F.mess=F.mess?0:1;keep();a.still();return a.refresh();}
  F[k]=v;keep();a.refresh();}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.lab;if(k){F[k]=e.target.value;keep();A().still();A().refresh();document.querySelector(`[data-lab=${k}]`)?.focus();}});
document.addEventListener('toggle',e=>{if(on&&e.target.closest&&e.target.closest('#lab')){F.open=e.target.open;keep();}},true);
/* cosmetic only: changes what is drawn, never the log */
function dress(R){if(!on||!R||!R.pet||R.soon)return;const p=R.pet;if(F.form){p.form=F.form;p.dressed=true;}if(F.card&&!p.cards.some(c=>c.d===R.today))p.cards.push({d:R.today,s:(F.off>>>20)%Cards.N,what:'a walk'});if(F.mess&&p.status==='ok')p.poops=[{d:R.today,clean:null},...p.poops];}
root.Lab={on,enter,leave,html,act,dress,key:k=>on?({hatch_state_v1:'hatch_test_state',hatch_local:'hatch_test_local',hatch_before_reset:'hatch_test_before'})[k]:k,
  get pose(){return on&&F.pose||'';},get mo(){return on&&F.mo||'';},get say(){return on&&F.say>Date.now()?'hello!':null;}};
})(window);
