// Pflichtpruefung vor jedem Hochladen: alle Reiter, alle Tiere, jede "Mehr"-Seite. Endet mit Fehlercode 1.
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:393,height:852}}),err=[];p.on('pageerror',e=>err.push(e.message));
await p.route('https://fellnest.test/**',r=>{const n=new URL(r.request().url()).pathname.slice(1);const f=n==='crawl.html'?'/home/claude/probe/crawl.html':'/home/claude/haustierstall/docs/'+n;fs.existsSync(f)?r.fulfill({path:f,contentType:n.endsWith('html')?'text/html; charset=utf-8':undefined}):r.abort()});
await p.goto('https://fellnest.test/crawl.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{S.gm27=S.gm28=S.gb1=S.vk1=1;S.neu=NEU.id;const f=[];let n=0;const t=(w,g)=>{n++;try{g()}catch(e){f.push(w+': '+e.message)}};
 S.pets.forEach(q=>{q.fam=q.fam||{m:node('Mama',q.breed,'#ffffff'),f:node('Papa',q.breed,'#ffffff')}});
 for(const x of ['stall','shop','players','show','quiz'])t(x,()=>nav2(x));
 for(const [x,ps] of Object.entries({shop:['food','gear','new','zoo','leck'],show:['aus','ab','rennen','thema','sieg','champ','halle'],players:['all','msg','offers','me'],quiz:['quiz','album']}))for(const s of ps)t(x+'/'+s,()=>{nav2(x);seite(s)});
 S.pets.forEach(q=>{t('Tier '+q.name,()=>{nav2('stall');zeigTier(q.id)});t('Mehr '+q.name,()=>seite('mehr'));t('Fenster '+q.name,()=>{tierFenster(clean(pubPet(q)),UID);document.querySelectorAll('.tierkarte').forEach(e=>e.remove())})});
 Object.keys(PL).forEach(u=>t('Züchter '+u,()=>go(u,0)));nav2('stall');return {n,f,stall:document.body.innerText.includes(S.pets[0].name)}});
console.log(JSON.stringify(r),err);await b.close();process.exit(r.f.length||err.length||!r.stall?1:0)})();
