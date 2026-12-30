const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch();
const base=process.argv[2]||'/home/claude/haustierstall/docs/';const p=await b.newPage({viewport:{width:360,height:740}}),er=new Map();let wo='start';
const merk=(m)=>{if(!er.has(m)){er.set(m,wo);console.log('FUND',m.slice(0,200),'@',wo)}};p.on('pageerror',e=>merk('PAGEERROR '+e.message));p.on('console',m=>{if(m.type()=='error'&&!/ERR_|Failed to load/.test(m.text()))merk('CONSOLE '+m.text())});p.on('dialog',d=>d.dismiss());
await p.route(/^https?:/,r=>r.abort());
let h=fs.readFileSync(base+'index.html','utf8').replace(/<script src=[^>]*><\/script>/g,'');
let shots=fs.readFileSync('video/shots.js','utf8');const stub=shots.slice(shots.indexOf('const stub=`')+12,shots.indexOf('</script>`;')+9).replace("pets[1].kids=","pets[3].born=n-20*3600e3*30;pets[5].born=n-1e3;pets[6].preg={t:n+36e5,n:3,mb:'zwerg',pb:'zwerg',pn:'X',pc:'#ffffff',fg:[W,W,W]};pets[1].kids=");
for(const f of ['chat.js','recht.js','hilfe.js'])h+=`<script>${fs.readFileSync(base+f,'utf8')}</script>`;
fs.writeFileSync('crawl.html',h.replace('<body>',()=>'<body>'+stub+'<script>'+fs.readFileSync(base+'pfotania-deko.js','utf8')+'\n'+fs.readFileSync(base+'schmuck.js','utf8')+'</scr'+'ipt>'));
await b.close()})()