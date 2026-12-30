/* hatch sync: one file in your own dropbox, merged both ways. tick's file is only read, unless you ask for what you do here to show up there too: see bridge.js. */
(function(root){
'use strict';
const DKEY='hatch_dbx',E=root.Engine,B=root.Bridge;
let D;try{D=root.Lab&&root.Lab.on?{}:JSON.parse(localStorage.getItem(DKEY)||'{}')||{};}catch(e){D={};}
const dsave=()=>root.Lab&&root.Lab.on?0:localStorage.setItem(DKEY,JSON.stringify(D));
const desk=root.desk||null,http=desk&&desk.fetch?desk.fetch:(u,o)=>fetch(u,o).then(async r=>({ok:r.ok,status:r.status,text:await r.text(),result:r.headers.get('dropbox-api-result')}));
const REDIRECT=location.origin+location.pathname;
const b64u=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const arg=o=>JSON.stringify(o).replace(/[\u007f-\uffff]/g,c=>'\\u'+('0000'+c.charCodeAt(0).toString(16)).slice(-4));
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
let host=null,line='',err='';
let news=+localStorage.getItem('hatch_heard')||0;
const heard=()=>{news=Date.now();host.onHeard();};         // an answer: what's on the screen is up to date
const say=(t,e)=>{line=t;err=e||'';host&&host.onSync();};

async function token(){
  if(D.access&&Date.now()<D.exp-60000)return D.access;
  const r=await http('https://api.dropboxapi.com/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:D.refresh,client_id:D.appKey}).toString()});
  if(!r.ok)throw new Error('dropbox login failed, reconnect in setup');
  const j=JSON.parse(r.text);D.access=j.access_token;D.exp=Date.now()+j.expires_in*1000;dsave();return D.access;
}
async function api(url,headers,body,again=true){
  const r=await http(url,{method:'POST',headers:{...headers,Authorization:'Bearer '+await token()},body});
  if(r.status===401&&again){D.access=null;return api(url,headers,body,false);}
  return r;
}
async function revOf(path){
  const r=await api('https://api.dropboxapi.com/2/files/get_metadata',{'Content-Type':'application/json'},JSON.stringify({path}));
  if(r.ok)return JSON.parse(r.text).rev;
  if(r.status===409&&r.text.includes('not_found'))return null;
  throw new Error('dropbox '+r.status);
}
async function down(path){
  const r=await api('https://content.dropboxapi.com/2/files/download',{'Dropbox-API-Arg':arg({path})});
  if(r.ok){let rev=null;try{rev=JSON.parse(r.result||'{}').rev||null;}catch(e){}return{data:JSON.parse(r.text),rev};}   // an unreadable file throws here and is never overwritten
  if(r.status===409&&r.text.includes('not_found'))return{data:null,rev:null};
  throw new Error('dropbox download '+r.status);
}
async function up(data,rev){                            // hatch's own file
  const path=D.path||'/hatch.json';
  if(path===(D.tickPath||'/tick.json'))throw new Error('hatch needs its own file name');
  return put(path,data,rev?{'.tag':'update',update:rev}:{'.tag':'add'});
}
async function put(path,data,mode){
  const r=await api('https://content.dropboxapi.com/2/files/upload',{'Content-Type':'application/octet-stream','Dropbox-API-Arg':arg({path,mode,autorename:false,mute:true})},JSON.stringify(data));
  if(r.ok){try{return JSON.parse(r.text).rev||true;}catch(e){return true;}}
  if(r.status===409)return false;                       // someone wrote first: read again, merge, retry
  throw new Error('dropbox upload '+r.status);
}

let resting=false,busy=false,again=false,failed=0,rev=null,sent='',tickRev=null,tickData=null,extKey='',tickErr='';
async function sync(force){
  if(!D.refresh||!host)return;
  if(D.ask)return;                                      // waiting for the person to choose which pet to keep
  if(busy){again=true;return;}
  busy=true;again=false;
  try{
    /* the other devices first: if one of them has already put a tick session on a day, that's its day */
    const path=D.path||'/hatch.json';let got=null,same=false;
    const take=far=>{const a=host.get(),m=E.merge(a,far);if(canon(m)===canon(a))return false;const x=canon(m.ext)!==canon(a.ext);if(x)extKey='';host.set(m);return x;};
    if(D.joined&&!D.over&&host.get().root){const v=await revOf(path);same=!!v&&v===rev;if(v&&!same){got=await down(path);const d=got.data;if(d&&!(+d.v>E.SCHEMA)){const far=E.norm(d);if(far.root&&far.root.id===host.get().root.id)take(far);}}heard();}
    await readTick(force);
    if(D.over){if(!host.get().root){say('ready for a new pet');busy=false;if(again)setTimeout(sync,300);return;}delete D.over;dsave();}   // starting over: the old pet stays away until the new one is there to replace it
    for(let i=0;i<4;i++){
      const S=host.get();
      if(!force&&rev&&canon(S)===sent&&(same||await revOf(path)===rev))break;
      const r=got||await down(path);got=null;same=false;
      if(r.data){
        if(+r.data.v>E.SCHEMA)throw new Error('another device has a newer hatch. update this one');
        const far=E.norm(r.data);
        if(!D.joined&&S.root&&far.root&&far.root.id!==S.root.id){D.ask=true;dsave();host.onChoice(far);say('waiting for you to choose');busy=false;return;}
        if(take(far))again=true;                        // both were busy at once: look at tick once more
      }
      if(!host.get().root)break;                        // nothing here and nothing there yet
      if(!D.joined){D.joined=true;dsave();}
      const now=host.get();
      if(r.data&&canon(E.norm(r.data))===canon(now)){rev=r.rev;sent=canon(now);break;}
      const w=await up(now,r.rev);
      if(w){rev=w===true?null:w;sent=canon(now);break;}
    }
    if(tickErr){failed=Date.now();say('tick problem',tickErr);}else{failed=0;heard();say('synced '+new Date().toTimeString().slice(0,5));}
  }catch(e){failed=Date.now();say(navigator.onLine===false?'offline':'sync problem',navigator.onLine===false?'':String(e.message||e));if(!again)host.onHeard();}
  busy=false;if(again)setTimeout(sync,300);
}
const unsent=()=>!!(D.refresh&&!D.ask&&host&&host.get().root&&canon(host.get())!==sent);
async function flush(){                                 // send what hasn't been sent. true when there's nothing left to send
  for(let i=0;i<3&&unsent();i++){
    while(busy)await new Promise(r=>setTimeout(r,40));
    if(!unsent())break;
    await sync();if(failed)return false;
  }
  return !unsent();
}
async function choose(keep){                            // first connect, with a different pet on each side
  const r=await down(D.path||'/hatch.json');
  if(keep==='dropbox'&&r.data)host.set(E.norm(r.data),true);
  else{const S=host.get();S.root={...S.root,at:Date.now()};host.set(S);}
  delete D.ask;D.joined=true;dsave();return sync(true);
}

/* ---------- tick. a linked habit follows its goal: name, days, target, breaks, time and check-offs ---------- */
const tp=()=>D.tickPath||'/tick.json';
const linkedOf=S=>Object.values(S.habits||{}).filter(h=>!h.deleted&&h.link&&h.link.app==='tick'&&h.link.goalId&&h.history&&h.history.length);
let live=null;                                          // a linked goal's timer, running in tick right now
async function readTick(force){
  const S=host.get(),linked=linkedOf(S);
  if(!linked.length&&!force){live=null;return;}
  const today=E.dk(Date.now()),k=today+canon(linked.map(h=>[h.id,h.link,h.name,h.history]));
  const v=await revOf(tp());
  if(!v){tickData=null;live=null;return;}
  if(v!==tickRev||!tickData){const r=await down(tp());tickData=r.data;tickRev=r.rev||v;extKey='';}
  tickErr='';if(B.on(host.get())&&host.get().root)try{await share();}catch(e){tickErr=String(e.message||e);}   // the pet still syncs if this fails
  if(k===extKey)return;
  const f=fromTick(host.get(),tickData,today,Date.now());live=f.live;
  if(f.habits||f.ext){const N=host.get();host.set({...N,habits:{...N.habits,...f.habits},ext:{...N.ext,...f.ext}});}
  const now=host.get();extKey=today+canon(linkedOf(now).map(h=>[h.id,h.link,h.name,h.history]));host.onSync(true);
}
/* send tick what it's missing, and take in what changed there. only over the version it was worked out from: if tick wrote first, start again */
async function share(){
  for(let i=0;i<5;i++){
    const r=B.reconcile(host.get(),tickData,Date.now());
    if(r.T){
      if(!tickRev)throw new Error('dropbox gave no version for tick\u2019s file, so nothing was sent to it');
      if(!B.safe(tickData,r.T))throw new Error('something looked wrong, so nothing was sent to tick');
      await copyFirst();
      const w=await put(tp(),r.T,{'.tag':'update',update:tickRev});
      if(!w){const q=await down(tp());if(!q.data)return;tickData=q.data;tickRev=q.rev;extKey='';continue;}
      tickData=r.T;tickRev=w===true?null:w;extKey='';
    }
    if(r.S)host.set(B.apply(host.get(),r.S));
    return;
  }
  throw new Error('tick was busy. trying again soon');
}
const copyPath=()=>tp().replace(/(\.json)?$/i,'-before-hatch.json');
async function copyFirst(){                             // a copy of tick's file from before hatch ever wrote to it. made once, and never replaced
  if(D.copied===tp())return;
  const r=await api('https://api.dropboxapi.com/2/files/copy_v2',{'Content-Type':'application/json'},JSON.stringify({from_path:tp(),to_path:copyPath(),autorename:false}));
  if(!r.ok&&!(r.status===409&&r.text.includes('conflict')))throw new Error('could not save a copy of tick first, so nothing was sent to it');
  D.copied=tp();dsave();
}
/* a copy of hatch's own file, beside it. never over an older copy */
/* the whole of tick's file, put aside before a move, so its history can come into hatch later. an older copy is never written over */
async function keepTick(day){const to=x=>tp().replace(/(\.json)?$/i,'-history'+x+'.json'),go=(path,auto)=>api('https://api.dropboxapi.com/2/files/copy_v2',{'Content-Type':'application/json'},JSON.stringify({from_path:tp(),to_path:path,autorename:auto}));
  let r=await go(to(''),false);if(r.status===409&&r.text.includes('conflict'))r=await go(to('-'+day),true);if(!r.ok)throw new Error('could not copy tick\u2019s history');}
async function backup(tag){const path=D.path||'/hatch.json',r=await api('https://api.dropboxapi.com/2/files/copy_v2',{'Content-Type':'application/json'},JSON.stringify({from_path:path,to_path:path.replace(/(\.json)?$/i,tag+'.json'),autorename:true}));if(!r.ok)throw new Error('could not save a backup');}
const canFollow=g=>!g.deleted&&(g.kind==='check'||g.kind==='timer'||!g.kind)&&(g.history||[]).length>0;
function tickGoals(){return tickData&&tickData.goals?Object.values(tickData.goals).filter(g=>{const l=(g.history||[]).at(-1);return canFollow(g)&&!(g.off||[]).some(o=>!o.to)&&(g.kind==='check'||l.minutes>0||l.times>0);}).sort((a,b)=>a.order-b.order).map(g=>({id:g.id,name:g.name,kind:g.kind||'timer'})):null;}
/* what the goal looks like as a habit, for the editor */
async function goals(){try{await readTick(true);}catch(e){}return tickGoals();}   // for first setup, before there is anything to follow
function preview(id,look){const g=tickData&&tickData.goals&&tickData.goals[id];if(!g||!canFollow(g))return null;const t=E.dk(Date.now()),h=E.follow({link:{from:t,looks:[{from:t,...look}]},history:[]},g);return h?{name:String(g.name).slice(0,40),...h[0]}:null;}
const later=o=>Math.max(Date.now(),((o&&o.updatedAt)||0)+1);
/* which days a stretch of time belongs to. once it has landed on a day it stays there: read again in another time zone, midnight is
   somewhere else, and days already lived would change */
function landed(S,id){
  const at=new Map(),put=(d,a,b)=>{const l=at.get(a);if(l)l.push([d,a,b]);else at.set(a,[[d,a,b]]);};
  for(const[k,x]of Object.entries(S.ext||{}))if(k.startsWith(id+'|')&&Array.isArray(x.iv))for(const[a,b]of x.iv)put(k.slice(id.length+1),a,b);
  for(const s of Object.values(S.sessions||{}))if(s.hid===id&&!s.deleted&&s.end>s.start){let a=s.start;const l=Object.entries(s.days||{}).sort((p,q)=>p[0]<q[0]?-1:1);if(l.reduce((n,x)=>n+x[1],0)===s.end-s.start)for(const[d,ms]of l){put(d,a,a+ms);a+=ms;}}
  return(a,b)=>{const o=[];for(let t=a;t<b;){const x=(at.get(t)||[]).filter(y=>y[2]>t&&y[2]<=b).sort((p,q)=>q[2]-p[2]||(p[0]<q[0]?-1:1))[0];if(!x)return E.slices(a,b);o.push(x);t=x[2];}return o;};
}
function fromTick(S,T,today,now){                       // everything since the link was made, however long hatch was closed
  const out={habits:null,ext:null,live:null};if(!T||!T.goals)return out;
  let first='9999';for(const s of Object.values(T.sessions||{})){const d=E.dk(s.start);if(d<first)first=d;}for(const c of Object.values(T.checks||{}))if(c.date<first)first=c.date;   // tick clears out old entries. what it no longer has, hatch keeps
  for(const h0 of linkedOf(S)){
    let h=h0;const g=T.goals[h.link.goalId];if(!g)continue;
    if(g.deleted){                                        // gone from tick: it retires here, and keeps its record
      if(h.history.at(-1).on!==false){const d=E.dk(g.updatedAt||now),f=d<h.history[0].from?h.history[0].from:d>today?today:d;(out.habits||(out.habits={}))[h.id]={...h,history:[...h.history.filter(x=>x.from<f),{...h.history.at(-1),from:f,on:false}],updatedAt:later(h)};}
      continue;}
    if(!canFollow(g))continue;
    /* links made before hatch followed goals: from today it does. days already lived stay as they were */
    if(!h.link.looks){const e=E.entry(h,today)||h.history.at(-1);h={...h,link:{...h.link,follow:today,looks:[{from:today,role:e.role,kind:e.kind}]}};}
    const hist=E.follow(h,g);
    if(hist){const n={...h,name:String(g.name||h.name).slice(0,40),history:hist};
      if(canon({...n,updatedAt:0})!==canon({...h0,updatedAt:0})){n.updatedAt=later(h0);(out.habits||(out.habits={}))[h.id]=n;}h=n;}
    const by={},days=landed(S,h.id);for(const s of Object.values(T.sessions||{}))if(!s.deleted&&s.goalId===g.id&&s.end>s.start)for(const[d,a,b]of days(s.start,s.end)){const x=by[d]||(by[d]={ms:0,iv:[],at:0});x.ms+=b-a;x.iv.push([a,b]);x.at=Math.max(x.at,s.end);}
    for(let d=h.link.from||today;d<=E.add(today,1);d=E.add(d,1)){   // a day further: it may already be tomorrow at home
      const x=by[d]||{ms:0,iv:[],at:0},c=(T.checks||{})[g.id+'|'+d],done=g.kind==='check'&&!!(c&&c.done),at=done?c.updatedAt||0:x.at,k=h.id+'|'+d,o=(S.ext||{})[k];
      x.iv.sort((p,q)=>p[0]-q[0]);
      if(!o&&!x.ms&&!done)continue;
      if(o&&(d<first||d===first&&E.diff(d,today)>=7)&&(x.ms<o.ms||o.done&&!done))continue;
      if(!o||o.ms!==x.ms||!!o.done!==done||canon(o.iv||null)!==canon(x.iv))(out.ext||(out.ext={}))[k]={ms:x.ms,iv:x.iv,done,at,updatedAt:later(o)};
    }
    const a=T.active;if(a&&a.goalId===g.id&&a.start&&a.start<=now+6e4&&E.entry(h,today))out.live={hid:h.id,start:a.start,goalId:g.id};
  }
  return out;
}

/* ---------- connecting ---------- */
async function begin(key,path,tick){if(root.Lab&&root.Lab.on)throw new Error('sync is off in test mode');                    // web: leaves for dropbox and comes back. desktop: returns a link, then a pasted code
  const v=b64u(crypto.getRandomValues(new Uint8Array(48))),ch=b64u(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))));
  const fix=(p,z)=>{p=(p||'').trim()||z;return p[0]==='/'?p:'/'+p;};
  const N={appKey:key,path:fix(path,'/hatch.json'),tickPath:fix(tick,'/tick.json'),verifier:v};
  if(N.path.toLowerCase()===N.tickPath.toLowerCase())throw new Error('hatch and tick need different files');   // checked first, so a typo can't drop a working connection
  D=N;
  dsave();
  const q={client_id:key,response_type:'code',code_challenge:ch,code_challenge_method:'S256',token_access_type:'offline'};
  if(!desk)q.redirect_uri=REDIRECT;
  const u='https://www.dropbox.com/oauth2/authorize?'+new URLSearchParams(q);
  if(desk){desk.open(u);return 'code';}
  location.href=u;
}
async function finish(code){
  if(!D.verifier)throw new Error('start again from connect');
  const q={code:code.trim(),grant_type:'authorization_code',code_verifier:D.verifier,client_id:D.appKey};if(!desk)q.redirect_uri=REDIRECT;
  const r=await http('https://api.dropboxapi.com/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(q).toString()});
  let j={};try{j=JSON.parse(r.text);}catch(e){}
  if(!r.ok||!j.refresh_token)throw new Error('dropbox said no: '+(j.error_description||j.error||r.status));
  D.access=j.access_token;D.exp=Date.now()+j.expires_in*1000;D.refresh=j.refresh_token;delete D.verifier;dsave();
}
async function returning(){
  if(root.Lab&&root.Lab.on)return false;
  const p=new URLSearchParams(location.search),code=p.get('code'),e=p.get('error_description')||p.get('error');
  if(!code&&!e)return false;
  history.replaceState(null,'',location.pathname);
  try{if(!code)throw new Error(e);await finish(code);return true;}catch(x){say('connect failed',String(x.message||x));return false;}
}
const api_={start(h){host=h;setInterval(()=>{if((desk?!resting:!document.hidden)&&Date.now()-failed>=60000)sync();},15000);if(desk&&desk.onRest)desk.onRest(v=>{resting=v;if(!v||unsent())sync();});   // a small check for news. after a problem, once a minute
  root.addEventListener('online',()=>sync());document.addEventListener('visibilitychange',()=>{if(document.hidden&&D.refresh&&news)localStorage.setItem('hatch_heard',news);if(!document.hidden||unsent())sync();});},   // on the way out, send right away
  over(){if(D.refresh){D.over=true;rev=null;sent='';dsave();}},
  sync,backup,keepTick,flush,begin,finish,returning,choose,goals,tickGoals,preview,fromTick,REDIRECT,get copyPath(){return copyPath();},get live(){return live&&!host.get().sessions[B.tid(live.start,live.goalId)]?live:null;},
  get on(){return !!D.refresh;},get heard(){return news;},get asking(){return !!D.ask;},get key(){return D.appKey||'';},get path(){return D.path||'/hatch.json';},get tickPath(){return tp();},get line(){return root.Lab&&root.Lab.on?'test mode, not synced':D.refresh?line:'on this device only';},get err(){return err;},
  off(){if(root.Lab&&root.Lab.on)return;localStorage.removeItem(DKEY);D={};rev=null;tickData=null;tickRev=null;extKey='';tickErr='';live=null;say('');}};
root.Sync=api_;
})(window);
