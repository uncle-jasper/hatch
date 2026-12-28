/* hatch setup: first run, the habit editor, look, sync and files */
(function(root){
'use strict';
const Lab=root.Lab||{on:false,none:true},A=root.App,E=A.E,SP=A.SP,esc=A.esc,$=s=>document.querySelector(s),act=A.act;
const DAYS=[[1,'Mon'],[2,'Tue'],[3,'Wed'],[4,'Thu'],[5,'Fri'],[6,'Sat'],[0,'Sun']];
const SWATCH=['#f2a65a','#ef7d6b','#ee86ab','#b88be0','#7f9cea','#6fc3dd','#6fc79a','#b8cf5a','#f1cf4d','#d9d4c5'];
const chip=(k,v,label,on,extra='')=>`<button type="button" data-act="pick" data-k="${k}" data-v="${esc(v)}" aria-pressed="${!!on}" ${extra}>${esc(label)}</button>`;
const freqText=e=>e.freq==='daily'?'every day':e.freq==='days'?DAYS.filter(d=>e.days.includes(d[0])).map(d=>d[1]).join(' '):e.freq==='times'?`${e.times}x a week`:e.freq==='month'?'once a month':`${A.dur(e.minutes*6e4)} a week${e.only?' ('+DAYS.filter(d=>e.only.includes(d[0])).map(d=>d[1]).join(' ')+')':''}`;
const roleText={feed:'feeds it',play:'plays with it',meal:'big meal'};
const describe=e=>`${freqText(e)}${e.log==='timer'&&e.freq!=='total'?', '+e.minutes+' min':''}, ${e.freq==='month'?'feast':roleText[e.role]}`;
const keepScroll=fn=>{const c=$('#card'),y=c.scrollTop;fn();c.scrollTop=y;};

/* ---------- the rules in plain words. numbers come from the engine, so they can't drift apart ---------- */
const NUM=['no','one','two','three','four','five','six','seven','eight','nine','ten'],num=n=>NUM[n]||String(n),many=(n,w)=>`${num(n)} ${w}${n===1?'':'s'}`,cap=t=>t[0].toUpperCase()+t.slice(1);
const rulesFor=d=>E.RULES[E.RV][d]||E.RULES[E.RV].classic,diffNow=()=>W?W.diff:(([...((A.S.settings||{}).rules||[])].pop())||{}).diff||'classic';
const pc=x=>Math.round(x*100)+'%',frac=n=>n===1.5?'1\u00bd':String(n),heartsOf=n=>n===1.5?'a heart and a half':n===1?'a heart':num(n)+' hearts';
const PART={0:'',.25:'quarter',.5:'half',.75:'three quarters'},hearts=x=>{const n=Math.floor(x),f=x-n;return!n?f===.25?'a quarter of a heart':f===.5?'half a heart':'three quarters of a heart':!f?n===1?'a heart':num(n)+' hearts':n===1?`a heart and ${f===.75?'three quarters':'a '+PART[f]}`:`${num(n)} and ${f===.75?'three quarter':'a '+PART[f]} hearts`;};
function howHtml(d){const r=rulesFor(d),job=(k,t,x)=>`<div class="job"><i data-role="${k}"></i><span><b>${t}</b><br><span class="dim">${x}</span></span></div>`;
  const more=(t,x)=>`<h3>${t}</h3>${x.map(y=>`<p>${y}</p>`).join('')}`;
  return `<p>Do the real thing, then check it off here. That's all it lives on.</p>
  ${job('feed','feeds it','Everyday habits. They fill the food hearts.')}${job('play','plays with it','Everyday habits. They fill the happy hearts.')}${job('meal','big meal','A weekly goal of an hour or more. Adds to both rows.')}${job('feast','feast','Something big you finish once a month. Fills every heart.')}
  <h3>every night</h3><p>Do most of what was due and the hearts go up. About ${pc(r.even)} of it keeps them steady. Do nothing and they drop.</p>
  <h3>looking after it</h3><p>It makes a mess after it eats. Clean it with one tap. Let the hearts run empty for days and it gets sick, then packs a bag. A few good days bring it home.</p>
  <h3>when life gets in the way</h3><p>You can log up to a week back. Sick or traveling? <b>Pause</b>, in setup, freezes everything.</p>
  <details class="more"><summary>the finer points</summary>
  ${more('hearts',[`A full day adds ${heartsOf(r.gain)} to a row, and an empty one takes ${heartsOf(r.loss)}. Anything in between counts for something, in quarters. A day with nothing scheduled changes nothing.`,`Bigger habits count for more: timed ones go by their minutes, and for the rest you choose. Half of a timed habit counts as half.`,`On the hearts screen, whatever blinks is what you'd lose tonight.`])}
  ${more('big goals',[`Weekly and monthly goals count by size. An hour or more, once or twice a week, is a big meal. Something big once a month is a feast. Anything smaller feeds it or plays with it, from ${hearts(E.worth({freq:'times',times:1,log:'check',effort:1,role:'feed'},r).gain)} up.`,`A big meal adds between ${hearts(E.worth({freq:'total',minutes:60,log:'timer',role:'meal'},r).gain)} and ${hearts(E.worth({freq:'total',minutes:180,log:'timer',role:'meal'},r).gain)} to each row. Three hours a week earns the most. Fall short and it costs about half of that on Sunday night, less if you got halfway. After a feast, a missed day can\u2019t cost any hearts for ${many(r.feastDays,'more day')}.`,`Shrug the same goal off twice running, or leave a daily habit untouched for two weeks, and the last heart stays empty until you pick it up again.`])}
  ${more('getting sick, and better',[`${cap(many(r.sickAfter,'day'))} with an empty row makes it sick, and so do ${num(r.messSick)} messes at once. A day with about ${pc(r.enough)} of the effort cures it, and so does a big meal. A mess left past the end of the next day costs a happy heart.`,`After ${many(r.leaveAfter,'more day')} it leaves. ${cap(many(r.backDays,'good day'))} bring it home. ${cap(num(r.backWindow))} days with nothing done at all and it's gone, and a new egg is waiting.`])}
  ${more('growing up',['The kind of habit you keep best decides who it becomes, and that\u2019s looked at again every month. The bar under the hearts is its age. When it\u2019s full, it retires to your album.'])}
  </details>`;}
act.how=()=>A.sheet(`<h2>how it works</h2>${howHtml(W?W.diff:diffNow())}<div class="btns"><button class="go" data-act="${W?'wstay':'setup'}">back</button></div>`,{full:true,lock:!!W});act.wstay=()=>drawWiz();
function roleHelp(h){const r=rulesFor(diffNow()),row=h.role==='play'?'happy':'food',day=h.freq==='daily'||h.freq==='days';
  if(!day){const e=E.cleanEntry(h,A.today()),v=E.worth(e,r),n=v.job==='play'?'happy':'food';
    if(v.feast)return `For the big thing you finish once a month. Check it off on the day, and every heart fills up. For ${many(r.feastDays,'more day')}, a missed day can\u2019t cost any. Miss the month and each row loses ${hearts(v.loss)}.`;
    if(v.job==='meal')return `Reaching it adds ${hearts(v.gain)} to each row. Missing it costs each ${hearts(v.loss)}, or ${hearts(v.near)} from halfway.`;
    const small=h.role==='meal'?`It\u2019s too small for a ${h.freq==='month'?'feast':'big meal'}, so it goes to the ${n} hearts. `:'';
    return small+(h.freq==='times'?`Each time adds ${hearts(v.gain)} to the ${n} row. Each one missed costs ${hearts(v.loss)}.`:`It adds ${hearts(v.gain)} to the ${n} row. Missing it costs ${hearts(v.loss)}.`);}
  return `Fills the ${row} hearts. If nothing that ${h.role==='play'?'plays with':'feeds'} it gets done that day, the row loses ${heartsOf(r.loss)}.`;}
const FREQHELP={daily:'',days:'Only expected on these days.',times:'Any days you like, by Sunday.',total:'In one long session or several.',month:'Any day of the month. The first part month can\u2019t be missed.'};

/* ---------- habit editor. h is a flat draft; done(h) saves, gone() removes ---------- */
let ed=null;
function edit(h,done,gone,cancel){ed={set:new Set(),why:'',h:{name:'',acts:[],log:'check',freq:'daily',days:[1,2,3,4,5],times:3,minutes:30,role:'feed',kind:'mind',remind:'',link:null,...h},done,gone,cancel,isNew:!h};drawEdit();$(ed.h.link?'#h-tick':'#h-name').focus({preventScroll:true});}
function pull(){if(!ed)return;const h=ed.h;if($('#h-remind'))h.remind=$('#h-remind').value;if($('#h-acts'))h.acts=$('#h-acts').value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,8);if(!$('#h-name'))return;h.name=$('#h-name').value;
  if($('#h-min'))h.minutes=Math.max(1,Math.round(+$('#h-min').value||30));if($('#h-times'))h.times=+$('#h-times').value;
  }
/* the name stays put while everything below it is redrawn, so typing is never interrupted */
function drawEdit(err){
  const h=ed.h;if(h.link)return drawLinked(err);settle(h);const goals=Sync.on?Sync.tickGoals():null;
  A.sheet(`<h2>${ed.isNew?'new habit':'edit habit'}</h2>${err?`<p class="err">${esc(err)}</p>`:''}
  ${tickPick(goals)}<label class="f" for="h-name">Name</label><input type="text" id="h-name" maxlength="40" autocomplete="off" value="${esc(h.name)}"><div id="hint" class="petonly" aria-live="polite">${hintHtml()}</div>
  <div id="rest">${restHtml()}</div>
  <div class="btns">${ed.gone?'<button class="bad" data-act="edgone">'+(W?'remove':'retire')+'</button>':''}<button data-act="edcancel">cancel</button><button class="go" data-act="edsave">save</button></div>`,{lock:true,full:true,keep:!!err});
}
function settle(h){const wk=['times','total','month'].includes(h.freq);if(h.freq==='month')h.log='check';else if(h.freq==='total')h.log='timer';if(h.auto)h.role=E.cleanEntry(h,A.today()).role;else if(h.role==='meal'&&!wk)h.role=h.kind==='body'?'play':'feed';}   // a job nobody picked follows the size
const rolesOf=h=>h.freq==='daily'||h.freq==='days'?['feed','play']:['feed','play','meal'];
function restHtml(){const h=ed.h,roles=rolesOf(h);
  return `<label class="f">How often</label><div class="chips">${[['daily','every day'],['days','certain days'],['times','times a week'],['total','hours a week'],['month','once a month']].map(x=>chip('freq',x[0],x[1],h.freq===x[0])).join('')}</div>${FREQHELP[h.freq]?`<p class="dim">${FREQHELP[h.freq]}</p>`:''}
  ${h.freq==='days'?`<div class="chips" style="margin-top:10px">${DAYS.map(d=>chip('dow',d[0],d[1],h.days.includes(d[0]))).join('')}</div>`:''}
  ${h.freq==='times'?`<label class="f" for="h-times">Times a week</label><select id="h-times">${[1,2,3,4,5,6,7].map(n=>`<option ${n===h.times?'selected':''}>${n}</option>`).join('')}</select>`:''}
  ${h.freq!=='total'&&h.freq!=='month'?`<label class="f">How you log it</label><div class="chips">${chip('log','check','check it off',h.log==='check')}${chip('log','timer','time it',h.log==='timer')}</div>`:''}
  ${h.log==='timer'?`<label class="f" for="h-min">Minutes ${h.freq==='total'?'a week':'each time'}</label><input type="number" id="h-min" min="1" max="10080" inputmode="numeric" value="${h.minutes}"><p class="dim" id="atleast">${atLeast(h)}</p>`:''}<div id="big" class="petonly" aria-live="polite">${bigHtml()}</div>${sizeHtml(h)}
  <div class="petonly"><label class="f">What it does for the pet</label><div class="chips">${roles.map(r=>chip('role',r,h.freq==='month'&&r==='meal'?'feast':roleText[r],h.role===r)).join('')}</div>
  <p class="dim" id="rolehelp">${roleHelp(h)}</p>${h.freq==='daily'||h.freq==='days'?'<p class="dim">For a big meal or a feast, make it weekly or monthly.</p>':''}
  <label class="f">What kind of habit is it?</label><div class="chips">${E.KINDS.map(k=>chip('kind',k,k,h.kind===k)).join('')}</div><p class="dim">Shapes who it grows up to be. Home is chores, admin and people.</p></div>
  ${actsHtml(h)}
  <label class="f" for="h-remind">Desktop reminder (optional)</label><input type="time" id="h-remind" value="${esc(h.remind||'')}">`;
}
/* an hour or more, on only a day or two a week: that's what big meals are for. it only suggests */
function bigger(){const h=ed&&ed.h;if(!h||h.link||h.log!=='timer'||h.role==='meal'||!(h.minutes>=60))return null;const n=h.freq==='days'?h.days.length:h.freq==='times'?h.times:0;if(n<1||n>2)return null;
  const all=W?W.habits:E.habits(A.S).map(x=>E.entry(x,A.today())).filter(Boolean);return all.filter(x=>x.role==='meal').length>=2?null:{freq:'total',log:'timer',role:'meal',minutes:h.minutes*n};}
const bigHtml=()=>{const b=bigger();return b?`<p class="dim">That's a big session. As ${A.dur(b.minutes*6e4)} a week it would be a big meal, and you could do it on any day. <button type="button" class="link" data-act="usebig">use this</button></p>`:'';};
act.usebig=()=>{pull();const b=bigger();if(!b)return;Object.assign(ed.h,b);for(const k in b)ed.set.add(k);fill();keepScroll(()=>drawEdit());$('[data-k=freq][data-v=total]')?.focus({preventScroll:true});};
/* only for things you check off: it asks which one, and progress counts them */
const actsHtml=h=>h.log==='check'?`<label class="f" for="h-acts">Any of these counts (optional)</label><input type="text" id="h-acts" autocomplete="off" placeholder="walk, run, strength" value="${esc(h.acts.join(', '))}"><p class="dim">It asks which one, and progress counts them.${h.link?' Only when you check it off here, not in tick.':''}</p>`:'';
/* a timed habit is a promise of time. its size comes from the minutes, so nobody has to pick one */
const sizeSay=h=>`That\u2019s ${['small','medium','big'][E.sizeOf(h)-1]} effort.`;
const atLeast=h=>h.freq==='total'?`Spend at least ${A.dur(h.minutes*6e4)} on it across the week.`:`Spend at least ${A.dur(h.minutes*6e4)} on it. ${sizeSay(h)}`;
const longer=h=>h.log==='check'&&h.freq==='times'&&h.times<=2&&sizeNow(h)===3&&!h.link?'<p class="dim">Longer than an hour? Time it to earn more.</p>':'';
const sizeNow=h=>h.effort||(h.freq==='month'||(h.freq==='times'&&h.role==='meal')?3:2);
/* how much an untimed habit takes out of you. timed ones go by their minutes */
const sizeHtml=h=>h.log==='check'?`<label class="f">How much effort does it take?</label><div class="chips">${[[1,'small'],[2,'medium'],[3,'big']].map(x=>chip('effort',x[0],x[1],sizeNow(h)===x[0])).join('')}</div><p class="dim">A few minutes, about half an hour, or ${h.freq==='daily'||h.freq==='days'?'45 minutes':'an hour'} and up. Hard things count as big.</p><div id="longer">${longer(h)}</div>`:'';
/* tick decides the name, days and target. here you only choose what it means for the pet */
const tickPick=(goals)=>!left()&&goals&&goals.length||ed.h.link?`<label class="f" for="h-tick">Follow a tick goal</label><select id="h-tick"><option value="">no, set it up here</option>${(goals||[]).map(g=>`<option value="${esc(g.id)}" ${ed.h.link&&ed.h.link.goalId===g.id?'selected':''}>${esc(g.name)}</option>`).join('')}${ed.h.link&&!(goals||[]).some(g=>g.id===ed.h.link.goalId)?`<option value="${esc(ed.h.link.goalId)}" selected>${esc(ed.h.name||'a tick goal')}</option>`:''}</select>`:'';
function drawLinked(err){
  const h=ed.h,v=Sync.preview(h.link.goalId,{role:h.role,kind:h.kind,effort:h.effort,...(h.auto?{auto:h.auto}:{pick:true})});if(v)for(const k of['name','log','freq','days','times','minutes','only','role'])if(v[k]!==undefined)h[k]=v[k];else if(k==='only')delete h.only;
  settle(h);const roles=rolesOf(h);
  A.sheet(`<h2>${ed.isNew?'new habit':'edit habit'}</h2>${err?`<p class="err">${esc(err)}</p>`:''}${tickPick(Sync.on?Sync.tickGoals():null)}
  <p>${esc(h.name)}: ${h.freq==='total'?'at least ':''}${esc(freqText(h))}${h.log==='timer'&&h.freq!=='total'?`, at least ${h.minutes} min. ${sizeSay(h)}`:'.'}</p><p class="dim">tick decides the name, days and target. ${ed.isNew||!bothOn()?'Time and check-offs in tick feed the pet.':'Check-offs and time go both ways.'}</p>${sizeHtml(h)}
  <div class="petonly">${ed.isNew&&ed.why?`<p class="dim"><b>${esc(ed.why)}</b> Change anything that doesn't fit.</p>`:''}<label class="f">What it does for the pet</label><div class="chips">${roles.map(r=>chip('role',r,roleText[r],h.role===r)).join('')}</div><p class="dim">${roleHelp(h)}</p>
  <label class="f">What kind of habit is it?</label><div class="chips">${E.KINDS.map(k=>chip('kind',k,k,h.kind===k)).join('')}</div><p class="dim">Shapes who it grows up to be. Home is chores, admin and people.</p></div>
  ${actsHtml(h)}
  <label class="f" for="h-remind">Desktop reminder (optional)</label><input type="time" id="h-remind" value="${esc(h.remind||'')}">
  <div class="btns">${ed.gone?'<button class="bad" data-act="edgone">retire</button>':''}<button data-act="edcancel">cancel</button><button class="go" data-act="edsave">save</button></div>`,{lock:true,full:true,keep:!!err});
}
document.addEventListener('change',e=>{if(e.target.id!=='h-tick'||!ed)return;const v=e.target.value,h=ed.h;pull();
  if(!v){h.link=null;delete h.only;}
  else{const g=(Sync.tickGoals()||[]).find(x=>x.id===v),t=A.today(),was=h.link&&h.link.goalId===v;if(!was){h.link={app:'tick',goalId:v,from:t,follow:t,looks:[]};if(ed.isNew&&g){const s=forGoal(g,listed());h.kind=s.kind;h.role=s.role;h.effort=s.effort;h.auto=s.auto;h.name=g.name;ed.why=whyOf(s);}}}
  keepScroll(()=>drawEdit());$('#h-tick').focus({preventScroll:true});});
/* a new habit comes filled in with the best guess, and why. anything you've chosen yourself is left alone */
const listed=()=>W?W.habits:E.habits(A.S).map(h=>E.entry(h,A.today())).filter(Boolean);
function fill(){if(!ed||!ed.isNew||ed.h.link)return;const h=ed.h,f={};for(const k of ed.set)f[k]=h[k];const g=guess.judge(h.name,f,listed());ed.why='';if(!g)return;
  for(const k of['freq','log','role','kind','days','times','minutes','effort'])if(!ed.set.has(k)&&(g[k]!==undefined||k==='effort'))h[k]=g[k];
  h.auto=ed.set.has('role')?undefined:g.auto;settle(h);if(g.role===h.role&&g.freq===h.freq)ed.why=whyOf(g,ed.set.has('effort'));}
/* when it doesn't know the habit it says what it assumed, so a wrong guess is easy to spot */
const whyOf=(g,own)=>g.sure||!g.why?g.why:'I don\u2019t know this one'+(g.log!=='check'||own?'. '+g.why:`, so I\u2019ve guessed ${['small','medium','big'][g.effort-1]} effort. ${g.freq==='month'?'Set it to big for a feast.':'Set the effort and what it does below.'}`);
const hintHtml=()=>ed.isNew?ed.why?`<p class="dim"><b>${esc(ed.why)}</b> Change anything that doesn't fit.</p>`:'<p class="dim">Give it a name, and the rest fills in with a suggestion.</p>':'';
function refill(all){pull();fill();$('#hint').innerHTML=hintHtml();if(all)return void($('#rest').innerHTML=restHtml());
  const h=ed.h;document.querySelectorAll('#rest [data-k=role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===h.role)));$('#rolehelp').textContent=roleHelp(h);document.querySelectorAll('#rest [data-k=effort]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===sizeNow(h))));$('#big').innerHTML=bigHtml();if($('#atleast'))$('#atleast').textContent=atLeast(h);if($('#longer'))$('#longer').innerHTML=longer(h);}
document.addEventListener('input',e=>{if(!ed||ed.h.link)return;const k={'h-name':'name','h-min':'minutes','h-times':'times'}[e.target.id];if(!k)return;if(k!=='name'){ed.set.add(k);pull();settle(ed.h);}refill(k==='name'&&ed.isNew);});
act.pick=b=>{const{k,v}=b.dataset;
  if(pickers[k])return pickers[k](v);
  pull();const h=ed.h;if(k==='dow'){const n=+v;h.days=h.days.includes(n)?h.days.filter(x=>x!==n):[...h.days,n];}else h[k]=k==='effort'?+v:v;ed.set.add(k==='dow'?'days':k);if(k==='log'&&v==='check')ed.set.delete('minutes');if(k==='role')delete h.auto;
  if(k==='freq'&&v==='total'&&h.minutes<60&&!ed.set.has('minutes'))h.minutes=120;if(k==='freq'&&!ed.isNew&&!h.auto&&!ed.set.has('role')&&h.role!=='meal')h.auto=h.role;fill();
  keepScroll(()=>{drawEdit();});$(`[data-k="${k}"][data-v="${v}"]`)?.focus({preventScroll:true});};
act.edsave=()=>{pull();const h=ed.h;h.name=h.name.trim();if(!h.name)return drawEdit('Give it a name.');if(h.freq==='days'&&!h.days.length)return drawEdit('Pick at least one day.');if(h.link){const t=A.today(),l=h.link,a=(l.looks||[]).filter(x=>x.from<t),p=a.at(-1),lk=lookOf(h,t,ed.set.has('role')||!!(p&&p.pick));h.link={...l,looks:p&&JSON.stringify({...p,from:t})===JSON.stringify(lk)?a:[...a,lk]};}else delete h.only;const f=ed.done;ed=null;f(h);};
const lookOf=(h,from,pick=true)=>({from,role:h.role,kind:h.kind,...(h.effort?{effort:h.effort}:{}),...(h.auto?{auto:h.auto}:pick?{pick:true}:{})});   // what it means for the pet, and whether that was picked
act.edcancel=()=>{const f=ed.cancel;ed=null;f();};
act.edgone=()=>{const f=ed.gone;ed=null;f();};
const nudge=es=>{const t=E.nudge(es);return t?`<p class="dim nudge">${esc(t)}</p>`:'';};
const flat=h=>{const e=E.entry(h,A.today())||h.history[h.history.length-1];return{name:h.name,acts:[...h.acts],remind:h.remind||'',link:h.link||null,...e,days:e.days||[1,2,3,4,5],times:e.times||3,minutes:e.minutes||30};};
function putHabit(id,h,from){                           // a change starts today. days already lived keep the old rules
  const S=A.S,o=S.habits[id],n=E.cleanEntry({...h,from,on:true},from);
  const hist=o?[...o.history.filter(x=>x.from<from),n]:[n];
  S.habits[id]={...(o||{id,created:from,order:Object.keys(S.habits).length}),name:h.name,acts:h.acts,remind:h.remind||null,link:h.link||null,history:hist,updatedAt:A.nx(o)};
}

/* ---------- shared pickers ---------- */
const pickers={};
const sw=(k,v,c,on,label)=>`<button type="button" class="sw" style="--c:${c}" data-act="pick" data-k="${k}" data-v="${esc(v)}" aria-pressed="${!!on}" aria-label="${esc(label||v)}" title="${esc(label||v)}"></button>`;
const PM=[['classic','classic LCD'],['pick','I choose'],['random','surprise me'],['earned','earned']];
const PMT={classic:'Plain ink, like the original.',pick:'',random:'Every egg gets its own color.',earned:'Hue from your strongest kind of habit, richness from how much you got done in the last four weeks. Gold at 95%.'};
function lookHtml(k){return `<label class="f">Frame</label><div class="chips">${chip('frame','egg','plastic egg',k.frame!=='screen')}${chip('frame','screen','just the screen',k.frame==='screen')}</div>
  <label class="f">${k.frame==='screen'?'Background':'Egg'} color</label><div class="chips">${Object.entries(A.SHELLS).map(([n,c])=>sw('shell',n,c,k.shell===n)).join('')}<label class="sr"><input type="color" data-c="shell" aria-label="any shell color" value="${/^#/.test(k.shell)?k.shell:A.SHELLS[k.shell]||'#f08a4b'}"></label>${chip('shell','match','match the pet',k.shell==='match')}</div>
  <label class="f">Screen color</label><div class="chips">${Object.entries(A.TINTS).map(([n,t])=>sw('tint',n,t[0],k.tint===n)).join('')}</div>
  <label class="f">Unlit pixels</label><div class="chips">${chip('ghost','1','faintly visible',k.ghost)}${chip('ghost','','hidden',!k.ghost)}</div>
  <label class="f">Seasons</label><div class="chips">${chip('season','north','north',(k.season||'north')==='north')}${chip('season','south','south',k.season==='south')}${chip('season','off','off',k.season==='off')}</div><p class="dim">Which half of the world you\u2019re in, for a scarf in winter.</p>
  <label class="f">Holidays</label><div class="chips">${chip('holidays','1','on',k.holidays)}${chip('holidays','','off',!k.holidays)}</div><p class="dim">Small decorations, now and then.</p>
  <label class="f">Encouraging words</label><div class="chips">${chip('words','1','now and then',k.words!==false)}${chip('words','','off',k.words===false)}</div><p class="dim">Two or three a month, when there's something worth saying.</p>
  <label class="f">Pet color</label><div class="chips">${PM.map(x=>chip('petMode',x[0],x[1],k.petMode===x[0])).join('')}</div>${PMT[k.petMode]?`<p class="dim">${PMT[k.petMode]}</p>`:''}
  ${k.petMode==='pick'?`<div class="chips" style="margin-top:10px">${SWATCH.map(c=>sw('petColor',c,c,k.petColor===c)).join('')}<input type="color" data-c="petColor" aria-label="any pet color" value="${esc(k.petColor)}"></div>`:''}`;}
const DIFF=[['gentle','gentle','For finding your feet. Doing about 40% of the day keeps it steady.'],['classic','classic','For most people. About 60% keeps it steady. One bad week is fine, coasting isn\u2019t.'],['strict','strict','For when it comes easily. It takes about 70%, and a bad week can send it packing.']];
const STEADY=[['gentle','just getting started'],['classic','fairly steady'],['strict','very steady']];
const LIFES=[['month','a month'],['quarter','a quarter'],['year','a year']];
function setLook(k,v){if(W){W.look[k]=v;wizLook();}else{const S=A.S;S.settings={...S.settings,look:{...A.look(),[k]:v},updatedAt:A.nx(S.settings)};A.fit();A.save();A.mountIcons();A.refresh();}
  keepScroll(()=>W?drawWiz():A.plain?settings():lookSheet());$(`#card [data-k="${k}"][data-v="${CSS.escape(v===true?'1':v||'')}"]`)?.focus({preventScroll:true});}
for(const k of['ghost','holidays','words'])pickers[k]=v=>{if(W)wizPull();setLook(k,!!v);};
for(const k of['season','shell','tint','petMode','petColor','frame'])pickers[k]=v=>{if(W)wizPull();setLook(k,v);};
document.addEventListener('change',e=>{const c=e.target.dataset&&e.target.dataset.c;if(c){if(W)wizPull();setLook(c,e.target.value);}});
function wizLook(){A.S.settings.look={...A.look(),...W.look};A.fit();A.mountIcons();A.refresh();}

/* ---------- first run ---------- */
let W=null;const NAME=8,NAMED='What do you want to name your pet?',LONG=['How long should your pet stay with you?','After that it retires to your album, and there\u2019s a new egg.'];   // eight questions, the name comes last
function wizard(){W={step:0,how:Sync.on?'tick':'example',set:'everyday',skip:[],pick:null,habits:[],look:{...A.look()},sleep:{bed:'22:30',wake:'07:00',bedWe:'',wakeWe:''},name:'',start:A.today(),later:false,diff:'classic',life:'quarter',both:false};drawWiz();goalsNow();}
const pickRow=(a,i,on,name,sub,role)=>`<button class="row" data-act="${a}" data-i="${esc(i)}" aria-pressed="${on}"><span class="box" aria-hidden="true">${on?'\u2713':''}</span>${role?`<i data-role="${role}"></i>`:''}<span><b>${esc(name)}</b><br><small class="dim">${esc(sub)}</small></span></button>`;
/* a tick goal as a habit. it guesses the job and the kind from the name, and both can be changed */
const forGoal=(g,list)=>{const v=Sync.preview(g.id,{role:'feed',kind:'mind'})||{};return guess.judge(g.name,{freq:v.freq,log:v.log,days:v.days,times:v.times,minutes:v.minutes},list)||{role:'feed',kind:'mind',why:''};};
function fromGoal(g,list=[]){const s=forGoal(g,list),v=Sync.preview(g.id,{role:s.role,kind:s.kind,effort:s.effort,...(s.auto?{auto:s.auto}:{pick:true})});if(!v)return null;
  return{acts:[],remind:'',days:[1,2,3,4,5],times:3,minutes:30,...v,kind:s.kind,...(s.effort?{effort:s.effort}:{}),link:{app:'tick',goalId:g.id,from:A.today(),follow:A.today(),looks:[]}};}
/* the chosen ones are weighed together, in order, so the list comes out balanced */
const goalHabits=()=>{const l=[];return(Sync.tickGoals()||[]).map((g,i)=>{const h=fromGoal(g,l);if(h&&(W.pick?W.pick.includes(g.id):i<8))l.push(h);return h;}).filter(Boolean);},chosen=()=>{const l=goalHabits();return W.pick?l.filter(h=>W.pick.includes(h.link.goalId)):l.slice(0,8);};
function tickList(){const l=goalHabits(),on=new Set(chosen().map(h=>h.link.goalId));if(!l.length)return Sync.tickGoals()?'<p class="dim">There are no goals in tick to bring over.</p>':'<p class="dim">Looking for your tick goals. This needs a connection.</p>';
  return `<label class="f">Which ones? Up to eight</label>${l.map(h=>pickRow('wgoal',h.link.goalId,on.has(h.link.goalId),h.name,describe(W.both?h:{...h,only:undefined}),A.iconOf(h))).join('')}<p class="dim">Limits and things to avoid stay in tick.</p><h3>How do you want to use them?</h3>${[['','move to Hatch','They become Hatch habits. tick keeps its own copy.'],['1','use both apps','Check-offs and time show up in both. Names, days and targets stay in tick.']].map(x=>`<button class="opt" data-act="wboth" data-v="${x[0]}" aria-pressed="${W.both===!!x[0]}"><b>${x[1]}</b><span class="dim">${x[2]}</span></button>`).join('')}`;}
const fromStarter=id=>JSON.parse(JSON.stringify((Starters.find(s=>s.id===id)||{habits:[]}).habits)).map(h=>({acts:[],days:[1,2,3,4,5],times:3,minutes:30,remind:'',link:null,...h}));
function drawWiz(err){
  const e=err?`<p class="err">${esc(err)}</p>`:'',nav=(b,n)=>`<div class="btns">${b?'<button data-act="wback">back</button>':''}<button class="go" data-act="wnext">${n}</button></div>`,o={lock:true,full:true};
  if(W.step===0)return A.sheet(`<h1>hatch</h1><p>A small pet that lives off your habits. Do the thing, and it eats. Don't, and it notices.</p><button class="link" data-act="how">how it works</button>${e}
    <h3>Start with</h3>${[['tick','my tick goals',Sync.on?'bring over the ones you choose':'connect Dropbox first, further down'],['example','an example','a few sets to pick from and change'],['empty','nothing yet','add your own from scratch']].map(x=>`<button class="opt" data-act="whow" data-v="${x[0]}" aria-pressed="${W.how===x[0]}"><b>${x[1]}</b><span class="dim">${x[2]}</span></button>`).join('')}
    ${W.how==='example'?`<label class="f">Which one?</label><div class="chips">${Starters.map(s=>chip('wset',s.id,s.name,W.set===s.id)).join('')}</div>${fromStarter(W.set).map((h,i)=>pickRow('wskip',i,!W.skip.includes(i),h.name,describe(h),A.iconOf(h))).join('')}<p class="dim">Untick what you don't want. Everything can be changed on the next pages.</p>`:''}
    ${W.how==='tick'&&Sync.on?tickList():''}
    ${nav(0,'next')}<h3>Already have one?</h3><button class="link" data-act="connect">bring it from Dropbox</button><br><button class="link" data-act="wfile">open a setup file or backup</button>${Lab.none?'':Lab.on?'<br><button class="link" data-act="lab" data-k="leave">leave test mode</button>':'<h3>Just looking?</h3><button class="link" data-act="labgo">try it in test mode</button>'}`,o);
  const ask=(q,sub,body,n='next',x='')=>A.sheet(`<div class="steps" role="img" aria-label="question ${W.step} of ${NAME}">${Array.from({length:NAME},(_,i)=>`<i${i<W.step?' class="on"':''}></i>`).join('')}</div><h1>${q}</h1>${sub?`<p class="dim">${sub}</p>`:''}${e}${body}<div class="btns"><button data-act="wback">back</button>${x}<button class="go" data-act="wnext">${n}</button></div>`,o);
  if(W.step===1)return ask('What do you want to keep up?','Up to eight. You can change these any time.',`${W.habits.map((h,i)=>`<button class="row" data-act="whabit" data-i="${i}"><i data-role="${A.iconOf(h)}"></i><span><b>${esc(h.name)}</b><br><small class="dim">${esc(describe(h))}</small></span></button>`).join('')}
    ${W.habits.length<8?'<div class="btns"><button data-act="whabit" data-i="-1">add a habit</button></div>':''}${W.habits.length?nudge(W.habits):''}`);
  if(W.step===2)return ask('When do you sleep?','Your pet sleeps when you do.',sleepHtml(W.sleep));
  if(W.step===3)return ask('When is your birthday?','There may be cake.',bdayHtml(W.birthday),'next','<button data-act="nobday">skip</button>');
  if(W.step===4)return ask('How steady are you with habits?','This sets how forgiving your pet is. You can change it later.',`<div class="chips stack">${STEADY.map(x=>chip('wdiff',x[0],x[1],W.diff===x[0])).join('')}</div>`);
  if(W.step===5)return ask(LONG[0],LONG[1],lifeChips('wlife',W.life));
  if(W.step===6)return ask('When should it hatch?','',`<div class="chips">${chip('wday','','today',!W.later)}${chip('wday','1','another day',W.later)}</div>${W.later?`<label class="f" for="w-start">Day</label><input type="date" id="w-start" min="${A.today()}" value="${W.start}">`:''}`);
  if(W.step===7)return ask('Pick an egg','You can change the colors any time.',eggHtml(W.look));
  ask(NAMED,'',`<input type="text" id="w-name" aria-label="Name" maxlength="16" autocomplete="off" value="${esc(W.name)}">`,'start');$('#w-name').focus({preventScroll:true});
}
const sleepHtml=z=>`<div class="two"><div><label class="f" for="z-bed">Asleep by</label><input type="time" id="z-bed" value="${esc(z.bed||'22:30')}"></div><div><label class="f" for="z-wake">Up at</label><input type="time" id="z-wake" value="${esc(z.wake||'07:00')}"></div></div>
  <details class="we" ${z.bedWe||z.wakeWe?'open':''}><summary>different on weekends</summary><p class="dim">Friday and Saturday nights.</p><div class="two"><div><label class="f" for="z-bedWe">Asleep by</label><input type="time" id="z-bedWe" value="${esc(z.bedWe||'')}"></div><div><label class="f" for="z-wakeWe">Up at</label><input type="time" id="z-wakeWe" value="${esc(z.wakeWe||'')}"></div></div></details>`;
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const bdayHtml=b=>{const[m,d]=(b||'').split('-').map(Number);return `<div class="two"><div><label class="f" for="b-m">Month</label><select id="b-m"><option value="">not set</option>${MONTHS.map((x,i)=>`<option value="${i+1}" ${m===i+1?'selected':''}>${x}</option>`).join('')}</select></div><div><label class="f" for="b-d">Day</label><select id="b-d"><option value="">not set</option>${Array.from({length:31},(_,i)=>`<option ${d===i+1?'selected':''}>${i+1}</option>`).join('')}</select></div></div>`;};
const bdayRead=()=>{const m=+$('#b-m').value,d=+$('#b-d').value,z=n=>String(n).padStart(2,'0');return m&&d?z(m)+'-'+z(Math.min(d,[31,29,31,30,31,30,31,31,30,31,30,31][m-1])):'';};   // no 31st of june
const sleepRead=()=>Object.fromEntries(['bed','wake','bedWe','wakeWe'].map(k=>[k,$('#z-'+k).value]));
const lifeChips=(k,v)=>`<div class="chips stack">${LIFES.map(x=>chip(k,x[0],x[1],v===x[0])).join('')}</div>`;
const eggHtml=k=>`<label class="f">Egg</label><div class="chips">${Object.entries(A.SHELLS).map(([n,c])=>sw('shell',n,c,k.shell===n)).join('')}</div><label class="f">Screen</label><div class="chips">${Object.entries(A.TINTS).map(([n,t])=>sw('tint',n,t[0],k.tint===n)).join('')}</div>`;
/* every new egg asks two things again: how long, with the last answer ready, and a name */
let egg=null;
function drawEgg(err){const nav=(b,t,n)=>`<div class="btns"><button data-act="${b}">${t}</button><button class="go" data-act="${n}">next</button></div>`;
  if(!egg.named)return A.sheet(`<h2>${LONG[0]}</h2><p class="dim">${LONG[1]} Your habits stay the same.</p>${lifeChips('elife',egg.life)}${nav('close','not yet','eggnext')}`);
  A.sheet(`<h2>${NAMED}</h2>${err?`<p class="err">${esc(err)}</p>`:''}<input type="text" id="eggname" aria-label="Name" maxlength="16" autocomplete="off" value="${esc(egg.name)}">${nav('eggback','back','eggyes')}`);$('#eggname').focus();}
act.newegg=()=>{const r=A.S.settings.rules.at(-1);egg={life:r&&r.life||'quarter',name:'',named:false};drawEgg();};
pickers.elife=v=>{egg.life=v;drawEgg();$(`[data-k=elife][data-v=${v}]`).focus({preventScroll:true});};
act.eggnext=()=>{egg.named=true;drawEgg();};act.eggback=()=>{egg.name=$('#eggname').value;egg.named=false;drawEgg();};
act.eggyes=()=>{const n=egg.name=$('#eggname').value.trim();if(!n)return drawEgg('Give it a name.');
  sureName(n,()=>{const S=A.S,o=A.R.waiting,d=A.today(),start=o&&d<=o.ended?E.add(o.ended,1):d;setRule('life',egg.life);S.eggs[A.R.next]={start,name:n,updatedAt:Date.now()};egg=null;A.close();A.save();},()=>drawEgg());};
/* a name and a birthday are for good, so it asks once */
function sure(q,what,label,yes,no){A.sheet(`<h2>${esc(q)}</h2><p>${esc(what)}</p><div class="btns"><button data-act="unsure">go back</button><button class="go" data-act="sure">${esc(label)}</button></div>`,{lock:true});act.sure=yes;act.unsure=()=>no();$('[data-act=sure]').focus();}
const dayName=b=>{const[m,d]=b.split('-').map(Number);return MONTHS[m-1]+' '+d;};
const sureName=(n,yes,no,b)=>sure(`Are you sure you want to name your pet ${n}?`,b?`Your birthday is ${dayName(b)}. Neither can be changed later.`:'The name can\u2019t be changed later.','yes, '+n,yes,no);
function wizPull(){if($('#z-bed')){W.sleep=sleepRead();}if($('#b-m'))W.birthday=bdayRead();if($('#w-name'))W.name=$('#w-name').value;if($('#w-start'))W.start=$('#w-start').value||A.today();}
act.nobday=()=>{W.birthday='';W.step++;drawWiz();};pickers.wday=v=>{wizPull();W.later=!!v;W.start=v?E.add(A.today(),1):A.today();drawWiz();};pickers.wlife=v=>{wizPull();W.life=v;keepScroll(drawWiz);};pickers.wdiff=v=>{wizPull();W.diff=v;keepScroll(drawWiz);};
const refocus=q=>$('#card '+q)?.focus({preventScroll:true});
pickers.wset=v=>{W.set=v;W.skip=[];keepScroll(drawWiz);refocus(`[data-k=wset][data-v="${v}"]`);};
act.wboth=b=>{W.both=!!b.dataset.v;keepScroll(drawWiz);refocus('[data-act=wboth][aria-pressed=true]');};
act.whow=b=>{W.how=b.dataset.v;keepScroll(drawWiz);refocus(`[data-act=whow][data-v="${W.how}"]`);if(W.how==='tick')goalsNow();};
act.wskip=b=>{const i=+b.dataset.i;W.skip=W.skip.includes(i)?W.skip.filter(x=>x!==i):[...W.skip,i];keepScroll(drawWiz);refocus(`[data-act=wskip][data-i="${i}"]`);};
act.wgoal=b=>{const i=b.dataset.i,l=chosen().map(h=>h.link.goalId);if(!l.includes(i)&&l.length>=8)return A.toast('eight at a time is the most');W.pick=l.includes(i)?l.filter(x=>x!==i):[...l,i];keepScroll(drawWiz);refocus(`[data-act=wgoal][data-i="${CSS.escape(i)}"]`);};
async function goalsNow(){if(!Sync.on)return;await Sync.goals();if(W&&W.step===0&&!$('#sheet').hidden&&!$('#d-key'))keepScroll(drawWiz);}
act.wback=()=>{wizPull();W.step--;drawWiz();};
act.wnext=async()=>{wizPull();
  if(W.step===0){if(W.how==='tick'&&!Sync.on)return drawWiz('To use your tick goals, connect Dropbox first. The link is at the bottom of this page.');
    if(W.how==='tick'&&!chosen().length)return drawWiz('Choose at least one goal, or start with something else.');
    const k=JSON.stringify([W.how,W.how==='example'?[W.set,W.skip]:W.how==='tick'?[W.both,...chosen().map(h=>h.link.goalId)]:0]);
    if(W.how==='tick'&&!W.both&&!W.kept){const w=W;try{await Sync.keepTick(A.today());w.kept=true;}catch(e){return W===w&&drawWiz('Could not save a copy of tick\u2019s history, so nothing has moved. Check your connection and try again.');}if(W!==w||W.step)return;}
    if(W.from!==k&&W.from!=='file'){W.habits=W.how==='example'?fromStarter(W.set).filter((h,i)=>!W.skip.includes(i)):W.how==='tick'?chosen().map(h=>{if(W.both)return h;const{only,...x}=h;return{...x,link:null};}):[];W.from=k;}}
  if(W.step===1&&!W.habits.length)return drawWiz('Add at least one habit.');
  if(W.step===NAME&&!W.name.trim())return drawWiz('Give it a name.');
  if(W.step===NAME&&W.sure!==W.name.trim()){const n=W.name.trim();return sureName(n,()=>{W.sure=n;act.wnext();},()=>drawWiz(),W.birthday);}
  if(W.step<NAME){W.step++;return drawWiz();}
  if(W.start<A.today())W.start=A.today();
  const S=E.norm({root:{id:A.rid(),at:Date.now()}}),at=Date.now();A.S=S;
  W.habits.forEach((h,i)=>{const id='h'+A.rid();if(h.link)h={...h,link:{app:'tick',goalId:h.link.goalId,from:W.start,follow:W.start,looks:[lookOf(h,W.start)]}};putHabit(id,h,W.start);S.habits[id].order=i;});
  S.settings={look:W.look,sleep:W.sleep,birthday:W.birthday||'',rules:[{from:W.start,diff:W.diff,life:W.life,v:E.RV}],...(W.habits.some(h=>h.link)?{tick:{on:W.both,from:W.start,asked:true}}:W.kept?{tick:{on:false,left:true}}:{}),updatedAt:at};
  S.eggs[1]={start:W.start,name:W.name.trim(),updatedAt:at};W=null;A.close();A.mountIcons();A.save();};
act.whabit=b=>{const i=+b.dataset.i;edit(i<0?null:W.habits[i],h=>{if(i<0)W.habits.push(h);else W.habits[i]=h;drawWiz();},i<0?null:()=>{W.habits.splice(i,1);drawWiz();},drawWiz);};
act.wfile=()=>openFile();

/* ---------- setup, once it's running ---------- */
/* settings in executive mode: habits, time off, the window and sync. everything about the pet waits on the other side */
function plainSettings(hs){const p=A.R.pet;
  A.sheet(`<h2>settings</h2>
  <h3>habits</h3>${hs.map(h=>`<button class="row" data-act="habit" data-h="${esc(h.id)}"><span><b>${esc(h.name)}</b><br><small class="dim">${esc(cap(describe(flat(h)).replace(/, [^,]*$/,'')))}</small></span></button>`).join('')}
  ${hs.length<8?'<div class="btns"><button data-act="habit" data-h="">add a habit</button></div>':''}${oldHtml()}
  ${p&&!A.R.soon?`<h3>time off</h3><p class="dim">${p.paused?'Paused. Nothing counts until you\u2019re back.':'Traveling or sick? Nothing counts while it\u2019s paused.'}</p><div class="btns"><button data-act="setpause">${p.paused?'I\u2019m back':'pause'}</button></div>`:''}
  ${A.desk&&A.desk.top?`<h3>window</h3><label class="f">Keep on top of other windows</label><div class="chips">${topChips()}</div>`:''}
  ${A.desk?`<h3>updates</h3><div id="upd">${updHtml()}</div>`:''}
  ${Lab.on?'':`<h3>sync</h3><p class="dim">${Sync.on?'Dropbox: '+esc(Sync.line)+(Sync.err?'. '+esc(Sync.err):''):'On this device only.'}</p><div class="btns">${Sync.on?'<button data-act="syncnow">sync now</button>':'<button data-act="connect">connect Dropbox</button>'}</div>`}
  <h3>sound</h3><div class="chips">${chip('sound','1','on',A.look().sound)}${chip('sound','','off',!A.look().sound)}</div>
  <h3>appearance</h3><div class="chips"><button data-act="plain" data-v="1" aria-pressed="true">executive</button><button data-act="plain" data-v="0" aria-pressed="false">classic</button></div>
  <h3>light or dark</h3><div class="chips">${[['','auto'],['light','light'],['dark','dark']].map(([v,t])=>chip('tone',v,t,(A.L.tone||'')===v)).join('')}</div>
  <div class="btns"><button class="go" data-act="close">done</button></div>`);}
const oldHtml=()=>!retired().length?'':`<button class="link" data-act="oldies" aria-expanded="${oldies}">${retired().length} retired habit${retired().length===1?'':'s'}</button>${!oldies?'':retired().map(h=>`<div class="row"><span><b class="dim">${esc(h.name)}</b><br><small class="dim">since ${esc(E.nice(h.history.at(-1).from))}, history kept</small></span>${h.link?'<span class="dim" style="flex:none">retired in tick</span>':`<button class="link" style="margin-left:auto" data-act="back" data-h="${esc(h.id)}">bring back</button>`}<button class="link" data-act="hide" data-h="${esc(h.id)}" aria-label="remove ${esc(h.name)} from this list">remove</button></div>`).join('')}`;
let more=false;document.addEventListener('toggle',e=>{if(e.target.id==='more')more=e.target.open;},true);   // it stays open while you're in there
function settings(){W=null;if($('#sheet').hidden)more=false;
  const S=A.S,hs=E.habits(S).filter(h=>E.entry(h,A.today())||h.history[0].from>A.today()),r=[...S.settings.rules].pop()||{diff:'classic',life:'quarter'},p=A.R.pet;if(A.plain)return plainSettings(hs);
  const upd=A.desk?`<h3>updates</h3><div id="upd">${updHtml()}</div>`:'',due=U&&U.state==='ready';
  A.sheet(`<h2>setup</h2>${due?upd:''}
  <h3>habits</h3>${hs.map(h=>`<button class="row" data-act="habit" data-h="${esc(h.id)}"><i data-role="${A.iconOf(flat(h))}"></i><span><b>${esc(h.name)}</b><br><small class="dim">${esc(describe(flat(h)))}${h.link?', follows tick':''}</small></span></button>`).join('')}
  ${hs.length<8?'<div class="btns" style="margin-top:14px"><button data-act="habit" data-h="">add a habit</button></div>':''}${nudge(hs.map(flat))}
  ${oldHtml()}
  <h3>${esc(p&&p.name||'the pet')}</h3>${!p||p.name?'':`<label class="f" for="s-name">Name</label><div class="two" style="grid-template-columns:1fr auto"><input type="text" id="s-name" maxlength="16" autocomplete="off"><button class="run" data-act="rename">save</button></div>`}
  <div class="btns"><button data-act="looks">colors and sound</button><button data-act="sleep">bedtime</button>${S.settings.birthday?'':'<button data-act="bday">your birthday</button>'}${p&&!A.R.soon?`<button data-act="setpause">${p.paused?'I\u2019m back':'pause'}</button>`:''}</div>
  ${Lab.on?'':`<h3>executive mode</h3><p>A plain habit list, with no pet in sight.${A.desk?` ${/Mac/.test(navigator.platform)?'\u2318':'Ctrl'} and . switches it on and off.`:''}</p><div class="btns"><button data-act="plain" data-v="1">turn it on</button></div>`}
  <h3>sync</h3>${Lab.on?'<p>Off in test mode.</p>':Sync.on?`<p>Connected to Dropbox: ${esc(Sync.path)}<br><span class="dim">${esc(Sync.line)}</span></p>${Sync.err?`<p class="err">${esc(Sync.err)}</p>`:''}<div class="btns" style="margin-top:12px"><button data-act="syncnow">sync now</button></div>`:'<p>The pet lives on this device only.</p><div class="btns" style="margin-top:12px"><button data-act="connect">connect Dropbox</button></div>'}
  ${!Lab.on&&Sync.on&&hs.some(h=>h.link)?`<h3>tick</h3><p>${bothOn()?'Goes both ways. What you check off or time here shows up in tick, and a timer started in one can be stopped in the other.':'Hatch reads tick, and never changes it. Turn this on and what you check off or time here shows up in tick too.'}</p><div class="chips" style="margin-top:12px">${chip('both','1','both ways',bothOn())}${chip('both','','only read tick',!bothOn())}</div><p class="dim">${bothOn()?'Names, days and retiring stay in tick. A copy of tick\u2019s file from before Hatch wrote to it is in your Dropbox: '+esc(Sync.copyPath)+'.':'First it saves a copy of tick\u2019s file in your Dropbox.'}</p><button class="link" data-act="leave">leave tick</button>`:''}
  <details class="more" id="more" ${more?'open':''}><summary>more</summary>
  <button class="link" data-act="how">how it works</button>
  <h3>difficulty</h3><div class="chips">${DIFF.map(x=>chip('diff',x[0],x[1],r.diff===x[0])).join('')}</div><p class="dim">${(DIFF.find(x=>x[0]===r.diff)||DIFF[1])[2]}</p>
  ${A.desk&&A.desk.top?`<h3>window</h3><label class="f">Keep this window on top of others</label><div class="chips">${topChips()}</div>`:''}
  ${due?'':upd}
  ${Lab.on||Lab.none?'':'<h3>test mode</h3><p>A sandbox with a copy of your pet and a clock you control. Skip days, make it sick, try every shape. Nothing in there touches the real one.</p><div class="btns" style="margin-top:12px"><button data-act="labgo">open test mode</button></div>'}
  <h3>files</h3><button class="link" data-act="expset">share my setup</button><p class="dim">Habits and colors only. No history, login, birthday or tick links.</p>
  <button class="link" data-act="expall">save a backup</button><br><button class="link" data-act="wfile">open a file</button><br><button class="link bad" data-act="over">start over</button>${Sync.on?'<br><button class="link bad" data-act="unsync">disconnect Dropbox</button>':''}
  </details>
  <p class="dim">Hatch ${esc(window.HATCH_VERSION||'')}</p>
  <div class="btns"><button class="go" data-act="close">done</button></div>`);
}
function retire(id){const S=A.S,t=A.today(),o=S.habits[id];S.habits[id]={...o,link:null,history:[...o.history.filter(x=>x.from<t),{...o.history[o.history.length-1],from:t,on:false}],updatedAt:A.nx(o)};if(S.active.hid===id)S.active={hid:null,start:null,updatedAt:A.nx(S.active)};}
act.habit=b=>{const id=b.dataset.h,S=A.S,h=S.habits[id],t=A.today();
  edit(h?flat(h):null,x=>{const from=h&&h.history[0].from>t?h.history[0].from:(!h&&A.R.soon?A.R.pet.start:t);putHabit(id||'h'+A.rid(),x,from);if(x.link&&!(h&&h.link))S.settings={...S.settings,tick:{...S.settings.tick,asked:true},updatedAt:A.nx(S.settings)};A.save();settings();Sync.on&&Sync.sync(true);},
  h?()=>A.ask('Retire '+h.name+'?',(h.link?'It leaves Hatch from today and stops following tick. The goal in tick stays as it is. ':'It leaves today and stops counting from today. ')+'Everything you already did stays in the record, and you can bring it back any time.','retire',()=>{retire(id);A.save();settings();},true):null,settings);};
/* tick is told about a new target through this, whenever it's next reachable */
function aim(id,n){const S=A.S,g=Bridge.goalOf(S,id);if(!g||!n)return;const k='target|'+id;S.cares[k]={date:A.today(),goalId:g,...n,at:Date.now(),updatedAt:A.nx(S.cares[k])};}
/* a goal that's too big, or a pet that's doing very well. it only ever offers, and any answer settles it for a month */
const target=e=>e.freq==='total'?A.dur(e.minutes*6e4)+' a week':e.freq==='times'?`${e.times}x a week`:e.minutes+' minutes';
function offer(o){
  const S=A.S,t=A.today(),hs=E.habits(S).map(h=>({h,e:E.entry(h,t)})).filter(x=>x.e),b=(k,l,x='',c='')=>`<button ${c?`class="${c}"`:''} data-act="offdo" data-v="${k}" ${x}>${esc(l)}</button>`,lvl=diffNow(),row=(x,up)=>{const n=E.step(x.e,up);return n?`<button class="opt" data-act="offdo" data-v="set" data-h="${esc(x.h.id)}" data-up="${up?1:''}"><b>${esc(x.h.name)}: ${esc(target({...x.e,...n}))}</b><span class="dim">now ${esc(target(x.e))}</span></button>`:'';};
  const far=h=>!!h.link&&!Bridge.goalOf(S,h.id),tick=hs.filter(x=>far(x.h)),own=hs.filter(x=>!far(x.h)),note=tick.length?`<p class="dim">Goals that follow tick are changed in tick. Hatch follows within a minute or two.</p>`:'';
  if(o.kind==='smaller'){const x=hs.find(q=>q.h.id===o.hid);if(!x)return;const n=E.step(x.e,false);
    return A.sheet(`<h2>maybe a smaller goal?</h2><p>${esc(x.h.name)} has come up well short four times running. That usually says more about the goal than about you.</p>${far(x.h)?`<p>This one follows tick, so change it there${n?`. ${esc(cap(target({...x.e,...n})))} might suit you better`:''}. Hatch follows within a minute or two.</p>`:row(x,false)}
    <div class="btns">${x.h.link?'':b('retire','retire it',`data-h="${esc(o.hid)}"`)}${b('keep','keep it as it is','','go')}</div>`);}
  if(o.kind==='more')return A.sheet(`<h2>ready for more?</h2><p>You've done nearly everything for four weeks. If it's getting easy, pick one thing. If it's just right, leave it.</p>${own.map(x=>row(x,true)).filter(Boolean).slice(0,3).join('')}${note}
    ${hs.length<8?'<button class="opt" data-act="offdo" data-v="add"><b>add a habit</b><span class="dim">something new</span></button>':''}${lvl!=='strict'?`<button class="opt" data-act="offdo" data-v="${lvl==='gentle'?'classic':'strict'}"><b>try ${lvl==='gentle'?'classic':'strict'}</b><span class="dim">${DIFF.find(x=>x[0]===(lvl==='gentle'?'classic':'strict'))[2]}</span></button>`:''}<div class="btns">${b('keep','keep it as it is','','go')}</div>`);
  A.sheet(`<h2>take it a bit easier?</h2><p>It's been a hard few weeks. Making it easier isn't giving up. Pick one thing, or leave it.</p>${lvl!=='gentle'?`<button class="opt" data-act="offdo" data-v="${lvl==='strict'?'classic':'gentle'}"><b>switch to ${lvl==='strict'?'classic':'gentle'}</b><span class="dim">${DIFF.find(x=>x[0]===(lvl==='strict'?'classic':'gentle'))[2]}</span></button>`:''}${own.map(x=>row(x,false)).filter(Boolean).slice(0,4).join('')}${note}<div class="btns">${b('keep','keep it as it is','','go')}</div>`);
}
act.offdo=b=>{const S=A.S,t=A.today(),v=b.dataset.v,k=Object.keys(S.cares).filter(i=>i.startsWith('offer|')).sort().at(-1);if(k)S.cares[k]={...S.cares[k],done:true,updatedAt:A.nx(S.cares[k])};A.close();
  if(v==='set'){const h=S.habits[b.dataset.h],e=E.entry(h,t),n=E.step(e,!!b.dataset.up);aim(h.id,n);putHabit(h.id,{...flat(h),...n},t);A.save();return A.toast(h.name+': '+target(E.entry(S.habits[h.id],t)));}
  A.save();if(v==='retire'){retire(b.dataset.h);A.save();A.toast('retired');}else if(v==='add')act.habit({dataset:{h:''}});else if(['gentle','classic','strict'].includes(v)){setRule('diff',v);A.toast('now on '+v);}};
/* retired habits */
let oldies=false;act.oldies=()=>{oldies=!oldies;keepScroll(settings);refocus('[data-act=oldies]');};
act.hide=b=>{const S=A.S,h=S.habits[b.dataset.h];A.ask('Remove '+h.name+'?','It leaves this list for good, so it can\u2019t be brought back. What you did stays in the pet\u2019s record.','remove',()=>{S.habits[h.id]={...h,hidden:true,updatedAt:A.nx(h)};A.save();settings();});};
const retired=()=>Object.values(A.S.habits).filter(h=>!h.hidden&&h.history.at(-1).on===false&&!E.entry(h,A.today()));
act.back=b=>{const S=A.S,h=S.habits[b.dataset.h];if(E.habits(S).filter(x=>E.entry(x,A.today())).length>=8)return A.toast('eight at a time is the most. retire one first');
  putHabit(h.id,flat(h),A.today());A.save();keepScroll(settings);A.toast(h.name+' is back');};
/* updates, on a computer only. the phone version updates by itself */
let U=null;
function updHtml(){const u=U||{state:'idle'},b=(k,t,go)=>`<button ${go?'class="go"':''} data-act="upd" data-k="${k}">${t}</button>`,w=(t,x='')=>`<p>${t}</p>${x?`<div class="btns" style="margin-top:12px">${x}</div>`:''}`,v=`This is version ${esc(u.version||'')}.`;
  if(u.state==='ready')return w(`Version ${esc(u.latest)} is out. ${v} ${A.plain?'':'Your pet comes along.'}`,b('install','update and restart',1));
  if(u.state==='downloading')return w(`Downloading ${esc(u.latest)}: ${u.pct}%`);if(u.state==='restarting')return w('Restarting. This can take up to a minute.');if(u.state==='checking')return w('Checking.');
  if(u.state==='failed')return w(esc(u.err),b('check','try again')+b('page','open the download page'));
  return w(v+(u.state==='none'?' You have the latest.':''),b('check','check for updates'));}
const topChips=()=>{const v=A.desk.top();return chip('wintop','1','on',v)+chip('wintop','0','off',!v);};
pickers.wintop=v=>{A.desk.top(v==='1');keepScroll(settings);};
act.upd=b=>A.desk.update(b.dataset.k);
if(A.desk)A.desk.onUpdate(s=>{const old=U;U=s;const el=$('#upd');if(el)el.innerHTML=updHtml();A.update=s.state==='ready'?s.latest:null;if(!old||old.state!==s.state)A.refresh();});
act.rename=()=>{const n=A.R.pet.n,o=A.S.eggs[n],v=$('#s-name').value.trim();if(!v)return;sureName(v,()=>{A.S.eggs[n]={...o,name:v,updatedAt:A.nx(o)};A.save();settings();},settings);};   // only for one that never got a name
const bothOn=()=>Bridge.on(A.S);
pickers.both=v=>{const go=()=>{const S=A.S;S.settings={...S.settings,tick:{...(v?{on:true,from:A.today()}:{on:false}),asked:true},updatedAt:A.nx(S.settings)};A.save();settings();if(Sync.on)Sync.sync(true).then(()=>keepSet());};
  if(!!v===bothOn())return;if(v)return A.ask('Let Hatch write to tick?','From today, check-offs, time and the timer go both ways for habits that follow tick, and a target you change here changes there. Nothing older is touched. A copy of tick\u2019s file is saved first. Update Hatch on your other devices too.','turn on',go);go();};
/* leaving tick for good: every habit that follows it becomes hatch's own, just as it is today. tick itself isn't touched */
const left=()=>!!(A.S.settings&&A.S.settings.tick&&A.S.settings.tick.left);
act.leave=()=>A.ask('Leave tick?','Your habits stay exactly as they are, with everything you\u2019ve done, and from now on you change them here. Nothing more goes to tick or comes from it. tick keeps its own copy. A backup of your pet and a copy of tick\u2019s history are saved in Dropbox first.','leave tick',()=>leaveTick(settings));
async function leaveTick(then){
  const S0=A.S,l=Sync.live||(S0.active.hid&&S0.habits[S0.active.hid]&&S0.habits[S0.active.hid].link?S0.active:null);if(l)return then(),A.toast('stop the timer first');
  try{await Sync.sync(true);if(Sync.err)throw new Error(Sync.err);await Sync.backup('-before-leaving-tick');await Sync.keepTick(A.today());}catch(e){then();return A.toast('nothing changed. '+(/fetch|network|load failed/i.test(e.message)?'Dropbox can\u2019t be reached right now':String(e.message||e)));}   // the last of what tick knows comes in before the door closes
  const S=A.S;for(const h of Object.values(S.habits))if(h.link){const t=A.today(),e=E.entry(h,t);let hy=h.history;if(e&&e.only&&hy.at(-1).from<=t){const{only,...x}=e;hy=[...hy.filter(y=>y.from<t),{...x,from:t}];}S.habits[h.id]={...h,link:null,history:hy,updatedAt:A.nx(h)};}   // time from any day counts now
  S.settings={...S.settings,tick:{on:false,left:true},updatedAt:A.nx(S.settings)};A.save();then();Sync.sync(true);A.toast('your habits live here now');}
/* a pet that already follows tick is asked once, on whichever device is first, when nothing else is going on */
let later=false;
function askMove(){const S=A.S,k=S.settings&&S.settings.tick||{};if(later||k.asked||k.left||!S.root||A.plain||Lab.on||!Sync.on||Sync.err||!/^synced/.test(Sync.line)||S.active.hid||Sync.live||!$('#sheet').hidden||!A.x.vis()||!E.habits(S).some(h=>h.link))return;
  A.sheet(`<h2>still using tick?</h2><p>Hatch can take over your habits. Nothing you\u2019ve done is lost, and a copy of tick\u2019s history is saved in your Dropbox.</p><div class="btns"><button data-act="stay">keep using both</button><button class="go" data-act="move">move to Hatch</button></div>`,{lock:true});}
act.stay=()=>{const S=A.S;S.settings={...S.settings,tick:{...S.settings.tick,asked:true},updatedAt:A.nx(S.settings)};A.close();A.save();};
act.move=()=>{later=true;return leaveTick(()=>A.close());};
const keepSet=()=>{if($('#card [data-k=both]'))keepScroll(settings);};
act.setpause=()=>{A.act.pause();A.close();};
function setRule(k,v){const S=A.S,t=A.today(),rs=S.settings.rules,last=rs[rs.length-1]||{diff:'classic',life:'quarter'},from=last.from&&last.from>t?last.from:t;
  S.settings={...S.settings,rules:[...rs.filter(x=>x.from<from),{...last,from,[k]:v,v:E.RV}],updatedAt:A.nx(S.settings)};A.save();}
function rule(k,v){setRule(k,v);keepScroll(settings);$(`[data-k="${k}"][data-v="${v}"]`)?.focus({preventScroll:true});}
pickers.diff=v=>rule('diff',v);
function lookSheet(){const k=A.look();A.sheet(`<h2>colors and sound</h2><div id="lp" style="text-align:center"></div>${lookHtml(k)}<label class="f">Sound</label><div class="chips">${chip('sound','1','on',k.sound)}${chip('sound','','off',!k.sound)}</div><div class="btns"><button class="go" data-act="setup">done</button></div>`,{keep:true});
  const p=A.R.pet||A.R.waiting;if(p)$('#lp').append(A.glyph(SP.make(p.form,'happy',0,0,false),96,null,A.pal(p,true)));}
act.looks=()=>{lookSheet();$('#card').scrollTop=0;};pickers.tone=v=>{A.L.tone=v;A.lsave();A.refresh();keepScroll(settings);$(`#card [data-k=tone][data-v="${v}"]`).focus({preventScroll:true});};pickers.sound=v=>{setLook('sound',!!v);A.plain?A.soft('done'):A.beep();};
act.sleep=()=>A.sheet(`<h2>bedtime</h2>${sleepHtml({...A.S.settings.sleep})}<div class="btns"><button data-act="setup">cancel</button><button class="go" data-act="sleepsave">save</button></div>`);
act.bday=()=>A.sheet(`<h2>your birthday</h2><p>It likes an excuse for a cake. This stays with your pet, and is left out when you share your setup.</p>${bdayHtml('')}<div class="btns"><button data-act="setup">cancel</button><button class="go" data-act="bdaysave">save</button></div>`);
act.bdaysave=()=>{const b=bdayRead();if(!b)return settings();sure(`Is your birthday ${dayName(b)}?`,'It can\u2019t be changed later.','yes',()=>{const S=A.S;S.settings={...S.settings,birthday:b,updatedAt:A.nx(S.settings)};A.save();settings();},()=>act.bday());};
act.sleepsave=()=>{const S=A.S;S.settings={...S.settings,sleep:sleepRead(),updatedAt:A.nx(S.settings)};A.save();settings();};

/* ---------- dropbox ---------- */
act.connect=()=>A.sheet(`<h2>connect Dropbox</h2><p>This keeps one pet on all your devices, in your own Dropbox. If you use tick, the same app key works.</p><div id="cerr"></div>
  <p>1. In the Dropbox App Console, open your app. Under Permissions, turn on files.content.read, files.content.write and files.metadata.read.</p>
  ${A.desk?'<p>2. Paste the app key here. Dropbox opens in your browser and gives you a code.</p>':`<p>2. Under Settings, add this redirect address:</p><p class="code">${esc(Sync.REDIRECT)}</p><p>3. Paste the app key here.</p>`}
  <label class="f" for="d-key">App key</label><input type="text" id="d-key" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(Sync.key)}">
  <label class="f" for="d-path">Hatch's file</label><input type="text" id="d-path" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(Sync.path)}">
  <label class="f" for="d-tick">tick's file, if you use it</label><input type="text" id="d-tick" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(Sync.tickPath)}">
  <div class="btns"><button data-act="cback">back</button><button class="go" data-act="conn">connect</button></div>`,{lock:!A.S.root,full:!A.S.root});
const cerr=x=>{$('#cerr').innerHTML=`<p class="err">${esc(x)}</p>`;$('#card').scrollTop=0;};
act.cback=()=>A.S.root?settings():W?drawWiz():wizard();
act.conn=async()=>{const k=$('#d-key').value.trim();if(!k)return cerr('Paste your Dropbox app key.');
  try{if(await Sync.begin(k,$('#d-path').value,$('#d-tick').value)==='code')A.sheet(`<h2>paste the code</h2><p>Approve hatch in your browser, then paste the code Dropbox shows you.</p><div id="cerr"></div><label class="f" for="d-code">Code</label><input type="text" id="d-code" autocomplete="off" spellcheck="false"><div class="btns"><button data-act="cback">cancel</button><button class="go" data-act="code">finish</button></div>`,{lock:!A.S.root});}
  catch(e){cerr(String(e.message||e));}};
act.code=async()=>{try{await Sync.finish($('#d-code').value);await Sync.sync(true);}catch(e){return cerr(String(e.message||e));}if(Sync.asking)return;if(A.S.root){W=null;settings();}else wizard();};
act.syncnow=async()=>{await Sync.sync(true);if(!Sync.asking)keepScroll(settings);};
act.unsync=()=>A.ask('Disconnect Dropbox?','Your pet stays on this device and its file stays in Dropbox.','disconnect',()=>{Sync.off();A.refresh();settings();},true);
function choose(far){const f=E.run(far,Date.now()),a=(f.pet||f.waiting||{}).name||'unnamed',b=(A.R.pet||A.R.waiting||{}).name||'unnamed';W=null;
  A.sheet(`<h2>two pets</h2><p>Dropbox already has a pet called ${esc(a)}. This device has ${esc(b)}. Only one can stay. A copy of the other is not kept, so save a backup first if you're unsure.</p><div class="btns"><button data-act="expall">save a backup</button></div><div class="btns"><button data-act="keep" data-v="device">keep ${esc(b)}</button><button class="go" data-act="keep" data-v="dropbox">keep ${esc(a)}</button></div>`,{lock:true});}
act.keep=async b=>{try{await Sync.choose(b.dataset.v);A.close();A.mountIcons();A.refresh();}catch(e){A.toast(String(e.message||e));}};

/* ---------- files ---------- */
async function saveFile(name,o){const f=new File([JSON.stringify(o,null,1)],name,{type:'application/json'});
  if(!A.desk&&/iPhone|iPad/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return;}catch(e){if(e.name==='AbortError')return;}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}
function setupFile(){const S=A.S,r=S.settings.rules[S.settings.rules.length-1]||{};return{app:'hatch-setup',v:1,habits:E.habits(S).filter(h=>E.entry(h,A.today())||h.history[0].from>A.today()).map(h=>{const{link,from,on,remind,only,...x}=flat(h);return x;}),look:A.look(),diff:r.diff,life:r.life};}
act.expset=()=>saveFile('hatch-setup.json',setupFile());
act.expall=()=>saveFile('hatch-backup-'+A.today()+'.json',{app:'hatch',v:1,savedAt:new Date().toISOString(),state:A.S});
const openFile=()=>{const f=$('#file');f.value='';f.click();};
$('#file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;let o=null;try{o=JSON.parse(await f.text());}catch(x){}
  if(o&&o.app==='hatch'&&o.state){const s=E.norm(o.state);if(!s.root)return A.toast('that backup is empty');
    const go=()=>{s.root={...s.root,at:Date.now()};localStorage.setItem(A.BKEY,JSON.stringify(A.S));A.S=s;W=null;A.close();A.mountIcons();A.save();A.toast('backup restored');};
    return A.S.root?A.ask('Restore this backup?','It replaces the pet on this device'+(Sync.on?' and in Dropbox':'')+'.','restore',go,true):go();}
  if(o&&o.app==='hatch-setup'&&Array.isArray(o.habits)){
    const hs=o.habits.slice(0,8).filter(h=>h&&typeof h==='object'&&h.name).map(h=>({acts:[],remind:'',link:null,...E.cleanEntry(h,A.today()),name:String(h.name).slice(0,40),acts:Array.isArray(h.acts)?h.acts.map(x=>String(x).slice(0,24)).slice(0,8):[]})).map(h=>({...h,days:h.days||[1,2,3,4,5],times:h.times||3,minutes:h.minutes||30}));
    const k=o.look&&typeof o.look==='object'?o.look:{},ok=x=>/^#[0-9a-f]{6}$/i.test(x);
    const lk={...A.look(),...(A.SHELLS[k.shell]||k.shell==='match'||ok(k.shell)?{shell:k.shell}:{}),...(A.TINTS[k.tint]?{tint:k.tint}:{}),...(PMT[k.petMode]!==undefined?{petMode:k.petMode}:{}),...(ok(k.petColor)?{petColor:k.petColor}:{}),...(k.frame==='screen'||k.frame==='egg'?{frame:k.frame}:{}),...(typeof k.ghost==='boolean'?{ghost:k.ghost}:{}),...(typeof k.holidays==='boolean'?{holidays:k.holidays}:{}),...(typeof k.words==='boolean'?{words:k.words}:{}),...(['north','south','off'].includes(k.season)?{season:k.season}:{})};
    if(!hs.length)return A.toast('no habits in that file');
    if(!A.S.root){if(!W)wizard();W.habits=hs;W.from='file';W.look=lk;if(DIFF.some(x=>x[0]===o.diff))W.diff=o.diff;if(LIFES.some(x=>x[0]===o.life))W.life=o.life;W.step=1;return drawWiz();}
    return A.ask('Use this setup?',`It swaps your habits for ${hs.length} new ones, starting today. Your pet and its history stay.`,'use it',()=>{const S=A.S,t=A.today();
      for(const h of E.habits(S))S.habits[h.id]={...h,history:[...h.history.filter(x=>x.from<t),{...h.history[h.history.length-1],from:t,on:false}],updatedAt:A.nx(h)};
      hs.forEach((h,i)=>{const id='h'+A.rid();putHabit(id,h,t);S.habits[id].order=100+i;});S.settings={...S.settings,look:lk,updatedAt:A.nx(S.settings)};A.save();A.mountIcons();settings();});}
  if(o&&o.app==='hatch-keepsake'&&A.S.root){const s=(x,n)=>String(x||'').slice(0,n),S=A.S,id='keep|'+s(o.id,24).replace(/[^\w-]/g,''),art=(Array.isArray(o.art)?o.art:[]).slice(0,24).map(r=>s(r,24).replace(/[^#ow.]/g,'.'));
    if(id==='keep|'||!art.length||art.some(r=>r.length!==art[0].length)||!s(o.name,1))return A.toast('that page can\u2019t be read');
    S.cares[id]={date:A.today(),keep:{name:s(o.name,24),note:s(o.note,60),text:(Array.isArray(o.text)?o.text:[]).slice(0,8).map(x=>s(x,400)),art,colour:/^#[0-9a-f]{6}$/i.test(o.colour)?o.colour:'#f08c4a'},updatedAt:A.nx(S.cares[id])};A.save();return A.act.album();}
  A.toast('that isn\u2019t a hatch file');});
act.over=()=>A.ask('Start over?','This ends your pet, its album and all its history'+(Sync.on?', on every synced device':'')+'. Save a backup first if you might want it.','start over',()=>{localStorage.setItem(A.BKEY,JSON.stringify(A.S));A.S=E.norm({});localStorage.removeItem(A.KEY);Sync.over();A.refresh();wizard();},true);

root.Setup={sureName,askMove,offer,wizard,settings,choose};
})(window);
