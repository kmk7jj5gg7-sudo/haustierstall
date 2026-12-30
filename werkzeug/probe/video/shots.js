const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch();
const base='/home/claude/haustierstall/docs/';const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3}),er=[];p.on('pageerror',e=>er.push(e.message));await p.route(/^https?:/,r=>r.abort());
let h=fs.readFileSync(base+'index.html','utf8').replace(/<script src=[^>]*><\/script>/g,'');
const stub=`<script>(()=>{const n=Date.now(),W='#ffffff',O='#e0913f',B='#a85a24',D='#6b3615',K='#4a4240';
const P=(id,name,type,breed,sex,g,x)=>({id,name,type,breed,sex,g,mu:0,mc:null,zm:0,zc:null,born:n-36e8,age:30,done:{},pts:4,care:7,gain:0,miss:0,mat:0,cool:0,bowl:1,toy:1,ren:0,kids:[],...x});
const pets=[P(1,'Bella','dog','mops+dog+dackel+chi','w',[B,B,W],{zm:2,zc:W,done:{}}),P(2,'Luna','dog','mops','w',[W,K,K],{mu:1,mc:K}),P(3,'Bruno','dog','dackel','m',[D,B,B]),P(4,'Odin','dog','neu','m',[K,K,K]),P(5,'Nala','dog','mops+neu','w',[B,K,W]),P(6,'Krümel','hamster','teddy','w',[O,O,W]),P(7,'Flocke','hamster','zwerg','m',[W,W,B]),P(8,'Mimi','cat','siam','w',[W,D,D]),P(9,'Tiger','cat','perser','m',[O,O,B],{mu:2,mc:D}),P(10,'Hoppel','rabbit','riese','m',[D,W,W])];
pets[0].fam={m:{n:'Luna',b:'mops',c:W,k:'me_2',l:{g:[W,K,K],mu:1,mc:K}},f:{n:'Bruno',b:'dackel',c:D,k:'me_3',l:{g:[D,B,B]}}};
pets[1].kids=[1,5].map(i=>({id:i,n:pets[i==1?0:4].name,b:pets[i==1?0:4].breed,c:W,d:'me_3',w:n-36e8}));
const store={'players/t':{name:'Mia',locked:true,seen:n,pets:pets.slice(3,9)},'players/u':{name:'Ben',locked:true,seen:n,pets:pets.slice(1,4)},'players/me':{name:'Alex',pets},'data/users/me/save':{u:1},'data/users/me/push':{},'market/t_1':{to:'me',u:'t',owner:'Mia',price:25,pet:pets[5]}};
const msgs=[{from:'t',to:'me',name:'Mia',text:'Deine Bella ist ja süß! Tauschen wir?',t:n-60000},{from:'me',to:'t',name:'Alex',text:'Gern, wenn sie Welpen hat.',t:n}];
const col=c=>({get:async()=>({docs:[]}),onSnapshot:f=>{setTimeout(()=>f({docs:Object.keys(store).filter(k=>k.startsWith(c+'/')&&k.split('/').length==2).map(k=>({id:k.split('/')[1],data:()=>store[k]}))}),30);return()=>{}}});
window.claude={use:async k=>k=='db'?{doc:d=>({get:async()=>({exists:!!store[d],data:()=>store[d]}),set:async v=>{store[d]=v},update:async()=>{},delete:async()=>{}}),collection:col}:{id:async()=>'me',isOwner:async()=>false}};
const q=(name,flt)=>({where:(f,_,v)=>q(name,[f,v]),get:async()=>({docs:[]}),add:async()=>{},onSnapshot:ok=>{setTimeout(()=>ok({docs:msgs.filter(m=>flt&&m[flt[0]]==flt[1]).map(m=>({data:()=>m}))}),30);return()=>{}}});
const user={uid:'me'};const auth=()=>({currentUser:user,onAuthStateChanged:f=>setTimeout(()=>f(user),10)});
window.firebase={apps:[1],auth,firestore:()=>({collection:c=>q(c),doc:()=>({delete:async()=>{}})})};
localStorage.setItem('hs1',JSON.stringify({money:250,treats:120,lk1:1,daily:{d:'2099',n:1},agb:1,day:4,food:8,toys:2,nid:30,quizDay:-1,qi:0,qn:0,plock:1,intro:1,pname:'Alex',dayAt:n,uid:'me',upd:n,sel:1,pets}))})()</script>`;
for(const f of ['chat.js','recht.js'])h+=`<script>${fs.readFileSync(base+f,'utf8')}</script>`;
fs.writeFileSync('v.html',h.replace('<body>','<body>'+stub));await p.goto('file://'+process.cwd()+'/v.html');await p.waitForTimeout(1500);
const shot=async n=>{await p.evaluate(()=>{const t=document.querySelector('.toast,#toast');if(t)t.style.display='none'});await p.waitForTimeout(350);await p.screenshot({path:n+'.png'})};
await shot('stall');
await p.evaluate(()=>ansicht(1));await shot('liste');await p.evaluate(()=>ansicht(0));
await p.evaluate(()=>{nav2('shop');seite('new')});await shot('laden');await p.click('.shopc >> nth=1').catch(()=>{});await shot('box');
await p.evaluate(()=>{nav2('players')});await shot('spieler');
await p.evaluate(()=>{const h=document.createElement('div');h.id='tt';h.style.display='none';h.innerHTML=tree(S.pets[1]);document.body.appendChild(h);const e=[...h.querySelectorAll('.mini')].find(e=>e.dataset.n=='Bella');e.click()});await shot('karte');await p.evaluate(()=>document.querySelectorAll('.tierkarte,#tt').forEach(e=>e.remove()));
await p.evaluate(()=>{nav2('show')});await shot('turnier');
await p.evaluate(()=>{nav2('stall');seite('album')});await shot('album');
// einzelne Tiere fuer Titel und Ende
await p.setViewportSize({width:390,height:390});
for(const i of [1,2,4,6,8,10]){await p.evaluate(i=>{let d=document.getElementById('solo');if(!d){d=document.createElement('div');d.id='solo';d.style.cssText='position:fixed;inset:0;background:#fff;z-index:99999;display:flex;align-items:center;justify-content:center';document.body.appendChild(d)}const x=S.pets.find(q=>q.id==i);d.innerHTML='<div style="width:370px">'+art(ik(x),x)+'</div>'},i);await p.waitForTimeout(300);await p.screenshot({path:'tier'+i+'.png'})}
console.log(er);await b.close()})()
