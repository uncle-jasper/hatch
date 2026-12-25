const{contextBridge,ipcRenderer:i}=require('electron');
if(location.pathname.endsWith('/pet.html'))contextBridge.exposeInMainWorld('pet',{grab:()=>i.send('grab'),drop:()=>i.send('drop'),menu:()=>i.send('menu'),onLook:f=>i.on('look',(_,s)=>f(s))});
else if(location.pathname.endsWith('/decor.html'))contextBridge.exposeInMainWorld('pet',{clean:()=>i.send('clean'),onLook:f=>i.on('look',(_,s)=>f(s))});
else contextBridge.exposeInMainWorld('desk',{state:s=>i.send('state',s),out:v=>i.send('out',v),update:a=>i.send('update',a),onUpdate:f=>i.on('update',(_,s)=>f(s)),onSeen:f=>i.on('seen',(_,v)=>f(v)),size:s=>i.send('size',s),onClean:f=>i.on('clean',()=>f()),onOut:f=>i.on('out',(_,v)=>f(v)),open:u=>i.send('open',u),fetch:(u,o)=>i.invoke('fetch',u,{headers:o.headers,body:o.body})});
