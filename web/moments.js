/* little things the pet gets up to by itself, a few times a day. they are only there to be caught: nothing is scored,
   nothing is recorded and nothing is lost by missing one. worked out from the pet and the time, so every device agrees */
(function(root){
'use strict';
const P={
book:['.####.####.','#wwww#wwww#','#w##w#w##w#','#wwww#wwww#','#w##w#w##w#','#wwww#wwww#','.####.####.'],
bub:['.###.','#..w#','#...#','#...#','.###.'],
bub2:['###','#.#','###'],
fly:['##...##','#o#.#o#','.#o#o#.','#o#.#o#','##...##'],
fly2:['.##.##.','..###..','..###..','.##.##.'],
bell:['##.....##','###...###','#########','###...###','##.....##'],
easel:['##########','#wwwwwwww#','#wooowwww#','#wooowwoo#','#wwwwwooo#','#wwwwwwww#','##########','..#....#..','.#......#.','#........#'],
plant:['.##...##.','#oo#.#oo#','.#oo#oo#.','..##o##..','....#....','.#######.','.#wwwww#.','..#####..'],
kite:['...#...','..#o#..','.#ooo#.','..#o#..','...#...','....#..','...#...','....#..']};
Object.assign(P,{
bowl3:['...###....','..#ooo##..','.#ooooo#..','##########','#wwwwwwww#','.########.'],bowl2:['..........','..........','..#####...','##########','#wwwwwwww#','.########.'],bowl1:['..........','..........','..........','##########','#wwwwwwww#','.########.'],
ball:['.###.','#oww#','#ooow','#ooo#','.###.'].map((r,i)=>i===2?'#oow#':r),
puff:['.##..##.','#ww##ww#','#wwwwww#','.#wwww#.','#wwwwww#','#ww##ww#','.##..##.'],puff2:['#..#...#','........','..#...#.','#......#','.#...#..','........','#..#..#.']});
Object.assign(P,{
petal:['##.','#w#','.##'],petal2:['.##','#w#','##.'],
branch:['..................##','................##..','...........#####....','.......####...#.....','...####........#....','###.................'],bloom:['.##.##.','#ww#ww#','#ww#ww#','.##o##.','#ww#ww#','#ww#ww#','.##.##.'],bud:['.#.','#w#','.#.'],
sakura:['......##.##.......','.....#ww#ww#......','.....#ww#ww#......','......##o##.##.##.','.##.##ww#ww#ww#ww#','#ww#w#ww#ww#ww#ww#','#ww#ww##.##.##o##.','.##o##.....#ww#ww#','#ww#ww#.#..#ww#ww#','#ww#ww#.#...##.##.','.##.##..#..#..#...','......#.#.#.##w#..','.......###....#...','........#.........','........##........','........##........','........##........','........##........','.....########.....'],
turkey:['..........###......','.......###www###...','......#ww#www#ww#..','..###.#www#w#www##.','.#ooo#.#ww#w#ww#ww#','##o#o#.##w#w#w#www#','ww#oo##oooooo###w#.','.w#oo#oooooooo#ww##','..#ooooooowwwo#www#','..#oooooowwwwo#ww#.','...#oooooowwoo###..','....#oooooooo#.....','.....########......','.......#..#........','......##.##........'],
love:['.##.##.','#oo#oo#','#owooo#','#ooooo#','.#ooo#.','..#o#..','...#...'],
pumpkin:['........##.....','.......##......','..###########..','.#oo#ooooo#oo#.','#ooooooooooooo#','#oo#ooooooo#oo#','#o#w#ooooo#w#o#','#oooooo#oooooo#','#o#ooooooooo#o#','#o##o#www#o##o#','#oo##w#o#w##oo#','.#ooooooooooo#.','..###########..'],pumpkin2:['........##.....','.......##......','..###########..','.#oo#ooooo#oo#.','#ooooooooooooo#','#oo#ooooooo#oo#','#o###ooooo###o#','#oooooo#oooooo#','#o#ooooooooo#o#','#o##o#####o##o#','#oo####o####oo#','.#ooooooooooo#.','..###########..'],
moon:['...#####...','..#wwwww#..','.#wwwwwww#.','#wwww#wwww#','#wwwwwwwww#','#ww#wwwwww#','#wwwwww#ww#','#wwwwwwwww#','.#wwwwwww#.','..#wwwww#..','...#####...'],
boat:['............................##','#.........................##o#','##.......................#o#o#','#o#######################oo##.','.#wwwwwwwwwwwwwwwwwwwwwwwww#..','..#ooooooooooooooooooooooo#...','...#######################....'],
wave:['.##...##...##...##...##...##...##...##...##...##...##..','#..###..###..###..###..###..###..###..###..###..###..##'],oar:['#....','.#...','..#..','...##','...##'],
stand:['#######....','#.....#....','#.....#....','#...#####..','#..#ooooo#.','#..#o#o#o#.','#..#o#o#o#.','#..#ooooo#.','#...#####..','#.....#....','#....#.#...','#..........','####.......']});
const TABLE=['###############','#wwwwwwwwwwwww#','###############','.#...........#.','.#...........#.','.#...........#.'],FOOD=[
['...##....###...','..#oo#..#www#..','.#oooo#.#www#..','.######..###.##'],['...##..........','..#oo#.........','.#oooo#..###...','.######.#www#..'],['...............','...............','..##...........','.######........'],['...............','...............','...............','...............']];
FOOD.forEach((f,i)=>P['feast'+i]=[...f,...TABLE]);
const SHOWS={eat:16,play:16,feast:24};                  // what it does when a habit is done, in quarter seconds
const SAY={sing:n=>`${n} is singing to itself.`,dance:n=>`${n} is dancing. Pretend you didn't see.`,nap:n=>`${n} dozed off.`,read:n=>`${n} is lost in a book.`,
bubbles:n=>`${n} is blowing bubbles.`,fly:n=>`${n} made a friend.`,lift:n=>`${n} is lifting. It wants you to notice.`,paint:n=>`${n} is painting. It won't say what.`,plant:n=>`${n} is talking to a plant.`,kite:n=>`${n} is flying a kite indoors.`};
const YOUNG=['sing','nap','bubbles','fly','dance'],ALL=['sing','dance','nap','read','bubbles','fly','kite'];
const LIKES={body:'lift',mind:'read',craft:'paint',home:'plant',allround:'dance',scruffy:'nap'};   // a grown pet has a favourite
const SLOT=120,LONG=25;
/* min: minutes since midnight. each two hours there may be one moment, somewhere in them */
function at(hash,key,date,min,form){
  if(form==='egg')return null;const n=Math.floor(min/SLOT),h=hash(key+'~'+date+'~'+n),g=hash(n+'~'+date+'~'+key);
  if(h%100>=45)return null;const s=(h>>>8)%(SLOT-LONG+1),m=min-n*SLOT;if(m<s||m>=s+LONG)return null;
  const fav=LIKES[form.replace('allround-','')];   // an all-rounder likes what it's dressed for
  if(fav&&g%3===0)return fav;
  const pool=form==='baby'||form==='child'?YOUNG:ALL;return pool[(g>>>8)%pool.length];
}
/* one frame. t counts up about three times a second. x,y are steps from where the pet stands; prop positions are from its top left */
function frame(k,t){
  const f=t&1,o={pose:'idle',f:0,face:0,x:0,y:0,props:[]},add=(g,x,y)=>o.props.push([g,x,y]),N=root.Sprites.props;
  const e=t%2;
  if(k==='eat'){o.f=e;if(t<12){o.pose='eat';o.face=1;}else{o.pose='happy';o.y=e?-2:0;}add(P['bowl'+(t<5?3:t<10?2:1)],17,10);}
  else if(k==='feast'){o.f=e;if(t<18){o.pose='eat';o.face=1;}else{o.pose='happy';o.y=e?-2:0;add(N.spark,22,e?0:-1);}add(P['feast'+Math.min(3,Math.floor(t/5))],17,6);}
  else if(k==='play'){o.f=e;                             // it bounces away, comes back, and is caught
    if(t<12){const u=t%4;o.pose=t<2?'happy':'walk';o.face=t<6?1:t<9?1:-1;o.x=[0,0,0,1,2,3,3,3,2,1,1,0][t];o.y=u===1?-1:0;add(P.ball,[17,19,21,22,23,24,24,23,22,21,19,18][t],[10,5,3,6,11,6,4,6,11,7,5,8][t]);}
    else{o.pose='happy';o.y=e?-2:0;add(P.ball,17,e?7:9);}}
  else if(k==='sing'){o.pose=t%8<6&&f?'eat':t%8<6?'idle':'blink';o.f=1;o.y=0;const u=t%6;add(N.note,17+(u>>1&1),7-u);}
  else if(k==='dance'){const s=t%8;o.pose=s<6?'happy':'walk';o.f=f;o.face=s<4?-1:1;o.x=[-1,-1,0,0,1,1,0,0][s];o.y=f?-1:0;add(N.note,17+f,f?-1:1);}
  else if(k==='nap'){o.pose='sleep';if(t%8<6)add(N.z,17+(t%8>2?3:0),1-(t%8>2?4:0));}
  else if(k==='read'){const s=t%24;o.pose=s===23?'blink':'idle';o.face=s<11?0:1;add(P.book,16,9);}
  else if(k==='bubbles'){const s=t%8;o.pose=s<3?'eat':'idle';o.f=1;o.face=1;if(s>1)add(s<4?P.bub2:P.bub,16+(s>>1),10-s*2);}
  else if(k==='fly'){const s=t%16,r=s<8;o.face=r?1:t%16<12?0:-1;o.pose=t%16===12?'blink':'idle';add(f?P.fly:P.fly2,17+(s<8?s>>2:(15-s)>>2),[0,-1,-2,-3,-3,-2,-1,0][s&7]+4);}
  else if(k==='lift'){const s=t%8;o.pose=s<4?'happy':s===7?'blink':'idle';add(P.bell,16,s<4?0:s===4?4:10);if(s<4)o.y=0;}
  else if(k==='paint'){const s=t%12;o.face=1;o.pose=s===11?'blink':s>8?'happy':'idle';o.y=s<8&&f?-1:0;add(P.easel,17,6);}
  else if(k==='plant'){const s=t%12;o.face=1;o.f=1;o.pose=s<6?(f?'eat':'idle'):s===8?'blink':'idle';add(P.plant,17,8-(s>8&&f?1:0));}
  else if(k==='kite'){const s=t%8;o.face=1;o.pose=s<6?'happy':'idle';add(P.kite,18+[0,1,1,0,0,-1,-1,0][s],[1,0,-1,-2,-2,-1,0,1][s]);}
  return o;
}
/* now and then a retired pet drops by for a while. about once in five days, in daylight */
function visit(hash,key,date,min,n){if(!n)return -1;const h=hash(key+'visit'+date);if(h%5)return -1;const s=570+(h>>>5)%600;return min>=s&&min<s+45?(h>>>15)%n:-1;}
/* what the season brings, and the holidays, which have their own switch. day by day, so it is the same on every device */
const NEWYEAR=['2027-02-06','2028-01-26','2029-02-13','2030-02-03','2031-01-23','2032-02-11','2033-01-31','2034-02-19','2035-02-08','2036-01-28'];   // lunar new year's day
const season=(add,d,where,hol=where!=='off')=>{const o={},md=d.slice(5),m=+d.slice(5,7),ny=NEWYEAR.find(x=>x.slice(0,4)===d.slice(0,4));
  if(where!=='off')o.scarf=(where==='south'?[6,7,8]:[12,1,2]).includes(m);
  if(where!=='off')o.blossom=where==='south'?md>='09-15'&&md<='10-05':md>='03-20'&&md<='04-10';
  if(hol){o.lantern=!!ny&&d>=add(ny,-1)&&d<=add(ny,14);   // from the eve to the lantern festival
    for(const k of['boat','moon'])o[k]=LUNAR[k].some(x=>x===d||add(x,-1)===d);   // the day and its eve
    o.pumpkin=md>='10-29'&&md<='10-31';o.tree=md>='12-20'&&md<='12-31';o.fireworks=md==='01-01';o.hearts=md==='02-14';o.patrick=md==='03-17';o.fools=md==='04-01';
    o.easter=LUNAR.easter.some(x=>d<=x&&d>=add(x,-2));if(o.easter&&o.blossom)o.blossom=false;   // from good friday. the cherry blossoms make way for it
    o.turkey=m===11&&+d.slice(8)>21&&+d.slice(8)<29&&new Date(d+'T00:00:00Z').getUTCDay()===4;   // the fourth thursday
  }
  return o;};
const LUNAR={   // the fifth day of the fifth month, the fifteenth of the eighth, and easter sunday
boat:['2027-06-09','2028-05-28','2029-06-16','2030-06-05','2031-06-24','2032-06-12','2033-06-01','2034-06-20','2035-06-10','2036-05-30'],
easter:['2027-03-28','2028-04-16','2029-04-01','2030-04-21','2031-04-13','2032-03-28','2033-04-17','2034-04-09','2035-03-25','2036-04-13'],
moon:['2027-09-15','2028-10-03','2029-09-22','2030-09-12','2031-10-01','2032-09-19','2033-09-08','2034-09-27','2035-09-16','2036-10-04']};
P.pot=['......###......','....##www##....','..##ww#w#ww##..','.#ww#www#ww#w#.','###############','#ooooooooooooo#','###############','.#####www#####.','.#####www#####.','.###www#www###.','.###www#www###.','.######w######.','..####w######..','..###########..','..##.......##..'];
P.pot2=P.pot.map((r,y)=>y===2?'..##w#www#w##..':y===3?'.#w#ww#ww#www#.':r);
P.basket=['................','.......##.......','..##..#ww#..##..','.#oo#.#ww#.#ww#.','.#oo##oooo##ww#.','#wwww#wwww#o#o##','#oooo#oooo#wwww#','################','#ww#ww#ww#ww#ww#','#oo#oo#oo#oo#oo#','################','.#w#ww#ww#ww#w#.','.#o#oo#oo#oo#o#.','..############..'];
P.basket2=['.......##.......','......#ww#......','..##..#ww#..##..','.#oo##oooo##ww#.','.#oo##wwww##ww#.','#wwww#oooo#o#o##','#oooo#wwww#wwww#',...P.basket.slice(7)];   // one egg hops
/* the turkey bobs its head. the cherry tree lets go of a petal */
P.turkey2=P.turkey.map((r,y)=>y<3||y>8?r:y===3?'......'+r.slice(6):P.turkey[y-1].slice(0,6)+r.slice(6));
for(const[k,at,g,y0]of[['sakura2',1,P.petal,14],['sakura',14,P.petal2,13]])P[k]=P.sakura.map((r,y)=>g[y-y0]?r.slice(0,at)+g[y-y0]+r.slice(at+3):r);
/* the dragon boat with someone in it: layers, 31 wide and 20 high, facing right or left. only the boat is turned round: the pet keeps its things on their usual side */
const boat=(pet,t,rowing,face)=>{const up=t>>2&1,o=rowing&&t%8>3?2:0,L=[[pet,6,up],[P.boat,0,11+up],[P.oar,22-o,10+up],[P.wave.map(r=>r.slice(t%5,t%5+31)),0,18]];return face<0?L.map(([g,x,y])=>{const w=Math.max(...g.map(r=>r.length));return g===pet?[pet,31-x-w,y]:[g.map(r=>[...r.padEnd(w,'.')].reverse().join('')),31-x-w,y];}):L;};
/* what stands in the corner of the desktop */
const corner=(k,f)=>{const S=root.Sprites.props;return k==='tree'?(f?S.tree:S.tree2):k==='lantern'?P.stand:k==='pumpkin'?(f?P.pumpkin:P.pumpkin2):k==='turkey'?(f?P.turkey:P.turkey2):k==='blossom'?(f?P.sakura:P.sakura2):k==='patrick'?(f?P.pot:P.pot2):k==='easter'?(f?P.basket:P.basket2):null;};
/* april fools: a letter and a packed bag, and it was behind the letter all along. or the egg opens, and there's a smaller egg in it.
   t counts up every 0.3 seconds, for 30 of them. draw(pose,face) gives the pet, and an egg has none */
const NOTE=['########################','##wwwwwwwwwwwwwwwwwwww##','#w##wwwwwwwwwwwwwwww##w#','#www##wwwwwwwwwwww##www#','#wwwww##wwwwwwww##wwwww#','#wwwwwww##w##w##wwwwwww#','#wwwwwwww######wwwwwwww#','#wwwwwwwww####wwwwwwwww#','#wwwwwwwwww##wwwwwwwwww#','#wwwwwwwwwwwwwwwwwwwwww#','#wwwwwwwwwwwwwwwwwwwwww#','########################'],TINY=['..####..','.#wwww#.','#wowwww#','#wwwwow#','#wwowww#','#owwwwo#','#wwwoww#','.#wwww#.','..####..'];
function fool(t,draw){const S=root.Sprites,o=t&1,at=(a,i)=>a[Math.min(a.length-1,i)];
  if(draw){const bag=[S.props.bag,36,24];if(t<8)return[bag,[NOTE,8,19]];
    if(t<13){const g=draw('idle',0),b=draw('blink',0),n=t===8?g.findIndex(r=>/[^.]/.test(r))+3:g.reduce((m,r,i)=>r!==b[i]?i+1:m,0);   // up to its eyes, however tall it is
      return[[draw(t===11?'blink':'idle',[0,0,-1,0,1][t-8]).slice(0,n),12,19-n],bag,[NOTE,8,19]];}
    const d=t-13,l=[[draw('happy',0),12,15-(d<6?[6,9,10,8,4,0][d]:o*2)],bag];if(d<4)l.push([NOTE,8,19+d*4]);
    if(d>1)l.push([S.props.spark,o?3:5,o?6:9],[S.props.spark,o?33:31,o?10:6]);return l;}
  const egg=S.make('egg','idle',0,0),x=16;if(t<6||t>27)return[[egg,x+(t<6?[0,1,0,-1,0,0][t]:0),14]];if(t<9)return[[S.make('egg','happy',0,0),x+(o?1:-1),14]];
  const top=[...egg.slice(2,8),'..#o#o#o#o#oo#..','...#.#.#.#.##...'],low=['..#..#.#.#.#.#..','..##o#o#o#o#o#..',...egg.slice(10)],d=t-9;if(t===27)return[[low,x,22],[top,x,10]];
  const[a,b]=at([[1,8],[4,3],[9,4],[14,14],[15,22]],d),hop=d>7&&d%4<2?2:0,l=[[TINY,20+(d>4&&!hop?[0,1,0,-1][t&3]:0),(d<2?20:at([17,15,13],d-2))-hop],[low,x,22],[d>2?[...top].reverse():top,x+a,b]];   // the lid comes off and lands upside down
  if(d>4)l.push([S.props.spark,o?5:7,o?9:12],[S.props.spark,o?36:34,o?12:8]);return l;}
const api={fool,NEWYEAR,LUNAR,corner,boat,SHOWS,at,visit,season,frame,say:(k,n)=>SAY[k]?SAY[k](n):'',KINDS:Object.keys(SAY),props:P};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.Moments=api;
})(typeof globalThis!=='undefined'?globalThis:this);
