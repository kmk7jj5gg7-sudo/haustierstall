// Kopiert alle Daten innerhalb der Datenbank nach sicherung/<Zeit>/... und loescht Kopien, die aelter als 7 Tage sind.
// Die Kopien sind fuer Spieler nicht lesbar (keine Regel erlaubt es). Die Protokolle sind oeffentlich: nur Zahlen ausgeben.
import admin from 'firebase-admin';
const TAGE = 7;
try {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const db = admin.firestore();
  const stempel = new Date().toISOString().slice(0, 16).replace(/\D/g, '');
  const ziel = db.collection('sicherung').doc(stempel);
  let gelesen = 0, geschrieben = 0;
  async function kopiere(col) {
    for (const ref of await col.listDocuments()) {
      const s = await ref.get();
      if (s.exists) { gelesen++; await ziel.collection('d').doc(ref.path.replaceAll('/', '|')).set({ pfad: ref.path, daten: s.data() }); geschrieben++; }
      for (const sub of await ref.listCollections()) await kopiere(sub);
    }
  }
  for (const col of await db.listCollections()) if (col.id !== 'sicherung') await kopiere(col);
  await ziel.set({ anzahl: geschrieben, zeit: Date.now() });
  const probe = (await ziel.collection('d').count().get()).data().count;
  console.log('Gelesen:', gelesen, 'Gesichert:', geschrieben, 'Nachgezaehlt:', probe, 'Name:', stempel);
  if (!gelesen || probe !== gelesen) process.exit(1);
  // erst nach einer gelungenen neuen Kopie aufraeumen
  let weg = 0;
  for (const ref of await db.collection('sicherung').listDocuments()) {
    const s = await ref.get(), zeit = s.exists ? s.data().zeit : 0;
    if (ref.id !== stempel && ref.id < new Date(Date.now() - TAGE * 864e5).toISOString().slice(0, 16).replace(/\D/g, '') && (!zeit || zeit < Date.now() - TAGE * 864e5)) { await db.recursiveDelete(ref); weg++; }
  }
  console.log('Alte Kopien geloescht:', weg);
} catch (e) { console.log('Sicherung fehlgeschlagen. Fehlercode:', e.code || e.name); process.exit(1); }
