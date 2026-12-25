/* works out the best starting point for a habit: what it does for the pet, what kind it is, how often and how big.
   it weighs the name, the length, how often, and what's already on the list. plain word lists and a few rules:
   nothing leaves the device, and everything it picks can be changed */
(function(root){
'use strict';
const w=s=>new RegExp('\\b(?:'+s+')\\b','i');
/* ---------- word lists ---------- */
const NOT=/^\s*(?:no|less|limit|avoid|quit|stop|cut|don'?t|skip|without|reduce)\b/i;   // things you do by not doing them
const BODILY=w('alcohol|drink(?:ing)?|beer|wine|sugar|sweets?|snack(?:s|ing)?|smok(?:e|ing)|vap(?:e|ing)|cigarettes?|junk(?: food)?|fast food|caffeine|coffee|soda|eat(?:ing)?|carbs|meat|nail');
const KIND=[   // first match wins, so the more particular ones come first
['mind',/^\s*(?:read(?:ing)?|study(?:ing)?|meditat\w+|breathing|journal\w*)\b/i],
['body',w('tennis|basketball|football|soccer|volleyball|badminton|golf|climbing|swim(?:ming)?|surf(?:ing)?|hik(?:e|es|ing)')],
['mind',w('(?:read|listen).*(?:book|news)|audiobooks?|(?:social|screen) ?(?:media|time)|diary|bible|church|temple|mass|prayers?')],
['home',w('board games?|date ?nights?|(?:play|time|walk|dinner|lunch|coffee|catch up|games?|call|talk|text) (?:.* )?with (?:my |the )?(?:kids?|son|daughter|wife|husband|partner|family|friends?|parents?|mom|mum|dad)|(?:e-?mails?|inbox|bills?|budget(?:ing)?|expenses?|finances?|taxes|receipts|invoices)')],
['craft',w('writ(?:e|ing)|words|drafts?|drafting|blog(?:ging)?|newsletters?|essays?|novel|memoir|poems?|poetry|story|stories|scripts?|speech(?:es)?|photos?|photography|draw(?:ing)?|sketch(?:es|ing)?|paint(?:ing)?|water ?colou?rs?|music|guitar|piano|violin|cello|ukulele|drums?|sing(?:ing)?|cod(?:e|ing)|program(?:ming)?|design(?:ing)?|edit(?:ing)?|side project|project|business|portfolio|podcast episode|record(?:ing)?|video|knit(?:ting)?|crochet|sew(?:ing)?|pottery|woodwork(?:ing)?|craft(?:s|ing)?|bak(?:e|ing)|deep work|creative|build(?:ing)?|make something|lego|instrument')],
['home',w('errands?|dish(?:es)?|laundry|vacuum(?:ing)?|clean(?:ing)?|tidy(?:ing)?|tidy|declutter(?:ing)?|cook(?:ing)?|meal prep|prep (?:lunch|dinner|meals?|food)|grocer(?:y|ies)|shopping|garden(?:ing)?|(?:water )?(?:the )?plants|chores?|iron(?:ing)?|(?:make|change) (?:the |my )?(?:bed|sheets)|trash|garbage|rubbish|recycling|bins|garage|mop(?:ping)?|sweep(?:ing)?|kitchen|bathroom|house(?:work)?|repairs?|admin|paperwork|call|phone|text|family|friends?|mom|mum|dad|parents|grandma|grandpa|kids?|son|daughter|wife|husband|partner|volunteer(?:ing)?|pets?|litter')],
['body',w('walk(?:s|ing)?|steps|stairs|runs?|running|jog(?:ging)?|marathon|\\d+ ?k|hik(?:e|es|ing)|gym|work ?outs?|exercis(?:e|es|ing)|fitness|train(?:ing)?|strength|lift(?:ing)?|weights?|cardio|hiit|yoga|pilates|tai chi|qigong|stretch(?:es|ing)?|mobility|physio|rehab|posture|swim(?:ming)?|surf(?:ing)?|skat(?:e|ing)|ski(?:ing)?|bik(?:e|ing)|cycl(?:e|ing)|row(?:ing)?|climb(?:ing)?|boulder(?:ing)?|tennis|basketball|football|soccer|volleyball|badminton|golf|box(?:ing)?|karate|judo|martial arts|danc(?:e|ing)|sports?|push-?ups?|pull-?ups?|sit-?ups?|squats?|plank|abs|core|water|hydrate|vitamins?|supplements?|medication|medicine|meds|pills?|floss|brush|teeth|skin ?care|sunscreen|shower|sauna|sleep|bed|bedtime|nap|wake(?: up)?|get up|eat(?:ing)?|breakfast|vegetables?|veggies|fruit|salad|protein|diet|fast(?:ing)?|weigh')],
['mind',w('read(?:ing)?|books?|chapters?|pages?|stud(?:y|ying)|learn(?:ing)?|duolingo|meditat(?:e|ion|ing)|mindful(?:ness)?|stoic(?:ism)?|philosophy|journal(?:l?ing)?|language|chinese|mandarin|taiwanese|cantonese|japanese|spanish|french|korean|english|german|italian|portuguese|vocab(?:ulary)?|anki|flash ?cards|courses?|class|lessons?|lecture|exams?|thesis|research|reviews?|reflect(?:ion)?|pray|gratitude|breath(?:e|ing|work)?|puzzles?|crossword|sudoku|chess|notes?|homework|revision|therapy|podcasts?|plan(?:ning)?|affirmations?|focus')]];
const PLAY=w('photos?|photography|draw(?:ing)?|sketch(?:es|ing)?|paint(?:ing)?|water ?colou?rs?|music|instrument|guitar|piano|violin|cello|ukulele|drums?|sing(?:ing)?|knit(?:ting)?|crochet|sew(?:ing)?|pottery|bak(?:e|ing)|craft(?:s|ing)|lego|call|phone|text|family|friends?|mom|mum|dad|parents|grandma|grandpa|kids?|son|daughter|wife|husband|partner|date ?nights?|pets?|garden(?:ing)?|games?|chess|puzzles?|crossword|sudoku|play');
const CARE=w('water|hydrate|vitamins?|supplements?|medication|medicine|meds|pills?|floss|brush|teeth|skin ?care|sunscreen|shower|sleep|bed|bedtime|wake(?: up)?|get up|eat(?:ing)?|breakfast|vegetables?|veggies|fruit|salad|protein|diet|fast(?:ing)?|weigh');   // looking after the body, not exercise: food
const TRAIN=w('runs?|running|jog(?:ging)?|hik(?:e|es|ing)|gym|work ?outs?|exercise|exercising|fitness|train(?:ing)?|strength|lift(?:ing)?|weights|cardio|hiit|pilates|swim(?:ming)?|surf(?:ing)?|skat(?:e|ing)|ski(?:ing)?|bik(?:e|ing)|cycl(?:e|ing)|row(?:ing)?|climb(?:ing)?|boulder(?:ing)?|tennis|basketball|football|soccer|volleyball|badminton|golf|box(?:ing)?|karate|judo|martial arts|danc(?:e|ing)|sports?|\\d+ ?k run');   // needs days off in between
const NOWTHEN=w('date ?nights?|groceries|grocery shopping|therapy');              // once a week, unless you say otherwise
const BIG=w('deep|long|longer|big|weekends?|marathon|novel|newsletter|side project|thorough|proper|garage|declutter(?:ing)? the|session|tough|hard|serious');
const SMALL=w('quick|short|small|tiny|little|five|ten|one|a page|few|daily|every ?day|nightly|each day|every (?:morning|night|evening)|(?:a|per) day');
/* ---------- numbers and days, as people write them ---------- */
const num=t=>({one:1,once:1,two:2,twice:2,three:3,four:4,five:5,six:6,seven:7,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,sixty:60,half:.5,a:1,an:1})[String(t).toLowerCase()]||parseFloat(t)||0;
const N='(\\d+(?:\\.\\d+)?|one|two|three|four|five|six|seven|ten|fifteen|twenty|thirty|forty|sixty)',TO='(?:\\s*(?:-|\u2013|to|or)\\s*'+N.replace('(','(?:')+')?';   // "3-5" counts as 3: the least you'd be happy with
const DAY=[['sun(?:day)?s?',0],['mon(?:day)?s?',1],['tue(?:s(?:day)?)?s?',2],['wed(?:nesday)?s?',3],['thu(?:rs?(?:day)?)?s?',4],['fri(?:day)?s?',5],['sat(?:urday)?s?',6]].map(x=>[w(x[0]),x[1]]);
const DAYNAME={0:'Sunday',1:'Monday',2:'Tuesday',3:'Wednesday',4:'Thursday',5:'Friday',6:'Saturday'};
const re=(s,x)=>s.match(new RegExp(x,'i'));
/* what the name says outright. anything it doesn't say stays undefined */
function read(s){
  const o={},m=re(s,N+TO+'[ -]*(?:minutes?|mins?|m)\\b'),h=re(s,'\\b(half|an|'+N.slice(1,-1)+')'+TO+'[ -]*(?:an )?(?:hours?|hrs?|h)\\b');
  const mins=/\bsleep\b/i.test(s)?0:Math.round(m?num(m[1]):h?60*num(h[1]):0);if(mins)o.minutes=Math.min(10080,mins);
  const x=re(s,'\\b(?:'+N+TO+'\\s*(?:x|times?|days?|nights?)|(once|twice))(?:\\s*(?:a|per|each|every|/)?\\s*(week|wk|day|month))?\\b'),unit=x&&(x[3]||'').toLowerCase();
  if(x&&unit!=='day'&&unit!=='month'&&(unit||x[2]||!/^\d+ (?:days?|nights?)$/i.test(x[0])))o.times=Math.min(7,Math.max(1,Math.round(num(x[1]||x[2]))));
  else if(/\bevery other day\b/i.test(s))o.times=3;
  const d=DAY.filter(q=>q[0].test(s)).map(q=>q[1]);
  if(d.length)o.days=d;else if(/\bweekdays?\b/i.test(s))o.days=[1,2,3,4,5];
  o.weekend=/\bweekends?\b/i.test(s);o.week=/\b(?:a|per|each|every) (?:week|wk)\b|\bweekly\b/i.test(s);
  o.month=(/\bmonthly\b|\b(?:a|per|each|every) month\b/i.test(s)||(/\bnewsletter\b/i.test(s)&&!/week|dail|draft|writ|every day/i.test(s)))&&!o.minutes&&!o.times;
  o.daily=/\bdaily\b|\bevery ?day\b|\bnightly\b|\beach day\b|\bevery (?:morning|night|evening)\b|\b(?:a|per) day\b/i.test(s);
  return o;
}
const jobs=l=>{const o={feed:0,play:0,meal:0};for(const e of l||[])o[e.role==='play'||e.role==='meal'?e.role:'feed']++;return o;};
/* name: what it's called. set: what has already been decided, by you or by tick, and is never overruled. list: the habits you already have */
function judge(name,set={},list=[]){
  const s=String(name||'').trim().replace(/\s+/g,' ');if(s.length<3)return null;
  const f=Object.fromEntries(Object.entries(set).filter(x=>x[1]!==undefined&&x[1]!==null)),r=read(s),not=NOT.test(s),n=jobs(list);
  const hit=not?null:KIND.find(k=>k[1].test(s)),known=not||!!hit;
  const kind=f.kind||(not?BODILY.test(s)?'body':'mind':hit?hit[0]:'mind'),big0=BIG.test(s)&&!SMALL.test(s),train=kind==='body'&&TRAIN.test(s)&&!not;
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
  if(freq==='total'||freq==='month')role='meal';
  else if(freq==='times'&&o.times<=2&&room&&!not&&(o.log==='timer'?o.minutes>=60:big||f.effort===3))role='meal';
  else{role=usual;if(!known){role=n.play<n.feed?'play':'feed';even=n.play!==n.feed;}else if(!n[other]&&n[usual]>=(firm?4:2)){role=other;even=true;}}
  if(f.role&&!(freq==='total'||freq==='month')){role=f.role;even=false;}
  o.role=role;
  if(o.log==='check'&&(freq==='daily'||freq==='days'))o.effort=f.effort||(not||(kind==='body'&&CARE.test(s))||SMALL.test(s)||/\bstretch|\bstairs|make (?:the |my )?bed|gratitude|text /i.test(s)?1:BIG.test(s)||/\bgym\b|\bwork ?outs?\b|exam|training/i.test(s)?3:2);
  /* and why, in a few words */
  const len=o.minutes?o.minutes%60===0?(o.minutes/60)+(o.minutes===60?' hour':' hours'):o.minutes+' minutes':'';
  const often=freq==='daily'?'every day':freq==='month'?'once a month':freq==='total'?'a week':freq==='times'?o.times===1?'once a week':o.times===2?'twice a week':o.times+' times a week':o.days.length===1?'on '+DAYNAME[o.days[0]]+'s':String([...o.days].sort())==='0,6'?'on weekends':String([...o.days].sort())==='1,2,3,4,5'?'on weekdays':o.days.length+' days a week';
  const what=(freq==='total'?len+' a week':len?len+', '+often:often),job={feed:'feeds it',play:'plays with it',meal:freq==='month'?'feast':'big meal'}[role];
  o.why=what[0].toUpperCase()+what.slice(1)+': '+job+(even?', because nothing else on your list '+(role==='play'?'does':'does')+' yet':'')+'.';
  if(even&&n[role])o.why=what[0].toUpperCase()+what.slice(1)+': '+job+', to even out your list.';
  o.sure=known;return o;
}
/* the same from a name alone, or null when the name says nothing */
function guess(name,meals=0){const g=judge(name,{},Array.from({length:meals},()=>({role:'meal'})));if(!g||!g.sure)return null;const{why,sure,...o}=g;return o;}
guess.judge=judge;
if(typeof module!=='undefined'&&module.exports)module.exports=guess;root.guess=guess;
})(typeof globalThis!=='undefined'?globalThis:this);
