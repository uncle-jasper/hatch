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
  const T=q=>q.tree,over=(p,t)=>p.x+72>t.x&&p.x<t.x+t.width;
  await say({tree:true});let q=await until(q=>T(q)&&!q.sent.moving&&q.b.x===wa.x+wa.width-136);const at=JSON.stringify(q.tree);A.equal(q.tree.x+q.tree.width,wa.x+wa.width-4);A.equal(q.tree.y+q.tree.height,wa.y+wa.height);await snap('beside-tree');const same=q=>A.equal(JSON.stringify(q.tree),at,'planted');
  const tw=app.windows().find(x=>x.url().endsWith('decor.html'));A.ok(await tw.evaluate(()=>{const c=document.getElementById('c');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);}),'the tree is drawn');
  if(out){await tw.screenshot({path:out+'/b-tree.png',omitBackground:true});}
  for(const o of[{mo:'read'},{cake:true},{work:true,still:true,timer:'12m / 1h'}]){await say({tree:true,...o});await wait(200);q=await until(q=>q.sent.wide&&!q.sent.moving);A.equal(q.b.x+128,q.tree.x,'room for both');same(q);}
  await say({tree:true,bubble:'Move?'});q=await until(q=>q.talk&&q.b.width===220);same(q);
  await say({});q=await until(q=>!T(q)&&q.b.width===80&&!q.sent.moving);A.equal(q.b.x,home.b.x,'back in its corner');console.log('ok makes room at the edge, and goes back');
  for(const[n,o]of[['cake',{cake:true}],['mug',{rest:true}],['work',{work:true,still:true,timer:'12m / 1h'}],['sleep',{pose:'sleep',still:true}],['fireworks',{fw:true}],...['paint','kite','lift','bubbles','fly','plant','sing'].map(m=>[m,{mo:m}])]){await say(o);await wait(200);await until(q=>q.sent.wide&&!q.sent.moving);await snap(n);}console.log('ok everything fits beside it');
  await say({tree:true});await app.evaluate(()=>{global.rnd=Math.random;Math.random=()=>.5;});await mode('wander');await wait(250);let far=0;for(let i=0;i<70;i++){q=await peek();on(q);same(q);far=Math.max(far,Math.abs(q.b.x-q.tree.x));await wait(60);}A.ok(far>120,'it wandered off');await app.evaluate(()=>{Math.random=global.rnd;});await mode('chase');for(let i=0;i<20;i++){same(await peek());await wait(60);}
  await say({tree:true,work:true,still:true});q=await until(q=>q.sent.wide&&!q.sent.moving);A.ok(!over(q.b,q.tree),'works beside it, not in front');same(q);await say({tree:true});
  await mode('corner');await until(q=>!q.sent.moving&&q.b.x===wa.x+wa.width-136);console.log('ok the tree stays planted while the pet roams');
  /* picked up and let go, it drops to the ground and the tree never moves */
  const carry=(dx,dy)=>app.evaluate(({ipcMain,screen},[dx,dy])=>{const h=global.hatch,w=h.wins().pet,s={sender:w.webContents},real=screen.getCursorScreenPoint;let c=screen.getCursorScreenPoint();screen.getCursorScreenPoint=()=>c;ipcMain.emit('grab',s);c={x:c.x+dx,y:c.y+dy};return new Promise(r=>setTimeout(()=>{const up=h.peek();ipcMain.emit('drop',s);screen.getCursorScreenPoint=real;r({x:up.x,y:up.y,tree:up.tree});},400));},[dx,dy]);
  const floor=wa.y+wa.height-80;
  let u=await carry(-300,-200);same(u);A.equal(u.y,floor-200);q=await until(q=>{same(q);return q.y===floor&&!q.sent.moving;});A.equal(q.b.x,wa.x+wa.width-436,'stays where it was put, on the ground');
  u=await carry(330,-150);same(u);q=await until(q=>{same(q);return q.y===floor&&q.b.x===wa.x+wa.width-136;});A.ok(!over(q.b,q.tree),'dropped on the tree, it settles beside it');
  for(const m of['wander','chase']){await mode(m);await wait(200);u=await carry(-200,-150);same(u);for(let i=0;i<14;i++){same(await peek());await wait(60);}if(m==='wander')await until(q=>q.y===floor);}
  await mode('corner');await until(q=>q.y===floor&&!q.sent.moving&&q.b.x===wa.x+wa.width-136,150);
  await app.evaluate(()=>global.hatch.out(false));await wait(300);A.equal((await peek()).tree,null,'gone when it goes back in');console.log('ok it drops when let go, and the tree stays on the ground');
  /* a mess stays where it was left */
  {await app.evaluate(()=>{global.hatch.out(true);global.hatch.wins().panel.hide();});const mw=app.windows().find(x=>x.url().endsWith('#mess')),apart=q=>{A.ok(q.mess.x>=wa.x&&q.mess.x+32<=wa.x+wa.width&&q.mess.y+32<=wa.y+wa.height,'on screen');if(q.tree)A.ok(q.mess.x+32<=q.tree.x||q.mess.x>=q.tree.x+44||q.mess.y>=q.tree.y+56||q.mess.y+32<=q.tree.y,'clear of the tree');};
  for(const m of['wander','chase','corner'])for(const tree of[true,false]){await say({tree});await mode(m);await wait(400);await say({tree,poops:1});let q=await until(q=>q.mess);const at=JSON.stringify(q.mess);apart(q);A.equal(q.mess.y+32,wa.y+wa.height);let still=0;
    for(let i=0;i<22;i++){q=await peek();on(q);A.equal(JSON.stringify(q.mess),at,m+': stays put');if(!q.sent.moving)still++;await wait(60);}
    if(m==='corner'){q=await until(q=>!q.sent.moving);A.ok(q.mess.x+32<=q.b.x,'not under the pet');A.equal(JSON.stringify(q.mess),at);}
    if(m==='corner'&&tree&&out)await mw.screenshot({path:out+'/b-mess.png',omitBackground:true});
    A.ok(await mw.evaluate(()=>{const c=document.getElementById('c');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);}));await say({tree});await until(q=>!q.mess);}
  await say({poops:1});await until(q=>q.mess);await app.evaluate(()=>{global.hatch.out(false);global.hatch.wins().panel.hide();});await wait(200);A.equal((await peek()).mess,null);console.log('ok a mess stays where it was left');}
  A.deepEqual(errs,[]);await app.close();fs.rmSync(dir,{recursive:true,force:true});console.log('all good');
})().catch(e=>{console.error(e);process.exit(1);});
