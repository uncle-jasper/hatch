/* the postcards it brings back from walks. twenty-two small scenes, drawn from shapes. '#' ink, 'o' body colour, 'w' light, '.' the card */
(function(root){
'use strict';
const W=32,H=20;
function draw(f){const g=Array.from({length:H},()=>Array(W).fill('.'));
  const p=(x,y,v='#')=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<W&&y>=0&&y<H)g[y][x]=v;};
  const q={p,
    r:(x,y,w,h,v='#')=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)p(x+i,y+j,v);},
    box(x,y,w,h,v){q.r(x,y,w,h);q.r(x+1,y+1,w-2,h-2,v);},
    disc(cx,cy,r,v,edge){for(let y=-r-1;y<=r+1;y++)for(let x=-r-1;x<=r+1;x++){const d=x*x+y*y;if(d<=r*r+r*.8)p(cx+x,cy+y,edge&&r>2&&d>(r-1)*(r-1)+(r-1)*.8?'#':v);}},
    line(x0,y0,x1,y1,v='#'){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let i=0;i<=n;i++)p(x0+(x1-x0)*i/(n||1),y0+(y1-y0)*i/(n||1),v);},
    peak(cx,top,half,v,cap=0){const h=H-top;for(let j=0;j<h;j++){const w=Math.round(half*j/h);for(let x=-w;x<=w;x++)p(cx+x,top+j,Math.abs(x)===w||!w?'#':j<=cap?'w':v);}},
    sea(y){q.r(0,y,W,H-y,'o');for(let j=y;j<H;j+=2)for(let x=(j*5)%7;x<W;x+=9)q.r(x,j,3,1,'w');},
    pine(x,y){q.line(x,y,x,y+7);for(const[j,w]of[[1,1],[2,2],[3,1],[4,2],[5,3]])q.r(x-w,y+j,w*2+1,1);},
    bird(x,y){p(x,y);p(x+1,y+1);p(x+2,y);p(x+3,y+1);p(x+4,y);},
    ground(y,v='o'){q.r(0,y,W,1);q.r(0,y+1,W,H-y-1,v);}};
  f(q);return g.map(r=>r.join(''));}
const palm=(q,x,y,lean,h)=>{for(let j=0;j<h;j++){const X=x+Math.round(lean*(1-j/h)*(1-j/h));q.p(X,y+j);if(j>h*.55)q.p(X+1,y+j);}
  const X=x+lean;for(const[a,b]of[[0,-1],[1,-2],[2,-2],[3,-1],[4,0],[4,1],[-1,-2],[-2,-2],[-3,-1],[-4,0],[-4,1],[1,0],[2,1],[2,2],[-1,0],[-2,1],[-2,2],[1,-1],[-1,-1],[2,0],[-2,0],[0,0],[3,0],[-3,0]])q.p(X+a,y+b);};
const sun=(q,cx,cy,r,top)=>{q.disc(cx,cy,r,'w');for(let y=top;y<cy+1;y+=2)q.r(cx-r-1,y,2*r+3,1,'.');};
const pic=(q,x,y,g)=>g.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!==' ')q.p(x+i,y+j,c);}));
const cliff=(q,l,r,top)=>{for(let x=0;x<32;x++){const t=x<l?top+Math.round((l-1-x)/4):x>r?top+Math.round((x-r-1)/5):top;q.r(x,t,1,11-t,'o');q.p(x,t);}};
const stream=(q,y0,L,R)=>L.forEach((l,i)=>{const y=y0+i;q.r(l-1,y,R[i]-l+3,1);q.r(l,y,R[i]-l+1,1,'w');});
const fall=(q,x,w,top,bot)=>{q.r(x-1,top,w+2,bot-top);q.r(x,top,w,bot-top,'w');for(let i=1;i<w;i+=2)for(let y=top+1+(i>>1)%2;y<bot-1;y+=3)q.r(x+i,y,1,2,'o');};
const big=v=>[' #### ','#'+v+v+v+v+'#','#'+v+v+v+v+'#',' #### '],mid=v=>[' ### ','#'+v+v+v+'#','#####'],wee=v=>[' ## ','#'+v+v+'#',' ## '];
const S=[
['the shore',q=>{q.disc(24,5,3,'w',1);q.sea(10);q.r(0,10,W,1);for(let x=0;x<W;x++)q.r(x,16+Math.round(Math.sin(x/4)),1,5,'w');for(let x=0;x<W;x++)q.p(x,15+Math.round(Math.sin(x/4)));q.bird(5,4);q.bird(12,6);}],
['a mountain',q=>{q.peak(21,6,14,'o',3);q.peak(9,2,15,'o',5);q.bird(24,2);}],
['the city at night',q=>{q.r(0,0,W,H);q.disc(26,4,2,'w');for(const[x,y,w]of[[1,8,6],[8,4,5],[14,10,6],[21,7,4],[26,11,5]]){q.r(x,y,w,H-y,'o');for(let j=y+1;j<H-1;j+=2)for(let i=x+1;i<x+w-1;i+=2)if((i*7+j*3)%5<3)q.p(i,j,'w');}for(const[x,y]of[[3,3],[6,5],[17,2],[20,4],[13,1]])q.p(x,y,'w');}],
['an old gate',q=>{q.disc(16,9,4,'w');q.ground(17);q.r(2,3,28,2);q.p(1,2);q.p(30,2);q.p(2,2);q.p(29,2);q.r(4,7,24,2,'o');q.r(4,6,24,1);q.r(4,9,24,1);q.r(7,5,3,13);q.r(22,5,3,13);q.r(8,5,1,12,'o');q.r(23,5,1,12,'o');}],
['a red bridge',q=>{q.sea(14);for(let x=1;x<31;x++){const y=8+Math.round((x-15.5)*(x-15.5)/40);q.r(x,y,1,3,'o');q.p(x,y);q.p(x,y+3);if(x%4===0)q.r(x,y-4,1,4);if(x>1)q.p(x,y-4);}}],
['a lighthouse',q=>{q.sea(14);q.r(0,14,W,1);q.disc(9,19,6,'o',1);q.box(6,5,6,10,'w');q.r(7,8,4,2,'o');q.r(7,12,4,2,'o');q.box(6,1,6,4,'w');q.r(5,5,8,1);q.r(8,0,2,1);for(let x=13;x<30;x+=2){q.p(x,2-Math.floor((x-13)/9));q.p(x,4+Math.floor((x-13)/5));}}],
['the woods',q=>{q.ground(16);q.disc(26,4,2,'w',1);for(const[x,y]of[[3,8],[9,6],[15,9],[21,7],[27,9]])q.pine(x,y);q.r(13,17,5,3,'w');}],
['the moon over the hills',q=>{q.r(0,0,W,H);q.disc(22,6,4,'w');q.p(20,5,'o');q.p(23,7,'o');q.p(22,4,'o');for(let x=0;x<W;x++)q.r(x,14+Math.round(2*Math.sin(x/5)),1,8,'o');for(const[x,y]of[[3,2],[8,6],[12,3],[29,2],[5,9]])q.p(x,y,'w');}],
['a wet street',q=>{const person=['      #      ','   #######   ','  #oo#w#oo#  ',' #ooo#w#ooo# ','#oooo#w#oooo#','#############','      #      ','     ###     ','    #www#    ','    #www#    ','     ###     ','    #ooo#    ','    #ooo#    ','    ## ##    '];for(const[x,w,h]of[[0,7,9],[24,8,11]]){q.box(x-(x===0),16-h,w+1,h+1,'o');for(let y=16-h+2;y<14;y+=4)for(let a=x+1;a<x+w-1;a+=3)q.r(a,y,2,2,'w');}
  q.ground(16);pic(q,9,2,person);
  q.r(11,18,9,1,'w');q.r(3,18,4,1,'w');q.r(24,18,5,1,'w');q.r(13,19,5,1,'w');
  for(const[x,y]of[[3,2],[8,1],[8,11],[22,1],[22,10],[27,1]])q.r(x,y,1,3,'o');}],
['a small boat',q=>{q.sea(13);q.r(15,2,1,11);for(let y=0;y<8;y++)q.r(16,3+y,y+1,1,'w');q.line(16,2,24,11);q.r(16,11,9,1);for(let y=0;y<6;y++)q.r(14-y,5+y,y+1,1,'o');q.line(14,4,8,11);q.r(8,11,7,1);q.r(6,13,20,1);q.r(7,14,18,2,'o');q.r(8,16,16,1);q.p(6,14);q.p(25,14);q.p(7,15);q.p(24,15);}],
['a cat on a wall',q=>{q.r(0,12,W,8,'o');for(let y=12;y<20;y+=3){q.r(0,y,W,1);for(let x=(y%2)*4;x<W;x+=8)q.r(x,y,1,3);}q.r(12,6,8,6);q.r(10,2,5,5);q.p(10,1);q.p(14,1);q.p(11,4,'w');q.p(13,4,'w');q.r(20,10,1,6);q.r(21,15,2,1);q.disc(26,4,2,'w',1);}],
['a balloon',q=>{q.disc(17,7,6,'w',1);for(const x of[14,17,20])q.line(17+(x-17)*.7,2,x,12,'o');q.line(13,13,15,15);q.line(21,13,19,15);q.box(14,15,6,4,'o');q.r(2,5,6,1);q.r(3,4,4,1);q.r(25,14,6,1);q.r(26,13,3,1);}],
['the big wheel',q=>{q.disc(16,8,7,'.',1);for(let i=0;i<4;i++){const a=i*Math.PI/4;q.line(16-7*Math.cos(a),8-7*Math.sin(a),16+7*Math.cos(a),8+7*Math.sin(a));}for(let i=0;i<8;i++){const a=i*Math.PI/4;q.r(Math.round(16+7*Math.cos(a))-1,Math.round(8+7*Math.sin(a)),3,2,'o');}q.line(16,8,11,18);q.line(16,8,21,18);q.ground(18);}],
['a food stall',q=>{q.ground(17);q.r(5,4,22,1);for(let i=0;i<11;i++)q.r(5+i*2,5,2,3,i%2?'w':'o');q.r(5,8,22,1);q.r(6,9,1,8);q.r(25,9,1,8);q.box(5,12,22,5,'w');q.r(8,10,3,2,'o');q.r(13,10,6,2);q.p(14,8,'#');q.p(16,9);q.p(21,10);q.r(20,11,3,1);}],
['terraced fields',q=>{q.disc(25,3,2,'w',1);for(let i=0;i<5;i++)for(let x=0;x<W;x++){const y=6+i*3+Math.round(1.5*Math.sin(x/5+i));q.p(x,y);q.r(x,y+1,1,3,i%2?'w':'o');}}],
['a bench under a tree',q=>{q.ground(17);q.disc(10,6,6,'o',1);q.p(8,4,'w');q.p(12,6,'w');q.p(9,8,'w');q.r(9,12,3,5);q.r(18,12,11,1);q.r(18,14,11,1);q.r(19,12,1,5);q.r(27,12,1,5);q.p(16,15,'o');q.p(22,16,'o');}],
['a California sunset',q=>{sun(q,15,12,5,8);q.r(0,12,W,8,'o');q.r(0,12,W,1);for(const[x,y,w]of[[11,13,9],[13,14,5],[12,15,6]])q.r(x,y,w,1,'w');q.r(0,17,W,1);q.r(0,18,W,2,'w');palm(q,4,4,1,14);
  q.r(23,5,8,1);q.r(24,6,6,4);q.r(25,7,4,2,'w');q.r(22,10,10,1);for(const x of[23,30])q.r(x,11,1,7);q.line(24,17,29,12);q.p(16,2);q.p(17,3);q.p(18,2);}],
/* from here on: rules version 9 */
['an old street',q=>{ 
  q.r(0,18,W,2,'w');q.r(0,18,W,1);
  q.box(-1,4,16,15,'o');q.r(3,2,8,2);q.r(5,1,4,1);q.r(4,3,6,1,'o');q.r(6,2,2,1,'w');for(const x of[1,6,11]){q.r(x,6,3,4);q.r(x+1,7,1,3,'w');}q.r(0,11,15,1);
  q.box(15,6,18,13,'o');q.r(20,5,9,1);q.r(22,3,5,2);q.r(23,4,3,1,'w');for(const x of[20,25,29]){q.r(x,8,3,3);q.r(x+1,8,1,3,'w');}q.r(15,12,17,1);
  for(const[x,w]of[[1,6],[8,5],[17,6],[24,6]]){q.r(x+1,13,w-2,1);q.r(x,14,w,4);}
  q.box(14,3,4,9,'w');for(const y of[5,7,9])q.r(15,y,2,1);
  for(const x of[3,10,19,26]){q.r(x,14,2,2,'w');}q.r(0,18,W,1);
  }],
['the surface of the moon',q=>{q.r(0,0,W,H);for(const[x,y]of[[2,2],[7,6],[12,1],[16,4],[19,8],[29,9],[4,10],[30,1]])q.p(x,y,'w');
  q.disc(24,5,3,'w');for(const[x,y,w]of[[23,3,3],[22,4,2],[25,6,2],[23,7,2]])q.r(x,y,w,1,'o');
  for(let x=0;x<W;x++)q.r(x,13-Math.round(1.6*Math.sin(x/9+.6)),1,9,'w');
  for(const[x,y,w]of[[17,15,8],[25,18,6],[1,18,5]]){q.r(x+1,y-1,w-2,1);q.r(x,y,w,1,'o');q.r(x+1,y+1,w-2,1,'o');}
  q.r(8,4,1,10,'w');q.r(9,4,6,4,'w');q.r(9,5,5,2,'o');q.r(8,12,1,2);
  for(const[x,y]of[[11,14],[12,16],[10,17],[13,18]])q.r(x,y,1,1);}],
['the arctic',q=>{
  q.r(0,0,W,H);for(let x=0;x<W;x++){const y=2+Math.round(1.3*Math.sin(x/4.2));q.p(x,y,'w');q.r(x,y+1,1,2+(x%3===0),'o');}for(const[x,y]of[[2,8],[16,9],[29,8],[18,7]])q.p(x,y,'w');
  q.r(0,15,W,5,'w');q.r(3,17,6,1,'o');q.r(18,18,10,1,'o');
  pic(q,1,8,['    wwwww    ','  wwww#wwww  ',' wwwww#wwwww ',' ########### ','www#wwwww#www','www#w###w#www','wwwww###wwwww','wwwww###wwwww']);
  pic(q,18,9,['  w w        ',' wwwww       ','w#w#wwwwwww  ','##wwwwwwwwww ',' wwwwwwwwwwww','   wwwwwwwwww','   ww#ww#ww# ','   ww#ww#ww# ','   ww#ww#ww# ']);}],
['a cherry blossom forest',q=>{q.ground(15);for(let y=16;y<H;y++)q.r(15-(y-15),y,3+2*(y-15),1,'w');
  const t=(x,top,b,r)=>{q.r(x,top+2,2,b-top-2);q.disc(x-r+1,top,r,'w',1);q.disc(x+r,top+1,r,'w',1);q.disc(x+1,top-r+1,r,'w',1);for(const[a,c]of[[-r,0],[r,1],[0,-r],[1,0],[-1,1],[r-1,-1]])q.p(x+a,top+c,'o');q.p(x,top+3);q.p(x-1,top+3);q.p(x+2,top+2);};
  t(12,7,15,2);t(19,6,15,2);t(4,6,17,3);t(26,6,17,3);for(const[x,y]of[[9,11],[15,12],[17,9],[23,12],[30,13],[1,13],[14,3],[16,14]])q.p(x,y,'o');for(const[x,y]of[[2,18],[6,19],[8,17],[22,17],[25,19],[29,18]])q.p(x,y,'w');}],
['a creek',q=>{cliff(q,17,22,2);q.r(0,11,32,9,'o');fall(q,18,4,2,12);
  stream(q,12,[16,14,12,9,7,5,4,4],[23,24,24,23,21,20,20,21]);q.r(18,12,4,1,'w');
  pic(q,12,10,big('w'));pic(q,24,11,big('w'));pic(q,15,14,mid('o'));pic(q,8,17,wee('o'));pic(q,20,17,mid('w'));q.r(19,13,3,1,'o');q.r(13,18,4,1,'o');q.pine(5,6);q.pine(29,4);}]];
const made=S.map(()=>null);
const api={N:S.length,W,H,art:i=>made[i]||(made[i]=draw(S[i][1])),name:i=>S[i][0]};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.Cards=api;
})(typeof globalThis!=='undefined'?globalThis:this);
