// Misst nur: Anzahl und Groesse der Daten und die Abrufe der letzten Tage. Aendert nichts.
// Protokolle und Hinweise sind oeffentlich: nur Zahlen ausgeben, niemals Namen, Texte oder Kennungen.
import admin from 'firebase-admin';
const sag = t => console.log('::notice::' + t);
try {
  const key = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT), cred = admin.credential.cert(key);
  admin.initializeApp({ credential: cred });
  const db = admin.firestore();
  const kb = n => (n / 1024).toFixed(1);
  try {
    const { access_token } = await cred.getAccessToken();
    for (const [art, name] of [['read_count', 'Abrufe'], ['write_count', 'Speichern']]) {
      const u = new URL(`https://monitoring.googleapis.com/v3/projects/${key.project_id}/timeSeries`);
      const p = u.searchParams;
      p.set('filter', `metric.type="firestore.googleapis.com/document/${art}"`);
      p.set('interval.startTime', new Date(Date.now() - 7 * 864e5).toISOString());
      p.set('interval.endTime', new Date().toISOString());
      p.set('aggregation.alignmentPeriod', '86400s');
      p.set('aggregation.perSeriesAligner', 'ALIGN_SUM');
      p.set('aggregation.crossSeriesReducer', 'REDUCE_SUM');
      const r = await fetch(u, { headers: { Authorization: 'Bearer ' + access_token } }), j = await r.json();
      if (!r.ok) { sag(`${name}: nicht lesbar (Code ${r.status})`); continue; }
      const tage = (j.timeSeries?.[0]?.points || []).map(x => `${x.interval.endTime.slice(5, 10)}=${x.value.int64Value ?? 0}`).reverse();
      sag(`${name} je 24 Std: ${tage.join(' ') || 'keine Werte'}`);
    }
  } catch (e) { sag('Abrufzahlen nicht lesbar: ' + (e.code || e.name)); }
} catch (e) { sag('Messen fehlgeschlagen: ' + (e.code || e.name)); process.exit(1); }
