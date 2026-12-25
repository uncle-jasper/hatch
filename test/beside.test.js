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
  await say({corner:'tree'});let q=await until(q=>T(q)&&!q.sent.moving&&q.b.x===wa.x+wa.width-136);const at=JSON.stringify(q.tree);A.equal(q.tree.x+q.tree.width,wa.x+wa.width-4);A.equal(q.tree.y+q.tree.height,wa.y+wa.height);await snap('beside-tree');const same=q=>A.equal(JSON.stringify(q.tree),at,'planted');
  const tw=app.windows().find(x=>x.url().endsWith('decor.html'));A.ok(await tw.evaluate(()=>{const c=document.getElementById('c');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);}),'the tree is drawn');
  if(out){await tw.screenshot({path:out+'/b-tree.png',omitBackground:true});}
  for(const o of[{mo:'read'},{cake:true},{work:true,still:true,timer:'12m / 1h'}]){await say({corner:'tree',...o});await wait(200);q=await until(q=>q.sent.wide&&!q.sent.moving);A.equal(q.b.x+128,q.tree.x,'room for both');same(q);}
  await say({corner:'tree',bubble:'Move?'});q=await until(q=>q.talk&&q.b.width===220);same(q);
  await say({});q=await until(q=>!T(q)&&q.b.width===80&&!q.sent.moving);A.equal(q.b.x,home.b.x,'back in its corner');console.log('ok makes room at the edge, and goes back');
  for(const[n,o]of[['cake',{cake:true}],['mug',{rest:true}],['work',{work:true,still:true,timer:'12m / 1h'}],['sleep',{pose:'sleep',still:true}],['fireworks',{fw:true}],...['paint','kite','lift','bubbles','fly','plant','sing'].map(m=>[m,{mo:m}])]){await say(o);await wait(200);await until(q=>q.sent.wide&&!q.sent.moving);await snap(n);}console.log('ok everything fits beside it');
  await say({corner:'tree'});await app.evaluate(()=>{global.rnd=Math.random;Math.random=()=>.5;});await mode('wander');await wait(250);let far=0;for(let i=0;i<70;i++){q=await peek();on(q);same(q);far=Math.max(far,Math.abs(q.b.x-q.tree.x));await wait(60);}A.ok(far>120,'it wandered off');await app.evaluate(()=>{Math.random=global.rnd;});await mode('chase');for(let i=0;i<20;i++){same(await peek());await wait(60);}
  await say({corner:'tree',work:true,still:true});q=await until(q=>q.sent.wide&&!q.sent.moving);A.ok(!over(q.b,q.tree),'works beside it, not in front');same(q);await say({corner:'tree'});
  await mode('corner');await until(q=>!q.sent.moving&&q.b.x===wa.x+wa.width-136);console.log('ok the tree stays planted while the pet roams');
  /* eating, playing and growing: it stops for them, wherever it is, and there is room for the food */
  for(const m of['wander','chase','corner'])for(const[k,o]of[['eat',{mo:'eat'}],['play',{mo:'play'}],['feast',{mo:'feast'}],['grow',{grow:{from:'child',to:'teen'},form:'teen'}]]){await mode(m);await say({corner:'tree'});await wait(120);const id=m+k;await say({corner:'tree',show:id,...o});q=await until(q=>(k==='grow'||q.sent.wide)&&!q.sent.moving&&q.y===(m==='chase'?q.y:wa.y+wa.height-80));const x=q.x;await wait(250);q=await peek();A.equal(q.x,x,'stands still for '+k);if(k!=='grow')A.ok(!q.tree||q.b.x+128<=q.tree.x+60||q.b.x>q.tree.x+44);if(m==='corner'&&out)await pet.screenshot({path:out+'/b-'+k+'.png',omitBackground:true});}
  console.log('ok eats, plays and grows out in the open');
  /* other things in the corner */
  for(const k of['lantern','pumpkin']){await say({corner:k});await wait(900);A.ok(await tw.evaluate(()=>{const c=document.getElementById('c');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);}));if(out)await tw.screenshot({path:out+'/b-'+k+'.png',omitBackground:true});}await say({corner:'tree'});
  /* its menu hangs on its window, so it holds still while the menu is open */
  await mode('chase');await app.evaluate(({ipcMain,Menu,screen})=>{global.pop=Menu.prototype.popup;Menu.prototype.popup=function(o){global.shut=o.callback;};ipcMain.emit('menu',{sender:global.hatch.wins().pet.webContents});global.real=screen.getCursorScreenPoint;screen.getCursorScreenPoint=()=>({x:60,y:60});});await wait(100);q=await peek();A.ok(q.menuing);{const k=JSON.stringify(q.b);for(let i=0;i<8;i++){await wait(90);A.equal(JSON.stringify((await peek()).b),k,'still while the menu is open');}}
  await app.evaluate(({Menu})=>{global.shut();Menu.prototype.popup=global.pop;});await wait(500);A.notEqual((await peek()).x,q.x,'off again');await app.evaluate(({screen})=>{screen.getCursorScreenPoint=global.real;});await mode('corner');await until(q=>!q.sent.moving&&q.b.x===wa.x+wa.width-136);console.log('ok holds still for its menu');
  /* picked up and let go, it drops to the ground and the tree never moves */
  const carry=(dx,dy)=>app.evaluate(({ipcMain,screen},[dx,dy])=>{const h=global.hatch,w=h.wins().pet,s={sender:w.webContents},real=screen.getCursorScreenPoint;let c=screen.getCursorScreenPoint();screen.getCursorScreenPoint=()=>c;ipcMain.emit('grab',s);c={x:c.x+dx,y:c.y+dy};return new Promise(r=>setTimeout(()=>{const up=h.peek();global.wasHeld=up.sent.held;ipcMain.emit('drop',s);screen.getCursorScreenPoint=real;r({x:up.x,y:up.y,tree:up.tree});},400));},[dx,dy]);
  const floor=wa.y+wa.height-80;
  const luck=v=>app.evaluate((_,v)=>{global.rnd=global.rnd||Math.random;Math.random=v===null?global.rnd:()=>v;},v);await luck(.5);   // .1 hops left, .5 straight up, .9 right
  let u=await carry(-300,-200);same(u);A.equal(await app.evaluate(()=>global.wasHeld),true);A.equal(u.y,floor-200);q=await until(q=>{same(q);return q.y===floor&&!q.sent.moving;});A.equal(q.b.x,wa.x+wa.width-436,'stays where it was put, on the ground');
  u=await carry(330,-150);same(u);q=await until(q=>{same(q);return q.y===floor&&q.b.x===wa.x+wa.width-136;});A.ok(!over(q.b,q.tree),'dropped on the tree, it settles beside it');
  /* it hops when it lands: left, right or straight up, always away from an edge or the tree, and stays where it ends */
  {const land=async(dx,v,poops)=>{await luck(v);if(poops!==undefined)await say({corner:'tree',poops});const c=await carry(dx,-120),seen=[],xs=[];let q;c.x=Math.max(wa.x,Math.min(wa.x+wa.width-80,c.x));await wait(110);for(let i=0;i<90;i++){q=await peek();on(q);same(q);if(q.sent.hop){seen.push(q.sent.hop.d);xs.push(q.x);A.equal(q.y,floor,'hops on the ground');}else if(seen.length)break;await wait(25);}A.ok(seen.length>3,'it hopped');A.ok(xs.every(x=>Math.abs(x-c.x)%4===0),'by whole pixels');return{from:c.x,to:xs.at(-1),d:seen[0]};};
   await carry(-420,-60);await until(q=>q.y===floor&&!q.hop);
   for(const[v,d]of[[.1,-1],[.9,1],[.5,0]]){const r=await land(-20,v);A.equal(r.d,d);A.equal(r.to-r.from,d*16);await wait(400);const q=await peek();A.equal(q.x,r.to,'stays where it landed');A.equal(await app.evaluate(()=>global.hatch.peek().hop),null);}
   let r=await land(-2000,.1);A.equal(r.from,wa.x);A.equal(r.d,1,'away from the left edge');
   q=await peek();r=await land(wa.x+wa.width-136-q.x,.9);A.equal(r.d,-1,'away from the tree');await until(q=>!q.sent.moving&&!q.hop);A.ok(!over((await peek()).b,at?JSON.parse(at):0));
   await say({});await wait(300);q=await peek();{const c=await carry(2000,-120);A.ok(c.x>wa.x+wa.width-80);await wait(110);const e=await until(q=>q.sent.hop);A.equal(e.sent.hop.d,-1,'away from the right edge');}await say({corner:'tree'});await until(q=>q.tree&&!q.hop&&!q.sent.moving);
   /* asleep, or with reduced motion, it just lands */
   await say({corner:'tree',still:true,pose:'sleep'});await carry(-300,-80);for(let i=0;i<12;i++){A.equal((await peek()).sent.hop,null);await wait(60);}await say({corner:'tree'});
   await app.evaluate(({systemPreferences})=>{global.anim0=systemPreferences.getAnimationSettings;systemPreferences.getAnimationSettings=()=>({prefersReducedMotion:true});});await carry(30,-80);for(let i=0;i<12;i++){A.equal((await peek()).sent.hop,null);await wait(60);}await app.evaluate(({systemPreferences})=>{systemPreferences.getAnimationSettings=global.anim0;});
   /* its eyes flutter while it's held */
   await app.evaluate(({ipcMain,screen})=>{const w=global.hatch.wins().pet,c=screen.getCursorScreenPoint();global.cur=screen.getCursorScreenPoint;screen.getCursorScreenPoint=()=>c;ipcMain.emit('grab',{sender:w.webContents});screen.getCursorScreenPoint=()=>({x:c.x-20,y:c.y-60});});
   const faces=()=>pet.evaluate(()=>new Promise(r=>{const m=window.mk0=window.mk0||Sprites.make,s=[];Sprites.make=function(f,q){s.push(q);return m.apply(this,arguments);};setTimeout(()=>r(s),2600);}));const f=await faces();A.ok(f.includes('held')&&f.includes('held2')&&f.every(x=>x.startsWith('held')),f.join());for(const k of['held','held2','held3','held4'])A.ok(f.includes(k),k);{const n=(...k)=>f.filter(x=>k.includes(x)).length;A.ok(n('held','held3')>n('held2','held4'),'eyes open more than shut');A.ok(n('held','held2')>n('held3','held4'),'mouth open more than shut');}
   await app.evaluate(({ipcMain,screen})=>{ipcMain.emit('drop',{sender:global.hatch.wins().pet.webContents});screen.getCursorScreenPoint=global.cur;});await until(q=>q.y===floor&&!q.hop);await luck(.5);console.log('ok flutters when held, and hops when it lands');}
  for(const m of['wander','chase']){await mode(m);await wait(200);u=await carry(-200,-150);same(u);for(let i=0;i<14;i++){same(await peek());await wait(60);}if(m==='wander')await until(q=>q.y===floor);}
  await mode('corner');await until(q=>q.y===floor&&!q.sent.moving&&q.b.x===wa.x+wa.width-136,150);
  await luck(null);await app.evaluate(()=>global.hatch.out(false));await wait(300);A.equal((await peek()).tree,null,'gone when it goes back in');console.log('ok it drops when let go, and the tree stays on the ground');
  /* a mess stays where it was left */
  {await app.evaluate(()=>{global.hatch.out(true);global.hatch.wins().panel.hide();});const mw=app.windows().find(x=>x.url().endsWith('#mess')),apart=q=>{A.ok(q.mess.x>=wa.x&&q.mess.x+32<=wa.x+wa.width&&q.mess.y+32<=wa.y+wa.height,'on screen');if(q.tree)A.ok(q.mess.x+32<=q.tree.x||q.mess.x>=q.tree.x+44||q.mess.y>=q.tree.y+56||q.mess.y+32<=q.tree.y,'clear of the tree');};
  for(const m of['wander','chase','corner'])for(const tree of[true,false]){const corner=tree?'tree':null;await say({corner});await mode(m);await wait(400);await say({corner,poops:1});let q=await until(q=>q.mess);const at=JSON.stringify(q.mess);apart(q);A.equal(q.mess.y+32,wa.y+wa.height);let still=0;
    for(let i=0;i<22;i++){q=await peek();on(q);A.equal(JSON.stringify(q.mess),at,m+': stays put');if(!q.sent.moving)still++;await wait(60);}
    if(m==='corner'){q=await until(q=>!q.sent.moving);A.ok(q.mess.x+32<=q.b.x,'not under the pet');A.equal(JSON.stringify(q.mess),at);}
    if(m==='corner'&&tree&&out)await mw.screenshot({path:out+'/b-mess.png',omitBackground:true});
    A.ok(await mw.evaluate(()=>{const c=document.getElementById('c');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);}));await say({corner});await until(q=>!q.mess);}
  {await say({corner:'tree',poops:1});await until(q=>q.mess);await say({corner:'tree',poops:0,sweep:'s1'});let q=await peek();A.ok(q.mess&&q.puff>0,'goes in a puff');await wait(150);if(out)await mw.screenshot({path:out+'/b-puff.png',omitBackground:true});await until(q=>!q.mess);}
  await say({poops:1});await until(q=>q.mess);await app.evaluate(()=>{global.hatch.out(false);global.hatch.wins().panel.hide();});await wait(200);A.equal((await peek()).mess,null);console.log('ok a mess stays where it was left');}
  A.deepEqual(errs,[]);await app.close();fs.rmSync(dir,{recursive:true,force:true});console.log('all good');
})().catch(e=>{console.error(e);process.exit(1);});
