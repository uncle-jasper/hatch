/* quitting sends first. run: xvfb-run -a node test/quit.test.js */
const{_electron}=require('playwright'),A=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function one(how){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hatch-')),box=path.join(dir,'box.json');
  const go=async()=>{const app=await _electron.launch({executablePath:require('electron'),args:['--no-sandbox','--user-data-dir='+dir,path.join(__dirname,'..')],env:{...process.env,HATCH_TEST:'1'}});let p;for(let i=0;i<80&&!p;i++){p=app.windows().find(x=>x.url().endsWith('index.html'));await wait(100);}await p.waitForFunction(()=>window.App&&App.E);return[app,p];};
  let[app,p]=await go();await p.waitForSelector('text=Start with');
  await app.evaluate(({ipcMain},box)=>{const fs=process.getBuiltinModule('fs');let rev=1;global.how='ok';ipcMain.removeHandler('fetch');ipcMain.handle('fetch',async(e,u,o)=>{if(global.how==='offline')throw new Error('offline');if(global.how==='stuck')await new Promise(()=>{});await new Promise(r=>setTimeout(r,150));const no={ok:false,status:409,text:'not_found'},ok=(t,r)=>({ok:true,status:200,text:t,result:r}),a=JSON.parse(o.headers['Dropbox-API-Arg']||o.body),has=a.path==='/hatch.json'&&fs.existsSync(box),r=JSON.stringify({rev:'r'+rev});
    if(u.includes('metadata'))return has?ok(r):no;if(u.includes('download'))return has?ok(fs.readFileSync(box,'utf8'),r):no;if(u.includes('upload')){fs.writeFileSync(box,o.body);rev++;return ok(JSON.stringify({rev:'r'+rev}));}return no;});},box);
  for(let i=0;i<4;i++)await p.locator('[data-act=wnext]').click();await p.fill('#w-name','Mo');await p.locator('[data-act=wnext]').click();await p.locator('[data-act=sure]').click();
  await p.evaluate(()=>{localStorage.hatch_dbx=JSON.stringify({appKey:'k',refresh:'r',access:'t',exp:9e15,joined:true});});await p.reload();await p.waitForFunction(()=>/synced/.test(Sync.line));
  const logs=()=>Object.values(JSON.parse(fs.readFileSync(box,'utf8')).logs||{}).filter(l=>l.done).length;A.equal(logs(),0);
  await app.evaluate((_,h)=>{global.how=h;},how);const t=Date.now(),done=new Promise(r=>app.process().once('exit',r));
  await p.locator('.tick').first().click();await app.evaluate(({app})=>{setTimeout(()=>app.quit(),0);});await done;const ms=Date.now()-t;
  A.equal(logs(),how==='ok'?1:0);A.ok(ms<(how==='stuck'?8000:4000),how+' took '+ms);
  [app,p]=await go();A.equal(await p.evaluate(()=>Object.values(App.S.logs).filter(l=>l.done).length),1,'still here');await app.close();fs.rmSync(dir,{recursive:true,force:true});console.log('ok quits when '+how,ms+'ms');
}
(async()=>{await Promise.all(['ok','offline','stuck'].map(one));console.log('all good');})().catch(e=>{console.error(e);process.exit(1);});
