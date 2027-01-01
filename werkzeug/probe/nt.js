// Neue Tiere im Stall: Rahmen, Schild, Hintergrund, Schmuck. node nt.js
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),D='/home/claude/haustierstall/docs/',p=await b.newPage({viewport:{width:393,height:900}}),er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('**/*',r=>{const n=decodeURIComponent(new URL(r.request().url()).pathname.slice(1)),f=n==='crawl.html'?'/home/claude/probe/crawl.html':D+n;fs.existsSync(f)?r.fulfill({path:f,contentType:n.endsWith('html')?'text/html; charset=utf-8':undefined}):r.abort()});
await p.goto('https://f.test/crawl.html');await p.waitForTimeout(1500);
const L=await p.evaluate(()=>{const neu=['peki','rex','birma'],l=[];const nimm=(t,b)=>{for(const baby of [0,1])l.push([t,b,baby])};
 for(const t of ['horse','pig'])[...SHOP[t],...MIX[t]].forEach(b=>nimm(t,b));for(const t of ['dog','cat'])[...SHOP[t],...MIX[t]].filter(b=>b.split('+').some(x=>neu.includes(x))).forEach(b=>nimm(t,b));
 S.pets=[];const DR=['pfoten','blueten','sterne','herzen','regenbogen','edelstein','gold'];
 l.forEach(([t,b,baby],i)=>{S.pets.push({id:S.nid++,type:t,breed:b,name:['Prinzessin Lillifee','Max','Schneeflöckchen','Rosalinde'][i%4],...look(null,false,t),sex:i%4<2?'w':'m',pts:3,care:8,bowl:1,toy:1,born:Date.now()-(baby?3:60)*864e5,done:{},mat:0,cool:0,kids:[],sauber:Date.now(),dr:DR[i%7],ds:DR[(i+3)%7],hg:HGK[i%HGK.length],sm:SMK[i%6]})});save();return S.pets.map(q=>[q.id,ik(q),q.sex])});
console.log(L.length,er);const aus=[];fs.mkdirSync('nt',{recursive:true});
const M=process.argv[2]||'hero';
await p.addStyleTag({content:'#blatt,.tierkarte,#toast,.toast{display:none!important}'});
for(let i=0;i<L.length;i++){await p.evaluate(([id,M])=>{zeigTier(id);if(M==='ohne'){const q=S.pets.find(x=>x.id===id);q.dr=null;q.hg=null;q.sm=null;render()}scrollTo(0,0)},[L[i][0],M]);await p.waitForTimeout(i?90:700);const h=await p.$('#m .szene');if(!h){console.log('kein hero',L[i]);continue}const bx=await p.evaluate(()=>{const r=document.querySelector('#m .szene').getBoundingClientRect();return {y:r.y,height:r.height}});await p.screenshot({path:`nt/${String(i).padStart(3,'0')}.png`,clip:{x:0,y:Math.max(0,bx.y-4),width:393,height:Math.min(430,Math.max(60,bx.height))}})}
fs.writeFileSync('nt/liste.json',JSON.stringify(L));console.log(er);await b.close()})()
