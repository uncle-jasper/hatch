/* everything the pet says for itself. to change a line, change it here: nothing else depends on the wording.
   {habit}, {n} and {name} are filled in. keep a line under about 40 characters, so it fits two short lines in the desktop bubble */
(function(root){
const WORDS={
days:['{n} days of {habit}. I counted.','{n} days of {habit}. That\u2019s a lot.'],
hours:['{n} hours of {habit} this month.'],
week:['Every day this week. Every single one.','A full week. I could get used to this.'],
back:['You\u2019re back. I saved your spot.','There you are. Where were we?','Hello again. Small one first?','I kept the light on.','Good to see you. That\u2019s all.'],
rough:['Slow week. Pick the smallest thing.','Little ones count too.','Some weeks are like this.','Just one today. I\u2019ll come along.','Tomorrow gets a turn too.']};
const GROW={egg:'',baby:'Oh. Hello.',child:'{name} isn\u2019t a baby anymore.',teen:'{name} is a teenager. Good luck.',
body:'{name} grew up. You kept moving.',mind:'{name} grew up. You kept learning.',craft:'{name} grew up. You kept making.',home:'{name} grew up. You kept house.',
allround:'{name} grew up. Good at it all.','allround-body':'All of it, and you never sat still.','allround-mind':'All of it, and your nose in a book.','allround-craft':'All of it, and you made things.','allround-home':'All of it, and home was lovely.',
scruffy:'{name} grew up scruffy. Fixable.'};
const CHANGE={scruffy:'A bit scruffy. A good month sorts it.',tidy:'{name} cleaned up nicely.',allround:'Look at {name}. That was all you.',other:'{name} is changing. So are you.'};
const fill=(t,o)=>t.replace(/\{(\w+)\}/g,(_,k)=>o[k]===undefined?'':o[k]);
const grow=(e,name)=>fill(e.t!=='changed'?GROW[e.to]||CHANGE.other:e.to==='scruffy'?CHANGE.scruffy:e.to.startsWith('allround')?CHANGE.allround:e.from==='scruffy'?CHANGE.tidy:CHANGE.other,{name});
const word=(w,seed,habit)=>{const l=WORDS[w.kind];return l?fill(l[seed%l.length],{habit,n:w.n}):'';};
const api={WORDS,GROW,CHANGE,grow,word};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.Lines=api;
})(typeof globalThis!=='undefined'?globalThis:this);
