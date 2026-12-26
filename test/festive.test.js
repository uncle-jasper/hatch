/* the holidays on the desktop: the turkey, the cherry tree, hearts, the peel and rowing. run: xvfb-run -a node test/festive.test.js [folder for a recording] */
const{_electron}=require('playwright'),A=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const out=process.argv[2],app=await _electron.launch({executablePath:require('electron'),args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync(path.join(os.tmpdir(),'hatch-')),path.join(__dirname,'..')],env:{...process.env,HATCH_TEST:'1'}}),errs=[];
  let pet,tw;for(let i=0;i<80&&!(pet&&tw);i++){pet=app.windows().find(x=>x.url().endsWith('pet.html'));tw=app.windows().find(x=>x.url().endsWith('decor.html'));await wait(100);}for(const w of[pet,tw])w.on('pageerror',e=>errs.push(e.message));await wait(700);
  await app.evaluate(({ipcMain})=>{const h=global.hatch,f=ipcMain.listeners('state')[0];ipcMain.removeAllListeners('state');const w=h.wins();w.panel.hide();
    global.say=o=>f({sender:w.panel.webContents},{name:'Mo',form:'child',pose:'idle',still:false,hidden:false,poops:0,bubble:null,mo:null,pal:{ink:'#26231f',body:'#f2a65a',light:'#fffaf0',bg:'#c3cfa1'},...o});global.say({});h.out(true);});
  const say=o=>app.evaluate((_,o)=>global.say(o),o),mode=m=>app.evaluate((_,m)=>global.hatch.mode(m),m),peek=()=>app.evaluate(()=>({...global.hatch.peek(),b:global.hatch.wins().pet.getBounds()}));
  const wa=await app.evaluate(({screen})=>screen.getPrimaryDisplay().workArea),floor=wa.y+wa.height-80;
  const look=async(f,n=110)=>{let q;for(let i=0;i<n;i++){q=await peek();A.ok(q.b.x>=wa.x&&q.b.x+q.b.width<=wa.x+wa.width,'on screen');if(f(q))return q;await wait(80);}A.fail(f+' '+JSON.stringify(q));};
  const pic=w=>w.evaluate(()=>document.getElementById('c').toDataURL()),rec=async(n,k)=>{if(!out)return;const l=[];for(let i=0;i<k;i++){const t=Date.now(),q=await peek();l.push({b:q.b,off:q.sent.off,side:q.sent.side,tree:q.tree,pet:await pic(pet),deco:q.tree?await pic(tw):null});await wait(Math.max(0,120-(Date.now()-t)));}fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify({wa,l}));};
  /* turkey and cherry tree: planted in the corner, with room for the pet beside them */
  await mode('corner');for(const[k,w,h]of[['turkey',76,60],['blossom',64,56],['turkey',76,60]]){await say({corner:k});const q=await look(q=>q.tree&&q.tree.width===w&&!q.sent.moving&&q.b.x===wa.x+wa.width-w-92);A.equal(q.tree.height,h);A.equal(q.tree.x+w,wa.x+wa.width-4);A.equal(q.tree.y+h,wa.y+wa.height);
    await wait(500);const s=new Set();for(let i=0;i<10;i++){s.add(await pic(tw));await wait(110);}A.equal(s.size,2,k+' moves, slowly');
    A.deepEqual(await tw.evaluate(()=>{const c=document.getElementById('c');return[c.width/4,c.height/4,c.clientWidth,c.clientHeight];}),[w,h,w,h]);await rec(k,40);}
  await say({corner:'turkey',mo:'read'});{const q=await look(q=>q.sent.wide&&!q.sent.moving);A.ok(q.b.x+q.b.width<=q.tree.x+8,'room for a book');}console.log('ok the turkey and the cherry tree stand in the corner');
  /* hearts */
  await say({fw:'hearts'});await look(q=>q.sent.wide&&!q.sent.moving);{const s=new Set();for(let i=0;i<12;i++){s.add(await pic(pet));await wait(120);}A.ok(s.size>3,'they rise');}await rec('hearts',60);console.log('ok hearts float up');
  /* the peel stays on whatever it's doing */
  for(const f of['child','teen','body','mind','craft','home','scruffy','allround','allround-body']){await say({form:f});await wait(420);const a=await pic(pet);await say({form:f,peel:true});await wait(420);A.notEqual(await pic(pet),a,f);}
  await say({peel:true});await mode('wander');await rec('peel',70);console.log('ok wears the peel');
  /* rowing */
  await say({boat:true});await app.evaluate(()=>{global.rnd=Math.random;Math.random=()=>.5;});await mode('wander');let q=await look(q=>q.sent.boat&&q.sent.moving&&q.b.width===136),seen=new Set(),last=null;
  for(let i=0;i<900&&seen.size<1;i++){q=await peek();A.ok(q.b.x>=wa.x&&q.b.x+q.b.width<=wa.x+wa.width,'in the water');A.equal(q.b.y,floor);A.ok(q.sent.boat,'never walks on the way');if(last&&last.sent.boat===q.sent.boat)A.ok(Math.abs(q.b.x-last.b.x)<40);
    if(q.b.x<=wa.x+6||q.b.x+q.b.width>=wa.x+wa.width-6)seen.add(q.b.x<=wa.x+6?'l':'r');last=q;if(i===8){await rec('boat',90);last=null;}await wait(40);}
  A.ok(seen.size>=1,'reaches an edge');await app.evaluate(()=>{Math.random=global.rnd;});
  await mode('corner');q=await look(q=>q.sent.boat&&!q.sent.moving&&q.b.x+q.b.width===wa.x+wa.width,160);A.equal(q.b.width,136);
  await mode('chase');q=await look(q=>!q.sent.boat);await say({boat:true,poops:1});await say({});await mode('corner');q=await look(q=>!q.sent.boat&&!q.sent.moving&&q.b.width===80);console.log('ok rows along the bottom and into the corner, and never flies');
  A.deepEqual(errs,[]);console.log('all good');await app.close().catch(()=>{});process.exit(0);
})().catch(e=>{console.error(e.message.slice(0,1500));process.exit(1);});
