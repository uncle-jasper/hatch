/* hatch on the desktop: a small see-through window that walks, and the full device when you click it */
'use strict';
const{app,BrowserWindow,Tray,Menu,ipcMain,screen,shell,net,nativeImage,powerMonitor,systemPreferences,nativeTheme}=require('electron');
const path=require('path'),fs=require('fs'),up=require('./update');
/* on windows the portable .exe keeps its data beside itself, so it can live on a usb stick */
if(process.env.PORTABLE_EXECUTABLE_DIR)app.setPath('userData',path.join(process.env.PORTABLE_EXECUTABLE_DIR,'hatch-data'));
if(!app.requestSingleInstanceLock())app.quit();
const PET=80,BW=220,BH=66,MAC=process.platform==='darwin';
let pet,panel,tray,st={form:'egg',pose:'idle',still:true,hidden:true},quitting=false;
const file=()=>path.join(app.getPath('userData'),'desktop.json');
let P={mode:'wander',out:false,timer:true,x:null,win:null};
const load=()=>{try{P={...P,...JSON.parse(fs.readFileSync(file(),'utf8'))};}catch(e){}};
const loose=()=>P.out&&!st.hidden;                       // out of the egg, and there's something to be out
const keep=()=>{try{fs.writeFileSync(file(),JSON.stringify(P));}catch(e){}};

/* ---------- where it is. x,y is the pet's top left; the window grows upward when it speaks, and to the right when
   something stands beside it. near the edge of the screen it scoots over first, to make room ---------- */
const ROOM=56,RISE=56,TALL=12;let float=-1,quietly=60;let wide=false,scoot=0,sent={};
let x=0,y=0,dir=1,rest=0,step=0,drag=null,talk=false,shown='';
const area=()=>screen.getDisplayNearestPoint({x:Math.round(x+PET/2),y:Math.round(y+PET/2)}).workArea;
const clampTo=a=>{x=Math.max(a.x,Math.min(a.x+a.width-PET,x));y=Math.max(a.y,Math.min(a.y+a.height-PET,y));};
function place(){
  const a=area(),px=Math.round(x-scoot);let b={x:px,y:Math.round(y),width:PET+(wide?ROOM:0),height:PET},side='mid';
  if(talk){const bx=Math.max(a.x,Math.min(a.x+a.width-BW,b.x-(BW-PET)/2)),under=b.y-BH<a.y;b={x:Math.round(bx),y:under?b.y:b.y-BH,width:BW,height:PET+BH};side=under?'under':'over';}
  else if(float>=0){b.y-=RISE;b.height+=RISE;side='up';}   // room for a heart over its head
  else if((st.peel==='hat'||st.peel==='ears')&&b.y-TALL>=a.y){b.y-=TALL;b.height+=TALL;side='tall';}   // or for a tall hat
  const k=JSON.stringify(b);if(k!==shown&&pet&&!pet.isDestroyed()){shown=k;pet.setBounds(b);}
  return{off:px-b.x,side};
}
/* the tree is planted in the bottom right corner of the screen, on the ground, and nothing moves it. it has a window of its own */
let tree=null,ground=null,planted='';
const SPOT={turkey:{w:76,h:60},blossom:{w:72,h:76},pumpkin:{w:60,h:56},patrick:{w:60,h:60},easter:{w:64,h:56}},TREE={w:44,h:56},GAP=88,deco=()=>SPOT[st.corner]||TREE,busy=()=>!!(st.work||st.cake||st.rest||(st.mo&&!st.still));let show0=0,puff=0,menuing=false;
const hasTree=()=>!!st.corner&&loose();
/* where it sits: wherever along the bottom it was last put down, or the bottom right corner, and never in the tree */
function home(a){const far=a.x+a.width-(hasTree()?GAP+deco().w+4:PET+8),own=P.mode==='corner'&&P.x!==null;return{x:Math.max(a.x,own?Math.min(P.x,hasTree()?far:a.x+a.width-PET):far),y:a.y+a.height-PET};}
function treeAt(){if(!ground||(P.mode!=='chase'&&!drag))ground=area();const a=ground;return{x:a.x+a.width-deco().w-4,y:a.y+a.height-deco().h};}
function show(w,box,was,f){                             // put one of the things that stay where they are
  const k=JSON.stringify(box);if(k!==was)w.setBounds(box);
  if(!w.isVisible()){w.showInactive();pet.moveTop();}
  const n=JSON.stringify([st.pal,f,st.corner]);if(w.fresh!==n){w.fresh=n;w.webContents.send('look',{pal:st.pal,f,kind:st.corner});}
  return k;
}
/* a mess lands behind the pet and stays there until someone cleans it up. never under the tree, or where the pet sits */
let mess=null,spot=null,messAt='';
const MESS=32,hit=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
function taken(a){const h=home(a),z=[{x:h.x-52,y:h.y,width:PET+52,height:PET}];if(hasTree())z.push({...treeAt(),width:deco().w,height:deco().h});return z;}
function drop(){
  const a=area(),h=home(a),z=taken(a),y=a.y+a.height-MESS,at=v=>({x:Math.round(v),y:Math.round(y),width:MESS,height:MESS});
  const ok=b=>b.x>=a.x&&b.x+MESS<=a.x+a.width&&!z.some(q=>hit(b,q)),behind=x-MESS-4,ahead=x+PET+4;
  return[...(dir>0?[behind,ahead]:[ahead,behind]),h.x-52-MESS,...z.map(q=>q.x+q.width+4)].map(at).find(ok)||at(Math.max(a.x,Math.min(a.x+a.width-MESS,x)));
}
function plant(){
  if(!tree||tree.isDestroyed()||!mess||mess.isDestroyed())return;const up=pet.isVisible();
  if(hasTree()&&up)planted=show(tree,{...treeAt(),width:deco().w,height:deco().h},planted,step>>3&1);else{if(tree.isVisible())tree.hide();planted='';}
  if(st.poops&&loose()&&up){
    if(!drag&&(!spot||taken(screen.getDisplayMatching(spot).workArea).some(q=>hit(spot,q))))spot=drop();
    if(spot)messAt=show(mess,spot,messAt,0);
  }else if(puff>0&&up&&mess.isVisible()){puff--;mess.fresh='';mess.webContents.send('look',{pal:st.pal,puff:puff+1});}
  else{if(mess.isVisible())mess.hide();spot=null;messAt='';puff=0;}
}
const tidy=()=>{if(!st.poops)return;panel.webContents.send('clean');rest=26;play(st.pose==='sad'?'hop':'cheer');};
/* the dragon boat: along the bottom of the screen, or in its corner. never after the cursor */
const rows=()=>!!st.boat&&!st.poops&&P.mode!=='chase'&&!drag&&!air&&!hop&&y+PET>=area().y+area().height;
function settle(moving){
  const z=st.pose==='sleep'||(act&&act.n==='nap'),want=rows()||!moving&&!drag&&!air&&!st.prop&&(busy()||st.fw==='fireworks'||!!(z&&P.mode!=='chase'));
  const a=area(),t=hasTree()&&busy()?treeAt():null,by=t&&x+PET>t.x-60&&x<t.x+deco().w&&Math.abs(t.y+deco().h-PET-y)<PET;   // beside the tree, the tree is the edge
  const need=want?Math.max(0,Math.round(x)+PET+ROOM-(by?t.x+8:a.x+a.width)):0,gap=need-scoot;
  scoot+=Math.sign(gap)*Math.min(8,Math.abs(gap));wide=want&&scoot===need;return-Math.sign(gap);
}
let told='';
let stride=0,foot0=null;                                // its feet keep up with how far it went, not with the clock: a step every 16 pixels, and never more than one a drawing
function look(moving,face){const slide=settle(moving);plant();if(slide&&!moving){moving=true;face=slide;}
  {const w=[x-scoot,y];if(moving&&foot0)stride+=Math.min(16,Math.hypot(w[0]-foot0[0],w[1]-foot0[1]));foot0=w;}if(!pet||pet.isDestroyed())return;sent={...st,wide,float,boat:rows()&&wide?dir:0,mt:step-show0,held:!!(drag&&drag.moved)||air,hop:hop&&hop.d!==null?hop:null,timer:P.timer&&st.work?st.timer:null,moving,face,step,foot:Math.floor(stride/16)&1,talk,act:act&&act.n,at:act?act.t:0,...place()};
  /* only when it would look different. most of the time it's standing still, and a window that isn't redrawn costs next to nothing */
  const k=JSON.stringify({...sent,step:sent.held?step:step>>2,float:float<0?float:float>>1,mt:st.show?sent.mt:0,at:sent.act==='nap'?0:sent.at});if(k!==told){told=k;pet.webContents.send('look',sent);}
}

/* ---------- what it does with itself when it isn't going anywhere. one tick is 90ms ---------- */
const LEN={blink:3,look:22,yawn:18,hop:12,tap:20,cheer:24,startle:7,nap:Infinity},NAP=1300;   // two quiet minutes and it nods off
let act=null,calm=0,near=false,run=0,hop=null,air=false;   // air: on its way down, as startled as when it's held
const play=n=>{act={n,t:0};wake();},stir=()=>{act=null;calm=0;};
const cursor=()=>{const c=screen.getCursorScreenPoint(),dx=c.x-(x-scoot+PET/2),dy=c.y-(y+PET/2);return{dx,dy,d:Math.hypot(dx,dy)};};
function fidget(nap){
  calm++;if(act){if(++act.t>=LEN[act.n])act=null;return;}
  if(nap&&calm>(st.rest?NAP/2:NAP))return play('nap');
  if(st.rest){if(Math.random()<.02)play(['blink','blink','look','yawn'][Math.floor(Math.random()*4)]);return;}   // a day off
  if(Math.random()<.03)play(['blink','blink','blink','look','look','yawn','tap',st.pose==='sad'?'look':'hop'][Math.floor(Math.random()*8)]);
}
/* let go, it drops, and when it touches down it hops: straight up, or a little to one side. it hops away from the edge of the
   screen, the tree and a mess. a sideways hop is four of its own pixels, one at a time */
const HOP=16,quiet=()=>{try{return systemPreferences.getAnimationSettings().prefersReducedMotion;}catch(e){return false;}};
function room(a,d){const nx=x+d*HOP,far=home(a).x,m=spot&&mess&&mess.isVisible()?spot:null,at=v=>({x:v-52,y,width:PET+52,height:PET});
  if(nx<a.x||nx>a.x+a.width-PET)return false;if(d>0&&hasTree()&&nx+PET>treeAt().x-4)return false;return!(m&&hit(at(nx),m)&&!hit(at(x),m));}
function bounce(a){
  if(!hop)return false;if(st.work||st.show||st.still||P.mode==='chase'||quiet()){hop=null;return false;}
  if(y<a.y+a.height-PET)return false;                   // still falling
  if(hop.d===null){const l=room(a,-1),r=room(a,1),o=l&&r?[-1,0,1]:l?[-1]:r?[1]:[0];hop={d:hop.up?0:o[Math.floor(Math.random()*o.length)],t:-1};if(hop.d)dir=hop.d;}
  if(++hop.t>7){hop=null;return false;}
  stir();if(hop.t>0&&hop.t<5&&hop.d){x+=hop.d*HOP/4;clampTo(a);if(P.mode==='corner'){P.x=x;if(hop.t===4)keep();}}
  return true;
}
/* it only works hard when something moves. asleep, at its desk or just standing there, it takes four beats at a time.
   put away, once a second. with the screen locked, not at all */
let beat=null,slow=1,at0='',ticking=false,locked=false;
function pace(){
  if(!pet||pet.isDestroyed()||!pet.isVisible())return 11;
  const now=[x,y,scoot,wide].join(),same=now===at0;at0=now;
  return same&&float<0&&!drag&&!hop&&!puff&&!st.show&&(!act||act.n==='nap')&&(P.mode!=='chase'||st.still||!!act)?4-step%4:1;
}
function loop(){clearTimeout(beat);if(locked)return;if(Date.now()-looked>3000){looked=Date.now();rests(idle_()>600);}slow=pace();beat=setTimeout(()=>{ticking=true;try{tick(slow);}finally{ticking=false;loop();}},90*slow);}
function wake(){if(!ticking&&!locked&&slow>1){at0='';loop();}}
let resting=false,looked=0;
function rests(v){if(v===resting||!panel||panel.isDestroyed())return;resting=v;panel.webContents.send('rest',v);}   // nobody at the computer for ten minutes, or it's locked
function lock_(v){locked=v;rests(v);if(panel&&!panel.isDestroyed())panel.webContents.send('seen',!v&&panel.isVisible());if(v)clearTimeout(beat);else{at0='';loop();}}
const idle_=()=>{try{return powerMonitor.getSystemIdleTime();}catch(e){return 0;}},away=()=>idle_()>180,battery=()=>{try{return powerMonitor.onBatteryPower;}catch(e){return false;}};   // nobody there: no need to walk about. on battery it takes longer rests
/* valentine's day: every so often a heart rises over its head, whether it's walking or not */
function floats(n){
  if(st.fw!=='hearts'||talk||drag||air||hop||st.work||st.show||st.still||y-RISE<area().y){float=-1;return;}
  if(float>=0){if((float+=n)>=44){float=-1;quietly=130+Math.floor(Math.random()*170);}}else if((quietly-=n)<=0)float=0;
}
/* a fall starts slowly and gathers speed */
let vy=0;
function fall(fl){vy=vy?Math.min(44,vy+6):8;y=Math.min(fl,y+vy);if(y>=fl)vy=0;}
function tick(n=1){
  if(leaving||!pet||pet.isDestroyed()||!pet.isVisible())return;
  const often=f=>{for(let i=0;i<n&&(!i||!act);i++)f();};
  step+=n;floats(n);air=false;const a=area(),y0=y;let moving=false,face=0;if(drag||menuing||P.mode==='chase'&&!st.work)vy=0;if(menuing&&!drag)return look(false,0);   // it holds still while its menu is open, because the menu hangs on it
  if(drag){hop=null;const c=screen.getCursorScreenPoint();x=c.x-drag.dx;y=c.y-drag.dy;if(Math.abs(c.x-drag.x)+Math.abs(c.y-drag.y)>5)drag.moved=true;stir();near=false;return look(false,0);}
  clampTo(a);if(bounce(a))return look(false,0);
  const idle=!st.work&&!st.still&&!talk;if(!idle&&!(st.work&&act&&act.n==='cheer'))stir();
  if(st.show){                                          // eating, playing or growing: it stops for that
    stir();const fl=a.y+a.height-PET;if(y<fl&&P.mode!=='chase')fall(fl);
  }else if(st.work||P.mode==='corner'){                 // off to the corner, then stay put
    const{x:tx,y:ty}=home(a);
    const dx=tx-x,d=Math.abs(dx);if(y<ty){fall(ty);stir();}      // down first, then along
    else if(d>6){x+=Math.sign(dx)*Math.min(d,Math.max(10,Math.min(45,d*.1)));moving=true;face=Math.sign(Math.round(dx));stir();}
    else{x=tx;y=ty;clampTo(a);if(idle){if(act&&act.n==='nap'&&cursor().d<110){stir();play('look');}if(st.mo&&wide)act=null;else often(()=>fidget(true));}else if(act)fidget();}   // it wakes if you come close
  }else if(st.still||talk){const fl=a.y+a.height-PET;if(y<fl)fall(fl);}
  else if(P.mode==='chase'){
    const{dx,dy,d}=cursor();face=Math.sign(Math.round(dx/40));
    if(act&&act.n==='startle')fidget();
    else if(d>(near?120:70)){                           // off after it, waking with a start if it had nodded off
      if(act&&act.n==='nap')play('startle');
      else{stir();near=false;run++;const v=Math.min(d-60,9);x+=dx/d*v;y+=dy/d*v;moving=true;face=Math.sign(Math.round(dx/8));}
    }else if(!near){near=true;calm=0;if(run>8)play(st.pose==='sad'?'look':'cheer');run=0;}   // got it
    else fidget(true);
  }else{                                                // wander along the bottom edge
    const fl=a.y+a.height-PET;if(y<fl)fall(fl);
    else if(st.mo)act=null;                             // busy with something of its own
    else if(rest>0)often(()=>{rest--;fidget();});
    else if(away())rest=60;
    else{stir();const end=a.x+a.width-PET-(rows()?ROOM:0);if(x>end)dir=-1;x+=dir*4;moving=true;face=dir;if(x<=a.x||x>=end&&dir>0){dir=-dir;clampTo(a);}if(Math.random()<.02)rest=(40+Math.floor(Math.random()*120))*(st.rest?6:battery()?2:1);if(Math.random()<.006)dir=-dir;}
  }
  air=P.mode!=='chase'&&y>y0&&y<a.y+a.height-PET;look(moving,face);
}

/* ---------- windows ---------- */
const prefs={preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false,spellcheck:false};
/* the small windows never take focus. on windows, such a window goes deaf to clicks once it has been hidden or covered, unless
   it may be throttled (electron issue 56379). they only draw when told to, so throttling costs them nothing */
const small={...prefs,backgroundThrottling:true};
function lock(w){w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.webContents.on('will-navigate',(e,u)=>{if(u!==w.webContents.getURL())e.preventDefault();});}
function makePet(){
  const a=screen.getPrimaryDisplay().workArea;x=a.x+a.width/2;y=a.y+a.height-PET;
  pet=new BrowserWindow({width:PET,height:PET,x:Math.round(x),y:Math.round(y),frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,resizable:false,movable:false,minimizable:false,maximizable:false,fullscreenable:false,skipTaskbar:true,focusable:false,show:false,alwaysOnTop:true,...(MAC?{type:'panel'}:{}),webPreferences:small});
  pet.setAlwaysOnTop(true,'floating');if(MAC)pet.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true,skipTransformProcessType:true});
  lock(pet);pet.webContents.on('did-finish-load',()=>{told='';});pet.loadFile(path.join(__dirname,'pet.html'));
  tree=prop('',TREE.w,TREE.h);tree.setIgnoreMouseEvents(true);mess=prop('mess',MESS,MESS);
}
function prop(hash,width,height){
  const w=new BrowserWindow({width,height,frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,resizable:false,movable:false,minimizable:false,maximizable:false,fullscreenable:false,skipTaskbar:true,focusable:false,show:false,alwaysOnTop:true,...(MAC?{type:'panel'}:{}),webPreferences:small});
  w.setAlwaysOnTop(true,'floating');if(MAC)w.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true,skipTransformProcessType:true});
  lock(w);w.webContents.on('did-finish-load',()=>{w.fresh='';});w.loadFile(path.join(__dirname,'decor.html'),{hash});return w;
}
const trim=()=>{const o=panel.getSize(),c=panel.getContentSize();return[o[0]-c[0],o[1]-c[1]];};
function inside(w,h){                                     // resize the inside, and keep all of the window on the screen
  const a=screen.getDisplayMatching(panel.getBounds()).workArea,b=panel.getBounds(),[fw,fh]=trim();w+=fw;h+=fh;if(Math.abs(h-b.height)<2)h=b.height;if(b.width===w+1)w=b.width;   // rounding on a scaled screen. left alone, so it never creeps
  if(w!==b.width||h!==b.height)panel.setBounds({x:Math.max(a.x,Math.min(b.x,a.x+a.width-w)),y:Math.max(a.y,Math.min(b.y,a.y+a.height-h)),width:w,height:h});P.win=panel.getSize();keep();}
/* without the egg, the window is exactly as wide as the pet's screen: 48 pet pixels, each a whole number of real ones. let go of its edge, and it snaps
   to the nearest fit. under the screen there's always room for the first habit. a wide window keeps its size, with the screen on the left */
let square=false,wide0=0,scale0=0;const LIST=236;
function snap(){if(!square||panel.isDestroyed()||panel.isMinimized())return;
  const D=screen.getDisplayMatching(panel.getBounds()),f=D.scaleFactor||1,a=D.workArea,[fw,fh]=trim(),[w,h]=panel.getContentSize(),was=wide0;scale0=f;
  if(w>=560&&w>=h&&h<=900){wide0=w;P.win=panel.getSize();return keep();}
  const tall=n=>Math.ceil(59*n/f)+LIST,fit=h=>Math.floor((h+2-LIST)*f/59),lo=Math.ceil(6*f),hi=Math.max(lo,Math.min(Math.floor((a.width-fw)*f/48),fit(a.height-fh)));
  let n=Math.round(w*f/48);if(Math.abs(w-was)<2)n=Math.min(n,fit(h));                       // only the height was dragged: the width follows
  n=Math.max(lo,Math.min(hi,n));const W=Math.ceil(48*n/f);inside(W,Math.min(a.height-fh,Math.max(h,tall(n))));wide0=W;}
function makePanel(){
  const wa=screen.getPrimaryDisplay().workArea,[w0,h0]=P.win||[384,740];
  panel=new BrowserWindow({width:Math.min(w0,wa.width),height:Math.min(h0,wa.height-40),minWidth:280,minHeight:380,show:false,title:P.plain?'Habits':'Hatch',...(MAC?{}:{icon:art(P.plain?'plain.png':'icon.png')}),autoHideMenuBar:true,fullscreenable:false,maximizable:false,webPreferences:prefs});
  panel.webContents.on('context-menu',panelMenu);
  lock(panel);panel.loadFile(path.join(__dirname,'../web/index.html'));
  for(const[e,v]of[['show',true],['hide',false],['minimize',false],['restore',true]])panel.on(e,()=>{if(!panel.isDestroyed())panel.webContents.send('seen',v);});
  onTop();panel.on('page-title-updated',e=>e.preventDefault());   // named by dress(), so the wrong name never flashes by
  panel.on('resized',()=>{P.win=panel.getSize();keep();snap();});
  panel.on('moved',()=>{if(square&&screen.getDisplayMatching(panel.getBounds()).scaleFactor!==scale0)snap();});   // onto a sharper or a plainer screen
  panel.on('close',e=>{if(!quitting){e.preventDefault();panel.hide();}});   // it keeps thinking in the background
  panel.webContents.on('did-finish-load',()=>{panel.webContents.send('out',P.out);panel.webContents.send('seen',panel.isVisible());panel.webContents.send('update',up.state);});
  panel.webContents.once('did-finish-load',()=>panel.webContents.executeJavaScript('!App.S.root').then(n=>{if(n||!P.out&&!(MAC&&app.getLoginItemSettings().wasOpenedAtLogin))openPanel();}).catch(()=>{}));
}
/* a reminder, when there's no pet on the desktop to say it. windows only shows an app's own notifications once it's installed, and this one may be running from a usb stick, so the card is a window of its own. it's there for a minute, counted while somebody's at the computer, and then gone */
let card=null,cardId='',cardT=0;const CARD=[320,72];
function noted(){clearInterval(cardT);if(card&&!card.isDestroyed())card.destroy();card=null;}
function remind(n,s){
  if(!n||n.id!==cardId)noted();if(!n||n.id===cardId)return;cardId=n.id;
  const a=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea,w=card=new BrowserWindow({width:CARD[0],height:CARD[1],x:a.x+a.width-CARD[0]-6,y:a.y+a.height-CARD[1]-6,frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,resizable:false,movable:false,minimizable:false,maximizable:false,fullscreenable:false,skipTaskbar:true,focusable:false,show:false,alwaysOnTop:true,title:P.plain?'Habits':'Hatch',...(MAC?{type:'panel'}:{}),webPreferences:small});
  w.setAlwaysOnTop(true,'floating');if(MAC)w.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true,skipTransformProcessType:true});   // over a full-screen app too, like the pet
  lock(w);w.webContents.once('did-finish-load',()=>{if(card===w){w.webContents.send('text',String(n.text),s.plain?null:{form:s.form,pose:n.id.startsWith('target|')&&s.pose!=='sleep'&&s.pose!=='sick'?'happy':s.pose,pal:s.pal,scarf:s.scarf,peel:s.peel,prop:s.prop});w.showInactive();}});w.loadFile(path.join(__dirname,'note.html'));
  let left=60;cardT=setInterval(()=>{if(!locked&&!away()&&(left-=2)<=0)gone();},2000);}
function gone(){noted();panel.webContents.send('noted');}
function openPanel(){if(panel.isVisible())return panel.focus();const a=area(),[w,h]=panel.getSize();panel.setPosition(Math.round(Math.max(a.x,Math.min(a.x+a.width-w,x+PET/2-w/2))),Math.round(Math.max(a.y,Math.min(a.y+a.height-h,y-h-10))));panel.show();panel.focus();}
function visible(){const v=loose();if(v&&!pet.isVisible()){shown='';pet.showInactive();}else if(!v&&pet.isVisible())pet.hide();plant();wake();}
function out(v){                                        // let it out of the egg, or call it back in
  v=!!v;if(v&&!P.out){                                  // it drops out of the device, or with the window closed, from a little way up
    if(panel.isVisible()){const b=panel.getBounds();x=b.x+b.width/2-PET/2;y=b.y+b.height*.3;}else if(P.mode!=='chase'){const a=area();y=a.y+a.height-PET*3;}
    clampTo(area());hop=P.mode==='chase'?null:{d:null,t:-1,up:P.mode==='corner'};}
  P.out=v;rest=8;drag=null;talk=talk&&v;keep();visible();menus();panel.webContents.send('out',v);if(!v)openPanel();
}
function mode(m){const was=P.mode;P.mode=m;if(m==='corner')P.x=null;if(hop)hop=hop.d===null?{...hop,up:m==='corner'}:null;   // told where to go in mid air: a hop to the side mustn't move its corner
  if(was==='chase'&&m!=='chase'&&loose()&&!drag&&y+PET<area().y+area().height)hop={d:null,t:-1,up:m==='corner'};   // it was up in the air after the cursor: it lands like any other fall
  rest=0;stir();near=false;keep();visible();menus();}
/* executive mode: the window, the tray and the menu say nothing about a pet. the page decides, and it's remembered so nothing shows for a moment at the start */
const art=n=>nativeImage.createFromPath(path.join(__dirname,n)),face=()=>{const i=art(MAC?(P.plain?'trayPlainTemplate.png':'trayTemplate.png'):P.plain?'plain.png':'icon.png');return MAC?i:i.resize({width:16,height:16});};
/* the button in the windows taskbar goes by the program's own icon, whatever the window wears, unless it's told otherwise. it wants a real file, so the icon is copied out next to the settings */
function taskbar(){
  if(process.platform!=='win32')return;const n=P.plain?'plain.ico':'icon.ico',f=path.join(app.getPath('userData'),n);
  try{const b=fs.readFileSync(path.join(__dirname,n));if(!fs.existsSync(f)||!fs.readFileSync(f).equals(b))fs.writeFileSync(f,b);
    panel.setAppDetails({appId:P.plain?'habits.list':'io.github.uncle-jasper.hatch',appIconPath:f,appIconIndex:0,relaunchCommand:'"'+(process.env.PORTABLE_EXECUTABLE_FILE||process.execPath)+'"',relaunchDisplayName:P.plain?'Habits':'Hatch'});}catch(e){}}
function dress(){if(tray){tray.setImage(face());tray.setToolTip(P.plain?'Habits':'Hatch');}if(!panel||panel.isDestroyed())return;panel.setTitle(P.plain?'Habits':'Hatch');if(!MAC)panel.setIcon(art(P.plain?'plain.png':'icon.png'));taskbar();}
function menu(inside,h){const nm=h&&String(h.name);return Menu.buildFromTemplate([
  ...(h?[{label:'Edit \u201c'+(nm.length>40?nm.slice(0,39)+'\u2026':nm).replace(/&/g,'&&')+'\u201d\u2026',click:()=>panel.webContents.send('edit',h.id)},{type:'separator'}]:[]),   // on a habit in the list
  ...(inside?[]:[{label:P.plain?'Open':'Open '+(st.name||'Hatch'),click:openPanel}]),
  ...(up.state.state==='ready'?[{label:'Update to '+up.state.latest,click:()=>{openPanel();up.install();}}]:[]),{type:'separator'},
  ...(st.poops&&loose()?[{label:'Clean up',click:tidy}]:[]),
  ...(st.hidden?[]:[{label:P.out?'Call it back into the egg':'Let it out',click:()=>out(!P.out)}]),
  ...(!loose()?[]:[...[['wander','Wander'],['chase','Chase the cursor'],['corner','Sit in the corner']].map(([m,l])=>({label:l,type:'radio',checked:P.mode===m,click:()=>mode(m)})),{label:'Show the timer',type:'checkbox',checked:P.timer,click:i=>{P.timer=i.checked;keep();menus();}}]),{type:'separator'},
  ...(st.name||P.plain?[{label:P.plain?'Classic look':'Executive mode',click:()=>{panel.webContents.send('plain',!P.plain);openPanel();}}]:[]),
  {label:'Keep on top',type:'checkbox',checked:!!P.top,click:i=>{setTop(i.checked);panel.webContents.send('top');}},
  ...(app.isPackaged&&!process.env.PORTABLE_EXECUTABLE_DIR?[{label:'Start at login',type:'checkbox',checked:app.getLoginItemSettings().openAtLogin,click:i=>app.setLoginItemSettings({openAtLogin:i.checked})}]:[]),
  {label:'Quit',click:()=>{quitting=true;app.quit();}}]);}
/* a right-click inside the window: the same menu, or cut and paste where there's something to type or copy */
async function panelMenu(e,x){const h=x.isEditable||(x.selectionText||'').trim()?null:await panel.webContents.executeJavaScript('App.aimed()').catch(()=>null);if(panel.isDestroyed())return;
  (x.isEditable?Menu.buildFromTemplate(['cut','copy','paste','selectAll'].map(role=>({role}))):(x.selectionText||'').trim()?Menu.buildFromTemplate([{role:'copy'}]):menu(true,h)).popup({window:panel});}
function menus(){if(tray)tray.setContextMenu(menu());}

/* ---------- messages from the pages ---------- */
const from=(e,w)=>w&&!w.isDestroyed()&&e.sender===w.webContents;
/* a copy of what the page keeps, next to desktop.json: once a minute if it changed, and on the way out. never of an empty page */
const spare=()=>path.join(app.getPath('userData'),'copy.json');let copied='';
async function copy(){if(!panel||panel.isDestroyed())return;try{const t=await panel.webContents.executeJavaScript('window.App&&App.S.root?JSON.stringify({...localStorage}):""');if(!t||t===copied||!JSON.parse(t).hatch_state_v1)return;fs.writeFileSync(spare()+'.new',t,{mode:0o600});fs.renameSync(spare()+'.new',spare());copied=t;}catch(e){}}
setInterval(()=>{if(!locked&&!resting)copy();},60000);
ipcMain.on('copy',e=>{let c={};try{if(panel&&e.sender===panel.webContents)c=JSON.parse(fs.readFileSync(spare(),'utf8'));}catch(x){}e.returnValue=c;});
ipcMain.on('state',(e,s)=>{if(!from(e,panel))return;{const t=s.plain&&['light','dark'].includes(s.tone)?s.tone:'system';if(nativeTheme.themeSource!==t)nativeTheme.themeSource=t;}   // executive mode's light or dark, for the title bar, the menus and the card too
  const was=st.name+st.hidden+!!st.poops,full=st.work&&!st.full&&s.work&&s.full;if(s.show&&s.show!==st.show)show0=step+1;if(s.sweep&&s.sweep!==st.sweep&&messAt)puff=8;const same=JSON.stringify(s)===JSON.stringify(st);st=s;if(!!s.plain!==!!P.plain){noted();cardId='';}remind(s.note||null,s);if(full)play('cheer');talk=!!s.bubble&&loose();if(!!s.plain!==!!P.plain){P.plain=!!s.plain;keep();dress();menus();}if(!same)visible();if(was!==s.name+s.hidden+!!s.poops)menus();});
ipcMain.on('out',(e,v)=>{if(from(e,panel))out(v);});
ipcMain.on('grab',e=>{if(!from(e,pet))return;x-=scoot;scoot=0;const c=screen.getCursorScreenPoint();drag={dx:c.x-x,dy:c.y-y,x:c.x,y:c.y,moved:false};wake();});
ipcMain.on('drop',e=>{if(!from(e,pet)||!drag)return;const m=drag.moved;drag=null;if(!m)return openPanel();clampTo(area());rest=30;hop=P.mode==='chase'?null:{d:null,t:-1};if(P.mode==='corner'){P.x=x;keep();}});
ipcMain.on('note',(e,open)=>{if(from(e,card)){gone();if(open)openPanel();}});
ipcMain.on('clean',e=>{if(from(e,mess))tidy();});
ipcMain.on('menu',e=>{if(from(e,pet)){drag=null;menuing=true;const m=menu();m.once('menu-will-close',()=>{menuing=false;});m.popup({callback:()=>{menuing=false;}});}});
ipcMain.on('update',(e,a)=>{if(from(e,panel)&&['check','install','page'].includes(a))up[a]();});
const onTop=()=>panel.setAlwaysOnTop(!!P.top,'floating');
function setTop(v){P.top=!!v;keep();onTop();if(!pet.isDestroyed()&&pet.isVisible())pet.moveTop();menus();}   // the switch in setup and the one in the menu are the same
ipcMain.on('top',(e,v)=>{if(from(e,panel))setTop(v);});ipcMain.on('istop',e=>{e.returnValue=from(e,panel)&&!!P.top;});
ipcMain.on('square',(e,v)=>{if(!from(e,panel)||square===!!v)return;square=!!v;wide0=0;snap();});
ipcMain.on('open',(e,u)=>{if(from(e,panel)&&/^https:\/\/www\.dropbox\.com\//.test(u))shell.openExternal(u);});
ipcMain.handle('fetch',async(e,u,o)=>{                  // dropbox only, and only from the app's own window
  if(!from(e,panel)||!/^https:\/\/(api|content)\.dropboxapi\.com\//.test(u))throw new Error('not allowed');
  const r=await net.fetch(u,{method:'POST',headers:o.headers,body:o.body});
  return{ok:r.ok,status:r.status,text:await r.text(),result:r.headers.get('dropbox-api-result')};
});

app.on('second-instance',()=>panel&&openPanel());
app.on('activate',()=>panel&&openPanel());
/* before it goes, it sends what hasn't been sent, for up to five seconds. a mac that is shutting down is never held up */
let sentAll=false,leaving=false;
app.on('before-quit',e=>{
  quitting=true;if(sentAll||!panel||panel.isDestroyed())return;
  e.preventDefault();if(leaving)return;leaving=true;
  noted();for(const w of[pet,panel,tree,mess])if(w&&!w.isDestroyed())w.hide();
  Promise.race([copy().then(()=>panel.webContents.executeJavaScript('Sync.flush()')).catch(()=>{}).then(copy),new Promise(r=>setTimeout(r,5000))]).then(()=>{sentAll=true;try{panel.webContents.session.flushStorageData();}catch(e){}app.quit();});   // and what's kept here goes to disk
});
app.on('window-all-closed',()=>{});
app.whenReady().then(()=>{
  if(MAC&&app.dock)app.dock.hide();
  powerMonitor.on('shutdown',()=>{sentAll=true;});load();makePet();makePanel();
  try{tray=new Tray(face());dress();menus();if(!MAC)tray.on('click',openPanel);}catch(e){}
  loop();for(const e of['lock-screen','suspend'])powerMonitor.on(e,()=>lock_(true));for(const e of['unlock-screen','resume'])powerMonitor.on(e,()=>lock_(false));
  let was='';up.start(s=>{if(panel&&!panel.isDestroyed())panel.webContents.send('update',s);if(was!==s.state){was=s.state;menus();}});
  screen.on('display-removed',()=>{const a=screen.getPrimaryDisplay().workArea;x=a.x+a.width/2;y=a.y+a.height-PET;P.x=null;spot=ground=null;});
});
module.exports={up,rests,dress,fresh:()=>{noted();cardId='';},peek:()=>({mid:ticking,slow,locked,resting,menuing,hop,mt:step-show0,puff,x,y,mode:P.mode,out:P.out,st,talk,act:act&&act.n,sent,scoot,tree:tree&&tree.isVisible()?tree.getBounds():null,mess:mess&&mess.isVisible()?mess.getBounds():null}),mode,out,play,openPanel,menu,wins:()=>({pet,panel,tree,mess})};
if(process.env.HATCH_TEST)global.hatch=module.exports;
