// Veroeffentlicht die Datenbank-Regeln, aber nur wenn die jetzigen Regeln genau dem bekannten Stand entsprechen.
// Protokolle und Hinweise sind oeffentlich.
import admin from 'firebase-admin';
import { getSecurityRules } from 'firebase-admin/security-rules';
import fs from 'fs';
const sag = t => console.log('::notice::' + t);
const kern = s => s.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, '');
const lies = f => fs.readFileSync(f, 'utf8');
try {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const rules = getSecurityRules();
  const [wunsch] = lies('regeln-start').trim().split(/\s+/);
  const alt = lies('regeln-alt.rules'), neu = lies('../firestore.rules');
  const [ziel, erwartet] = wunsch === 'zurueck' ? [alt, neu] : [neu, alt];
  const jetzt = async () => (await rules.getFirestoreRuleset()).source.map(f => f.content).join('\n');
  const vorher = await rules.getFirestoreRuleset(), inhalt = vorher.source.map(f => f.content).join('\n');
  if (kern(inhalt) === kern(ziel)) sag('Schon veroeffentlicht, nichts zu tun.');
  else if (kern(inhalt) !== kern(erwartet)) { sag('ABGEBROCHEN: Die Regeln in der Datenbank weichen von der Kopie ab. Nichts geaendert.'); process.exit(2); }
  else {
    await rules.releaseFirestoreRulesetFromSource(ziel);
    sag(kern(await jetzt()) === kern(ziel) ? 'Veroeffentlicht und nachgeprueft. Vorheriger Regelsatz: ' + vorher.name : 'Veroeffentlicht, Nachpruefung weicht ab.');
  }
} catch (e) { sag('Fehlgeschlagen. Fehlercode: ' + (e.code || e.name)); process.exit(1); }
