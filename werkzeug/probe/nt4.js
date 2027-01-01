// Zucht mit neuen Tieren durchrechnen
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),D='/home/claude/haustierstall/docs/',p=await b.newPage({viewport:{width:375,height:800}}),er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('**/*',r=>{const n=decodeURIComponent(new URL(r.request().url()).pathname.slice(1)),f=n==='crawl.html'?'/home/claude/probe/crawl.html':D+n;fs.existsSync(f)?r.fulfill({path:f,contentType:n.endsWith('html')?'text/html; charset=utf-8':undefined}):r.abort()});
await p.goto('https://f.test/crawl.html');await p.waitForTimeout(1500);
console.log(JSON.stringify(await p.evaluate(()=>{const o={fehler:[]};
 for(const t in SHOP){for(const x of [...SHOP[t],...MIX[t]])for(const q of [x,'b:'+x]){const k=q[1]===':'?bk(pic(x)):pic(x);if(!IMG[k]||!MASK[k]||!ANKER[k]||!ORTE[k]||!SEITEN_V[k]||!SITZ[k])o.fehler.push([t,q,k]);if(parts(x).length>1&&parts(x).includes(k.replace('b:','')))o.fehler.push(['kein eigenes Bild',t,x])}
  o[t]=SHOP[t].length+'/'+new Set(MIX[t].map(KEY)).size}
 const alle=b=>[...SHOP[b],...MIX[b]];let z={};
 for(const t of ['pig','horse','dog','cat']){const A=alle(t),n={};for(let i=0;i<20000;i++){const m=pk(A),f=pk(A),k=cross(t,m,f);if(!vb(t,k)||vb(t,k)!==k)o.fehler.push(['cross',t,m,f,k]);const u=new Set([...parts(m),...parts(f)]);if(!parts(k).every(x=>u.has(x)))o.fehler.push(['fremd',m,f,k]);n[KEY(k)]=1}z[t]=Object.keys(n).length+' von '+new Set(A.map(KEY)).size}
 o.kinder=z;const wurf={};
 for(const t of ['pig','horse'])for(let i=0;i<300;i++){S.pets=[];const B=Date.now()-90*864e5,mk=(sex)=>({id:S.nid++,type:t,breed:pk(alle(t)),name:'E'+sex,...look(null,false,t),sex,pts:0,care:10,bowl:1,toy:1,born:B,done:{},mat:0,cool:0,vn:0,mok:true,kids:[],ps:1+i});const m=mk('w'),f=mk('m');S.pets.push(m,f);S.sel=m.id;S.money=999;mate(m.id);
   if(!m.preg){o.fehler.push(['nicht traechtig',t]);break}const d=Math.round((m.preg.t-Date.now())/864e5),w=wurf[t]||(wurf[t]={tage:{},n:{},farben:{}});w.tage[d]=1+(w.tage[d]||0);w.n[m.preg.n]=1+(w.n[m.preg.n]||0);
   const k=kidLook(m,m.preg);k.g.forEach(c=>{w.farben[CN[c]||c]=1+(w.farben[CN[c]||c]||0)})}
 o.wurf=wurf;const st={};for(let i=0;i<4000;i++){const q=startTest=Object.keys(T);}
 o.leben=Object.keys(T).map(t=>[t,lifeM({type:t,care:10})/12]);o.stall=Object.keys(T).length;return o}),null,1).slice(0,3500),er);await b.close()})()
