// Fragt die laufende App im nachgestellten Handy aus. Gastkonto wird gleich wieder geloescht. Keine Adressen ausgeben.
import fs from 'fs'; import { execSync as sh } from 'child_process';
const warte = ms => new Promise(r => setTimeout(r, ms));
let ziel; for (let i = 0; i < 40 && !ziel; i++) { try { const s = sh('adb shell cat /proc/net/unix').toString().match(/@(webview_devtools_remote_\d+)/); if (s) { sh('adb forward tcp:9333 localabstract:' + s[1]); ziel = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page' && /index\.html/.test(x.url)); } } catch {} if (!ziel) await warte(3000); }
if (!ziel) { fs.writeFileSync('probe.txt', 'Seite nicht gefunden'); process.exit(0); }
const ws = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let nr = 0; const offen = {}, fehler = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) offen[d.id]?.(d); else if (d.method === 'Runtime.exceptionThrown') fehler.push(String(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).slice(0, 200)); };
const ruf = (method, params = {}) => new Promise(r => { offen[++nr] = r; ws.send(JSON.stringify({ id: nr, method, params })); });
await ruf('Runtime.enable'); await warte(8000);
const code = `(async()=>{const t0=Date.now();while(Date.now()-t0<90000&&(typeof IMG==='undefined'||document.readyState!=='complete'))await new Promise(r=>setTimeout(r,500));
const z=(p,n)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('zu langsam '+n)),30000))]);
const o={titel:document.title,login:!!document.querySelector('#login'),firebase:typeof firebase,browser:(navigator.userAgent.match(/Chrome\\/(\\d+)/)||[])[1],bruecke:!!window.PfotaniaApp&&PfotaniaApp.bereit(),recht:window.PfotaniaApp&&PfotaniaApp.recht()};
o.bild=await new Promise(r=>{const i=new Image();i.onload=()=>r('ok '+i.width);i.onerror=()=>r('fehlt');i.src=IMG.falt});
try{const P=firebase.initializeApp(FIREBASE_CONFIG,'probe'+Date.now()),u=(await z(P.auth().signInAnonymously(),'Anmeldung')).user;o.anmeldung='ok';try{await z(P.firestore().doc('data/users/'+u.uid+'/probe').get(),'Datenbank');o.datenbank='ok'}catch(e){o.datenbank=e.code||e.message}await z(u.delete(),'Loeschen');o.geloescht=true}catch(e){o.fehler=e.code||e.message}
if(o.bruecke){const alt=window.appMeldung;o.mitteilungsadresse=await z(new Promise(r=>{window.appMeldung=(a,w)=>{if(a==='adresse')r(w?'bekommen':'leer')};PfotaniaApp.adresse()}),'Adresse').catch(e=>e.message);window.appMeldung=alt}
return JSON.stringify(o)})()`;
const e = await ruf('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
// Kaufen ist ausgeschaltet. Hier nur: Bruecke da, ohne Google Play kein Absturz, sondern eine Meldung. Danach die Zurueck-Geste.
const js = async x => (await ruf('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result?.result?.value;
const kauf = await js(`(async()=>{const o={bruecke:typeof PfotaniaKauf,an:!!window.KAUF_AN};window.kaufMeldung=m=>{o.meldung=m.art};window.kaufPreise=m=>{o.preise=m};PfotaniaKauf.start('probe');await new Promise(r=>setTimeout(r,4000));PfotaniaKauf.kaufen('lk50','probe','');for(let i=0;i<40&&!o.meldung;i++)await new Promise(r=>setTimeout(r,500));return JSON.stringify(o)})()`);
const vorn = () => /de\.pfotania\.app/.test(sh('adb shell dumpsys activity activities | grep -E "topResumedActivity|ResumedActivity" | head -1').toString());
await js(`window.ZR=[];window.ZALT=wischZurueck;window.wischZurueck=()=>{ZR.push(1);return ZR.length<2};1`);
sh('adb shell input keyevent 4'); await warte(1500); const z1 = { imSpielZurueck: await js('ZR.length'), nochVorn: vorn() };
sh('adb shell input keyevent 4'); await warte(2000); const z2 = { danachVorn: vorn(), laeuftNoch: !!sh('adb shell pidof de.pfotania.app || true').toString().trim() };
sh('adb shell am start -n de.pfotania.app/de.haustierstall.app.MainActivity'); await warte(2500);
await js(`location.href='impressum.html'`); await warte(2500); const s1 = await js('location.pathname'); sh('adb shell input keyevent 4'); await warte(6000);
const z3 = { seite: s1, zurueckAuf: await js('location.pathname') };
fs.writeFileSync('probe.txt', (e.result?.result?.value || JSON.stringify(e).slice(0, 500)) + ' Kauf: ' + kauf + ' Zurueck: ' + JSON.stringify({ ...z1, ...z2, ...z3 }) + ' Fehler: ' + JSON.stringify(fehler)); process.exit(0);
