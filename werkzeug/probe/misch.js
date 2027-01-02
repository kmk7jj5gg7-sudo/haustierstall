const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),D='/home/claude/haustierstall/docs/',p=await b.newPage({viewport:{width:1500,height:1000}}),er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('**/*',r=>{const n=decodeURIComponent(new URL(r.request().url()).pathname.slice(1)),f=n==='crawl.html'?'/home/claude/probe/crawl.html':D+n;fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:n.endsWith('html')?'text/html; charset=utf-8':undefined}):r.abort()});
await p.goto('https://f.test/crawl.html');await p.waitForTimeout(1200);
const r=await p.evaluate(()=>{const o={},rs={cat:['siam','perser','mainecoon','falt','rex','birma'],dog:['dog','dackel','mops','chi','neu','jack','peki']};
 for(const t in rs){const R=rs[t],hat=new Set(MIX[t].map(k=>k.split(/[+,]/).sort().join('+'))),f={};for(let m=1;m<1<<R.length;m++){const k=R.filter((_,i)=>m>>i&1).sort();if(k.length<2)continue;if(!hat.has(k.join('+')))f[k.length]=(f[k.length]||0)+1}o[t]=f}
 const neu=MIX.cat.concat(MIX.dog).filter(k=>/peki|birma|rex/.test(k));o.namen=neu.map(k=>bname(/peki/.test(k)?'dog':'cat',k));o.ohne=neu.filter(k=>!IMG[k]||!IMG['b:'+k]||!MASK[k]||!ANKER[k]||!ORTE[k]||!SEITEN_V[k]);return o});
console.log(JSON.stringify(r,null,0),er);await b.close()})()
