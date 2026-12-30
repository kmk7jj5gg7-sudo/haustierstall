// Futter fangen durchspielen: nichts tun, Bot, ruckeliges Handy
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),D='/home/claude/haustierstall/docs/';
const auf=async(l)=>{const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:1.5,bypassCSP:true}),p=await c.newPage();p.on('pageerror',e=>console.log('FEHLER',e.message));await c.addInitScript(l=>localStorage.setItem('hs_sprache',l),l);
await p.route('**/*',r=>{const n=new URL(r.request().url()).pathname.slice(1);if(n==='crawl.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync('/home/claude/probe/crawl.html','utf8').replace('<body>',()=>'<body><script src="sprache.js"></scr'+'ipt>')});fs.existsSync(D+n)?r.fulfill({path:D+n}):r.abort()});
await p.goto('https://f.test/crawl.html');await p.waitForTimeout(1500);await p.evaluate(()=>{S.neu=NEU.id;S.testinfo=1;document.querySelectorAll('#hinweise,#agb,#news,#blatt,#fest,#pushfrage').forEach(e=>e.remove());minispiele()});return p};
const start=async p=>{await p.click('#mg [data-k=f]');await p.waitForTimeout(150)};
const bot=(modus,max,ruck)=>new Promise(fertig=>{const f=document.querySelector('#mg #mnapf').parentElement,log=[],q=()=>document.querySelector('#mg .mk').innerText.replace(/\s+/g,' ');let alt='',t0=performance.now();
 const s=setInterval(()=>{const k=q();if(k!==alt){alt=k;if(log.length<400)log.push(k)}const w=document.querySelector('#mg .mw .card');if(w||performance.now()-t0>max){clearInterval(s);fertig({sek:Math.round((performance.now()-t0)/1000),letzte:log.slice(-1)[0],herzen:[...new Set(log.map(x=>(x.match(/❤️/g)||[]).length))],ende:w?w.innerText.replace(/\s+/g,' ').slice(0,130):'laeuft'});return}
  if(ruck){const e=performance.now()+ruck;while(performance.now()<e);}
  if(modus==='nichts')return;const R=f.getBoundingClientRect(),E=[...f.querySelectorAll('.a')].filter(e=>e.id!=='mnapf'&&!/💔|💥/.test(e.textContent)).map(e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2-R.x,y:r.y+r.height/2-R.y,b:/💣|👟/.test(e.textContent)}}),ny=R.height-82,g=E.filter(e=>!e.b&&e.y<ny+20).sort((a,c)=>c.y-a.y)[0],X=E.filter(e=>e.b&&e.y>ny-190&&e.y<ny+30);
  let z=g?g.x:R.width/2;const o=[0,15,-15,30,-30,45,-45,55,-55].map(d=>z+d).find(y=>X.every(e=>Math.abs(e.x-y)>70));if(o!==undefined)z=o;else z=[...Array(16)].map((_,i)=>56+i*(R.width-112)/15).sort((a,c)=>Math.min(...X.map(e=>Math.abs(e.x-c)))-Math.min(...X.map(e=>Math.abs(e.x-a))))[0];
  f.dispatchEvent(new PointerEvent('pointermove',{clientX:R.x+z,bubbles:true}))},40)});
let p=await auf('de');await start(p);await p.screenshot({path:'/tmp/f0.png'});await p.click('#mg [data-los]');
setTimeout(()=>p.screenshot({path:'/tmp/f1.png'}).catch(()=>{}),3900);
console.log('nichts tun:',await p.evaluate(`(${bot})('nichts',40000,0)`));await p.waitForTimeout(200);await p.screenshot({path:'/tmp/f2.png'});
console.log('gespielt gesperrt:',await p.evaluate(()=>!!S.mg.f));
await Promise.all([1,2,3,4].map(async i=>{const p=await auf(['de','pl','uk','en'][i-1]);await start(p);await p.screenshot({path:'/tmp/fs'+i+'.png'});await p.click('#mg [data-los]');console.log('Bot',i,await p.evaluate(`(${bot})('bot',150000,${i>2?90:0})`))}));
await b.close()})()
