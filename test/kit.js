/* shared by the browser tests: the real pages on a local server, a pretend dropbox, and a phone with a clock */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),A=require('assert');
const W=path.join(__dirname,'../web'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f.endsWith('/'))f+='index.html';const p=f.startsWith('/tick/')?path.join(__dirname,'tick.html'):path.join(W,f);if(!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':T[path.extname(p)]||'','cache-control':'max-age=600'});r.end(srv.next&&f.endsWith('version.js')?`(typeof self!=='undefined'?self:globalThis).HATCH_VERSION='${srv.next}';`:p.endsWith('tick.html')?fs.readFileSync(p,'utf8').replace(/\}\)\(\);\s*<\/script>/,"for(const[k,f]of Object.entries({S:()=>S}))Object.defineProperty(window,k,{get:f});Object.assign(window,{setCheck,isDone,startGoal,stopActive,sync,save});})();</script>"):fs.readFileSync(p));});
const files={},writes=[];let rev=1;                      // the pretend dropbox
async function fake(ctx){await ctx.route(/dropbox(api)?\.com/,async rt=>{const q=rt.request(),u=q.url(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-expose-headers':'dropbox-api-result'};
  const ok=(b,h={})=>rt.fulfill({status:200,headers:{...cors,...h},body:typeof b==='string'?b:JSON.stringify(b)}),no=()=>rt.fulfill({status:409,headers:cors,body:'{"error_summary":"path/not_found/"}'});
  if(q.method()==='OPTIONS')return ok('');
  if(u.includes('oauth2/authorize')){const p=new URL(u).searchParams;return rt.fulfill({status:302,headers:{location:p.get('redirect_uri')+'?code=abc'}});}
  if(u.includes('oauth2/token'))return ok({access_token:'t',refresh_token:'r',expires_in:14400});
  const a=JSON.parse(q.headers()['dropbox-api-arg']||q.postData()||'{}'),f=files[a.path];
  if(u.includes('/copy_v2')){const x=files[a.from_path];writes.push('copy '+a.to_path);if(!x)return no();if(files[a.to_path]&&a.autorename)a.to_path=a.to_path.replace('.json',' (1).json');else if(files[a.to_path])return rt.fulfill({status:409,headers:cors,body:'{"error_summary":"to/conflict/file/"}'});files[a.to_path]={...x,rev:'r'+(++rev)};return ok({});}
  if(u.includes('get_metadata'))return f?ok({rev:f.rev}):no();
  if(u.includes('/download'))return f?ok(f.body,{'dropbox-api-result':JSON.stringify({rev:f.rev})}):no();
  if(u.includes('/upload')){writes.push(a.path);if(a.mode['.tag']==='add'?f:(!f||a.mode.update!==f.rev))return rt.fulfill({status:409,headers:cors,body:'{"error_summary":"path/conflict/"}'});files[a.path]={body:q.postData(),rev:'r'+(++rev)};return ok({rev:'r'+rev});}
  no();});}
const errs=[];
async function device(b,t,url,store){const c=await b.newContext({viewport:{width:375,height:720},timezoneId:'Asia/Singapore',acceptDownloads:true,serviceWorkers:'block'});await fake(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:new Date(t)});if(store)await c.addInitScript(s=>{if(!localStorage.length)for(const k in s)localStorage.setItem(k,s[k]);},store);await p.goto(url||URL0);await p.waitForFunction(()=>window.App&&App.R);{const w=p.locator('[data-k=wset][data-v=writer]');if(await w.count())await w.click();}
  p.act=(x,o='')=>p.locator(`[data-act=${x}]${o}:visible`);p.state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hatch_state_v1')));p.pet=()=>p.evaluate(()=>{App.refresh();const r=App.R,q=r.pet;return q?{name:q.name,status:q.status,feed:q.feed,play:q.play,form:q.form,poops:q.poops.length}:{gone:true};});return p;}
async function setup(p,name){for(let i=0;i<8;i++)await p.act('wnext').click();await p.fill('#w-name',name);await p.act('wnext').click();await p.locator('[data-act=sure]').click();}
async function connect(p){await p.act('connect').first().click();await p.fill('#d-key','key');await p.act('conn').click();await p.waitForFunction(()=>window.Sync&&Sync.on&&/synced|choose/.test(Sync.line));}
/* a pet that follows every tick goal, both ways, as it was set up before 1.0.0. new pets can't any more, but older ones still do until they leave tick */
async function link(p){await p.evaluate(async()=>{await Sync.goals();const S=App.S,E=App.E,n=Date.now(),from=S.eggs[1].start,l=[];S.habits={};
  for(const g of Sync.tickGoals()){const v=Sync.preview(g.id,{role:'feed',kind:'mind'}),s=guess.judge(g.name,{freq:v.freq,log:v.log,days:v.days,times:v.times,minutes:v.minutes},l),lk={role:s.role,kind:s.kind,...(s.effort?{effort:s.effort}:{}),...(s.auto?{auto:s.auto}:{pick:true})},w=Sync.preview(g.id,lk),{name,...x}=w;l.push({...w,kind:s.kind});
    const id='h'+g.id;S.habits[id]={id,name,acts:[],remind:'',order:l.length-1,created:from,link:{app:'tick',goalId:g.id,from,follow:from,looks:[{from,...lk}]},history:[E.cleanEntry({...x,kind:s.kind,...(s.effort?{effort:s.effort}:{}),from,on:true},from)],updatedAt:n};}
  S.settings={...S.settings,tick:{on:true,from,asked:true},updatedAt:App.nx(S.settings)};App.save();App.refresh();});}
let URL0;
const open=()=>new Promise(r=>srv.listen(0,()=>{URL0=`http://localhost:${srv.address().port}/`;r(URL0);}));
module.exports={fake,chromium,fs,A,srv,files,writes,errs,device,setup,link,connect,open,bump:()=>'r'+(++rev)};
