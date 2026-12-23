/* runs on a real mac or windows machine after a build: starts the packaged app, lets it update itself from a pretend
   release page on this computer, and checks the new copy is in place and running */
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto'),{spawn,execFileSync}=require('child_process'),A=require('assert');
const MAC=process.platform==='darwin',wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const name=MAC?`Hatch-mac-${process.arch}.zip`:'Hatch-win-x64.exe',built=path.join(__dirname,'../dist',name),dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'hatch-up-')),log=path.join(dir,'log.txt');
  let exe,mark;
  if(MAC){execFileSync('/usr/bin/ditto',['-x','-k',built,dir]);exe=path.join(dir,'Hatch.app/Contents/MacOS/Hatch');mark=path.join(dir,'Hatch.app/Contents/old-marker');fs.writeFileSync(mark,'');}
  else{exe=path.join(dir,'Hatch.exe');fs.copyFileSync(built,exe);}
  const ino=()=>fs.statSync(exe,{bigint:true}).ino,before=ino(),bytes=fs.readFileSync(built),sha=crypto.createHash('sha256').update(bytes).digest('hex');let gets=0;
  const srv=http.createServer((q,r)=>{if(q.url==='/file'){gets++;r.writeHead(200,{'content-length':bytes.length});return r.end(bytes);}
    r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(gets?[]:[{tag_name:'v99.0.0',assets:[{name,state:'uploaded',digest:'sha256:'+sha,size:bytes.length,browser_download_url:`http://127.0.0.1:${srv.address().port}/file`}]}]));}).listen(0,'127.0.0.1');
  await new Promise(r=>srv.on('listening',r));
  spawn(exe,[],{detached:true,stdio:'ignore',env:{...process.env,HATCH_TEST:'1',HATCH_AUTO:'1',HATCH_AS:'0.0.1',HATCH_LOG:log,HATCH_FEED:`http://127.0.0.1:${srv.address().port}/releases`}}).unref();
  const read=()=>fs.existsSync(log)?fs.readFileSync(log,'utf8').trim().split('\n'):[],starts=()=>read().filter(x=>x.startsWith('start'));
  for(let i=0;i<240&&starts().length<2&&!read().some(x=>x.startsWith('install failed'));i++)await wait(1000);
  await wait(9000);for(let i=0;i<30&&fs.readdirSync(dir).some(x=>/-update/.test(x));i++)await wait(1000);console.log(read().join('\n'));console.log(fs.readdirSync(dir).join(' '));
  for(const s of starts())try{process.kill(+s.split(' ')[1]);}catch(e){}
  A.equal(starts().length,2,'it restarted once');A.equal(gets,1);A.notEqual(ino(),before,'a new file is in place');if(mark)A.ok(!fs.existsSync(mark));
  A.ok(!fs.readdirSync(dir).some(x=>/-update/.test(x)),'tidied up');console.log('ok updated itself');srv.close();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
