/* hatch sync: one file in your own dropbox, merged both ways. tick's file is only ever read. */
(function(root){
'use strict';
const DKEY='hatch_dbx',E=root.Engine;
let D;try{D=root.Lab&&root.Lab.on?{}:JSON.parse(localStorage.getItem(DKEY)||'{}')||{};}catch(e){D={};}
const dsave=()=>root.Lab&&root.Lab.on?0:localStorage.setItem(DKEY,JSON.stringify(D));
const desk=root.desk||null,http=desk&&desk.fetch?desk.fetch:(u,o)=>fetch(u,o).then(async r=>({ok:r.ok,status:r.status,text:await r.text(),result:r.headers.get('dropbox-api-result')}));
const REDIRECT=location.origin+location.pathname;
const b64u=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const arg=o=>JSON.stringify(o).replace(/[\u007f-\uffff]/g,c=>'\\u'+('0000'+c.charCodeAt(0).toString(16)).slice(-4));
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
let host=null,line='',err='';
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
async function up(data,rev){                            // the only upload in hatch, and only ever to its own file
  const path=D.path||'/hatch.json';
  if(path===(D.tickPath||'/tick.json'))throw new Error('hatch needs its own file name');
  const r=await api('https://content.dropboxapi.com/2/files/upload',{'Content-Type':'application/octet-stream','Dropbox-API-Arg':arg({path,mode:rev?{'.tag':'update',update:rev}:{'.tag':'add'},autorename:false,mute:true})},JSON.stringify(data));
  if(r.ok){try{return JSON.parse(r.text).rev||true;}catch(e){return true;}}
  if(r.status===409)return false;                       // someone wrote first: read again, merge, retry
  throw new Error('dropbox upload '+r.status);
}

let busy=false,again=false,rev=null,sent='',tickRev=null,tickData=null,extKey='';
async function sync(force){
  if(!D.refresh||!host)return;
  if(D.ask)return;                                      // waiting for the person to choose which pet to keep
  if(busy){again=true;return;}
  busy=true;again=false;
  try{
    await readTick(force);
    for(let i=0;i<4;i++){
      const path=D.path||'/hatch.json',S=host.get();
      if(!force&&rev&&canon(S)===sent&&await revOf(path)===rev)break;
      const r=await down(path);
      if(r.data){
        const far=E.norm(r.data);
        if(!D.joined&&S.root&&far.root&&far.root.id!==S.root.id){D.ask=true;dsave();host.onChoice(far);say('waiting for you to choose');busy=false;return;}
        const m=E.merge(host.get(),far);
        if(canon(m)!==canon(host.get()))host.set(m);
      }
      if(!host.get().root)break;                        // nothing here and nothing there yet
      if(!D.joined){D.joined=true;dsave();}
      const now=host.get();
      if(r.data&&canon(E.norm(r.data))===canon(now)){rev=r.rev;sent=canon(now);break;}
      const w=await up(now,r.rev);
      if(w){rev=w===true?null:w;sent=canon(now);break;}
    }
    say('synced '+new Date().toTimeString().slice(0,5));
  }catch(e){say(navigator.onLine===false?'offline':'sync problem',navigator.onLine===false?'':String(e.message||e));}
  busy=false;if(again)setTimeout(sync,300);
}
async function choose(keep){                            // first connect, with a different pet on each side
  const r=await down(D.path||'/hatch.json');
  if(keep==='dropbox'&&r.data)host.set(E.norm(r.data),true);
  else{const S=host.get();S.root={...S.root,at:Date.now()};host.set(S);}
  delete D.ask;D.joined=true;dsave();return sync(true);
}

/* ---------- tick, read only ---------- */
const tp=()=>D.tickPath||'/tick.json';
async function readTick(force){
  const S=host.get(),linked=E.habits(S).filter(h=>h.link&&h.link.app==='tick'&&h.link.goalId);
  if(!linked.length&&!force)return;
  const today=E.dk(Date.now()),k=today+canon(linked.map(h=>[h.id,h.link,h.history]));
  const v=await revOf(tp());
  if(!v){tickData=null;return;}
  if(v!==tickRev||!tickData){tickData=(await down(tp())).data;tickRev=v;extKey='';}
  if(k===extKey)return;
  extKey=k;const x=fromTick(S,tickData,today);if(x)host.set({...host.get(),ext:{...host.get().ext,...x}});
}
function tickGoals(){return tickData&&tickData.goals?Object.values(tickData.goals).filter(g=>!g.deleted&&(g.kind==='check'||g.kind==='timer'||!g.kind)&&!(g.off&&g.off.some(o=>!o.to))).sort((a,b)=>a.order-b.order).map(g=>({id:g.id,name:g.name,kind:g.kind||'timer'})):null;}
function fromTick(S,T,today){                           // the last 8 days are copied in; older days stay as they were
  if(!T||!T.goals)return null;let out=null;
  for(const h of E.habits(S)){
    if(!h.link||h.link.app!=='tick')continue;const g=T.goals[h.link.goalId];if(!g||g.deleted)continue;
    const ss=Object.values(T.sessions||{}).filter(s=>!s.deleted&&s.goalId===g.id);
    for(let i=0;i<8;i++){
      const d=E.add(today,-i),e=E.entry(h,d);if(d<(h.link.from||today)||!e)continue;
      let ms=0,at=0;for(const s of ss){const x=E.splitDays(s.start,s.end)[d];if(x){ms+=x;at=Math.max(at,s.end);}}
      const c=(T.checks||{})[g.id+'|'+d];let done=false;
      if(g.kind==='check'){done=!!(c&&c.done);if(done)at=c.updatedAt;}
      else if(e.log==='check'){let t=0;for(const y of g.history||[])if(y.from<=d)t=y.pool?0:y.minutes||0;done=ms>0&&ms>=t*60000;}
      const k=h.id+'|'+d,o=(S.ext||{})[k];
      if(!o&&!ms&&!done)continue;
      if(!o||o.ms!==ms||o.done!==done)(out||(out={}))[k]={ms,done,at,updatedAt:Math.max(Date.now(),((o&&o.updatedAt)||0)+1)};
    }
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
const api_={start(h){host=h;setInterval(()=>{if(desk||!document.hidden)sync();},60000);root.addEventListener('online',()=>sync());document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});},
  sync,begin,finish,returning,choose,tickGoals,fromTick,REDIRECT,
  get on(){return !!D.refresh;},get asking(){return !!D.ask;},get key(){return D.appKey||'';},get path(){return D.path||'/hatch.json';},get tickPath(){return tp();},get line(){return root.Lab&&root.Lab.on?'test mode, not synced':D.refresh?line:'on this device only';},get err(){return err;},
  off(){if(root.Lab&&root.Lab.on)return;localStorage.removeItem(DKEY);D={};rev=null;tickData=null;tickRev=null;extKey='';say('');}};
root.Sync=api_;
})(window);
