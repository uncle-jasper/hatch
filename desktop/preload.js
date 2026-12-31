const{contextBridge,ipcRenderer:i}=require('electron');
if(location.pathname.endsWith('/pet.html'))contextBridge.exposeInMainWorld('pet',{grab:()=>i.send('grab'),drop:()=>i.send('drop'),menu:()=>i.send('menu'),onLook:f=>i.on('look',(_,s)=>f(s))});
else if(location.pathname.endsWith('/decor.html'))contextBridge.exposeInMainWorld('pet',{clean:()=>i.send('clean'),onLook:f=>i.on('look',(_,s)=>f(s))});
else if(location.pathname.endsWith('/note.html'))contextBridge.exposeInMainWorld('note',{open:()=>i.send('note',true),close:()=>i.send('note',false),onText:f=>i.on('text',(_,s,k)=>f(s,k))});
else{
/* once in a long while the browser's storage opens empty, though everything is still on the disk. then the app's own copy steps in, before the page looks */
try{if(!localStorage.getItem('hatch_state_v1')){const c=i.sendSync('copy');for(const k in c)if(localStorage.getItem(k)===null)localStorage.setItem(k,c[k]);}}catch(e){}
contextBridge.exposeInMainWorld('desk',{onEdit:f=>i.on('edit',(_,id)=>f(id)),onNoted:f=>i.on('noted',()=>f()),state:s=>i.send('state',s),out:v=>i.send('out',v),update:a=>i.send('update',a),onUpdate:f=>i.on('update',(_,s)=>f(s)),onSeen:f=>i.on('seen',(_,v)=>f(v)),square:v=>i.send('square',!!v),top:v=>v===undefined?i.sendSync('istop'):i.send('top',!!v),onTop:f=>i.on('top',()=>f()),onRest:f=>i.on('rest',(_,v)=>f(v)),onPlain:f=>i.on('plain',(_,v)=>f(v)),onClean:f=>i.on('clean',()=>f()),onOut:f=>i.on('out',(_,v)=>f(v)),open:u=>i.send('open',u),fetch:(u,o)=>i.invoke('fetch',u,{headers:o.headers,body:o.body})});}
