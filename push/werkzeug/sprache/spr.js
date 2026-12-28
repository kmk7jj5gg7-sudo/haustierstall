// Durchlauf in Englisch/Polnisch: node spr.js en|pl -> Fehler und nicht uebersetzte Texte
const {chromium}=require('playwright'),fs=require('fs');const L=process.argv[2];(async()=>{const b=await chromium.launch(),c=await b.newContext({bypassCSP:true,viewport:{width:393,height:852},deviceScaleFactor:2}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
const D='/home/claude/haustierstall/docs/';await c.addInitScript(l=>localStorage.setItem('hs_sprache',l),L);
await p.route('https://fellnest.test/**',r=>{const n=new URL(r.request().url()).pathname.slice(1);if(n==='crawl.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync('/home/claude/probe/crawl.html','utf8').replace('<body>',()=>'<body><script src="sprache.js"></scr'+'ipt>')});const f=D+n;fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
await p.goto('https://fellnest.test/crawl.html');await p.waitForTimeout(2000);
await p.evaluate(()=>{window.OF=new Map();window.AL=new Map();window.SPR_ALLE=(u,t)=>AL.set(u,t);window.SPR_OFFEN=(t,n)=>{t=t.replace(/\s+/g,' ').trim();if(/[a-zäöüß]{3}/i.test(t))OF.set(t,(n.parentElement.className||n.parentElement.nodeName)+'')};});
await p.evaluate(a=>{window.MIT_AUTO=a},!process.argv[3]);p.on('console',m=>/^[XY] /.test(m.text())&&console.log(m.text().slice(0,300)));
const r=await p.evaluate(async()=>{S.gm27=S.gm28=S.gb1=S.vk1=1;const f=[];let n=0;const w=ms=>new Promise(o=>setTimeout(o,ms)),t=async(x,g)=>{n++;try{await g()}catch(e){f.push(x+': '+e.message)}await w(25)};await w(300);S.neu=NEU.id;
 if(MIT_AUTO)S.pets.forEach((q,i)=>{if(i%2)q.name=T[q.type].n+' '+(i+10);else if(i%4===2)q.name='Baby '+T[q.type].n});save();
 S.pets.forEach(q=>{q.fam=q.fam||{m:node('Mama',q.breed,'#ffffff'),f:node('Papa',q.breed,'#ffffff')}});
 for(const x of ['stall','shop','players','show','quiz'])await t(x,()=>nav2(x));
 for(const [x,ps] of Object.entries({shop:['food','gear','new','zoo','leck'],show:['aus','ab','rennen','thema','sieg','champ','halle'],players:['all','msg','offers','me'],quiz:['quiz','album']}))for(const s of ps)await t(x+'/'+s,()=>{nav2(x);seite(s)});
 for(const q of S.pets){await t('Tier',()=>{nav2('stall');zeigTier(q.id)});await t('Mehr',()=>seite('mehr'));for(const k of ['pflege','familie','tagebuch','verkauf','erfolge','aussehen'])await t(k,()=>{try{seite(k)}catch(e){}});await t('F',async()=>{tierFenster(clean(pubPet(q)),UID);await w(30);document.querySelectorAll('.tierkarte').forEach(e=>e.remove())})}
 for(const u of Object.keys(PL))await t('Z',()=>go(u,0));
 const zu=()=>document.querySelectorAll('#blatt,#einst,#hilfe,.tierkarte').forEach(e=>e.remove());
 for(const k of ['hilfe','kontoRecht','minispiele','neuerName','paarKal','mehrVerkauf','einladen','tierinfo'])if(typeof window[k]==='function'){await t(k,async()=>{await window[k]();await w(120)});zu()}
 nav2('stall');await w(300);return {n,f}});
// Klick-Runde: auf jeder Seite jeden Knopf einmal antippen
const k=await p.evaluate(async()=>{const w=ms=>new Promise(o=>setTimeout(o,ms)),A=["nav2('stall')","nav2('stall');zeigTier(S.pets[0].id)","nav2('stall');zeigTier(S.pets[1].id)","nav2('stall');zeigTier(S.pets[3].id)","nav2('shop')","nav2('shop');seite('new')","nav2('shop');seite('leck')","nav2('shop');seite('gear')","nav2('show')","nav2('show');seite('aus')","nav2('show');seite('ab')","nav2('show');seite('rennen')","nav2('show');seite('woche')","nav2('players')","nav2('players');seite('me')","nav2('players');seite('all')","nav2('quiz')","nav2('quiz');seite('quiz')","nav2('quiz');seite('album')"];let z=0;
 const leer=()=>{document.querySelectorAll('body>div').forEach(e=>{if(!['toast'].includes(e.id))e.remove()});document.body.style.overflow=''};location.assign=()=>{};
 const pets=JSON.stringify(S.pets);
 for(const a of A){try{S.pets=JSON.parse(pets);S.money=5000;S.treats=5000;eval(a)}catch(e){console.log('X',a,e.message);continue}await w(60);const n=document.querySelectorAll('#m button,#m [onclick],#zahn,#hilfeknopf').length;
  for(let i=0;i<Math.min(n,70);i++){try{leer();S.pets=JSON.parse(pets);S.money=5000;S.treats=5000;eval(a);await w(8);const b=document.querySelectorAll('#m button,#m [onclick],#zahn,#hilfeknopf')[i];if(!b||/href/.test(b.outerHTML.slice(0,200)))continue;b.click();z++;await w(45);
    // eine Ebene tiefer
    const o=[...document.querySelectorAll('body>div:not(#toast) button')].slice(0,14);for(const y of o){if(!y.isConnected||y.closest('[translate=no]')||/^(✕|×)$/.test(y.textContent))continue;try{y.click();z++}catch(e){}await w(14)}}catch(e){if(!window.E1){E1=1;console.log('Y',a,e.stack)}}}}
 leer();return z});console.log('Klicks',k);
const o=await p.evaluate(()=>[...OF]),al=await p.evaluate(()=>[...AL]);fs.writeFileSync('/tmp/alle_'+L+'.json',JSON.stringify(al));console.log(L,JSON.stringify(r),'JS-Fehler:',err.length,err.slice(0,5));console.log('offen',o.length);fs.writeFileSync('/tmp/offen_'+L+'.txt',o.map(x=>x[0]+'   <'+x[1]+'>').join('\n'));
let i=0;for(const g of ["nav2('stall')","nav2('stall');zeigTier(S.pets[0].id)","nav2('shop')","nav2('show')","nav2('players')","nav2('quiz')"]){await p.evaluate(g=>{document.querySelectorAll('#blatt,#einst,#hilfe,#hinweise,#agb,#news,#fest,#pushfrage,#erste,#toast').forEach(e=>e.id==='toast'?0:e.remove());document.body.style.overflow='';eval(g);scrollTo(0,0)},g);await p.waitForTimeout(500);await p.screenshot({path:`/tmp/s_${L}_${i++}.png`})}
await b.close()})()
