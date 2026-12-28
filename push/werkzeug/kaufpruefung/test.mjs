import http from 'http';import crypto from 'crypto';import fs from 'fs';import {Miniflare} from 'miniflare';import {appleKennung} from './worker.js';
let f=0;const soll=(n,ok,z='')=>{console.log(ok?'ok    ':'FALSCH',n,ok?'':JSON.stringify(z));if(!ok)f++};
const P='kauf'+Date.now().toString(36),rsa=()=>crypto.generateKeyPairSync('rsa',{modulusLength:2048}),ec=crypto.generateKeyPairSync('ec',{namedCurve:'P-256'});
const fb=rsa(),falsch=rsa(),sa=rsa(),pem=k=>k.privateKey.export({type:'pkcs8',format:'pem'}),b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=(k,h,d)=>{const s=b(h)+'.'+b(d);return s+'.'+crypto.sign('RSA-SHA256',Buffer.from(s),k.privateKey).toString('base64url')};
const N=()=>Math.floor(Date.now()/1000);const ausweis=(u,x={},k=fb,h={})=>jwt(k,{alg:'RS256',kid:'k1',...h},{aud:P,iss:'https://securetoken.google.com/'+P,sub:u,iat:N()-5,exp:N()+3000,...x});
const A='annaannaanna1',M='miamiamiamia1',T='testertester1';
const G={},AP={},AT={};let voided=[],verbraucht=[],playAus=false,verbrauchAus=false;
const kaufG=(u,w,x={},o={})=>({productLineItem:[{productId:w,productOfferDetails:{quantity:1,consumptionState:'CONSUMPTION_STATE_YET_TO_BE_CONSUMED',...o}}],purchaseStateContext:{purchaseState:'PURCHASED'},orderId:'GPA.1',obfuscatedExternalAccountId:u,regionCode:'DE',...x});
const kaufA=async(id,u,w,x={})=>({transactionId:id,bundleId:'de.gossmann.pfotania',productId:w,quantity:1,environment:'Production',storefront:'DEU',appAccountToken:await appleKennung(u),...x});
const srv=http.createServer(async(q,r)=>{let body='';for await(const c of q)body+=c;const j=(s,o)=>{r.writeHead(s,{'content-type':'application/json'});r.end(JSON.stringify(o))},u=q.url;
 if(u==='/jwk')return j(200,{keys:[{...fb.publicKey.export({format:'jwk'}),kid:'k1',alg:'RS256'}]});
 if(u==='/token'){const a=new URLSearchParams(body).get('assertion').split('.');const ok=crypto.verify('RSA-SHA256',Buffer.from(a[0]+'.'+a[1]),sa.publicKey,Buffer.from(a[2],'base64url'));return ok?j(200,{access_token:'owner'}):j(401,{})}
 if(u.startsWith('/androidpublisher/v3/applications/de.pfotania.app/purchases/voidedpurchases?startTime='))return j(200,{voidedPurchases:voided.map(purchaseToken=>({purchaseToken}))});
 let m;if(m=u.match(/^\/androidpublisher\/v3\/applications\/de\.pfotania\.app\/purchases\/(productsv2|products\/[^/]+)\/tokens\/([^:]+)(:consume)?$/)){if(q.headers.authorization!=='Bearer owner')return j(401,{});if(playAus)return j(500,{});if(m[3]){if(verbrauchAus)return j(500,{});verbraucht.push(m[2]);G[m[2]].productLineItem[0].productOfferDetails.consumptionState='CONSUMPTION_STATE_CONSUMED';return j(200,{})}return G[m[2]]?j(200,G[m[2]]):j(404,{})}
 if(m=u.match(/^\/(echt|probe)\/inApps\/v1\/transactions\/(\d+)$/)){const a=(q.headers.authorization||'').slice(7).split('.');const ok=crypto.verify('sha256',Buffer.from(a[0]+'.'+a[1]),{key:ec.publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(a[2],'base64url')),d=JSON.parse(Buffer.from(a[1],'base64url'));if(!ok||d.bid!=='de.gossmann.pfotania'||d.aud!=='appstoreconnect-v1')return j(401,{});const x=(m[1]==='echt'?AP:AT)[m[2]];return x?j(200,{signedTransactionInfo:'x.'+b(x)+'.y'}):j(404,{errorCode:4040010})}
 j(404,{})}).listen(8300);
const L='http://127.0.0.1:8300',DB='http://127.0.0.1:8199';
const mf=new Miniflare({modules:true,scriptPath:'worker.js',compatibilityDate:'2026-01-01',bindings:{FIREBASE_PROJEKT:P,APP_ANDROID:'de.pfotania.app',APP_IPHONE:'de.gossmann.pfotania',FIREBASE_KONTO:JSON.stringify({client_email:'x@y',private_key:pem(sa)}),APPLE_KEY:pem(ec),APPLE_KEY_ID:'K',APPLE_ISSUER:'I',JWK_URL:L+'/jwk',TOKEN_URL:L+'/token',PLAY_URL:L,APPLE_URL:L+'/echt',APPLE_TEST_URL:L+'/probe',DB_URL:DB}});
const ruf=async(t,o)=>{const r=await mf.dispatchFetch('https://x.dev/kauf',{method:'POST',headers:{authorization:'Bearer '+t},body:typeof o==='string'?o:JSON.stringify(o)});return{s:r.status,...await r.json()}};
const D=DB+'/v1/projects/'+P+'/databases/(default)/documents/',H={authorization:'Bearer owner','content-type':'application/json'};
const n=async u=>{const r=await fetch(D+'lk/'+u,{headers:H});return r.ok?+(await r.json()).fields.n.integerValue:0},setze=(p,o)=>fetch(D+p,{method:'PATCH',headers:H,body:JSON.stringify({fields:o})});
const g=t=>({store:'google',token:t}),a=i=>({store:'apple',id:i});let r;
await setze('tester/'+T,{t:{integerValue:'1'}});await setze('lk/'+M,{n:{integerValue:'7'},a:{stringValue:'stufe_1'}});
G.googletoken01=kaufG(A,'lk200');r=await ruf(ausweis(A),g('googletoken01'));soll('Google: 200 gutgeschrieben und verbraucht',r.ok&&r.neu&&r.fertig&&await n(A)===200&&verbraucht.length===1,r);
r=await ruf(ausweis(A),g('googletoken01'));soll('gleicher Beleg nochmal: keine zweite Gutschrift',r.ok&&!r.neu&&await n(A)===200,r);
G.googletoken02=kaufG(M,'lk50');r=await ruf(ausweis(M),g('googletoken02'));soll('vorhandener Stand bleibt erhalten (7+50)',r.ok&&await n(M)===57,await n(M));
r=await ruf(ausweis(M),g('googletoken01'));soll('fremder Beleg',!r.ok&&r.grund==='anderes-konto'&&await n(M)===57,r);
G.googletoken03=kaufG(A,'lk800',{purchaseStateContext:{purchaseState:'PENDING'}});r=await ruf(ausweis(A),g('googletoken03'));soll('noch nicht bezahlt: später',r.s===503&&r.grund==='ausstehend',r);G.googletoken03.purchaseStateContext.purchaseState='PURCHASED';r=await ruf(ausweis(A),g('googletoken03'));soll('danach bezahlt: 800',r.ok&&await n(A)===1000,r);
G.googletoken04=kaufG(A,'lk800',{purchaseStateContext:{purchaseState:'CANCELLED'}});r=await ruf(ausweis(A),g('googletoken04'));soll('storniert',r.grund==='storniert',r);
r=await ruf(ausweis(A),g('erfundenertoken'));soll('erfundener Beleg',r.s===400&&!r.ok,r);
G.googletoken05=kaufG(A,'lk9999');r=await ruf(ausweis(A),g('googletoken05'));soll('unbekannte Ware',r.grund==='ware',r);G.googletoken15=kaufG(A,'constructor');r=await ruf(ausweis(A),g('googletoken15'));soll('Ware „constructor“',r.grund==='ware',r);
G.googletoken06=kaufG(A,'lk50',{},{quantity:3});r=await ruf(ausweis(A),g('googletoken06'));soll('drei Pakete auf einmal',r.b===150&&await n(A)===1150,r);
G.googletoken07=kaufG(A,'lk800',{testPurchaseContext:{}});r=await ruf(ausweis(A),g('googletoken07'));soll('Testkauf ohne Tester-Abzeichen',r.grund==='nur-tester'&&await n(A)===1150,r);
G.googletoken08=kaufG(T,'lk400',{testPurchaseContext:{}});r=await ruf(ausweis(T),g('googletoken08'));soll('Testkauf mit Tester-Abzeichen',r.ok&&await n(T)===400,r);
verbrauchAus=true;G.googletoken09=kaufG(A,'lk50');r=await ruf(ausweis(A),g('googletoken09'));const vor=await n(A);verbrauchAus=false;const r2=await ruf(ausweis(A),g('googletoken09'));soll('Verbrauchen klappt erst beim zweiten Mal, eine Gutschrift',r.ok&&!r.fertig&&r2.fertig&&!r2.neu&&vor===1200&&await n(A)===1200,[r,r2]);
playAus=true;G.googletoken10=kaufG(A,'lk50');r=await ruf(ausweis(A),g('googletoken10'));soll('Google nicht erreichbar: später',r.s===503&&r.spaeter,r);playAus=false;
const viele=await Promise.all(Array.from({length:12},()=>ruf(ausweis(A),g('googletoken10'))));soll('12-mal gleichzeitig: genau eine Gutschrift',viele.filter(x=>x.ok&&x.neu).length===1&&await n(A)===1250,[viele.map(x=>x.s+''+x.neu),await n(A)]);
AP['100000001']=await kaufA('100000001',A,'lk400');r=await ruf(ausweis(A),a('100000001'));soll('Apple: 400',r.ok&&await n(A)===1650,r);r=await ruf(ausweis(A),a('100000001'));soll('Apple nochmal',r.ok&&!r.neu&&await n(A)===1650,r);
r=await ruf(ausweis(M),a('100000001'));soll('Apple fremder Beleg',r.grund==='anderes-konto',r);
AP['100000002']=await kaufA('100000002',A,'lk400',{revocationDate:1});r=await ruf(ausweis(A),a('100000002'));soll('Apple erstattet',r.grund==='storniert',r);
AP['100000003']=await kaufA('100000003',A,'lk400',{bundleId:'andere.app'});r=await ruf(ausweis(A),a('100000003'));soll('Apple andere App',r.grund==='andere-app',r);
AT['200000001']=await kaufA('200000001',T,'lk50',{environment:'Sandbox'});r=await ruf(ausweis(T),a('200000001'));soll('Apple-Prüfer kauft in der Testumgebung',r.ok&&await n(T)===450,r);
AT['200000002']=await kaufA('200000002',A,'lk800',{environment:'Sandbox'});r=await ruf(ausweis(A),a('200000002'));soll('Apple-Testkauf ohne Abzeichen',r.grund==='nur-tester',r);
r=await ruf(ausweis(A),a('300000001'));soll('Apple kennt den Kauf noch nicht: später',r.s===503,r);r=await ruf(ausweis(A),a('1/../../x'));soll('Apple Pfad-Trick',r.grund==='beleg',r);r=await ruf(ausweis(A),g('x/../../../y:consume'));soll('Google Pfad-Trick',r.grund==='beleg',r);
for(const [t,x] of [['falscher Schlüssel',ausweis(A,{},falsch)],['abgelaufen',ausweis(A,{exp:N()-10})],['anderes Projekt',ausweis(A,{aud:'x'})],['ohne Unterschrift',b({alg:'none',kid:'k1'})+'.'+b({aud:P,iss:'https://securetoken.google.com/'+P,sub:A,iat:N(),exp:N()+99})+'.'],['unbekannter Schlüssel',ausweis(A,{},fb,{kid:'zz'})],['kein Ausweis','']]){r=await ruf(x,g('googletoken01'));soll('Ausweis: '+t,r.s===401,r)}
r=await ruf(ausweis(A),'{kaputt');soll('kaputte Anfrage',r.s===400,r);r=await ruf(ausweis(A),'null');soll('leere Anfrage',r.s===400,r);r=await ruf(ausweis(A),{store:'x'});soll('unbekannter Store',r.s===400,r);
r=await mf.dispatchFetch('https://x.dev/kauf',{method:'OPTIONS'});soll('Vorabfrage der App',r.status===204&&r.headers.get('access-control-allow-origin')==='*');
// Rueckzahlungen
const R='rueckrueckru1',k=async u=>+(await(await fetch(D+'lk/'+u,{headers:H})).json()).fields.k.integerValue,taeglich=async()=>(await mf.getWorker()).scheduled({cron:'17 4 * * *'}),stand=async(u,n,k)=>{await fetch(D+'lk/'+u+'?updateMask.fieldPaths=n&updateMask.fieldPaths=k',{method:'PATCH',headers:H,body:JSON.stringify({fields:{n:{integerValue:String(n)},k:{integerValue:String(k)}}})})},beleg=async t=>(await(await fetch(D+'kk/google_'+crypto.createHash('sha256').update(t).digest('hex'),{headers:H})).json()).fields.e?.stringValue;
await setze('lk/'+R,{n:{integerValue:'30'},k:{integerValue:'0'}});G.rueckgabe001=kaufG(R,'lk200');await ruf(ausweis(R),g('rueckgabe001'));soll('30 verdiente + 200 gekaufte',await n(R)===230&&await k(R)===200);
voided=['rueckgabe001','fremdertoken'];await taeglich();soll('nichts ausgegeben, Geld zurück: 200 abgezogen, verdiente bleiben',await n(R)===30&&await k(R)===0&&await beleg('rueckgabe001')==='abgezogen',[await n(R),await k(R)]);await taeglich();soll('am nächsten Tag nicht noch einmal',await n(R)===30);
r=await ruf(ausweis(R),g('rueckgabe001'));soll('zurückgezahlter Beleg bringt nichts mehr',await n(R)===30&&!r.neu,r);
G.rueckgabe002=kaufG(R,'lk200');await ruf(ausweis(R),g('rueckgabe002'));await stand(R,199,199);voided=['rueckgabe002'];await taeglich();soll('1 Leckerli ausgegeben: nur vermerkt',await n(R)===199&&await beleg('rueckgabe002')==='angebrochen',[await n(R)]);
AP['400000001']=await kaufA('400000001',R,'lk50');await ruf(ausweis(R),a('400000001'));const meld=async(id,ty='REFUND')=>{const q=await mf.dispatchFetch('https://x.dev/apple',{method:'POST',body:JSON.stringify({signedPayload:'x.'+b({notificationType:ty,data:{signedTransactionInfo:'x.'+b({transactionId:id})+'.y'}})+'.y'})});return q.status};
await meld('400000001');soll('gefälschte Apple-Meldung bewirkt nichts',await n(R)===249);AP['400000001'].revocationDate=1;await meld('400000001');soll('echte Apple-Rückzahlung: 50 abgezogen',await n(R)===199,await n(R));r=await mf.dispatchFetch('https://x.dev/apple',{method:'POST',body:'quatsch'});soll('kaputte Apple-Meldung',r.status===400);
// die veroeffentlichten Spieler-Regeln: Kaufbelege sind fuer Spieler unsichtbar
const rg=fs.readFileSync('/home/claude/guthaben/neu/firestore.rules','utf8');soll('Kaufbelege sieht nur der Betreiber',/match \/kk\/\{id\} \{ allow read: if chef\(\); \}/.test(rg)&&!/match \/\{[a-z]+=\*\*\}/.test(rg));
console.log('Endstand',await n(A),await n(M),await n(T),'FEHLER',f);await mf.dispose();srv.close();process.exit(f?1:0)
