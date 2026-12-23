/* updates from inside the app. looks at this project's own releases on github, downloads the right file, checks it against
   the fingerprint github publishes, swaps it in beside the old one and restarts. nothing is installed without a click. */
'use strict';
const{app,net,shell,session}=require('electron');
const fs=require('original-fs'),path=require('path'),crypto=require('crypto'),{execFile,spawn}=require('child_process');
const REPO='https://github.com/uncle-jasper/hatch/releases',T=process.env.HATCH_TEST?process.env:{};
const FEED=T.HATCH_FEED||'https://api.github.com/repos/uncle-jasper/hatch/releases?per_page=10';
const MAC=process.platform==='darwin',WIN=process.platform==='win32',EXE=process.env.PORTABLE_EXECUTABLE_FILE||null;
const ASSET=MAC?`Hatch-mac-${process.arch}.zip`:WIN?'Hatch-win-x64.exe':null;
const mine=()=>T.HATCH_AS||app.getVersion();
const newer=(a,b)=>{const p=v=>String(v).replace(/^v/,'').split('.').map(n=>parseInt(n,10)||0),x=p(a),y=p(b);for(let i=0;i<3;i++)if((x[i]||0)!==(y[i]||0))return(x[i]||0)>(y[i]||0);return false;};
function pick(list,asset,now){                          // the newest finished release that has a file for this computer
  let best=null;for(const r of Array.isArray(list)?list:[]){if(!r||r.draft||!/^v?\d+\.\d+\.\d+$/.test(r.tag_name||'')||!newer(r.tag_name,best?best.version:now))continue;
    const a=(r.assets||[]).find(x=>x.name===asset&&x.state==='uploaded'&&/^sha256:[0-9a-f]{64}$/.test(x.digest||''));
    if(a)best={version:r.tag_name.replace(/^v/,''),url:a.browser_download_url,sha:a.digest.slice(7),size:a.size};}
  return best;
}
const trusted=u=>!!T.HATCH_FEED||String(u).startsWith(REPO+'/download/');

let st={state:'idle',version:null,latest:null,pct:0,err:null},found=null,tell=()=>{},busy=false;
const set=x=>{st={...st,...x};tell(st);};
const log=m=>{if(T.HATCH_LOG)fs.appendFileSync(T.HATCH_LOG,m+'\n');};
async function check(quiet){
  if(busy)return st;busy=true;if(!quiet)set({state:'checking',err:null});
  try{const r=await net.fetch(FEED,{headers:{accept:'application/vnd.github+json'},cache:'no-store'});if(!r.ok)throw new Error('github said '+r.status);
    found=pick(await r.json(),ASSET,mine());set({state:found?'ready':'none',latest:found&&found.version,err:null});
  }catch(e){log('check failed '+e.message);if(!quiet)set({state:'failed',err:'Could not check. Are you online?'});}
  busy=false;return st;
}
async function download(f,to){
  const r=await net.fetch(f.url);if(!r.ok||!r.body)throw new Error('the download failed');
  const h=crypto.createHash('sha256'),fd=fs.openSync(to,'w');let n=0,last=-1;
  try{for await(const c of r.body){const b=Buffer.from(c);fs.writeSync(fd,b);h.update(b);n+=b.length;const p=Math.floor(100*n/f.size);if(p!==last){last=p;set({pct:p});}}}finally{fs.closeSync(fd);}
  if(n!==f.size||h.digest('hex')!==f.sha)throw new Error('the download was damaged');
}
/* put `fresh` where `cur` is, keeping the old one at `old`. if the second step fails, the old one goes straight back */
function swap(cur,fresh,old){fs.renameSync(cur,old);try{fs.renameSync(fresh,cur);}catch(e){fs.renameSync(old,cur);throw e;}}
/* windows: start the new copy and get out of its way. desktop/replace.js has the rest */
const FRESH=EXE&&path.join(path.dirname(EXE),path.basename(EXE).replace(/\.exe$/i,'')+'-update.exe');
function handOver(fresh){return new Promise((ok,no)=>{
  const env={...process.env,HATCH_REPLACE:EXE};for(const k of Object.keys(env))if(/^PORTABLE_EXECUTABLE/i.test(k))delete env[k];
  const p=spawn(fresh,[],{detached:true,stdio:'ignore',cwd:path.dirname(EXE),env});p.once('error',no);p.once('spawn',()=>{p.unref();ok();});});}
const bundle=()=>path.resolve(process.execPath,'..','..','..');
const unzip=(z,to)=>new Promise((ok,no)=>execFile('/usr/bin/ditto',['-x','-k',z,to],e=>e?no(e):ok()));
async function install(){
  if(busy||!found)return st;busy=true;set({state:'downloading',pct:0,err:null});let next=null;
  try{
    if(!app.isPackaged||!trusted(found.url))throw new Error('this copy can\u2019t update itself');
    if(WIN){if(!EXE)throw new Error('this copy can\u2019t update itself');
      fs.rmSync(EXE+'.old',{force:true});await download(found,FRESH);await handOver(FRESH);
    }else{const b=bundle();if(!b.endsWith('.app')||b.includes('/AppTranslocation/'))throw new Error('move Hatch to Applications first');
      const s=path.join(path.dirname(b),'.hatch-update');fs.rmSync(s,{recursive:true,force:true});fs.mkdirSync(s);
      const z=path.join(s,'new.zip');await download(found,z);await unzip(z,path.join(s,'new'));
      const fresh=path.join(s,'new','Hatch.app');if(!fs.existsSync(path.join(fresh,'Contents','MacOS','Hatch')))throw new Error('the download was damaged');
      swap(b,fresh,path.join(s,'old.app'));next=path.join(b,'Contents','MacOS','Hatch');}
  }catch(e){log('install failed '+e.message);tidy();busy=false;const own=/^(this copy|move Hatch|the download)/.test(e.message);set({state:'failed',err:(own?e.message[0].toUpperCase()+e.message.slice(1):'It could not replace the app')+'. You can download it instead.'});return st;}
  log('installed '+found.version);set({state:'restarting',pct:100});
  try{session.defaultSession.flushStorageData();}catch(e){}
  if(next)app.relaunch({execPath:next,args:[]});app.quit();return st;
}
function tidy(){                                        // clear away the previous version
  for(const f of WIN&&EXE?[EXE+'.old',FRESH]:MAC&&app.isPackaged?[path.join(path.dirname(bundle()),'.hatch-update')]:[])try{fs.rmSync(f,{recursive:true,force:true});}catch(e){log('tidy later');}
}
function start(f){tell=f;st.version=mine();log('start '+process.pid);
  for(const s of[4,20])setTimeout(()=>{if(!busy)tidy();},s*1000);app.on('will-quit',()=>log('quit'));setTimeout(async()=>{await check(true);if(T.HATCH_AUTO&&found)install();},T.HATCH_AUTO?6000:8000);setInterval(()=>check(true),864e5);}
module.exports={start,check,install,page:()=>shell.openExternal(REPO),get state(){return st;},pick,newer,swap};
