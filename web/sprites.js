/* hatch sprites: pixel grids and nothing else, so new artwork can be dropped in here.
   '#' ink   'o' body colour   'w' light   '.' nothing.
   an 8-wide row is mirrored to 16. eyes: [left x, right x, y]; mouth: y */
(function(root){
'use strict';
const C={
egg:{full:0,rows:[
'........','........','......##','.....#oo','....#ooo','...#oooo','...#oo##','..#ooo##','..#ooooo','..#ooooo','..###ooo','..###ooo','..#ooooo','...#oooo','....#ooo','.....###']},
baby:{eyes:[5,10,10],mouth:12,rows:[
'........','........','........','........','........','........','......##','....##oo','...#oooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','...##ooo','.....###']},
child:{eyes:[5,10,8],mouth:10,rows:[
'........','........','...##...','..#oo#..','..#ooo##','..#ooooo','.#oooooo','.#oooooo','.#oooooo','.#oooooo','.#oooooo','..#ooooo','...##ooo','.....###','....#...','...##...']},
teen:{eyes:[5,10,6],mouth:8,over:['8,0,#','9,0,#','7,1,#','8,1,#','10,0,#','6,0,#'],rows:[
'........','........','.....###','...##ooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','...#oooo','..##oooo','.#o#oooo','..##oooo','....##oo','....#.##','...##...']},
body:{eyes:[5,10,7],mouth:9,rows:[
'..###...','.#oo####','.#oooooo','..######','..#wwwww','..######','..#ooooo','..#ooooo','..#ooooo','.###oooo','#ooo####','#ooooooo','.##ooooo','..#ooo##','..#oo#..','..####..']},
mind:{eyes:[4,11,5],mouth:7,owl:1,rows:[
'.#......','.##.....','.#o#####','.#oooooo','.#owwwoo','.#owwwoo','.#owwwoo','.#oooooo','..#oooo#','.#o#oooo','.#oo#w#w','.#oo#wwo','.#oo#w#w','..#o#www','...#####','....##..']},
craft:{eyes:[5,10,7],mouth:9,over:['7,0,#','8,0,#','14,7,#','13,8,#','14,8,w','15,8,#','13,9,#','14,9,w','15,9,#','13,10,#','14,10,w','15,10,#','13,11,#','14,11,w','15,11,#','14,12,#','13,12,#','15,12,#'],rows:[
'........','....####','..######','.#######','..#o####','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','...#oooo','..#o####','.#o#wwww','.##owwww','...#####','...##...']},
home:{eyes:[5,10,9],mouth:11,over:['11,0,#','12,0,#','13,0,#','11,1,#','12,1,w','13,1,#','11,2,#','12,2,w','13,2,#','12,3,#','13,3,#','13,4,#'],rows:[
'.......#','......##','.....###','....####','...#####','..######','.#######','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..######','...#o#..','...###..']},
allround:{eyes:[5,10,8],mouth:10,rows:[
'.......#','......#w','......#w','....#.#o','...#w##o','...#wooo','..#ooooo','..#ooooo','..#ooooo','###ooooo','#wo#oooo','.#oo#ooo','..##oooo','...#oo##','...#o#..','...###..']},
scruffy:{eyes:[5,10,8],mouth:10,tooth:1,rows:[
'....#..#','..#.##.#','..##o##o','.##ooooo','..#ooooo','##oooooo','.#oooooo','.#oooooo','.#oooooo','.#oooooo','###ooooo','#o##oooo','.###oooo','...#oo##','...#oo#.','...####.']}
};
/* what an all-rounder wears, by its strongest kind */
const row=(y,a,b,v)=>Array.from({length:b-a+1},(_,i)=>`${a+i},${y},${v}`),lens=a=>[...row(5,a,a+3,'#'),...[6,7,8].flatMap(y=>row(y,a,a+3,'w')),...row(9,a,a+3,'#')];
const WEAR={
body:[...row(5,4,11,'#'),...row(6,3,12,'w')],
mind:[...lens(3),...lens(9),...[6,7,8].flatMap(y=>row(y,7,8,'#'))],
craft:[...row(0,6,9,'.'),...row(1,6,9,'.'),...row(2,4,11,'.'),'7,1,#','8,1,#',...row(2,5,10,'#'),...row(3,3,12,'#'),...row(4,2,13,'#'),...row(5,3,12,'#')],
home:[...row(0,5,10,'#'),'4,1,#',...row(1,5,10,'w'),'11,1,#','3,2,#',...row(2,4,11,'w'),'12,2,#','3,3,.','12,3,.','4,3,#',...row(3,5,10,'w'),'11,3,#','3,4,.','12,4,.','4,4,#',...row(4,5,10,'w'),'11,4,#',...row(5,3,12,'#')]};
for(const k in WEAR)C['allround-'+k]={...C.allround,over:WEAR[k],specs:k==='mind'};
const P={   // props, any size
poop:['...#....','..##....','..#o#...','.#ooo#..','.#o#o#..','#ooooo#.','#oo#ooo#','########'],
skull:['.#####.','#wwwww#','#w#w#w#','#wwwww#','.#w#w#.','.#####.'],
leg:['....####.','..#######','..##.####','..#.#####','..#######','...#####.','.####....','####.....','.##......'],
dish:['....##....','...#..#...','..######..','.#......#.','#........#','##########','.########.'],
heart:['.##.##.','#######','#######','.#####.','..###..','...#...'],
hollow:['.##.##.','#..#..#','#.....#','.#...#.','..#.#..','...#...'],
z:['####','..#.','.#..','####'],
note:['..###','..#.#','..#..','###..','###..'],
bowl:['..#..#..','.#..#...','..#..#..','########','#oooooo#','.#oooo#.','..####..'],
desk:['.....##.','....#w#.','...#w#..','...##...','########','#wwwwww#','########','#......#'],
bang:['##','##','##','..','##'],
spark:['..#..','..#..','##.##','..#..','..#..'],
grave:['....######....','..##wwwwww##..','.#wwwwwwwwww#.','.#ww######ww#.','.#wwwwwwwwww#.','.#ww####wwww#.','.#wwwwwwwwww#.','.#ww#####www#.','.#wwwwwwwwww#.','.#wwwwwwwwww#.','##############','#..#....#...#.'],
letter:['############','##wwwwwwww##','#w##wwww##w#','#www####www#','#wwwwwwwwww#','#wwwwwwwwww#','############'],
bag:['...####...','...#..#...','##########','#oooooooo#','#oo####oo#','#oooooooo#','##########'],
sun:['.#.#.#.','..###..','######.','..###..','.#.#.#.'],
mug:['.#..#...','..#..#..','........','######..','#wwww###','#wwww#.#','#wwww###','.####...'],
mug2:['..#..#..','.#..#...','........','######..','#wwww###','#wwww#.#','#wwww###','.####...'],
moon:['..###.','.##...','##....','##....','.##..#','..###.']

};
P.cake=['...w....w...','...#....#...','...#....#...','.##########.','#wwwwwwwwww#','#w#ww##ww#w#','#oooooooooo#','#oooooooooo#','############'];
P.cake2=['..w....w....',...P.cake.slice(1)];
P.tree=['.....#.....','....#w#....','.....#.....','....#o#....','...#oow#...','...#ooo#...','..#owooo#..','...#ooo#...','..#oooow#..','.#owooooo#.','#ooooowooo#','###########','....#o#....','....###....'];
P.tree2=P.tree.map((r,y)=>y<2?r:[...r].map((c,x)=>c==='w'?'o':c==='o'&&(x*3+y*5)%11===0?'w':c).join(''));   // the lights take turns
P.lantern=['....#....','..#####..','.#ooooo#.','#oo#w#oo#','#o##w##o#','#oo#w#oo#','.#ooooo#.','..#####..','...###...','...#.#...','...#.#...'];
const FORMS=Object.keys(C);
const grid=r=>r[0].length===8?r.map(x=>x+[...x].reverse().join('')):r;
const cache={};
/* two that need their own stripes: wall to wall, and a gap under the tooth */
const SCARF={home:[2,'#w#w#ww#w#w#'],scruffy:[4,'w#w##w#w']};
/* pose: idle walk happy sad sleep sick eat work blink yawn. f: frame 0/1. face: -1 left, 0, 1 right */
function make(form,pose,f,face,scarf=api.scarf){
  const key=[form,pose,f,face,!!scarf].join();if(cache[key])return cache[key];
  const c=pose==='cool'&&C[form]&&C[form].specs?C.allround:C[form]||C.baby;let g=grid(c.rows).map(r=>[...r]);
  const put=(x,y,v)=>{if(g[y]&&x>=0&&x<16)g[y][x]=v;};
  for(const o of c.over||[]){const[x,y,v]=o.split(',');put(+x,+y,v);}
  if(form==='egg'){if(pose==='happy'){for(const[x,y]of[[4,8],[5,9],[6,8],[7,9],[8,8],[9,9],[10,8],[11,9]])put(x,y,'#');}return cache[key]=g.map(r=>r.join(''));}
  const held=pose.startsWith('held'),wide=pose==='held3'||pose==='held4',oh=pose==='held2'||pose==='held4';   // picked up. 3 and 4 have wide eyes, 2 and 4 go "oh"
  const[l,r,y]=c.eyes,shut=pose==='sleep'||pose==='blink'||pose==='yawn',dx=shut||c.owl?0:face||0,L=l+(c.specs?Math.min(dx,0):dx),R=r+(c.specs?Math.max(dx,0):dx);   // behind glasses, one eye moves at a time, so neither touches a rim
  if(c.owl&&(pose==='happy'||pose==='sick'||pose==='cool'))for(const e of[L,R])for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)put(e+a,y+b,'o');   // lids shut, or it's a checkerboard
  if(shut){
    if(c.owl)for(const e of[L,R]){for(const a of[-1,0,1]){put(e+a,y-1,'o');put(e+a,y,'#');put(e+a,y+1,'o');}}
    else for(const x of[L-1,L,R,R+1])put(x,c.specs?y-1:y,'#');}   // a row higher behind glasses, clear of the rim
  else if(pose==='cool'){                                   // sunglasses, for days away. they go on instead of the usual glasses
    for(let x=3;x<13;x++)for(let j=-1;j<2;j++)if(j<0||x!==7&&x!==8&&(!j||x!==3&&x!==6&&x!==9&&x!==12))put(x,y+j,'#');
    put(4,y,'w');put(10,y,'w');}
  else if(pose==='happy'){for(const e of[L,R]){put(e-1,y,'#');put(e,y-1,'#');put(e+1,y,'#');}}
  else if(pose==='sick'){for(const e of[L,R])for(const[a,b]of[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]])put(e+a,y+b,'#');}
  else if(wide&&c.owl){for(const e of[L,R])put(e,y-1,'#');}
  else if(wide){                                            // white with a tiny pupil. a little lower under a hat
    const band=form==='allround-body',t=y-(c.specs||!band&&g[y-2][L]==='o'&&g[y-2][R]==='o'?2:1);
    if(form==='allround'){put(4,5,'o');put(11,5,'o');}      // or the ears run into the eyes
    if(band){put(4,4,'#');put(11,4,'#');for(let x=3;x<13;x++){put(x,5,x>3&&x<12?'w':'#');put(x,6,'o');}}   // the headband jumps up with the eyebrows
    for(const e of[L,R])for(let a=-1;a<2;a++)for(let b=0;b<3;b++)put(e+a,t+b,a||b!==1?'w':'#');}
  else if(pose==='sad'){                                    // eyes that droop at the outer ends, and one tear. a frown looked like a goatee, and level eyes looked angry
    if(c.owl)for(const e of[L,R]){for(const a of[-1,0,1])put(e+a,y-1,'o');put(e,y,'#');put(e,y+1,'#');}
    else{put(L,y-1,'#');put(L-1,y,'#');put(R,y-1,'#');put(R+1,y,'#');}
    const x=c.owl||c.specs?L:L-1,t=y+(c.owl?3:c.specs?2:1);put(x,t,'w');put(x,t+1,'w');}
  else{const o=c.owl?(face||0):0;for(const e of[L,R]){put(e+o,y,'#');put(e+o,y-1,'#');}}
  const m=c.mouth,a=7+dx,b=8+dx,open=pose==='yawn'||c.owl&&oh||(pose==='eat'&&f);
  if(c.owl){put(7,m-1,'#');put(8,m-1,'#');put(7,m,open?'w':'#');put(8,m,open?'w':'#');if(open){put(7,m+1,'#');put(8,m+1,'#');}}
  else if(pose==='happy'||pose==='cool'||open){put(a,m,'#');put(b,m,'#');put(a-1,m,'#');put(b+1,m,'#');put(a,m+1,'#');put(b,m+1,'#');}
  else if(pose==='sick'){put(a,m+1,'#');put(b,m+1,'#');}
  else if(pose!=='sleep'){put(a,m,'#');put(b,m,'#');if(oh){const k=form==='body'?m-1:m+1;put(a,k,'#');put(b,k,'#');}}   // the bear's opens upward, there's no room below
  if(c.tooth&&pose!=='sleep'&&!oh)put(b,m+1,'w');
  let end=0;
  if(scarf){                                                // striped, wound once around under the chin, with one end hanging
    const y=m+2,r=g[y],own=SCARF[form];let a=3,b=12;while(a<7&&r[a]==='.')a++;while(b>8&&r[b]==='.')b--;
    if(own)[...own[1]].forEach((v,i)=>put(own[0]+i,y,v));else for(let i=a+1;i<b;i++)put(i,y,i&1?'#':'w');
    if(form!=='baby'){for(let i=a;i<=b;i++)put(i,y+1,'#');end=y+(form==='home'?1:2);}}
  if((pose==='walk'||pose==='tap'&&f)&&form!=='baby'){      // the feet take turns, and a lifted one comes up a row. a tapping foot is always the same one
    const k=f?8:0;for(let x=k;x<k+8;x++)if(g[15][x]!=='.'){g[14][x]=g[15][x];g[15][x]='.';}}
  if(held&&form!=='baby'){const k=f?0:8;for(let x=k;x<k+8;x++)if(g[15][x]!=='.'){g[14][x]=g[15][x];g[15][x]='.';}}
  if(end){put(4,end,'#');put(5,end,'w');put(6,end,'#');put(5,end+1,'#');}   // drawn after the leg has moved, so it hangs in front
  return cache[key]=g.map(r=>r.join(''));
}
/* a pomelo peel, worn as a hat for the moon festival, fitted to each head. three rows taller than the plain drawing, so it goes three rows higher */
const PEEL=['....##....','..##ww##..','.#wwwwww#.','#ww#ww#ww#','.##.##.##.'],PEELY={baby:3,child:0,teen:-1,body:-3,mind:-2,craft:0,scruffy:0},
  TALL=[PEEL[0],'...#ww#...',...PEEL.slice(1)],HAIR=['.#..##..#.','..#.##.#..'];
function peel(form,pose,f,face){
  const key='peel '+[form,pose,f,face,api.scarf].join();if(cache[key])return cache[key];
  const g=[0,0,0].map(()=>Array(16).fill('.')).concat(make(form,pose,f,face).map(r=>[...r])),all=form.startsWith('allround');
  const on=(rows,x,y)=>rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(v!=='.')g[y+3+j][x+i]=v;})),bare=(n,a=0,b=16)=>{for(let j=0;j<n;j++)g[j+3].fill('.',a,b);};
  if(form==='home'){bare(6);g[9]=[...'..############..'];on(['###','#w#','#w#','#w#'],11,2);on(PEEL,3,2);}   // instead of the roof. the chimney stays
  else if(all||form==='craft'){const n=all?5:4;bare(n);g[n+3]=[...'...##########...'];on(all?TALL:PEEL,3,0);}   // instead of a beret, over a horn
  else{const hair=form==='teen'?make('teen','idle',0,0,false).slice(0,2):0;if(hair)bare(2);if(form==='scruffy')bare(2,3,13);
    on(PEEL,3,PEELY[form]);if(hair)on(hair,0,-2);if(form==='scruffy')on(HAIR,3,-1);}
  return cache[key]=g.map(r=>r.join(''));
}
/* a top hat for st. patrick's, bunny ears and buck teeth for easter. six rows taller than the plain drawing */
const HAT=['..########..','..#oooooo#..','..#oooooo#..','..#oooooo#..','..########..','..##wwww##..','..##w##w##..','..##wwww##..','############'],EARS=['.###....###.','.#w#....#w#.','#owo#..#owo#','#owo#..#owo#','#owo#..#owo#','#owo#..#owo#','.#o#....#o#.','.#o#....#o#.'],
  FLOP=['.###........','.#w#..#####.','#owo#.#owww#','#owo#.#oo###','#owo#..#owo#','#owo#..#owo#','.#o#....#o#.','.#o#....#o#.'],
  HATY={baby:[7,0],child:[5,0],teen:[3,3],body:[2,0],mind:[2,0],craft:[2,2],home:[4,3],scruffy:[2,2],allround:[5,4]},   // the row the brim sits on, and how much of the head goes under it
  EARY={baby:[7,0],child:[4,4],teen:[3,2],body:[3,3],mind:[1,1],craft:[2,0],home:[4,3],scruffy:[2,2],allround:[5,4]};
function wear(kind,form,pose,f,face){
  if(kind!=='hat'&&kind!=='ears'&&kind!=='flop')return peel(form,pose,f,face);
  const key=[kind,form,pose,f,face,api.scarf].join();if(cache[key])return cache[key];
  const n=form.split('-')[0],U=6,g=Array.from({length:U},()=>Array(16).fill('.')).concat(make(form,pose,f,face).map(r=>[...r]));
  const on=(rows,x,y)=>rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(v!=='.')g[y+U+j][x+i]=v;})),hat=kind==='hat',[y,cut]=(hat?HATY:EARY)[n];
  for(let j=0;j<cut;j++)g[U+j].fill('.');
  if(hat){on(HAT,2,y-8);if(n!=='craft'&&n!=='home'){const w=n==='mind'||n==='scruffy'?0:1;on(['#'.repeat(16-2*w)],w,y);}}   // the brim sticks out a pixel. two of them have one already
  else{
    if(n==='child')on(['##########'],3,4);else if(n==='mind'){on(['############'],2,1);on(['.#oooooooooooo#.'],0,2);}   // its own ears come off
    else if(cut&&n!=='body')g[U+cut].forEach((v,i)=>{if(v==='o'||v==='w')g[U+cut-1][i]='#';});
    on(kind==='flop'?FLOP:EARS,2,y-7);
    const c=C[form],m=c.mouth+1,dx=c.owl||pose==='blink'?0:face||0;
    if(!['sleep','sick','yawn','held2','held4'].includes(pose)&&!(pose==='eat'&&f))on(['ww'],7+dx,m);}
  return cache[key]=g.map(r=>r.join(''));
}
function draw(ctx,rows,x,y,px,pal){
  for(let j=0;j<rows.length;j++){const r=rows[j];let i=0;
    while(i<r.length){const ch=r[i];let k=i+1;while(k<r.length&&r[k]===ch)k++;
      if(ch!=='.'){ctx.fillStyle=ch==='#'?pal.ink:ch==='o'?pal.body:pal.light;ctx.fillRect((x+i)*px,(y+j)*px,(k-i)*px,px);}i=k;}}
}
/* a heart filled from the left, in quarters */
const heart=v=>{const w=[0,2,4,5,7][Math.max(0,Math.min(4,Math.round(v*4)))];return P.heart.map((r,j)=>[...r].map((c,i)=>c!=='.'&&i<w?'#':P.hollow[j][i]).join(''));};
const api={scarf:false,make,peel,wear,draw,heart,props:P,FORMS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.Sprites=api;
})(typeof globalThis!=='undefined'?globalThis:this);
