/* guesses what a habit is from its name, with a plain word list. nothing leaves the device, and it only ever suggests */
(function(root){
'use strict';
const w=s=>new RegExp('\\b(?:'+s+')\\b','i');
const KIND=[   // first match wins, so the more particular ones come first
['home',w('errands?|dish(?:es)?|laundry|vacuum(?:ing)?|clean(?:ing)?|tidy(?:ing)?|declutter(?:ing)?|cook(?:ing)?|meal prep|groceries|shopping|budget(?:ing)?|bills?|finances?|garden(?:ing)?|water (?:the )?plants?|plants|e-?mails?|inbox|chores?|iron(?:ing)?|make (?:the )?bed|call|phone|family|friends?|mom|mum|dad|kids?|son|daughter|date night')],
['craft',w('writ(?:e|ing)|drafts?|drafting|blog(?:ging)?|newsletter|essays?|novel|chapters?|poems?|poetry|story|stories|photos?|photography|shoot(?:ing)?|draw(?:ing)?|sketch(?:ing)?|paint(?:ing)?|music|guitar|piano|violin|drums?|sing(?:ing)?|cod(?:e|ing)|program(?:ming)?|design(?:ing)?|edit(?:ing)?|knit(?:ting)?|sew(?:ing)?|woodwork(?:ing)?|side project|make something|deep work')],
['body',w('walk(?:s|ing)?|runs?|running|jog(?:ging)?|hik(?:e|es|ing)|gym|work ?outs?|exercis(?:e|es|ing)|strength|lift(?:ing)?|weights?|yoga|pilates|stretch(?:es|ing)?|mobility|swim(?:ming)?|bik(?:e|ing)|cycl(?:e|ing)|climb(?:ing)?|tennis|basketball|football|soccer|badminton|danc(?:e|ing)|push-?ups?|pull-?ups?|squats?|planks?|steps|cardio|move|marathon|sleep|bed|bedtime|water|hydrate|vitamins?|floss|brush|teeth|skincare|get outside|outside')],
['mind',w('read(?:ing)?|books?|pages?|stud(?:y|ying)|learn(?:ing)?|meditat(?:e|ion|ing)|stoic(?:ism)?|philosophy|journal(?:l?ing)?|diary|language|chinese|mandarin|japanese|spanish|french|korean|english|german|vocab(?:ulary)?|anki|flash ?cards|courses?|class|lecture|review|reflect(?:ion)?|pray(?:er)?|gratitude|breath(?:e|ing|work)?|puzzles?|chess|notes?|homework|revision|therapy')]];
const PLAY=w('photos?|photography|shoot(?:ing)?|draw(?:ing)?|sketch(?:ing)?|paint(?:ing)?|music|guitar|piano|violin|drums?|sing(?:ing)?|call|phone|family|friends?|mom|mum|dad|kids?|son|daughter|date night|garden(?:ing)?|games?|chess|puzzles?|play');
const CARE=w('water|hydrate|vitamins?|floss|brush|teeth|skincare');            // looking after the body, not exercise: food
const BIG=w('deep|long|longer|big|weekends?|marathon|novel|chapters?|newsletter|side project|thorough|proper|declutter(?:ing)?|session|tough|hard|serious');
const SMALL=w('quick|short|small|tiny|little|five|ten|one page|a page|few|daily|every ?day|nightly|each day|every (?:morning|night|evening)');
const num=t=>({one:1,once:1,two:2,twice:2,three:3,four:4,five:5,six:6,seven:7,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,sixty:60,half:.5})[String(t).toLowerCase()]||parseFloat(t)||0;
/* meals: how many big meals there are already. more than two gets hard to keep up, so it stops suggesting them */
function guess(name,meals=0){
  const s=String(name||'').trim();if(s.length<3)return null;
  const hit=KIND.find(k=>k[1].test(s));if(!hit)return null;
  const g={kind:hit[0],role:(hit[0]==='body'&&!CARE.test(s))||PLAY.test(s)?'play':'feed',freq:'daily',log:'check'};
  const N='(\\d+(?:\\.\\d+)?|one|two|three|four|five|six|seven|ten|fifteen|twenty|thirty|forty|sixty)',
    m=s.match(new RegExp(N+'[ -]*(?:minutes?|mins?|m)\\b','i')),h=s.match(new RegExp('\\b(half|an|'+N.slice(1,-1)+')[ -]*(?:an )?(?:hours?|hrs?|h)\\b','i'));
  const mins=Math.round(m?num(m[1]):h?60*(h[1].toLowerCase()==='an'?1:num(h[1])):0);
  const x=s.match(new RegExp('\\b(?:'+N+'\\s*(?:x|times)|(once|twice))(?:\\s*(?:a|per|each|/)?\\s*(?:week|wk))?\\b','i')),times=x?Math.min(7,Math.max(1,Math.round(num(x[1]||x[2])))):0;
  if(mins){g.log='timer';g.minutes=Math.min(10080,mins);}
  if(times){g.freq='times';g.times=times;}
  else if(/\bweekdays?\b/i.test(s)){g.freq='days';g.days=[1,2,3,4,5];}
  if(/\bmonthly\b|\b(?:a|per|each|every) month\b|\bnewsletter\b/i.test(s)&&!/week|dail|draft|writ|every day/i.test(s)&&!mins&&!times)return{...g,role:'meal',freq:'month',log:'check'};   // a feast
  const week=/\b(?:a|per|each|every) week\b|\bweekly\b/i.test(s),tough=(BIG.test(s)||mins>=90||(week&&mins>=45&&!times))&&!SMALL.test(s)&&!(mins&&mins<45);
  if(tough&&g.freq!=='days'&&meals<2){
    g.role='meal';
    if(!times&&(mins||g.kind==='craft'||g.kind==='mind')){g.freq='total';g.log='timer';g.minutes=mins||120;}
    else if(!times){g.freq='times';g.times=1;}
  }else if(/\bweekends?\b/i.test(s)&&!times){g.freq='days';g.days=[6,0];}
  else if(week&&!times){g.freq='times';g.times=1;}
  if(g.log==='check'&&(g.freq==='daily'||g.freq==='days')){if(CARE.test(s)||SMALL.test(s)||/\bstretch/i.test(s))g.effort=1;else if(BIG.test(s)||/\bgym\b|\bwork ?outs?\b/i.test(s))g.effort=3;}
  return g;
}
if(typeof module!=='undefined'&&module.exports)module.exports=guess;root.guess=guess;
})(typeof globalThis!=='undefined'?globalThis:this);
