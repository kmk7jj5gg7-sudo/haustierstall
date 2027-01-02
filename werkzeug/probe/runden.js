const {chromium}=require('playwright'),fs=require('fs');const D='/home/claude/haustierstall/docs/';(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:393,height:800},locale:'de-DE'}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{const o=Date.now.bind(Date),D0=Date;window.__plus=0;window.SETZT=s=>{window.__plus=D0.parse(s)-o()};const N=class extends D0{constructor(...a){a.length?super(...a):super(o()+window.__plus)}static now(){return o()+window.__plus}};window.Date=N});
await p.route('**/*',r=>{if(/crawl.html/.test(r.request().url()))return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync('crawl.html','utf8').replace('window.themaPreis=()=>wtPreis();','window.themaPreis=()=>wtPreis();Object.assign(window,{themaTag:()=>themaTag(),altMerk:(...a)=>altMerk(...a),wtPreis:()=>wtPreis()});')});const n=decodeURIComponent(new URL(r.request().url()).pathname.slice(1)),f=n==='crawl.html'?'/home/claude/probe/crawl.html':D+n;fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:n.endsWith('html')?'text/html; charset=utf-8':undefined}):r.abort()});
await p.goto('https://f.test/crawl.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const a=[],soll=(n,x,z)=>a.push((x?'ok     ':'FALSCH ')+n+(x?'':' '+JSON.stringify(z))),T=s=>Date.parse('2027-01-'+s+':00+01:00');
 DB=DB||{};DB.doc=q=>({set:()=>Promise.resolve(),get:()=>Promise.resolve({exists:false}),delete:()=>Promise.resolve(),update:()=>Promise.resolve()});SYNC=true;LD.s=LD.e=LD.b=LD.m=1;UID=UID||'ich';
 const auf=(s,e)=>{SETZT('2027-01-'+s+':00+01:00');return e()};
 for(const [s,r,t,m] of [['02T09:50','2027-01-02',1,730],['02T21:59','2027-01-02',1,1],['02T22:30','2027-01-03',0,-30],['03T00:00','2027-01-03',1,840],['03T13:59','2027-01-03',1,1],['03T14:00','2027-01-03b',1,480],['03T21:59','2027-01-03b',1,1],['03T22:00','2027-01-04',0,0],['03T23:59','2027-01-04',0,-119],['04T00:01','2027-01-04',1,839]])
  auf(s,()=>{soll('Runde '+s,rundS(Date.now())===r&&(ausMin()>0)===!!t&&ausMin()===m,[rundS(Date.now()),ausMin()])});
 const ws=['01T23:00','02T12:00','02T22:10','03T10:00','03T14:10','03T22:10','04T14:10','04T22:10'].map(s=>auf(s,()=>themaTag()));soll('Themen-Nummern fortlaufend',ws[0]===ws[1]&&ws[2]===ws[1]+1&&ws[3]===ws[2]&&ws.slice(3).every((w,i,l)=>!i||w===l[i-1]+1),ws);
 const slots=[];for(let h=0;h<24;h++)slots.push(auf('02T'+String(h).padStart(2,'0')+':30',()=>rUhr()+'/'+rRest()));soll('Rennen 2.1.',slots[9]==='12/150'&&slots[13]==='18/270'&&slots[17]==='18/30'&&slots[18]==='20/90'&&slots[21]==='0/150',slots);
 const s3=[];for(let h=0;h<24;h+=4)s3.push(auf('03T'+String(h).padStart(2,'0')+':30',()=>rUhr()+'/'+rRest()));soll('Rennen 3.1.',s3.join()==='4/210,8/210,12/210,16/210,20/210,0/210',s3);
 // Turniere quer ueber den Wechsel
 const h=S.pets.find(x=>x.type==='dog'),P=pubPet(h),zeit=['01T10:00','02T11:00','02T21:00','03T09:00','03T15:00','04T13:00','04T15:00'];
 Object.keys(SH).forEach(k=>delete SH[k]);Object.keys(ENT).forEach(k=>delete ENT[k]);Object.keys(BAL).forEach(k=>delete BAL[k]);
 for(let i=0;i<12;i++){const u=i?'z'+i:UID;SH[u]={e:[]};ENT[u]={e:[]};BAL[u]={v:[]};zeit.forEach((z,j)=>{if(j===2)return;SH[u].e.push({t:T(z)+i*1000,k:'dog',p:h.id,n:'T'+i,o:u,s:100-i,pet:P});ENT[u].e.push({t:T(z)+i*1000,r:1,k:'dog',owner:u,pet:P});if(i)BAL[u].v.push({r:tagNr(T(z)),f:UID,k:'dog'})})}
 const st=[];for(const [s,n,o] of [['02T12:00',1,12],['02T22:05',2,0],['03T13:00',2,12],['03T14:05',3,0],['03T16:00',3,12],['03T22:01',4,0],['04T14:01',5,0],['04T22:01',6,0]])auf(s,()=>{const f=x=>x.t<=Date.now(),sh={},en={};for(const u in SH){sh[u]=SH[u];en[u]=ENT[u];SH[u]={e:SH[u].e.filter(f)};ENT[u]={e:ENT[u].e.filter(f)}}
  const a1=splan('dog'),b1=vplan('dog');soll('Turnier '+s,a1.done.length===n&&b1.done.length===n&&a1.open.flat().length===o&&b1.open.flat().length===o,[a1.done.length,b1.done.length,a1.open.flat().length,b1.open.flat().length]);
  soll('Stimmen je Runde '+s,b1.done.every(x=>votes(x.g.find(e=>e.u===UID),x.d)===11),b1.done.map(x=>votes(x.g.find(e=>e.u===UID),x.d)));
  const g=S.money;vsettle();ssettle();st.push(S.money-g);for(const u in sh){SH[u]=sh[u];ENT[u]=en[u]}});
 soll('Preis je Runde nur einmal',st.every((x,i)=>i===2||i===4?x===0:x===100),st);
 auf('04T22:01',()=>{seite&&0;nav2('show');seite('sieg');const x=document.body.innerHTML.length&&document.getElementById('m').innerHTML;soll('Siegerehrung',/5\. Januar|4\. Januar/.test(x)&&!/Invalid|NaN/.test(x),x.replace(/<[^>]*>/g,' ').slice(0,200))});
 // Tagesthema: 3 Runden nicht abgeholt
 S.wt=S.wtl=S.wtb=S.wtbl=S.wta=S.wtD=null;S.wtDone=0;S.wv=S.wvl=null;const sieg=[];
 for(const s of ['03T10:00','03T15:00','04T10:00'])auf(s,()=>{const w=themaTag();if(S.wt){altMerk('wta',false,S.wt);S.wtl=S.wt}S.wt={w,n:'A',s:1,c:5,pet:P};sieg.push(w)});
 auf('04T15:00',()=>{soll('drei Preise offen',wtPreis()===15,wtPreis());S.wtD=Object.fromEntries([1,2,3].map(n=>[themaTag()-n,1]));soll('dann 0',wtPreis()===0)});
 auf('04T10:00',()=>{const d=anfr=>1;S.wtD=null;S.wtDone=sieg[0];soll('schon abgeholte zählt nicht',wtPreis()===5,wtPreis())});
 return {a,sh:SH,en:ENT,uid:UID}});
console.log(r.a.join('\n'));
const ev=await import('/home/claude/haustierstall/push/events.mjs');const users={};Object.keys(r.sh).forEach(u=>users[u]={save:{}});
for(const s of ['2027-01-02T12:00','2027-01-02T22:05','2027-01-03T13:00','2027-01-03T14:05','2027-01-03T22:05','2027-01-04T14:05']){const now=Date.parse(s+':00+01:00'),f=o=>Object.fromEntries(Object.entries(o).map(([u,x])=>[u,{e:x.e.filter(e=>e.t<=now)}]));let l;try{l=ev.faellig({users,shows:f(r.sh),entries:f(r.en),market:{},sold:{},requests:{},messages:[],reports:[],players:{},admins:[],chats:{},kontakt:{}},now)}catch(e){console.log('EV',e.message);break}const m=l.filter(x=>JSON.stringify(x).includes('"'+r.uid+'"')).map(x=>JSON.stringify(x).match(/(aus|ab|stimme)\|[^"]*/)?.[0]).filter(Boolean);console.log(s,m.length,m.join(' '))}
await b.close()})()
