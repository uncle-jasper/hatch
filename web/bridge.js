/* hatch and tick, both ways. given the two sets of data, it works out what each is missing. it never talks to the network.
   what goes to tick: check-offs, finished time and the running timer of linked habits, and a new target when you change one here.
   everything else in tick is left exactly as it was. the newer change wins, one entry at a time, the same way tick does it */
(function(root){
'use strict';
const E=typeof module==='object'&&module.exports?require('./engine.js'):root.Engine;
const SHORT=10000,BACK=30,isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const tid=(start,gid)=>'t'+start.toString(36)+gid;          // the name tick gives a timer's session, so the same one can't be counted twice
const on=S=>!!(S&&S.settings&&S.settings.tick&&S.settings.tick.on);
const goalOf=(S,id)=>{const h=S.habits&&S.habits[id];return on(S)&&h&&!h.deleted&&h.link&&h.link.app==='tick'&&h.link.looks&&h.link.goalId||null;};
const reaches=(S,id,d)=>{const g=goalOf(S,id);return g&&d>=since(S,id)?g:null;};   // is this day shared?
const since=(S,id)=>{const a=S.habits[id].link.from||'',b=S.settings.tick.from||'';return a>b?a:b;};
const midnight=d=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x).getTime();};
/* minutes added by hand need a time of day in tick: up to now for today, from noon for another day */
function place(d,ms,now){const a=midnight(d);if(d===E.dk(now)&&now-ms>=a)return[now-ms,now];return ms>432e5?[a,a+ms]:[a+432e5,a+432e5+ms];}

function reconcile(S,T,now){
  const none={S:null,T:null};if(!on(S)||!isO(T)||!isO(T.goals))return none;
  const t={...T,goals:{...T.goals},sessions:{...T.sessions},checks:{...T.checks}},p={logs:{},sessions:{},active:null};let tc=false,sc=false;
  const today=E.dk(now),keep=+(T.meta&&T.meta.keepDays)||365,old=E.add(today,-Math.max(1,Math.min(BACK,keep-2)));   // tick clears out old entries. those must not come back
  const goal=id=>{const g=goalOf(S,id),x=g&&t.goals[g];return x&&!x.deleted?x:null;},live=(id,d)=>d>=since(S,id)&&d>=old&&d<=E.add(today,1);
  /* check-offs */
  for(const[k,l]of Object.entries(S.logs||{})){
    const g=goal(l.hid);if(!g||g.kind!=='check'||!live(l.hid,l.date))continue;
    const i=g.id+'|'+l.date,c=t.checks[i],cu=c?+c.updatedAt||0:0;if(!!l.done===!!(c&&c.done))continue;
    if((l.updatedAt||0)>cu){t.checks[i]={...c,id:i,goalId:g.id,date:l.date,done:!!l.done,updatedAt:l.updatedAt};tc=true;}
    else{{const u=Math.max(cu,(l.updatedAt||0)+1);p.logs[k]={...l,done:!!(c&&c.done),at:cu||l.at,updatedAt:u};}sc=true;}
  }
  /* time */
  for(const[k,s]of Object.entries(S.sessions||{})){
    const g=goal(s.hid);if(!g||g.kind&&g.kind!=='timer'||!(s.end>s.start)||s.tick&&s.tick!==g.id||!live(s.hid,E.dk(s.start)))continue;
    const i=s.tick?s.id:'h'+s.id,o=t.sessions[i];
    if(!o){if(!s.deleted){t.sessions[i]={id:i,goalId:g.id,start:s.start,end:s.end,updatedAt:s.updatedAt};tc=true;}continue;}
    if(o.goalId===g.id&&!!o.deleted===!!s.deleted&&(o.deleted||o.start===s.start&&o.end===s.end))continue;
    if((s.updatedAt||0)>(+o.updatedAt||0)){if(o.goalId!==g.id)continue;const{deleted,...x}=o;t.sessions[i]={...x,start:s.start,end:s.end,...(s.deleted?{deleted:true}:{}),updatedAt:s.updatedAt};tc=true;}
    else if(o.goalId===g.id||(+o.updatedAt||0)>(s.updatedAt||0)){p.sessions[k]={...s,start:o.start,end:o.end,days:E.splitDays(o.start,o.end),deleted:!!o.deleted||o.goalId!==g.id,updatedAt:Math.max(+o.updatedAt||0,(s.updatedAt||0)+1)};sc=true;}
  }
  /* a target changed here, written the way tick writes one: from that day on, with the days before left alone */
  for(const[k,w]of Object.entries(S.cares||{})){
    if(!k.startsWith('target|')||w.deleted)continue;const g=goal(k.slice(7));if(!g||g.id!==w.goalId||(+g.updatedAt||0)>=w.at||!Array.isArray(g.history)||!g.history.length)continue;
    let c=g.history[0];for(const x of g.history)if(x.from<=w.date)c=x;const n=w.times?{times:w.times}:{minutes:w.minutes};
    if(!Object.entries(n).every(([a,v])=>v>0&&Number.isInteger(v))||(w.times?!(c.times>0):!(c.minutes>0))||Object.entries(n).every(([a,v])=>c[a]===v))continue;
    t.goals[g.id]={...g,history:(g.created||'')>=w.date?[{...c,...n}]:[...g.history.filter(x=>x.from<w.date),{...c,...n,from:w.date}],updatedAt:Math.max(w.at,(+g.updatedAt||0)+1)};tc=true;
  }
  /* the timer. there is one, whichever app it was started in */
  const A=S.active||{},g=A.hid&&A.start&&goal(A.hid),B=isO(T.active)?T.active:{};let b=B.goalId&&B.start?B:null,bu=+B.updatedAt||0;
  const set=(goalId,start,u)=>{t.active={...B,goalId,start,updatedAt:u};tc=true;b=goalId?t.active:null;bu=u;},idle=()=>{p.active={hid:null,start:null,updatedAt:Math.max(now,(A.updatedAt||0)+1)};sc=true;};
  if(b){const i=tid(b.start,b.goalId),s=(S.sessions||{})[i];if(s&&s.tick)set(null,null,Math.max(s.updatedAt||0,bu+1));}   // stopped here
  if(g){
    const i=tid(A.start,g.id);
    if(t.sessions[i]||(S.sessions||{})[i])idle();                                         // stopped in tick
    else if(b&&b.goalId===g.id&&b.start===A.start){if(!A.sent){p.active={...A,sent:true,updatedAt:(A.updatedAt||0)+1};sc=true;}}
    else if(A.sent&&bu>(A.updatedAt||0))idle();                                           // tick threw it away: under ten seconds
    else if(b&&b.start>A.start){                                                          // something newer was started in tick, so this one ended then
      if(b.start-A.start>=SHORT){p.sessions[i]={id:i,hid:A.hid,tick:g.id,start:A.start,end:b.start,days:E.splitDays(A.start,b.start),updatedAt:now};t.sessions[i]={id:i,goalId:g.id,start:A.start,end:b.start,updatedAt:now};tc=true;}
      idle();}
    else{
      if(b&&A.start-b.start>=SHORT){const j=tid(b.start,b.goalId);if(!t.sessions[j])t.sessions[j]={id:j,goalId:b.goalId,start:b.start,end:A.start,updatedAt:now};}
      set(g.id,A.start,Math.max(A.updatedAt||0,bu+1));p.active={...A,sent:true,updatedAt:(A.updatedAt||0)+1};sc=true;}
  }
  return{S:sc?p:null,T:tc?t:null};
}
/* put the changes into hatch's own data, unless something newer happened there in the meantime */
function apply(N,p){
  const o={...N,logs:{...N.logs},sessions:{...N.sessions}};
  for(const m of['logs','sessions'])for(const[k,x]of Object.entries(p[m]))if(!o[m][k]||(o[m][k].updatedAt||0)<x.updatedAt)o[m][k]=x;
  if(p.active&&((N.active&&N.active.updatedAt)||0)<p.active.updatedAt)o.active=p.active;
  return o;
}
/* a last look before anything is sent: nothing in tick may be missing, renamed or moved */
function safe(a,b){
  for(const m of['goals','sessions','checks'])for(const k of Object.keys(a[m]||{}))if(!b[m]||!b[m][k])return false;
  for(const[k,g]of Object.entries(a.goals||{})){const h=b.goals[k];if(h!==g&&(h.name!==g.name||h.kind!==g.kind||h.created!==g.created||!!h.deleted!==!!g.deleted||JSON.stringify(h.off)!==JSON.stringify(g.off)))return false;}
  for(const[k,s]of Object.entries(a.sessions||{}))if(b.sessions[k]!==s&&b.sessions[k].goalId!==s.goalId)return false;
  return Object.keys(b.goals).length===Object.keys(a.goals||{}).length;
}
const api={on,goalOf,reaches,tid,place,reconcile,apply,safe};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Bridge=api;
})(typeof self!=='undefined'?self:this);
