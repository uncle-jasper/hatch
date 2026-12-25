/* grabbing the pet with a real mouse, on windows. run with: npx electron test/grab.js
   the app itself runs; only its panel is swapped for made-up states, so every state can be tried on demand */
'use strict';
const os=require('os'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
process.env.HATCH_TEST='1';
const{app,ipcMain,screen,BrowserWindow,Menu}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'hatch-grab-')));
const H=require('../desktop/main.js'),WIN=process.platform==='win32',wait=n=>new Promise(r=>setTimeout(r,n));
let ps,q=[];const say=c=>new Promise(r=>{if(!ps)return r('no mouse here');q.push(r);ps.stdin.write(c+'\n');});
const seen={grab:0,drop:0,menu:0,clean:0};
const base={name:'Mo',pal:{ink:'#26231f',body:'#f2a65a',light:'#fffaf0'},bubble:null,still:false,form:'child',pose:'idle',poops:0,hidden:false,corner:null};
let S={...base},rows=[],w;
const send=()=>ipcMain.emit('state',{sender:w.panel.webContents},{...S}),set=async o=>{S={...base,...o};send();await wait(500);};
const px=(x,y)=>{const p=WIN?screen.dipToScreenPoint({x:Math.round(x),y:Math.round(y)}):{x,y};return p.x+' '+p.y;};
const hwnd=b=>!WIN?0:b.getNativeWindowHandle().readBigInt64LE(0).toString();
const at=()=>{const p=H.peek();return[p.x-p.scoot+40,p.y+50];};
async function grab(name){
  for(let i=0,y=-1;i<40&&y!==H.peek().y;i++){y=H.peek().y;await wait(150);}const n=seen.grab,d=seen.drop;let p=at();await say('move '+px(...p));await wait(120);p=at();await say('move '+px(...p));
  const info=await say('info '+hwnd(w.pet)+' '+px(...p)),x0=H.peek().x;
  await say('down');await wait(160);const g=seen.grab>n;await say('move '+px(p[0]+(p[0]<400?90:-90),p[1]+(p[1]<300?70:-70)));await wait(260);const m=Math.abs(H.peek().x-x0)>40;await say('up');await wait(200);
  const ok=g&&m&&seen.drop>d;rows.push([ok,name]);console.log((ok?'ok   ':'FAIL ')+name+(ok?'':`  [press ${g?'arrived':'LOST'}, ${m?'moved':'did not move'}, release ${seen.drop>d?'arrived':'lost'}]`));if(!ok||process.env.GRAB_INFO)console.log('       '+info);
  if(w.panel.isVisible()&&!S.keepPanel)w.panel.hide();await wait(500);
}
async function click(name,want){const n=want();const t=w.pet;await say('move '+px(...at()));await wait(150);await say('down');await wait(60);await say('up');await wait(500);const ok=want()!==n;rows.push([ok,name]);console.log((ok?'ok   ':'FAIL ')+name);if(!ok)console.log('       '+await say('info '+hwnd(t)+' '+px(...at())));w.panel.hide();await wait(300);}
async function clean(name){
  await set({poops:1});await wait(700);const b=H.peek().mess,n=seen.clean;if(!b){rows.push([false,name]);return console.log('FAIL '+name+' (no mess)');}
  const p=[b.x+16,b.y+22];await say('move '+px(...p));await wait(150);const info=await say('info '+hwnd(w.mess)+' '+px(...p));await say('down');await wait(60);await say('up');await wait(300);
  const ok=seen.clean>n;rows.push([ok,name]);console.log((ok?'ok   ':'FAIL ')+name);if(!ok)console.log('       '+info);await set({});
}
async function cover(level,ms){const a=screen.getPrimaryDisplay().bounds,c=new BrowserWindow({...a,frame:false,show:false,skipTaskbar:true,backgroundColor:'#334'});c.setAlwaysOnTop(level!=='normal',level==='normal'?undefined:level);await c.loadURL('about:blank');c.show();await wait(ms);const back=()=>{c.destroy();return wait(600);};return back;}
async function main(){
  if(WIN){ps=spawn('powershell',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'mouse.ps1')]);let buf='';ps.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);const f=q.shift();if(f)f(l);}});ps.stderr.on('data',d=>console.log('mouse: '+d));}
  await say('move 5 5');for(const k in seen)ipcMain.on(k,()=>seen[k]++);
  await wait(2500);w=H.wins();await w.panel.loadURL('about:blank');await wait(300);w.panel.hide();
  setInterval(send,2000);                               // as the app does
  await set({});H.mode('corner');H.out(true);await wait(2500);
  await grab('fresh, in the corner');await grab('again');
  for(let i=1;i<=2;i++){H.out(false);await wait(500);w.panel.hide();await wait(400);H.out(true);w.panel.hide();await wait(1800);await grab('after calling it in and out, '+i);}
  H.out(false);w.panel.hide();const lift=await cover('screen-saver',300);H.out(true);w.panel.hide();await wait(1500);await lift();await grab('let out while something covered the screen');
  await click('a plain click opens the egg',()=>w.panel.isVisible());
  await set({corner:'tree'});await wait(1200);await grab('with the tree');await set({corner:'tree'});await grab('with the tree, again');await set({});await wait(400);await grab('after the tree has gone');
  await clean('clicking the first mess');await clean('clicking a second mess');await grab('after a mess');
  for(const[n,o]of Object.entries({'with a speech bubble':{bubble:'Reading?'},'working at its desk':{work:true,still:true,timer:'12m / 1h'},'asleep':{pose:'sleep',still:true},'resting':{rest:true},'with a cake':{cake:true}})){await set(o);await wait(1500);await grab(n);}
  await set({});await grab('after all of those');
  H.play('nap');await wait(400);await grab('napping');
  H.mode('wander');await wait(1500);for(let i=1;i<=3;i++)await grab('walking, '+i);
  await w.panel.webContents.executeJavaScript('window.n=0;addEventListener("pointerdown",()=>n++);1');w.panel.show();w.panel.hide();await wait(300);w.panel.show();await wait(500);{const b=w.panel.getContentBounds();await say('move '+px(b.x+80,b.y+80));await wait(150);await say('down');await wait(60);await say('up');await wait(300);const ok=await w.panel.webContents.executeJavaScript('n')>0;rows.push([ok,'the egg window']);console.log((ok?'ok   ':'FAIL ')+'clicks inside the egg window');}
  w.panel.focus();S.keepPanel=true;await wait(500);H.mode('corner');await wait(2500);await grab('with the egg window open');S.keepPanel=false;w.panel.hide();await wait(400);await grab('after closing the egg window');
  await say('move '+px(...at()));await wait(100);const m=seen.menu;await say('rdown');await wait(60);await say('rup');await wait(900);rows.push([!WIN||seen.menu>m,'right-click']);console.log((seen.menu>m?'ok   ':'FAIL ')+'right-click');await say('esc');await wait(600);await grab('after its menu');
  for(const[n,l]of[['another window in front','normal'],['something full screen on top','screen-saver']]){const back=await cover(l,4000);if(l==='normal')await grab('during '+n);await back();await grab('after '+n);}
  const bad=rows.filter(r=>!r[0]).length;console.log(`\n${rows.length-bad} of ${rows.length} ok`);if(ps)ps.kill();app.exit(bad&&WIN?1:0);
}
app.whenReady().then(()=>main()).catch(e=>{console.log(e);app.exit(1);});
setTimeout(()=>{console.log('took too long');app.exit(1);},240000);
