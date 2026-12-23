/* windows only. windows keeps the app's file locked until it has fully closed, so the new copy waits for that, puts itself
   where the old one was, starts it from there and leaves. if anything fails, the old one goes straight back */
'use strict';
const{app}=require('electron'),fs=require('original-fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const cur=process.env.HATCH_REPLACE,me=process.env.PORTABLE_EXECUTABLE_FILE,old=cur+'.old',wait=ms=>new Promise(r=>setTimeout(r,ms));
const log=m=>{if(process.env.HATCH_TEST&&process.env.HATCH_LOG)fs.appendFileSync(process.env.HATCH_LOG,m+'\n');};
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'hatch-swap-')));
(async()=>{
  log('replace '+process.pid);
  if(me&&path.dirname(me)===path.dirname(cur)&&me!==cur&&/\.exe$/i.test(cur)){
    let free=false;for(let i=0;i<240&&!free;i++){try{fs.renameSync(cur,old);free=true;}catch(e){if(i%20===0)log('waiting '+e.code);await wait(500);}}
    if(free){try{fs.copyFileSync(me,cur);log('replaced');}catch(e){log('put back '+e.message);fs.rmSync(cur,{force:true});fs.renameSync(old,cur);}}
    if(free){const env={...process.env};delete env.HATCH_REPLACE;for(const k of Object.keys(env))if(/^PORTABLE_EXECUTABLE/i.test(k))delete env[k];
      spawn(cur,[],{detached:true,stdio:'ignore',cwd:path.dirname(cur),env}).unref();}
  }
})().catch(e=>log('replace failed '+e.message)).finally(()=>setTimeout(()=>app.exit(),500));
