// Seiten mit den neuen Tieren
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),D='/home/claude/haustierstall/docs/',p=await b.newPage({viewport:{width:375,height:1500}}),er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('**/*',r=>{const n=decodeURIComponent(new URL(r.request().url()).pathname.slice(1)),f=n==='crawl.html'?'/home/claude/probe/crawl.html':D+n;fs.existsSync(f)?r.fulfill({path:f,contentType:n.endsWith('html')?'text/html; charset=utf-8':undefined}):r.abort()});
await p.goto('https://f.test/crawl.html');await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>{const alt=JSON.stringify(S.fd),n=JSON.stringify(fd());S.pets=S.pets.slice(0,2);['horse','horse','pig','pig','cat','dog'].forEach((t,i)=>S.pets.push({id:S.nid++,type:t,breed:['arab','shet','edel','shs','rex','peki'][i],name:T[t].n+' '+i,...look(null,false,t),sex:i%2?'m':'w',pts:3,care:10,bowl:1,toy:1,born:Date.now()-90*864e5,done:{},mat:0,cool:0,kids:[],sauber:Date.now(),dr:i==0?'gold':i==2?'herzen':null,ds:i==0?'gold':null,hg:i==1?'wiese':null}));save();return [alt,n,JSON.stringify(KLASSEN())]}));
for(const t of ['Zum Stall','Los geht']){await p.waitForTimeout(900);await p.evaluate(t=>[...document.querySelectorAll('button')].filter(b=>b.textContent.includes(t)).forEach(b=>b.click()),t)}await p.evaluate(()=>{seite('food')});await p.waitForTimeout(900);await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.textContent.includes('Los geht')).forEach(b=>b.click()));
const bild=async(n,f)=>{await p.evaluate(()=>{const x=document.querySelector('#mg .mk button');const w=document.querySelector('#mg');if(w)w.style.display='none'});await p.evaluate(()=>document.querySelectorAll('#blatt,.tierkarte').forEach(e=>e.remove()));await p.evaluate(f);if(/^(mini|sort)$/.test(n))await p.evaluate(()=>{document.querySelector('#mg').style.display=''});await p.waitForTimeout(700);await p.evaluate(()=>[...document.body.children].forEach(e=>{if(/eingezogen|Was ist neu\?|Fellnest heißt/.test(e.textContent)&&getComputedStyle(e).position==='fixed')e.remove();if(getComputedStyle(e).position==='fixed'&&!e.textContent.trim()&&!e.querySelector('img,svg'))e.style.display='none'}));await p.screenshot({path:'n2_'+n+'.png'})};
await bild('stall',`tab='stall';nav2('stall');render();scrollTo(0,0)`);
await bild('laden',`nav2('shop');seite('food')`);
await bild('geraet',`nav2('shop');seite('gear')`);
await bild('zoo',`nav2('shop');seite('new')`);
await bild('turnier',`nav2('show');[...document.querySelectorAll('#m button,#m [onclick]')].find(e=>/^Ausstellung/.test(e.innerText.trim())||/Ausstellung/.test(e.innerText)).click();ttype='horse';render()`);
await bild('mini',`minispiele();document.querySelector('#mg [data-k=f]').click()`);
await bild('sort',`if(document.querySelector('#mg .mw [data-zu]'))0;liste_=1;S.mg=null;[...document.querySelectorAll('#mg .mw')].forEach(e=>e.remove());document.querySelector('#mg [data-k=s]').click();document.querySelector('#mg [data-los]').click()`);
await bild('info',`S2.tierinfo()`);
await bild('wunsch',`S.wunsch=null;S2.gestalten();document.querySelector('#blatt [data-f=type][data-v=pig]').click()`);
await bild('album',`nav2('stall');seite('album')`);
console.log(er, await p.evaluate(()=>Object.keys(window).filter(k=>/^S2$|nav2|seite/.test(k))));await b.close()})()
