// Misst nur: Anzahl und Groesse der Daten und die Abrufe der letzten Tage. Aendert nichts.
// Protokolle und Hinweise sind oeffentlich: nur Zahlen ausgeben, niemals Namen, Texte oder Kennungen.
import admin from 'firebase-admin';
const sag = t => console.log('::notice::' + t);
try {
  const key = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT), cred = admin.credential.cert(key);
  admin.initializeApp({ credential: cred });
  const db = admin.firestore();
  const kb = n => (n / 1024).toFixed(1);
  for (const c of ['players', 'market', 'entries', 'ballots', 'shows', 'zoo', 'laden', 'tester', 'polls', 'votes']) {
    const q = await db.collection(c).get(), g = q.docs.map(d => JSON.stringify(d.data()).length), summe = g.reduce((a, b) => a + b, 0);
    sag(`${c}: Anzahl ${q.size}, zusammen ${kb(summe)} KB, groesstes ${kb(Math.max(0, ...g))} KB`);
    if (c !== 'players') continue;
    let heute = 0, woche = 0, fotos = 0, fotoByte = 0, tiere = 0;
    for (const d of q.docs) {
      let o = {}; try { o = JSON.parse(d.data().j); } catch (e) {}
      const alt = Date.now() - (+o.seen || 0);
      if (alt < 864e5) heute++; if (alt < 7 * 864e5) woche++;
      for (const p of o.pets || []) { tiere++; if (p && p.foto) { fotos++; fotoByte += String(p.foto).length; } }
    }
    sag(`Zuechter: in 24 Std da ${heute}, in 7 Tagen da ${woche}, Tiere ${tiere}, Fotos ${fotos} mit ${kb(fotoByte)} KB`);
  }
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
