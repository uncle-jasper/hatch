/* works out the best starting point for a habit: what it does for the pet, what kind it is, how often and how big.
   it weighs the name, the length, how often, and what's already on the list. plain word lists and a few rules:
   nothing leaves the device, and everything it picks can be changed */
(function(root){
'use strict';
const w=s=>new RegExp('\\b(?:'+s+')\\b','i');
/* ---------- word lists. each one is said once and used wherever it's needed ---------- */
const SPORT='runs?|running|jog(?:ging)?|marathon|couch to 5k|\\d+ ?k(?! ?steps)|hik(?:e|es|ing)|gym|work ?outs?|exercis(?:e|es|ing)|fitness|train(?:ing)?|strength|lift(?:ing)?|weights|cardio|hiit|crossfit|calisthenics|aerobics|zumba|spin class|treadmill|elliptical|kettlebells?|dumbbells?|barbells?|deadlifts?|burpees|lunges|jump(?:ing)? ?rope|(?:leg|arm|chest|back|push|pull) day|pilates|barre|swim(?:ming)?|surf(?:ing)?|kayak(?:ing)?|canoe(?:ing)?|paddle ?(?:board(?:ing)?)?|snorkel(?:l?ing)?|diving|sail(?:ing)?|(?:skate|snow)board(?:ing)?|skat(?:e|ing)|ski(?:ing)?|bik(?:e|ing)|cycl(?:e|ing)|row(?:ing)?|climb(?:ing)?|boulder(?:ing)?|tennis|squash|pickleball|ping pong|frisbee|archery|parkour|hula ?hoop(?:ing)?|roller ?(?:blad|skat)(?:e|ing)|basketball|baseball|softball|football|soccer|volleyball|badminton|golf|rugby|hockey|cricket|bowling|box(?:ing)?|kickboxing|wrestling|fencing|karate|judo|aikido|taekwondo|muay thai|jiu ?jitsu|bjj|martial arts|danc(?:e|ing)|ballet|sports?',
LOOK='water|hydrate|vitamins?|supplements?|creatine|probiotics?|medication|medicine|meds|pills?|blood (?:pressure|sugar)|floss|mouthwash|tongue scrap(?:er|ing)|retainer|contact lenses|inhaler|retinol|brush(?! the)|teeth|skin ?care|moisturi[sz]er?|sunscreen|sunlight|shower|sauna|sleep|bed|bedtime|lights out|wake(?: up)?|get up|eat(?:ing)?|breakfast|vegetables?|veggies|greens|fruit|salad|protein|calories|macros|diet|fast(?:ing)?|weigh',
ART='photos?|photography|camera|film|draw(?:ing)?|sketch(?:es|ing)?|paint(?:ing)?|illustrat(?:e|ion|ing)|animat(?:e|ion|ing)|water ?colou?rs?|calligraphy|lettering|origami|music|instrument|guitar|bass|piano|keyboard|violin|cello|ukulele|banjo|harp|flute|clarinet|saxophone|sax|trumpet|drums?|synth|make beats|beat ?making|dj|choir|band|sing(?:ing)?|knit(?:ting)?|crochet|sew(?:ing)?|embroidery|quilt(?:ing)?|pottery|ceramics|sculpt(?:ing|ure)?|(?:wood)?carving|woodwork(?:ing)?|jewel(?:le)?ry|bak(?:e|ing)|sourdough|craft(?:s|ing)?|lego|collage|macrame|darkroom|magic tricks?|scales|rap|songs?|model kits?',
WHO='call|phone calls?|text|family|friends?|mom|mum|dad|parents|grandma|grandpa|kids?|son|daughter|wife|husband|partner|nephews?|nieces?|pets?|dogs?|cats?';
const NOT=/^\s*(?:no|less|limit|avoid|quit|stop|cut|don'?t|skip|without|reduce)\b/i;   // things you do by not doing them
const BODILY=w('alcohol|drink(?:ing)?|beer|wine|sugar|sweets?|snack(?:s|ing)?|smok(?:e|ing)|vap(?:e|ing)|cigarettes?|junk(?: food)?|fast food|caffeine|coffee|soda|eat(?:ing)?|carbs|meat|nails?|takeout|takeaway|nicotine|weed|dessert|chocolate|cand(?:y|ies)|energy drinks?|calories');
const BOOK=/\b(?:finish|complete) (?:reading )?(?:(?:a|one|1|my|the|this) (?:\w+ )?book|(?:a|one|1) novel)\b/i;   // a whole book is a feast, however it's put
const WHOLE=s=>BOOK.test(s)||/\bread (?:a|one|1) book (?:a|per|each|every) month\b|\b(?:record|publish|release) (?:a|an|one|1|my|the) (?:\w+ )?episode\b/i.test(s)||/\b(?:finish|complete|publish|release) (?:a|an|one|1|my|the|this) (?:\w+ )?(?:audiobook|course|project|puzzle|jigsaw|painting|drawing|song|story|essay|article|(?:blog )?post|video|film|scarf|sweater|quilt)\b(?! (?:lesson|chapter|unit|page|work))/i.test(s);   // and so is any other whole thing
const KIND=[   // first match wins, so the more particular ones come first
['mind',BOOK],
['mind',/^\s*(?:read(?:ing)?|study(?:ing)?|meditat\w+|breathing|journal\w*|write (?:in )?(?:my |a )?(?:journal|diary)|deep breath\w*)\b/i],
['body',w('walk(?:ing)? (?:the |my )?dogs?|(?:table )?tennis|basketball|football|soccer|volleyball|badminton|golf|climbing|bouldering|swim(?:ming)?|surf(?:ing)?|hik(?:e|es|ing)')],
['mind',w('(?:read|listen).*(?:book|news)|audiobooks?|(?:social|screen) ?(?:media|time)|diary|bible|church|temple|mass|prayers?')],
['home',w('board games?|date ?nights?|(?:play|time|walk|dinner|lunch|coffee|catch up|games?|call|talk|text) (?:.* )?with (?:my |the )?(?:kids?|son|daughter|wife|husband|partner|family|friends?|parents?|mom|mum|dad)|(?:e-?mails?|inbox|bills?|budget(?:ing)?|expenses?|finances?|taxes|receipts|invoices|rent|mortgage|spending|save money|savings?|insurance|bank(?:ing)?|credit cards?|job applications?)|game night')],
['craft',w('writ(?:e|ing)|words|drafts?|drafting|blog(?:ging)?|substack|publish|newsletters?|essays?|novel|memoir|poems?|poetry|haikus?|story|stories|scripts?|screenplay|screenwriting|speech(?:es)?|cod(?:e|ing)|program(?:ming)?|leetcode|design(?:ing)?|edit(?:ing)?|side project|project|my (?:app|website|site|shop)|business|portfolio|podcast episode|record(?:ing)?|video|youtube|deep work|creative|build(?:ing)?|make something|'+ART)],
['home',w('errands?|dish(?:es)?|laundry|vacuum(?:ing)?|clean(?:ing)?|tidy(?:ing)?|tidy|declutter(?:ing)?|cook(?:ing)?|meal prep|prep (?:lunch|dinner|meals?|food)|grocer(?:y|ies)|shopping|garden(?:ing)?|(?:water )?(?:the )?plants|chores?|iron(?:ing)?|(?:make|change) (?:the |my )?(?:bed|sheets)|trash|garbage|rubbish|recycling|bins|garage|mop(?:ping)?|sweep(?:ing)?|kitchen|bathroom|house(?:work)?|apartment|fridge|closet|desk|dishwasher|bedding|weeds|weeding|pack (?:my |the )?lunch(?:es)?|haircut|fix (?:the|my)|passport|messages|babysit(?:ting)?|lawn|mow|yard|(?:the )?mail|(?:the )?car|repairs?|admin|paperwork|volunteer(?:ing)?|litter|'+WHO)],
['body',w('walk(?:s|ing)?|steps?|move|active|sun|lose weight|stairs|yoga|tai chi|qigong|stretch(?:es|ing)?|foam roll(?:er|ing)?|mobility|physio|rehab|posture|push-?ups?|pull-?ups?|sit-?ups?|squats?|plank|abs|core|nap|outside|outdoors|fresh air|beach|nature|'+SPORT+'|'+LOOK)],
['mind',w('read(?:ing)?|books?|chapters?|pages?|stud(?:y|ying)|learn(?:ing)?|duolingo|meditat(?:e|ion|ing)|mindful(?:ness)?|stoic(?:ism)?|philosophy|journal(?:l?ing)?|language|chinese|mandarin|taiwanese|cantonese|japanese|spanish|french|korean|english|german|italian|portuguese|vocab(?:ulary)?|anki|flash ?cards|courses?|class|lessons?|lecture|exams?|thesis|research|reviews?|reflect(?:ion)?|pray|gratitude|breath(?:e|ing|work)?|puzzles?|crossword|sudoku|chess|notes?|homework|revision|therapy|podcasts?|plan(?:ning)?|affirmations?|focus|phone')]];
const PLAY=w(ART+'|'+WHO+'|date ?nights?|game night|garden(?:ing)?|games?|chess|puzzles?|crossword|sudoku|play');
const CARE=w(LOOK);   // looking after the body, not exercise: food
const TRAIN=w(SPORT);                                    // needs days off in between
const NOWTHEN=w('date ?nights?|game night|groceries|grocery shopping|therapy|(?:plan|review) (?:the|my) week|choir|band|book club|(?:substack|blog) post|photo ?walk|roll of film|beach|sourdough|lawn|(?:the )?sheets|(?:the )?car|fridge');              // once a week, unless you say otherwise
const BIG=w('deep(?! breath)|long|longer|big|weekends?|marathon|novel|newsletter|side project|thorough|proper|garage|declutter(?:ing)? the|session|tough|hard|serious');
const SMALL=w('quick|short|small|tiny|little|five|ten|one|a page|few|daily|every ?day|nightly|each day|every (?:morning|night|evening)|(?:a|per) day');
const QUICK=w('put (?:away|back)|put (?:my |the |your )?\\w+ away|shoes|trash|garbage|rubbish|recycling|bins|(?:water )?(?:the )?plants|filters?|batteries|rent|bills?|razor|mortgage|credit cards?|subscriptions?|(?:the )?mail|post|weigh|text|floss|litter|wipe|empty|refill|back ?up|sheets|bedding|receipts|check (?:the |my )?\\w+|medication|meds|pills?|vitamins?|trim|nails|shav(?:e|ing)|descale|replace|toothbrush|(?:smoke |fire )?alarms?|purse|wallet|backpack|(?:phone|laptop|screen|glasses) clean|clean (?:my |the )?(?:phone|laptop|screen|glasses|keyboard|retainer|litter).*');   // a few minutes, whatever day it is
/* ---------- numbers and days, as people write them ---------- */
const num=t=>({one:1,once:1,two:2,twice:2,three:3,four:4,five:5,six:6,seven:7,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,sixty:60,half:.5,a:1,an:1})[String(t).toLowerCase()]||parseFloat(t)||0;
const N='(\\d+(?:\\.\\d+)?|one|two|three|four|five|six|seven|ten|fifteen|twenty|thirty|forty|sixty)',TO='(?:\\s*(?:-|\u2013|to|or)\\s*'+N.replace('(','(?:')+')?';   // "3-5" counts as 3: the least you'd be happy with
const DAY=[['(?<!(?:some|the|more|of) )sun(?:day)?s?',0],['mon(?:day)?s?',1],['tue(?:s(?:day)?)?s?',2],['wed(?:nesday)?s?',3],['thu(?:rs?(?:day)?)?s?',4],['fri(?:day)?s?',5],['sat(?:urday)?s?',6]].map(x=>[w(x[0]),x[1]]);
const DAYNAME={0:'Sunday',1:'Monday',2:'Tuesday',3:'Wednesday',4:'Thursday',5:'Friday',6:'Saturday'};
const re=(s,x)=>s.match(new RegExp(x,'i'));
/* what the name says outright. anything it doesn't say stays undefined */
function read(s){
  s=s.replace(/(\d) ?(?:1\/2|\u00bd)(?= ?(?:h|hours?|hrs?)\b)/gi,'$1.5').replace(/(?:\b1\/2|\u00bd)(?= ?(?:an )?(?:h|hours?|hrs?)\b)/gi,'half').replace(/\b(\d):([0-5]\d)(?= ?(?:h|hours?|hrs?)\b)/gi,(x,h,m)=>h*60+ +m+' min ').replace(/ min  ?(?:h|hours?|hrs?)\b/gi,' min').replace(/\b(?:a )?quarter (?:of an )?hour\b/gi,'15 min').replace(/(hours?|hrs?|h), ?(?=\d)/gi,'$1 ');
  const o={},m=re(s,N+TO+'[ -]*(?:minutes?|mins?|m)\\b'),h=re(s,'\\b(half|an|'+N.slice(1,-1)+')'+TO+'[ -]*(?:an )?(?:hours?|hrs?|h)\\b');
  const c=re(s,'\\b(an|a|'+N.slice(1,-1)+')[ -]*(?:hours?|hrs?|h)(?: and)? ?(?:([0-5]?\\d) ?(?:minutes?|mins?|m)\\b|([0-5]\\d)\\b(?! ?(?:(?:-|\u2013|to|or) ?\\d+ ?)?(?:x|times|days|nights|am|pm)|:)|(a half)\\b)'),half=re(s,'\\b'+N+' and a half hours?\\b');   // both parts of "1 hour 30 minutes"
  const mins=/\bsleep\b/i.test(s)?0:Math.round(half?60*num(half[1])+30:c?60*num(c[1])+(c[4]?30:+(c[2]||c[3])):m?num(m[1]):h?60*num(h[1]):0);if(mins)o.minutes=Math.min(10080,mins);
  const x=re(s,'\\b(?:'+N+TO+'\\s*(?:x|times?|days?|nights?)|(once|twice))(?:\\s*(?:a|per|each|every|/)?\\s*(week|wk|day|month))?\\b'),unit=x&&(x[3]||'').toLowerCase();
  if(x&&unit!=='day'&&unit!=='month'&&(unit||x[2]||!/^\d+ (?:days?|nights?)$/i.test(x[0])))o.times=Math.min(7,Math.max(1,Math.round(num(x[1]||x[2]))));
  else if(/\bevery other day\b/i.test(s))o.times=3;
  const d=DAY.filter(q=>q[0].test(s)).map(q=>q[1]);
  if(d.length)o.days=d;else if(/\bweekdays?\b/i.test(s))o.days=[1,2,3,4,5];
  o.weekend=/\bweekends?\b/i.test(s);o.week=/\b(?:a|per|each|every) (?:week|wk)\b|\bweekly\b/i.test(s);
  o.month=((WHOLE(s)&&!/\bweek|\bday\b|dail/i.test(s))||/\bpay (?:the |my )?(?:rent|mortgage|credit cards?)\b/i.test(s)||/\bmonthly\b|\b(?:a|per|each|every) month\b/i.test(s)||(/\bnewsletter\b/i.test(s)&&!/week|dail|draft|writ|every day/i.test(s)))&&!o.minutes&&!o.times;
  o.daily=/\bdaily\b|\bevery ?day\b|\bnightly\b|\beach day\b|\bevery (?:morning|night|evening)\b|\b(?:a|per) day\b/i.test(s);
  return o;
}
/* one slip of the finger in a common word is put right before anything else looks at it */
const COMMON='exercise stretch stretching running walking swimming cycling yoga reading writing journal journaling meditate meditation study studying practice guitar piano drawing painting laundry vacuum cleaning cooking dishes gratitude language vitamins'.split(' ');
function near(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;const x=a.slice(i),y=b.slice(i);return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||(x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2));}
const mend=s=>s.replace(/[a-z]{5,}/gi,t=>{const l=t.toLowerCase();return COMMON.includes(l)?t:COMMON.find(c=>c[0]===l[0]&&near(l,c))||t;});
const jobs=l=>{const o={feed:0,play:0,meal:0};for(const e of l||[])o[e.role==='play'||e.role==='meal'?e.role:'feed']++;return o;};
/* name: what it's called. set: what has already been decided, by you or by tick, and is never overruled. list: the habits you already have */
function judge(name,set={},list=[]){
  const s0=String(name||'').trim().replace(/\s+/g,' ');if(s0.length<3)return null;
  const f=Object.fromEntries(Object.entries(set).filter(x=>x[1]!==undefined&&x[1]!==null)),s=KIND.some(k=>k[1].test(s0))?s0:mend(s0),r=read(s),not=NOT.test(s),n=jobs(list);
  const hit=not?null:KIND.find(k=>k[1].test(s)),known=not||!!hit;
  const kind=f.kind||(not?BODILY.test(s)?'body':'mind':hit?hit[0]:QUICK.test(s)?'home':'mind'),big0=BIG.test(s)&&!SMALL.test(s),train=kind==='body'&&TRAIN.test(s)&&!not&&!/\b(?:physio|rehab)\b/i.test(s);
  const lone=r.weekend&&!BIG.test(s.replace(/\bweekends?\b/ig,''));
  const o={kind,log:f.log||(r.minutes?'timer':'check')},mins=f.minutes||r.minutes||0,room=n.meal<2,big=big0&&!(lone&&train);
  /* how often */
  let freq=f.freq,why='';
  if(!freq){
    if(r.month)freq='month';
    else if(r.times)freq='times';
    else if(r.days&&!(r.days.length===1&&big&&room))freq='days';
    else if(r.daily)freq='daily';
    else if((big||(r.week&&mins>=45)||(mins>=90&&!r.week))&&room&&!not&&!CARE.test(s)&&(mins===0||mins>=45))freq=mins&&!train||(!train&&(kind==='craft'||kind==='mind'))?'total':'times';
    else if(r.weekend)freq='days';
    else if(r.week||NOWTHEN.test(s))freq='times';
    else freq=train?'times':'daily';
  }
  o.freq=freq;
  if(freq==='times')o.times=f.times||r.times||(r.week||r.days||big||NOWTHEN.test(s)?1:3);
  if(freq==='days')o.days=f.days||r.days||(r.weekend?[6,0]:[1,2,3,4,5]);
  if(freq==='total'){o.log='timer';o.minutes=f.minutes||r.minutes||120;}
  else if(freq==='month')o.log='check';
  else if(o.log==='timer')o.minutes=mins||30;
  /* what it does */
  const usual=not||(kind==='body'&&CARE.test(s)&&!train)?'feed':kind==='body'||PLAY.test(s)?'play':'feed',other=usual==='play'?'feed':'play',firm=not||train||(kind==='body'&&CARE.test(s));
  let role,even=false;
  const quick=QUICK.test(s)&&!BIG.test(s)&&!WHOLE(s);
  if(o.log==='check')o.effort=f.effort||(!not&&WHOLE(s)?3:not||quick||(kind==='body'&&CARE.test(s))||SMALL.test(s)||/\bstretch|\bstairs|make (?:the |my )?bed|gratitude|text /i.test(s)?1:big||BIG.test(s)||/\bgym\b|\bwork ?outs?\b|exam|training/i.test(s)||(freq==='month'&&/\bnewsletter|volunteer/i.test(s))?3:2);
  /* it's the size that makes a big meal or a feast, not how often it comes round */
  const huge=freq==='month'?o.effort===3:freq==='total'?o.minutes>=60:freq==='times'&&o.times<=2&&!not&&(o.log==='timer'?o.minutes>=60:o.effort===3);
  if(huge&&(freq!=='times'||room))role='meal';
  else{role=usual;if(!known){role=n.play<n.feed?'play':'feed';even=n.play!==n.feed;}else if(!n[other]&&n[usual]>=(firm?4:2)){role=other;even=true;}}
  if(f.role){role=f.role;even=false;}else if(!huge||role==='meal')o.auto=role==='meal'?usual:role;   // nobody picked it, so it can follow the size later
  o.role=role;
  /* and why, in a few words */
  const len=o.minutes?o.minutes%60===0?(o.minutes/60)+(o.minutes===60?' hour':' hours'):o.minutes+' minutes':'';
  const often=freq==='daily'?'every day':freq==='month'?'once a month':freq==='total'?'a week':freq==='times'?o.times===1?'once a week':o.times===2?'twice a week':o.times+' times a week':o.days.length===1?'on '+DAYNAME[o.days[0]]+'s':String([...o.days].sort())==='0,6'?'on weekends':String([...o.days].sort())==='1,2,3,4,5'?'on weekdays':o.days.length+' days a week';
  const what=(freq==='total'?len+' a week':len?len+', '+often:often+(o.effort?', '+['small','medium','big'][o.effort-1]+' effort':'')),job={feed:'feeds it',play:'plays with it',meal:freq==='month'?'feast':'big meal'}[role];
  o.why=what[0].toUpperCase()+what.slice(1)+': '+job+(even?', because nothing else on your list '+(role==='play'?'does':'does')+' yet':'')+'.';
  if(even&&n[role])o.why=what[0].toUpperCase()+what.slice(1)+': '+job+', to even out your list.';
  o.sure=known||quick;return o;
}
/* the same from a name alone, or null when the name says nothing */
function guess(name,meals=0){const g=judge(name,{},Array.from({length:meals},()=>({role:'meal'})));if(!g||!g.sure)return null;const{why,sure,auto,...o}=g;return o;}
guess.judge=judge;
if(typeof module!=='undefined'&&module.exports)module.exports=guess;root.guess=guess;
})(typeof globalThis!=='undefined'?globalThis:this);
