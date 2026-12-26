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
'........','....####','..######','.#######','..#.####','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','...#oooo','..#.####','.#o#wwww','.##owwww','...#####','...##...']},
home:{eyes:[5,10,9],mouth:11,over:['11,0,#','12,0,#','13,0,#','11,1,#','12,1,w','13,1,#','11,2,#','12,2,w','13,2,#','12,3,#','13,3,#','13,4,#'],rows:[
'.......#','......##','.....###','....####','...#####','..######','.#######','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..#ooooo','..######','...#o#..','...###..']},
allround:{eyes:[5,10,8],mouth:10,rows:[
'.......#','......#w','......#w','....#.#o','...#w##o','...#wooo','..#ooooo','..#ooooo','..#ooooo','###ooooo','#wo#oooo','.#oo#ooo','..##oooo','...#oo##','...#o#..','...###..']},
scruffy:{eyes:[5,10,8],mouth:10,tooth:1,rows:[
'....#..#','..#.##.#','..##o##o','.##ooooo','..#ooooo','##oooooo','.#oooooo','.#oooooo','.#oooooo','.#oooooo','###ooooo','#o##oooo','.###oooo','...#oo##','...#oo#.','...####.']}
};
/* what an all-rounder wears, by its strongest kind */
const row=(y,a,b,v)=>Array.from({length:b-a+1},(_,i)=>`${a+i},${y},${v}`),lens=a=>[6,7,8,9].flatMap(y=>row(y,a,a+2,'w'));
const WEAR={
body:[...row(5,4,11,'#'),...row(6,3,12,'w')],
mind:[...lens(4),...lens(9),'3,7,#','7,7,#','8,7,#','12,7,#'],
craft:[...row(0,6,9,'.'),...row(1,6,9,'.'),...row(2,4,11,'.'),'7,1,#','8,1,#',...row(2,5,10,'#'),...row(3,3,12,'#'),...row(4,2,13,'#'),...row(5,3,12,'#')],
home:[...row(0,5,10,'#'),'4,1,#',...row(1,5,10,'w'),'11,1,#','3,2,#',...row(2,4,11,'w'),'12,2,#','3,3,.','12,3,.','4,3,#',...row(3,5,10,'w'),'11,3,#','3,4,.','12,4,.','4,4,#',...row(4,5,10,'w'),'11,4,#',...row(5,3,12,'#')]};
for(const k in WEAR)C['allround-'+k]={...C.allround,over:WEAR[k]};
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
moon:['..###.','.##...','##....','##....','.##..#','..###.'],
shades:['###.###','##w#w##','.#...#.']
};
P.cake=['...w....w...','...#....#...','...#....#...','.##########.','#wwwwwwwwww#','#w#ww##ww#w#','#oooooooooo#','#oooooooooo#','############'];
P.cake2=['..w....w....',...P.cake.slice(1)];
P.tree=['.....#.....','....#w#....','.....#.....','....#o#....','...#oow#...','...#ooo#...','..#owooo#..','...#ooo#...','..#oooow#..','.#owooooo#.','#ooooowooo#','###########','....#o#....','....###....'];
P.tree2=P.tree.map((r,y)=>y<2?r:[...r].map((c,x)=>c==='w'?'o':c==='o'&&(x*3+y*5)%11===0?'w':c).join(''));   // the lights take turns
P.lantern=['....#....','..#####..','.#ooooo#.','#oo#w#oo#','#o##w##o#','#oo#w#oo#','.#ooooo#.','..#####..','...###...','...#.#...','...#.#...'];
const FORMS=Object.keys(C);
const grid=r=>r[0].length===8?r.map(x=>x+[...x].reverse().join('')):r;
const cache={};
/* pose: idle walk happy sad sleep sick eat work blink yawn. f: frame 0/1. face: -1 left, 0, 1 right */
function make(form,pose,f,face,scarf=api.scarf){
  const key=[form,pose,f,face,!!scarf].join();if(cache[key])return cache[key];
  const c=C[form]||C.baby;let g=grid(c.rows).map(r=>[...r]);
  const put=(x,y,v)=>{if(g[y]&&x>=0&&x<16)g[y][x]=v;};
  for(const o of c.over||[]){const[x,y,v]=o.split(',');put(+x,+y,v);}
  if(form==='egg'){if(pose==='happy'){for(const[x,y]of[[4,8],[5,9],[6,8],[7,9],[8,8],[9,9],[10,8],[11,9]])put(x,y,'#');}return cache[key]=g.map(r=>r.join(''));}
  const held=pose.startsWith('held'),wide=pose==='held3'||pose==='held4',oh=pose==='held2'||pose==='held4';   // picked up. 3 and 4 have wide eyes, 2 and 4 go "oh"
  const[l,r,y]=c.eyes,shut=pose==='sleep'||pose==='blink'||pose==='yawn',dx=shut||c.owl?0:face||0,L=l+dx,R=r+dx;
  if(shut){for(const e of[L,R]){if(c.owl){put(e-1,y-1,'o');put(e,y-1,'o');put(e+1,y-1,'o');}put(e-1,y,'#');put(e,y,'#');if(c.owl){put(e+1,y,'#');put(e-1,y+1,'o');put(e,y+1,'o');put(e+1,y+1,'o');}else put(e+(e===L?-1:1),y,'#');}
    if(!c.owl){put(L-1,y,'#');put(R-1,y,'o');put(R,y,'#');put(R+1,y,'#');}}
  else if(pose==='happy'){for(const e of[L,R]){put(e-1,y,'#');put(e,y-1,'#');put(e+1,y,'#');}}
  else if(pose==='sick'){for(const e of[L,R]){put(e-1,y-1,'#');put(e+1,y-1,'#');put(e,y,'#');put(e-1,y+1,'#');put(e+1,y+1,'#');}}
  else if(wide&&c.owl){for(const e of[L,R])put(e,y-1,'#');}
  else if(wide){const t=y-(g[y-2][L]==='o'&&g[y-2][R]==='o'?2:1),top=g[t-1][L]==='w'?1:0;   // white with a tiny pupil. a little lower under a hat, and shorter under a white band
    for(const e of[L,R])for(let a=-1;a<2;a++)for(let b=top;b<3;b++)put(e+a,t+b,a||b!==1?'w':'#');}
  else if(pose==='sad'){                                    // eyes that droop at the outer ends, and one tear. a frown looked like a goatee, and level eyes looked angry
    if(c.owl)for(const e of[L,R]){for(const a of[-1,0,1])put(e+a,y-1,'o');put(e,y,'#');put(e,y+1,'#');}
    else{put(L,y-1,'#');put(L-1,y,'#');put(R,y-1,'#');put(R+1,y,'#');}
    const x=c.owl?L:L-1,t=y+(c.owl?3:1);put(x,t,'w');put(x,t+1,'w');}
  else{const o=c.owl?(face||0):0;for(const e of[L,R]){put(e+o,y,'#');put(e+o,y-1,'#');}}
  const m=c.mouth,a=7+dx,b=8+dx,open=pose==='yawn'||c.owl&&oh||(pose==='eat'&&f);
  if(c.owl){put(7,m-1,'#');put(8,m-1,'#');put(7,m,open?'w':'#');put(8,m,open?'w':'#');if(open){put(7,m+1,'#');put(8,m+1,'#');}}
  else if(pose==='happy'||open){put(a,m,'#');put(b,m,'#');put(a-1,m,'#');put(b+1,m,'#');put(a,m+1,'#');put(b,m+1,'#');}
  else if(pose==='sick'){put(a,m+1,'#');put(b,m+1,'#');}
  else if(pose!=='sleep'){put(a,m,'#');put(b,m,'#');if(oh){put(a,m+1,'#');put(b,m+1,'#');}}
  if(c.tooth&&pose!=='sleep'&&!oh)put(b,m+1,'w');
  if(scarf){                                                // wound once around, under the chin, with one end hanging
    const y=m+2,r=g[y];let a=3,b=12;while(a<7&&r[a]==='.')a++;while(b>8&&r[b]==='.')b--;
    for(let i=a+1;i<b;i++)put(i,y,form==='baby'?(i&1?'#':'w'):(i&3)===1?'#':'w');
    if(form!=='baby'){for(let i=a;i<=b;i++)put(i,y+1,'#');for(const j of[2,3])if(y+j<15){put(4,y+j,'#');put(5,y+j,'w');put(6,y+j,'#');}}}
  if((pose==='walk'||pose==='tap'&&f)&&form!=='baby'){      // the feet take turns, and a lifted one comes up a row. a tapping foot is always the same one
    const k=f?8:0;for(let x=k;x<k+8;x++)if(g[15][x]!=='.'){g[14][x]=g[15][x];g[15][x]='.';}}
  if(held&&form!=='baby'){const k=f?0:8;for(let x=k;x<k+8;x++)if(g[15][x]!=='.'){g[14][x]=g[15][x];g[15][x]='.';}}
  return cache[key]=g.map(r=>r.join(''));
}
function draw(ctx,rows,x,y,px,pal){
  for(let j=0;j<rows.length;j++){const r=rows[j];let i=0;
    while(i<r.length){const ch=r[i];let k=i+1;while(k<r.length&&r[k]===ch)k++;
      if(ch!=='.'){ctx.fillStyle=ch==='#'?pal.ink:ch==='o'?pal.body:pal.light;ctx.fillRect((x+i)*px,(y+j)*px,(k-i)*px,px);}i=k;}}
}
/* a heart filled from the left, in quarters */
const heart=v=>{const w=[0,2,4,5,7][Math.max(0,Math.min(4,Math.round(v*4)))];return P.heart.map((r,j)=>[...r].map((c,i)=>c!=='.'&&i<w?'#':P.hollow[j][i]).join(''));};
const api={scarf:false,make,draw,heart,props:P,FORMS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.Sprites=api;
})(typeof globalThis!=='undefined'?globalThis:this);
