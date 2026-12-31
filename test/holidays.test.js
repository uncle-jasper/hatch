/* every holiday on the phone, with and without a mess. run: node test/holidays.test.js */
const{chromium,A,device,setup,open,errs,srv}=require('./kit');
/* the day, and what should be on the screen: when it's tidy, and with a mess waiting */
const D=[['boat','2027-06-08',['boat'],[]],['turkey','2027-11-24',['turkey'],[]],['pumpkin','2027-10-29',['pumpkin'],[]],['tree','2027-12-22',['tree'],[]],['hearts','2028-02-13',['love'],['love']],['blossom','2027-03-24',['branch','petal'],['branch','petal']],['moon','2027-09-14',['moon','peel'],['moon','peel']],['lantern','2028-01-27',['lantern'],['lantern']],['patrick','2027-03-16',['pot','hat'],['hat']],['easter','2027-03-26',['basket','ears'],['ears']]];
(async()=>{await open();const b=await chromium.launch();
await Promise.all(D.map(async([n,day,tidy,messy])=>{const p=await device(b,day+'T02:00:00Z');await setup(p,'Ash');await p.clock.fastForward(24*3600e3);
  await p.evaluate(()=>{const M=Moments,S=Sprites,draw=S.draw,wear=S.wear;M.at=()=>null;window.seen=new Map();const names=new Map();for(const P of[S.props,M.props])for(const k in P)names.set(P[k],k.replace(/2$/,''));
    S.draw=(c,g,x,y,...r)=>{const k=names.get(g);if(k)seen.set(k,[...(seen.get(k)||[]),[x,y,g[0].length,g.length]]);return draw(c,g,x,y,...r);};S.wear=(...a)=>{seen.set(a[0]==='flop'?'ears':a[0],[[0,0,0,0]]);return wear(...a);};});
  const scene=async()=>{await p.evaluate(()=>seen.clear());await p.clock.runFor(9000);return p.evaluate(()=>Object.fromEntries(seen));},all=D.flatMap(d=>d[2]);
  const check=(s,want,at)=>{for(const k of want)A.ok(s[k],`${n}: ${k} ${at}`);for(const k of tidy)if(!want.includes(k))A.ok(!s[k],`${n}: no ${k} ${at}`);for(const k of all)if(!tidy.includes(k))A.ok(!s[k],`${n}: ${k} on the wrong day`);};
  if(await p.evaluate(()=>App.R.pet.poops.length))await p.locator('[data-k=clean]').click();await p.clock.runFor(8000);let s=await scene();check(s,tidy,'when tidy');A.ok(!s.poop);
  await p.act('check','.tick').first().click();await p.clock.runFor(12000);await p.clock.fastForward(2*3600e3);await p.clock.runFor(2000);A.equal((await p.pet()).poops,1,n+' a mess');
  s=await scene();check(s,messy,'with a mess');A.ok(s.poop,n+' the mess is there');for(const[x,y,w,h]of s.poop){A.ok(x>=0&&x+w<=48&&y+h<=32,n+' in full');for(const k of['moon','lantern','branch'])for(const[X,Y,W,H]of s[k]||[])A.ok(X+W<=x||X>=x+w||Y+H<=y||Y>=y+h,n+' clear of the '+k);}
  await p.locator('[data-k=clean]').click();await p.clock.runFor(9000);A.equal((await p.pet()).poops,0,n+' cleaned');s=await scene();check(s,tidy,'once it is clean');A.ok(!s.poop);if(n==='patrick'){A.equal(await p.evaluate(()=>App.R.pet.colour.css),'#58b368');A.equal(await p.evaluate(()=>App.look().petMode),'classic','the saved color is untouched');await p.clock.fastForward(24*3600e3);await p.clock.runFor(3000);A.notEqual(await p.evaluate(()=>App.R.pet.colour.css),'#58b368','back to its own color');}
  console.log('ok',n);await p.context().close();}));
A.deepEqual(errs,[]);console.log('all good');await b.close();srv.close();process.exit(0);})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1);});
