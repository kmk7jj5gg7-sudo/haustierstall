// Holt Spielstaende aus einer Sicherung zurueck. Auftrag steht in push/wiederherstellen-start:
//   kopie=neueste|<Name>   wer=alle|<Kennzahl>   modus=probe|echt
// Kennzahl = die ersten 12 Zeichen von sha256(Zuechtername in Kleinbuchstaben), damit kein Name im oeffentlichen Repo steht.
// Zurueckgeholt werden nur Spielstand und Profil. Geloeschte Konten bleiben geloescht. Protokolle: nur Zahlen.
import admin from 'firebase-admin';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const auftrag = Object.fromEntries(readFileSync(new URL('./wiederherstellen-start', import.meta.url), 'utf8').split(/\s+/).filter((z) => z.includes('=')).map((z) => z.split('=')));
const { kopie = 'neueste', wer = '', modus = 'probe' } = auftrag;
const kennzahl = (n) => createHash('sha256').update(String(n).trim().toLowerCase()).digest('hex').slice(0, 12);
const lies = (d) => (d && typeof d.j === 'string' ? JSON.parse(d.j) : d);
const pack = (alt, neu) => (alt && typeof alt.j === 'string' ? { ...alt, j: JSON.stringify(neu) } : neu);
try {
  if (!wer) throw new Error('wer fehlt');
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const db = admin.firestore();
  const fertig = [];
  for (const ref of await db.collection('sicherung').listDocuments()) if ((await ref.get()).exists) fertig.push(ref.id);
  fertig.sort();
  const name = kopie === 'neueste' ? fertig.at(-1) : fertig.find((n) => n === kopie);
  if (!name) { console.log('Keine passende Kopie. Vorhanden:', fertig.join(' ')); process.exit(1); }
  const alles = (await db.collection('sicherung').doc(name).collection('d').get()).docs.map((d) => d.data());
  const uidVon = (p) => (p.match(/^data\/users\/([^/]+)\/save$/) || p.match(/^players\/([^/]+)$/) || [])[1];
  const spielstaende = new Set(alles.map((e) => (e.pfad.match(/^data\/users\/([^/]+)\/save$/) || [])[1]).filter(Boolean));
  let uids = [...spielstaende];
  if (wer !== 'alle') {
    uids = alles.filter((e) => /^players\/[^/]+$/.test(e.pfad) && kennzahl(lies(e.daten).name) === wer).map((e) => uidVon(e.pfad)).filter((u) => spielstaende.has(u));
    if (uids.length !== 1) { console.log('Gefundene Zuechter:', uids.length, '- nichts geaendert'); process.exit(1); }
  }
  const da = [];
  for (const u of uids) { try { await admin.auth().getUser(u); da.push(u); } catch (e) { if (e.code !== 'auth/user-not-found') throw e; } }
  const ziele = alles.filter((e) => da.includes(uidVon(e.pfad)));
  console.log('Kopie:', name, 'Zuechter:', da.length, 'Geloeschte uebersprungen:', uids.length - da.length, 'Eintraege:', ziele.length);
  if (modus !== 'echt') { console.log('Nur Probe - nichts geaendert.'); process.exit(0); }
  const jetzt = Date.now();
  for (const e of ziele) {
    let daten = e.daten;
    if (/\/save$/.test(e.pfad)) {
      // neuer Zeitstempel, sonst wuerde das Handy seinen neueren Stand wieder darueberschreiben
      const stand = lies(daten), s = JSON.parse(stand.s);
      s.upd = jetzt;
      daten = pack(daten, { ...stand, u: jetzt, s: JSON.stringify(s) });
    }
    if (/^players\//.test(e.pfad)) daten = { ...daten, t: admin.firestore.FieldValue.serverTimestamp() }; // sonst merken die Handys die Aenderung nicht
    await db.doc(e.pfad).set(daten);
  }
  console.log('Zurueckgeholt:', ziele.length);
} catch (e) { console.log('Wiederherstellen fehlgeschlagen:', e.code || e.name); process.exit(1); }
