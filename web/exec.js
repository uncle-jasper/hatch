/* executive mode: a plain habit list over the same habits, on this device only. the pet lives on underneath, and the only trace of it is
   the quiet line that clears a mess */
(function(root){
'use strict';
const A=root.App,E=A.E,X=A.x,esc=A.esc,$=s=>document.querySelector(s),DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const CK='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.6 12 13 4.8"/></svg>',b=(a,t,x='')=>`<button data-act="${a}" ${x}>${t}</button>`;
let was='',base=null,prev=null,rose=false;const still=matchMedia('(prefers-reduced-motion:reduce)');
/* everything one row needs to know, in plain words */
function row(h,d){
  const S=A.S,R=A.R,ix=R.ix||{},e=E.entry(h,d),wk=E.isWeekly(e)?E.weekOf(S,ix,h,e,d):null,ms=E.msOn(S,ix,h,d),timed=e.log==='timer',hit=E.doneOn(S,ix,h,e,d);
  const done=e.freq==='total'||e.freq==='month'?wk.met:hit,off=X.resting(h,d),T=X.T(),run=!X.view()&&T.hid===h.id,far=run&&!A.S.active.hid&&!X.both(h.id),log=S.logs[h.id+'|'+d];
  const need=timed?e.minutes*6e4:0,got=e.freq==='total'?wk.ms:ms,v=need?Math.min(100,Math.round(got/need*100)):0;
  let t=e.freq==='total'?`${A.dur(wk.ms)} of ${A.dur(wk.need)}`:timed?`${A.dur(ms)} of ${A.dur(need)}`+(wk?`, ${wk.hits} of ${wk.need} days`:''):e.freq==='month'?'':wk?`${wk.hits} of ${wk.need}`:done&&log&&log.act||'';
  if(run)t='';
  return{h,e,done,off,g:X.groupOf(h,d),run,far,timed,v,t,counts:done||!!(wk&&wk.met)};
}
function rowHtml(r){
  const id=esc(r.h.id),n=esc(r.h.name),x=`data-h="${id}"`;
  const c=!r.timed?b('check',r.done?CK:'',`class="c" ${x} aria-pressed="${r.done}" aria-label="${n}"`)
    :r.run?b(r.far?'intick':'timer',r.done?CK:'<b></b>',`class="c${r.done?'':' p go'}" ${x} style="--v:${r.v}" aria-label="Stop ${n}"`)
    :r.done?b('time',CK,`class="c" ${x} aria-label="${n}, done. Edit the time"`):X.view()?b('time','<b></b>',`class="c p add" ${x} style="--v:${r.v}" aria-label="Add time to ${n}"`)
    :b('timer','<b></b>',`class="c p" ${x} style="--v:${r.v}" aria-label="Start ${n}"`);
  return `<div class="r${r.done?' on':''}${r.off?' rest':''}">${c}<button class="n" data-act="${r.timed?'time':'check'}" ${x} ${r.timed?'':'tabindex="-1"'}><span>${n}</span><small>${esc(r.t)}</small></button></div>`;
}
function paint(){
  const el=$('#plain'),S=A.S,R=A.R,d=X.vday(),v=X.view(),rs=X.shown().map(h=>row(h,d)),of=g=>rs.filter(r=>r.g===g),live=rs.filter(r=>!r.off),due=of('day').length?of('day'):live,n=due.filter(r=>r.counts).length,p=R.pet,run=X.running(),max=X.maxBack();
  const note=X.cover()?null:A.update?['An update is ready','setup','Open']:p&&p.paused&&!R.soon?['Paused','pause','Resume']:p&&p.poops.length?['1 thing to clear','tidy','Clear']:!p&&R.waiting?['Something is waiting','newegg','Open']:Sync.err?[Sync.err,'setup','Settings']:null;
  const card=!run||v?'':`<div class="w"><div><div class="now"><div><div class="k">${esc(run.h.name)}</div><div class="big" role="timer"></div></div>${S.active.hid||X.both(run.h.id)?b('timer','',`class="stop" data-h="${esc(run.h.id)}" aria-label="Stop"`):''}${run.need?'<div class="g"><div class="b"><i></i></div><p><span class="so"></span><b class="left"></b></p></div>':''}</div></div></div>`;
  const sub=`${v?(v===1?'Yesterday':E.nice(d))+(due.length?', ':''):''}${R.soon?`Starts ${E.nice(p.start)}`:due.length?`${n} of ${due.length} done`:v?'':rs.length?'Nothing due today':''}`;
  const h=`<header><div><h1>${DAY[E.dow(d)]}</h1><p>${X.cover()?'Updating...':sub}</p></div>${max?`<nav>${b('day','\u2039',`data-v="${v+1}" aria-label="Day before" ${v<max?'':'disabled'}`)}${b('day','\u203a',`data-v="${v-1}" aria-label="Day after" ${v?'':'disabled'}`)}</nav>`:''}</header>
  ${due.length?`<div class="bar"><i style="width:${Math.round(n/due.length*100)}%"></i></div>`:''}${card}<div class="rs">${of('day').map(rowHtml).join('')||(rs.length?'':'<p class="dim">No habits yet. Add one in Settings.</p>')}</div>${[['week',v?'That week':'This week'],['month',v?'That month':'This month'],['off',v?'Not due that day':'Not due today']].map(([g,t])=>of(g).length?`<h4>${t}</h4><div class="rs">${of(g).map(rowHtml).join('')}</div>`:'').join('')}
  ${note?`<div class="note"><span>${esc(note[0])}</span>${b(note[1],note[2],'class="do"')}</div>`:''}<footer>${b('progress','Progress')}${b('setup','Settings')}</footer>`;
  base=card?{ms:run.ms,run:run.run,need:run.need}:null;
  const at={d,v,n,len:due.length,done:new Set(rs.filter(r=>r.done).map(r=>r.h.id)),card:card?run.h.id:''},old=prev&&prev.d===d&&prev.v===v?prev:null,gone=old&&old.card&&!card&&!still.matches?el.querySelector('.w:not(.bye)'):null;prev=at;rose=!!old&&at.len>0&&old.n<at.len&&n===at.len;
  if(h!==was){                                          // only what changed is drawn, and the keyboard stays where it was
    was=h;const f=document.activeElement,k=f&&el.contains(f)&&[f.dataset.act,f.dataset.h,f.className];el.innerHTML=h;
    if(old)moves(el,old,at,gone);
    if(k)([...el.querySelectorAll(`[data-act="${k[0]}"]`)].find(x=>x.dataset.h===k[1]&&x.className.split(' ')[0]===k[2].split(' ')[0])||(k[1]&&el.querySelector(`[data-h="${CSS.escape(k[1])}"]`))||{focus(){}}).focus({preventScroll:true});
  }
  tick();
}
/* the little movements: a circle that fills, a ripple for the one that finishes the day, the bar, and the timer's card coming and going */
function moves(el,old,at,gone){
  for(const id of at.done)if(!old.done.has(id)){const r=el.querySelector(`.c[data-h="${CSS.escape(id)}"]`);if(r)r.parentNode.classList.add('hit',...(rose?['last']:[]));}
  const i=el.querySelector('.bar i');if(i&&old.len&&old.n!==at.n){const w=i.style.width;i.style.width=Math.round(old.n/old.len*100)+'%';void i.offsetWidth;i.style.width=w;}
  if(at.card&&!old.card)el.querySelector('.w').classList.add('open');
  if(gone){gone.classList.remove('open');gone.classList.add('bye');gone.inert=true;gone.onanimationend=e=>{if(e.target===gone)gone.remove();};el.querySelector('.rs').before(gone);}
}
function tick(){
  const big=$('#plain .big');if(!big||!base)return;const run=Date.now()-X.T().start,s=Math.max(0,Math.floor(run/1000)),two=n=>String(n).padStart(2,'0'),h=Math.floor(s/3600),put=(q,t)=>{const e=$('#plain '+q);if(e&&e.textContent!==t)e.textContent=t;};
  big.textContent=h?`${h}:${two(Math.floor(s/60)%60)}:${two(s%60)}`:`${Math.floor(s/60)}:${two(s%60)}`;if(!base.need)return;
  const ms=base.ms+run-base.run,left=base.need-ms;put('.so',`${A.dur(ms)} of ${A.dur(base.need)}`);put('.left',left>0?`${A.dur(Math.ceil(left/6e4)*6e4)} to go`:'Target met');
  const w=Math.min(100,ms/base.need*100).toFixed(1)+'%',i=$('#plain .g i');if(i.style.width!==w)i.style.width=w;
}
setInterval(()=>{if(A.plain&&base&&X.vis())tick();},1000);
root.Exec={paint,rose:()=>rose,wipe(){was='';base=null;prev=null;rose=false;$('#plain').textContent='';}};
})(window);
