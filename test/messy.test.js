// messy random days for two-way sync, ending in full agreement. run: node test/messy.test.js [from] [to]
// clocks that disagree, an older hatch in the mix, edits, moves, targets, pruning, midnight, many timers
const A=require('assert'),E=require('../web/engine.js'),B=require('../web/bridge.js');
const [from=1,to=2501]=process.argv.slice(2).map(Number),at=(d,h=12,m=0)=>{const[y,o,x]=d.split('-').map(Number);return new Date(y,o-1,x,h,m).getTime();},all=[0,1,2,3,4,5,6];
const hab=(id,g,o)=>({id,name:id,acts:[],order:0,created:'2027-01-01',link:{app:'tick',goalId:g,from:'2027-01-01',follow:'2027-01-01',looks:[{from:'2027-01-01',role:'feed',kind:'mind'}]},history:[E.cleanEntry({from:'2027-01-01',log:'check',freq:'daily',role:'feed',kind:'mind',...o},'2027-01-01')],updatedAt:1});
const S0=()=>E.norm({root:{id:'r',at:1},settings:{tick:{on:true,from:'2027-01-01'},rules:[{from:'2027-01-01',diff:'classic',life:'quarter',v:7}],updatedAt:1},eggs:{1:{start:'2027-01-01',name:'Mo',updatedAt:1}},habits:{c:hab('c','gc',{}),t:hab('t','gt',{log:'timer',minutes:30}),u:hab('u','gu',{log:'timer',freq:'total',minutes:180,role:'meal'})}});
const goal=(id,kind,m)=>({id,name:id,kind,order:0,created:'2026-01-01',history:[{from:'2026-01-01',minutes:m,days:all}],updatedAt:5});
const T0=()=>({goals:{gc:goal('gc','check',0),gt:goal('gt','timer',30),gu:goal('gu','timer',180),gx:goal('gx','timer',30)},sessions:{old:{id:'old',goalId:'gt',start:at('2026-05-01'),end:at('2026-05-01',13),updatedAt:1}},checks:{'gc|2026-05-01':{id:'gc|2026-05-01',goalId:'gc',date:'2026-05-01',done:true,updatedAt:1}},active:{goalId:null,start:null,updatedAt:3},meta:{keepDays:365,updatedAt:1}});
const merge=(a,b)=>{const o={};for(const m of['goals','sessions','checks']){o[m]={...a[m]};for(const[k,x]of Object.entries(b[m]))if(!o[m][k]||(x.updatedAt||0)>(o[m][k].updatedAt||0))o[m][k]=x;}for(const m of['active','meta'])o[m]=(b[m].updatedAt||0)>(a[m].updatedAt||0)?b[m]:a[m];return o;};
const G={c:'gc',t:'gt',u:'gu'};let bad=0,ops=0;   // 105601 always runs: it once left an old timer on in tick until the next sync
for(const seed of[105601,...Array.from({length:to-from},(_,i)=>from+i)]){let q=seed*48271%2147483647;const R=n=>(q=q*48271%2147483647)%n;
  const skew=[0,1,2,3].map(()=>seed%3?R(9000)-4500:0),H=[S0(),S0()],K=[T0(),T0()];let hf=S0(),tf=T0(),clock=at('2027-01-03',R(24)),id=0;const older=seed%5===0;
  const N=i=>clock+skew[i],nx=(o,n)=>Math.max(n,((o&&o.updatedAt)||0)+1);
  const sh=(i,push=true)=>{const now=N(i);if(push&&!(older&&i===1)){const r=B.reconcile(H[i],tf,now);if(r.T){A.ok(B.safe(tf,r.T),'safe');tf=r.T;}if(r.S)H[i]=B.apply(H[i],r.S);let w=B.reconcile(H[i],tf,now),c=0;while(w.T||w.S){A.ok(older&&++c<3,'settles '+seed);if(w.T)tf=w.T;if(w.S)H[i]=B.apply(H[i],w.S);w=B.reconcile(H[i],tf,now);}}
    H[i]=E.norm(E.merge(H[i],hf));hf=H[i];},st=i=>{K[i]=tf=merge(K[i],tf);};
  const stopT=(t,n)=>{const a=t.active;if(!a.goalId)return;if(n-a.start>=1e4){const i=B.tid(a.start,a.goalId);t.sessions={...t.sessions,[i]:{id:i,goalId:a.goalId,start:a.start,end:n,updatedAt:n}};}t.active={goalId:null,start:null,updatedAt:Math.max(n,a.updatedAt+1)};};
  const stopH=(s,n)=>{const a=s.active;if(!a.hid)return;if(older&&s===H[1]){const k='s'+seed+'_'+id++;s.sessions={...s.sessions,[k]:{id:k,hid:a.hid,start:a.start,end:n,days:E.splitDays(a.start,n),updatedAt:n}};s.active={hid:null,start:null,updatedAt:nx(a,n)};return;}const k=B.tid(a.start,G[a.hid]);s.sessions={...s.sessions,[k]:{id:k,hid:a.hid,tick:G[a.hid],start:a.start,end:n,days:E.splitDays(a.start,n),updatedAt:n,...(n-a.start<1e4?{deleted:true}:{})}};s.active={hid:null,start:null,updatedAt:nx(a,n)};};
  for(let n=0;n<60;n++){clock+=R(4)?(1+R(90))*6e4:1+R(8000);ops++;const i=R(2),hn=N(i),tn=N(2+i),s=H[i],t=K[i];
    switch(R(16)){
      case 0:case 1:{const d=E.add(E.dk(hn),-R(3)),l=s.logs['c|'+d];if(d<'2027-01-01')break;s.logs={...s.logs,['c|'+d]:{hid:'c',date:d,done:!(l&&l.done),at:hn,updatedAt:nx(l,hn)}};break;}
      case 2:{const d=E.add(E.dk(tn),-R(3)),c=t.checks['gc|'+d];t.checks={...t.checks,['gc|'+d]:{id:'gc|'+d,goalId:'gc',date:d,done:!(c&&c.done),updatedAt:nx(c,tn)}};break;}
      case 3:case 4:{const h=['t','u'][R(2)];if(s.active.hid===h)stopH(s,hn);else{if(s.active.hid)stopH(s,hn);s.active={hid:h,start:hn,updatedAt:nx(s.active,hn)};}break;}
      case 5:case 6:{const g=['gt','gu','gx'][R(3)];if(t.active.goalId===g)stopT(t,tn);else{if(t.active.goalId)stopT(t,tn);t.active={goalId:g,start:tn,updatedAt:Math.max(tn,t.active.updatedAt+1)};}break;}
      case 7:{const k=Object.keys(t.sessions).filter(x=>x!=='old');if(!k.length)break;const x=t.sessions[k[R(k.length)]],w=R(4);t.sessions={...t.sessions,[x.id]:{...x,...(w===0?{deleted:true}:w===1?{end:x.end+6e5}:w===2?{goalId:['gt','gu','gx'][R(3)]}:{start:x.start-6e5}),updatedAt:nx(x,tn)}};break;}
      case 8:{const h=['t','u'][R(2)],d=E.add(E.dk(hn),-R(2));if(d<'2027-01-01')break;const[a,b]=B.place(d,(5+R(90))*6e4,hn),k='s'+seed+'_'+id++;s.sessions={...s.sessions,[k]:{id:k,hid:h,start:a,end:b,days:E.splitDays(a,b),updatedAt:hn}};break;}
      case 9:{const k=Object.keys(s.sessions).filter(x=>!s.sessions[x].deleted);if(!k.length)break;const x=s.sessions[k[R(k.length)]];s.sessions={...s.sessions,[x.id]:{...x,deleted:true,updatedAt:nx(x,hn)}};break;}
      case 10:s.cares={...s.cares,'target|u':{date:E.dk(hn),goalId:'gu',minutes:30*(1+R(8)),at:hn,updatedAt:nx(s.cares['target|u'],hn)}};break;
      case 11:{const g=t.goals.gu,d=E.dk(tn),l=g.history.at(-1);t.goals={...t.goals,gu:{...g,history:g.history.filter(h=>h.from<d).concat({...l,from:d,minutes:30*(1+R(8))}),updatedAt:nx(g,tn)}};break;}
      case 12:case 13:sh(i);break;default:st(i);}}
  for(let k=0;k<6;k++){clock+=20000;sh(0);sh(1);st(0);st(1);}
  try{const w='seed '+seed;for(const m of['sessions','checks','goals','active'])A.deepEqual(K[0][m],K[1][m],w+' ticks '+m);for(const m of['logs','sessions','active'])A.deepEqual(H[0][m],H[1][m],w+' hatches '+m);
    for(const l of Object.values(H[0].logs))A.equal(!!l.done,!!(tf.checks['gc|'+l.date]||{}).done,w+' check');
    const live=(o,g)=>Object.values(o).filter(x=>!x.deleted&&x.goalId===g&&x.id!=='old').map(x=>x.start+'-'+x.end).sort(),mine=h=>Object.values(H[0].sessions).filter(x=>!x.deleted&&x.hid===h).map(x=>x.start+'-'+x.end).sort();
    for(const h of['t','u'])for(const x of mine(h))A.ok(live(tf.sessions,G[h]).includes(x),w+' hatch has time tick lacks '+h);
    A.equal(H[0].active.hid?H[0].active.start+G[H[0].active.hid]:'',H[0].active.hid?tf.active.start+tf.active.goalId:'',w+' timer');
    for(const g of['gc','gt','gx'])A.deepEqual(tf.goals[g],T0().goals[g]);A.deepEqual(tf.sessions.old,T0().sessions.old);A.deepEqual(tf.goals.gu.history[0].from,'2026-01-01');A.ok(tf.goals.gu.history.every((x,i,l)=>!i||x.from>l[i-1].from));A.deepEqual(tf.meta,T0().meta);
  }catch(e){if(bad++<4)console.log(e.message.split('\n').slice(0,14).join('\n'));}}
console.log(to-from+1,'messy lives,',bad,'that ended in disagreement');process.exit(bad?1:0);
