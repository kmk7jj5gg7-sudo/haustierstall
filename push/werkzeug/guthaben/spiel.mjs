import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire(import.meta.url)(process.env.PW+'/playwright');import {srv,stand} from './srv.mjs';
await new Promise(o=>srv.listen(443,o));let f=0;const soll=(n,ok,z='')=>{console.log(ok?'ok    ':'FALSCH',n,z);if(!ok)f++};const W=n=>new Promise(o=>setTimeout(o,n));
const pr=await fetch('http://127.0.0.1:8199/emulator/v1/projects/demo-pf:securityRules',{method:'PUT',body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:fs.readFileSync('/home/claude/guthaben/neu/firestore.rules','utf8')}]}})});soll('Regeln geladen',pr.ok);
const kopf={authorization:'Bearer owner','content-type':'application/json'},R='http://127.0.0.1:8199/v1/projects/demo-pf/databases/(default)/documents/';
const db=async p=>{const r=await fetch(R+p,{headers:kopf});return r.ok?(await r.json()).fields:null},n=async u=>{const d=await db('lk/'+u);return d?+d.n.integerValue:null};
stand.ordner='/home/claude/guthaben/neu/docs/';
const b=await chromium.launch({args:['--host-resolver-rules=MAP * 127.0.0.1','--no-proxy-server','--ignore-certificate-errors']});const fehl=[];
const neu=async()=>{const c=await b.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844}}),p=await c.newPage();p.on('pageerror',e=>fehl.push(e.message.slice(0,200)));return p};
const auf=async p=>{await p.goto('https://pf.test/');await p.waitForFunction(()=>document.getElementById('login')?.querySelector('button')||(typeof SYNC!=='undefined'&&SYNC),null,{timeout:25000})};
const an=p=>p.waitForFunction(()=>typeof SYNC!=='undefined'&&SYNC&&firebase.auth().currentUser,null,{timeout:25000});const tr=p=>p.evaluate(()=>({t:S.treats,q:(S.lkq||[]).length,uid:UID}));
const M=Date.now();const p=await neu();await auf(p);await p.click('#g2');await p.fill('#lm','lk'+M+'@test.de');await p.fill('#lp','geheim12');await p.click('#l2');await an(p);await W(3000);
let s=await tr(p);const u=s.uid;soll('Start mit 0',s.t===0&&await n(u)===0,JSON.stringify(s));
await p.evaluate(()=>{lkGut('stufe_1',10);save()});s=await tr(p);soll('Gutschrift sofort sichtbar',s.t===10);await W(2000);soll('gebucht',await n(u)===10&&(await tr(p)).q===0);
await p.evaluate(()=>{lkGut('stufe_1',10);save()});await W(2000);s=await tr(p);soll('gleiche Belohnung zweimal verfällt',s.t===10&&await n(u)===10,JSON.stringify(s));
await p.evaluate(()=>{lkGut('einl_3',50);lkGut('einl_1',20);S.treats-=40;save()});s=await tr(p);soll('mehrere Schritte sofort sichtbar',s.t===40,s.t);await W(3000);s=await tr(p);soll('mehrere Schritte gebucht',await n(u)===40&&s.q===0,JSON.stringify(s));
await p.evaluate(()=>{S.treats=99999;save()});await W(1500);s=await tr(p);soll('Schummeln über die Anzeige bringt nichts',s.t===40&&await n(u)===40,s.t);
await p.evaluate(()=>{lkGut('kauf_1',500);save()});await W(2500);s=await tr(p);soll('erfundene Gutschrift verfällt',s.t===40&&s.q===0&&await n(u)===40,JSON.stringify(s));
await p.evaluate(()=>{S.treats-=15;save()});await W(200);await auf(p);await an(p);await W(3500);s=await tr(p);soll('Neu laden mitten im Bezahlen: genau einmal abgezogen',s.t===25&&await n(u)===25,JSON.stringify(s));
await p.context().setOffline(true);await p.evaluate(()=>{S.treats-=5;save()});await W(1500);soll('ohne Internet sichtbar',(await tr(p)).t===20);await p.context().setOffline(false);await W(22000);s=await tr(p);soll('ohne Internet ausgegeben, später gebucht',await n(u)===20&&s.t===20&&s.q===0,JSON.stringify(s));
// Kauf: der Server schreibt gut, waehrend das Spiel offen ist
await fetch(R+'lk/'+u+'?updateMask.fieldPaths=n&updateMask.fieldPaths=a',{method:'PATCH',headers:kopf,body:JSON.stringify({fields:{n:{integerValue:'220'},a:{stringValue:'server'}}})});await W(1500);s=await tr(p);soll('Gutschrift vom Server erscheint von selbst',s.t===220,s.t);
// Geschenk vom Betreiber
await fetch(R+'gifts?documentId=AbCdEf1234567890'+M,{method:'POST',headers:kopf,body:JSON.stringify({fields:{to:{stringValue:u},coins:{integerValue:'5'},treats:{integerValue:'30'},t:{integerValue:'1'}}})});await p.evaluate(()=>{S.pname='Lola';S.plock=1;save()});await W(5000);s=await tr(p);soll('Geschenk vom Betreiber',s.t===250&&await n(u)===250&&!await db('gifts/AbCdEf1234567890'+M),JSON.stringify(s));
// zweites Handy
const q=await neu();await auf(q);await q.click('#g2');await q.fill('#lm','lk'+M+'@test.de');await q.fill('#lp','geheim12');await q.click('#l1');await an(q);await W(3000);soll('zweites Handy hat gleichen Stand',(await tr(q)).t===250);
await q.evaluate(()=>{S.treats-=100;save()});await W(3000);soll('erstes Handy sieht die Ausgabe',(await tr(p)).t===150&&await n(u)===150,(await tr(p)).t);
// echte Knoepfe: Stufe steigt, Rahmen kaufen
await p.evaluate(()=>{S.zpA=1;S.zp=70;S.zs=1;save()});await W(6000);s=await tr(p);soll('Neue Züchter-Stufe gibt 10',s.t===160&&await n(u)===160,s.t);
// Gast wird Konto
const g=await neu();await auf(g);await g.click('#g1');await an(g);await W(2500);const gu=(await tr(g)).uid;await g.evaluate(()=>{lkGut('stufe_1',10);save()});await W(2500);await g.evaluate(m=>kontoSichern('gl'+m+'@test.de','geheim12'),M);await W(1500);soll('Gast behält Leckerlis',(await tr(g)).t===10&&await n(gu)===10);
console.log('Seitenfehler:',[...new Set(fehl)].join('\n')||'keine');console.log('FEHLER',f);await b.close();process.exit(f?1:0)
