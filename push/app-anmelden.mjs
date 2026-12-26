// Traegt die Android-App einmal in Firebase ein und legt ihre (oeffentlichen) Kennungen in der App ab. Von Arthur am 26.12.2026 erlaubt.
import admin from 'firebase-admin';
import fs from 'fs';
const sag = t => console.log('::notice::' + t), PAKET = 'de.pfotania.app';
try {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const pm = admin.projectManagement(), namen = await Promise.all((await pm.listAndroidApps()).map(async a => [a, (await a.getMetadata()).packageName]));
  let app = (namen.find(([, n]) => n === PAKET) || [])[0];
  if (app) sag('App war schon angemeldet.'); else { app = await pm.createAndroidApp(PAKET, 'Pfotania'); sag('App angemeldet.'); }
  let k; for (let i = 0; i < 6; i++) { try { k = JSON.parse(await app.getConfig()); break; } catch (e) { if (i === 5) throw e; await new Promise(r => setTimeout(r, 5000)); } }
  const c = k.client.find(c => c.client_info.android_client_info.package_name === PAKET), e = s => String(s).replace(/[^\w:.-]/g, '');
  fs.writeFileSync('../app/src/main/res/values/firebase.xml', `<resources>
    <string name="google_app_id" translatable="false">${e(c.client_info.mobilesdk_app_id)}</string>
    <string name="gcm_defaultSenderId" translatable="false">${e(k.project_info.project_number)}</string>
    <string name="google_api_key" translatable="false">${e(c.api_key[0].current_key)}</string>
    <string name="project_id" translatable="false">${e(k.project_info.project_id)}</string>
</resources>
`);
  sag('Kennungen abgelegt.');
} catch (e) { sag('Fehlgeschlagen. Fehlercode: ' + String(e.code || e.name).replace(/[^\w/-]/g, '')); process.exit(1); }
