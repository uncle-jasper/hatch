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
  if(k==='sing'){o.pose=t%8<6&&f?'eat':t%8<6?'idle':'blink';o.f=1;o.y=0;const u=t%6;add(N.note,17+(u>>1&1),7-u);}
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
  if(hol){o.lantern=!!ny&&d>=add(ny,-1)&&d<=add(ny,14);   // from the eve to the lantern festival
    o.tree=md>='12-20'&&md<='12-31';o.fireworks=md==='01-01';}
  return o;};
const api={at,visit,season,frame,say:(k,n)=>SAY[k]?SAY[k](n):'',KINDS:Object.keys(SAY),props:P};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.Moments=api;
})(typeof globalThis!=='undefined'?globalThis:this);
