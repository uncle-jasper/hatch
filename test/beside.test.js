/* what stands beside the pet on the desktop. run: xvfb-run -a node test/beside.test.js [folder for pictures] */
const{_electron}=require('playwright'),A=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hatch-')),out=process.argv[2];
  const app=await _electron.launch({executablePath:require('electron'),args:['--no-sandbox','--user-data-dir='+dir,path.join(__dirname,'..')],env:{...process.env,HATCH_TEST:'1'}}),errs=[];
  let pet;for(let i=0;i<60&&!pet;i++){pet=app.windows().find(x=>x.url().endsWith('pet.html'));await wait(100);}pet.on('pageerror',e=>errs.push(e.message));await wait(700);
  await app.evaluate(({ipcMain})=>{const h=global.hatch,f=ipcMain.listeners('state')[0];ipcMain.removeAllListeners('state');const w=h.wins();w.panel.hide();   // from here on the test says what it's doing
    global.say=o=>f({sender:w.panel.webContents},{name:'Mo',form:'child',pose:'idle',still:false,hidden:false,poops:0,bubble:null,mo:null,pal:{ink:'#26231f',body:'#f2a65a',light:'#fffaf0',bg:'#c3cfa1'},...o});global.say({});h.out(true);});
  const pal=await app.evaluate(()=>global.hatch.peek().st.pal);A.ok(pal);
  const say=o=>app.evaluate((_,o)=>global.say(o),o),mode=m=>app.evaluate((_,m)=>global.hatch.mode(m),m),peek=()=>app.evaluate(()=>{const p=global.hatch.peek();return{...p,b:global.hatch.wins().pet.getBounds()};});
  const wa=await app.evaluate(({screen})=>screen.getPrimaryDisplay().workArea),on=q=>A.ok(q.b.x>=wa.x&&q.b.x+q.b.width<=wa.x+wa.width,'on screen '+JSON.stringify(q.b));
  const until=async(f,n=90)=>{let q;for(let i=0;i<n;i++){q=await peek();on(q);if(f(q))return q;await wait(70);}A.fail(f+' '+JSON.stringify(q));},snap=async n=>{await wait(250);if(out)await pet.screenshot({path:out+'/b-'+n+'.png',omitBackground:true});};
  await mode('corner');const home=await until(q=>!q.sent.moving&&q.x===wa.x+wa.width-88);A.equal(home.b.width,80);A.equal(home.b.x,wa.x+wa.width-88);
  await say({tree:true});let q=await until(q=>q.sent.wide);A.equal(q.b.width,136);A.equal(q.b.x+136,wa.x+wa.width);A.equal(q.x,home.x,'its corner is remembered');await snap('tree');const at=q.b.x+88;
  await say({tree:true,mo:'read'});q=await until(q=>q.sent.wide&&q.b.width===176);A.equal(q.b.x+128,at,'the tree does not budge');await snap('tree-read');
  await say({tree:true,bubble:'Move?'});q=await until(q=>q.talk&&q.b.width===220&&q.sent.wide);await snap('tree-bubble');
  await say({});q=await until(q=>q.b.width===80&&!q.sent.moving);A.equal(q.b.x,home.b.x,'back in its corner');console.log('ok makes room at the edge, and goes back');
  for(const[n,o]of[['cake',{cake:true}],['mug',{rest:true}],['mess',{poops:1}],['work',{work:true,still:true,timer:'12m / 1h'}],['sleep',{pose:'sleep',still:true}],['fireworks',{fw:true}],['work-tree',{work:true,still:true,tree:true}],...['paint','kite','lift','bubbles','fly','plant','sing'].map(m=>[m,{mo:m}])]){await say(o);await wait(200);await until(q=>q.sent.wide&&(!o.tree||q.b.width===176));await snap(n);}console.log('ok everything fits beside it');
  await say({tree:true});await mode('wander');await wait(250);let stops=0;for(let i=0;i<60;i++){const q=await peek();on(q);A.ok(!q.sent.tree&&q.b.width===80,'not carried about');stops+=!q.sent.moving;await wait(60);}await mode('chase');await wait(250);for(let i=0;i<20;i++){A.ok(!(await peek()).sent.tree);await wait(60);}
  await mode('corner');await until(q=>q.sent.tree&&q.sent.wide);console.log('ok the tree stays in the corner');
  /* picked up while standing over: it doesn't jump */
  const b0=(await peek()).b;await app.evaluate(({ipcMain})=>{const p=global.hatch.wins().pet;ipcMain.emit('grab',{sender:p.webContents});});q=await until(q=>!q.sent.wide);A.ok(Math.abs(q.b.x-b0.x)<=1);A.ok(!q.sent.tree);await app.evaluate(({ipcMain})=>ipcMain.emit('drop',{sender:global.hatch.wins().pet.webContents}));
  A.deepEqual(errs,[]);await app.close();fs.rmSync(dir,{recursive:true,force:true});console.log('all good');
})().catch(e=>{console.error(e);process.exit(1);});
