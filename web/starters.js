/* starter sets: a place to begin. everything in them can be changed in the app. */
(function(root){
const d=(name,kind,role,x)=>({name,kind,role,log:'check',freq:'daily',...x});
const S=[
 {id:'everyday',name:'Everyday',blurb:'read, walk, and a project of your own each week',habits:[
   d('Read','mind','feed',{log:'timer',minutes:20}),
   d('Go for a walk','body','play'),
   d('Personal project','craft','meal',{log:'timer',freq:'total',minutes:120})]},
 {id:'writer',name:'Writer',blurb:'read, move, one deep writing session a week',habits:[
   d('Read','mind','feed'),
   d('Move','body','play',{acts:['walk','run','strength']}),
   d('Deep writing','craft','meal',{log:'timer',freq:'total',minutes:120})]},
 {id:'fitness',name:'Fitness',blurb:'cook, stretch, three workouts a week',habits:[
   d('Cook a real meal','home','feed'),
   d('Stretch','body','play'),
   d('Workout','body','meal',{freq:'times',times:3,acts:['run','lift','swim','class']})]},
 {id:'student',name:'Student',blurb:'daily study, a break outside, deep work each week',habits:[
   d('Study','mind','feed',{log:'timer',minutes:45,freq:'days',days:[1,2,3,4,5]}),
   d('Get outside','body','play'),
   d('Deep work','craft','meal',{log:'timer',freq:'total',minutes:180})]},
 {id:'home',name:'Home and health',blurb:'tidy, move, sleep, one proper clean a week',habits:[
   d('Ten-minute tidy','home','feed'),
   d('Move','body','play',{acts:['walk','stretch','bike']}),
   d('In bed on time','body','play'),
   d('Proper clean','home','meal',{freq:'times',times:1})]}
];
if(typeof module!=='undefined'&&module.exports)module.exports=S;root.Starters=S;
})(typeof globalThis!=='undefined'?globalThis:this);
