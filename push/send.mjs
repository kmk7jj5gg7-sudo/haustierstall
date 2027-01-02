// Laeuft alle paar Minuten bei GitHub. Die Protokolle sind oeffentlich: nie Namen, Texte oder Schluessel ausgeben.
import admin from 'firebase-admin';
import webpush from 'web-push';
import { faellig, buendeln, kontaktPost } from './events.mjs';
import { inSprache } from './sprache.mjs';

if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.log('Noch nicht eingerichtet (Secret fehlt).'); process.exit(0); }
let konto;
try { konto = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT); } catch { console.log('Das Secret ist kein vollstaendiges JSON.'); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(konto) });
const db = admin.firestore();
// dieselbe Kennung wie im Spiel (fotoH in index.html)
const fotoH = d => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < d.length; i++) { const c = d.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36) + '-' + d.length; };
// Browser bekommen Web-Push, die Android-App (sub.fcm) bekommt es ueber Firebase
const schicken = (sub, n, ttl) => sub.fcm
  ? admin.messaging().send({ token: sub.fcm, notification: { title: n.title, body: n.body }, android: { priority: 'high', ttl: ttl * 1000, notification: { tag: String(n.tag).slice(0, 200), channelId: 'pfotania' } } })
  : webpush.sendNotification(sub, JSON.stringify(n), { TTL: ttl, timeout: 10000 });
const verfallen = e => e.statusCode === 404 || e.statusCode === 410 || e.code === 'messaging/registration-token-not-registered';
const lesen = s => { try { if (!s.exists) return null; const d = s.data(), o = JSON.parse(d.j);
  // Angebote: r ist die Antwort des Empfaengers
  if (typeof d.r === 'string') { const a = JSON.parse(d.r); for (const k of ['sold', 'buyer', 'declined', 'got']) if (a && a[k] !== undefined) o[k] = a[k]; }
  return o; } catch { return null; } };
const packen = o => ({ j: JSON.stringify(o) });
const alle = async name => Object.fromEntries((await db.collection(name).get()).docs.map(x => [x.id, globalThis.REIN(name, x.id, lesen(x) || {})]).filter(x => x[1] !== undefined));
// Nur echte Mitteilungs-Dienste anschreiben, hoechstens 8 Geraete je Spieler: die Adresse kommt vom Spieler und koennte sonst irgendwohin zeigen
const DIENST = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]*push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const geraete = l => (Array.isArray(l) ? l : []).filter(s => s && typeof s === 'object' && (typeof s.fcm === 'string' ? s.fcm.length < 4096 : typeof s.endpoint === 'string' && DIENST.test(s.endpoint))).slice(-8);

try {
  // Schluessel einmalig erzeugen: der private Teil liegt nur fuer den Server lesbar in der Datenbank
  let vapid = lesen(await db.doc('server/vapid').get());
  if (!vapid) { vapid = webpush.generateVAPIDKeys(); await db.doc('server/vapid').set(packen(vapid)); }
  await db.doc('config/push').set(packen({ pub: vapid.publicKey }));
  webpush.setVapidDetails('https://github.com/' + (process.env.GITHUB_REPOSITORY || 'haustierstall'), vapid.publicKey, vapid.privateKey);

  const now = Date.now();
  const stand = lesen(await db.doc('server/pushstate').get()) || { sent: {}, seit: now - 6e5 };
  // Meldungen als E-Mail an die Spielleitung (nur wenn das Secret RESEND_KEY gesetzt ist)
  if (process.env.RESEND_KEY) {
    const post = lesen(await db.doc('server/mailstate').get()) || {}, MAILS = 30; // hoechstens 30 Mails am Tag, damit niemand das Postfach flutet. Im Spiel steht trotzdem jede Meldung
    // eigene Domain seit 28.12.2026. Klappt sie einmal nicht, geht es ueber den alten Weg an die Anmeldeadresse, damit keine Meldung verloren geht
    const mailen = async (subject, text, antwort) => {
      let res; for (const [von, an] of [['meldung@pfotania-spiel.de', 'pfotania@web.de'], ['onboarding@resend.dev', 'gossmann-arthur@web.de']]) {
        res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: `Pfotania <${von}>`, to: [an], subject, text, ...(antwort ? { reply_to: antwort } : {}) }) });
        if (res.ok) { console.log('E-Mail verschickt ueber', von.split('@')[1]); return res; }
        console.log('E-Mail-Weg', von.split('@')[1], 'Status', res.status);
      }
      return res; };
    if (!post.umzug) { // einmalige Probe
      const p = await mailen('Pfotania: Probe-Mail', 'Hallo Arthur,\n\ndas ist eine Probe. Nachrichten aus dem Kontaktformular und Meldungen kommen ab jetzt an pfotania@web.de.\n\nPfotania');
      if (p.ok) { post.umzug = now; await db.doc('server/mailstate').set(packen(post)); }
    }
    const neu = (await db.collection('reports').where('t', '>', now - 7 * 864e5).get()).docs.filter(x => !post[x.id]).slice(0, Math.max(0, Math.min(10, MAILS - Object.values(post).filter(t => now - t < 864e5).length)));
    for (const x of neu) {
      const r = x.data();
      const text = `Gemeldet: ${r.name}\nGrund: ${r.grund}\nText: ${r.text || '-'}\nKennung Gemeldeter: ${r.about}\nKennung Melder: ${r.from}\n`
        + `\nAlle Meldungen: https://console.firebase.google.com/project/haustierstall-501a5/firestore/databases/-default-/data/~2Freports`;
      const res = await mailen('Pfotania: neue Meldung', text);
      if (res.ok) post[x.id] = now; else { // Protokolle sind oeffentlich: nur Fehlerart, nie die Antwort selbst ausgeben
        const e = await res.json().catch(() => ({})), m = String(e.message || '');
        console.log('E-Mail nicht verschickt, Status', res.status, String(e.name || '').replace(/[^a-z_]/gi, ''),
          /own email/i.test(m) ? '(Empfaenger ist nicht die Konto-Adresse)' : /api key/i.test(m) ? '(Schluessel)' : /domain/i.test(m) ? '(Absender-Domain)' : '');
      }
    }
    // Kontaktformular: seit 28.12.2026, 17:56 (Arthur: Ja) zusaetzlich als E-Mail, „Antworten“ geht direkt an den Absender
    const anfragen = kontaktPost((await db.collection('ideas').where('t', '>', Math.max(now - 7 * 864e5, 1798477200000)).get()).docs.map(x => x.data()), post);
    for (const a of anfragen.slice(0, Math.max(0, MAILS - Object.values(post).filter(t => now - t < 864e5).length))) if ((await mailen('Pfotania: Nachricht über das Kontaktformular', a.text, a.mail)).ok) post[a.key] = now;
    if (neu.length || anfragen.length) await db.doc('server/mailstate').set(packen(post));
  }
  const users = {}, spieler = await alle('players');
  const admins = ['70UWGhoOOsefhZNwZ1leEXUgKly2'].filter(u => spieler[u]); // bekommt Hinweise auf Meldungen
  for (const uid of Object.keys(spieler)) {
    const roh = lesen(await db.doc(`data/users/${uid}/push`).get())?.subs;
    const subs = geraete(roh);
    if (!subs.length) continue;
    const s = lesen(await db.doc(`data/users/${uid}/save`).get());
    let save = null; try { save = JSON.parse(s.s); } catch {}
    users[uid] = { subs, save };
  }
  // Meldungen fuer die Verwaltung im Spiel ablegen (nur der Betreiber kann ideas lesen); dort erledigt = auch das Original loeschen
  const CHEF_ID = '70UWGhoOOsefhZNwZ1leEXUgKly2';
  for (const x of (await db.collection('reports').get()).docs) {
    const r = x.data(), kopie = db.doc('ideas/meldung_' + x.id);
    if (!r.kopiert) {
      await kopie.set({ meldung: true, from: CHEF_ID, about: String(r.about || ''), name: String(r.name || 'Züchter').slice(0, 24),
        melder: String(spieler[r.from]?.name || 'Züchter').slice(0, 24), text: String(r.grund || '') + (r.text ? '\n' + r.text : ''), t: Number(r.t) || now });
      await x.ref.update({ kopiert: true });
    } else if (!(await kopie.get()).exists) await x.ref.delete();
  }
  // Fotos, die auf Freigabe warten: Hinweis an den Betreiber (einmal je Foto)
  const fotoHinweise = [];
  if (users[CHEF_ID]) {
    const entschieden = new Set((await db.collection('tester').get()).docs.map(x => x.id));
    for (const [uid, p] of Object.entries(spieler)) {
      if (uid === CHEF_ID) continue;
      for (const q of p.pets || []) {
        if (!q || typeof q.foto !== 'string' || !/^data:image\/jpeg;base64,/.test(q.foto)) continue;
        const h = fotoH(q.foto);
        if (!entschieden.has('foto_' + h)) fotoHinweise.push({ key: 'foto|' + h, uid: CHEF_ID, title: '📷 Foto wartet', body: `Ein Foto von ${String(p.name || 'jemandem').slice(0, 24)} wartet auf deine Freigabe.` });
      }
    }
  }
  if (!Object.keys(users).length) { console.log('Niemand hat Benachrichtigungen eingeschaltet.'); process.exit(0); }
  if (process.env.TEST === 'true') { // von Hand gestartet: Probemeldung an alle, die eingeschaltet haben
    let gut = 0, schlecht = 0;
    for (const u of Object.values(users)) for (const sub of u.subs) {
      try { await schicken(sub, { title: '🐾 Pfotania', body: 'Test: Die Benachrichtigungen funktionieren.', tag: 'test' }, 3600); gut++; } catch { schlecht++; }
    }
    console.log(`Test verschickt: ${gut}, fehlgeschlagen: ${schlecht}`);
    process.exit(0);
  }
  // t kommt von der Handyuhr, darum etwas ueberlappen (doppelte faengt "sent" ab)
  const messages = (await db.collection('messages').where('t', '>', stand.seit - 6e5).get()).docs.map(x => ({ id: x.id, ...x.data() }));
  const reports = (await db.collection('reports').where('t', '>', stand.seit - 6e5).get()).docs.map(x => ({ id: x.id }));
  const liste = faellig({ users, players: spieler, market: await alle('market'), entries: await alle('entries'), shows: await alle('shows'), messages, reports, admins }, now);

  // Neue Züchter warten auf Freischaltung: Hinweis nur an den Betreiber (einmal je Anfrage)
  const CHEF = '70UWGhoOOsefhZNwZ1leEXUgKly2';
  if (users[CHEF]) for (const x of (await db.collection('antrag').get()).docs) {
    const a = x.data();
    liste.push({ key: `antrag|${x.id}|${a.t}`, uid: CHEF, title: '🔑 Neuer Züchter wartet', body: `${String(a.name || 'Jemand').slice(0, 24)} möchte mitspielen. Schau in die Verwaltung.` });
  }

  // Kontaktformular: nur der Hinweis an den Betreiber, ohne Absender und Inhalt
  if (users[CHEF]) for (const x of (await db.collection('ideas').where('t', '>', now - 7 * 864e5).get()).docs) {
    const k = /^\[Kontakt (\w{1,8}) 1\/\d\] /.exec(String(x.data().text || ''));
    if (k) liste.push({ key: `kontakt|${x.id}`, uid: CHEF, title: '✉️ Neue Kontaktanfrage', body: 'Jemand hat über das Impressum geschrieben. Schau in die Verwaltung.' });
  }

  liste.push(...fotoHinweise);

  let ok = 0, fehler = 0;
  for (const n of buendeln(liste, stand.sent)) {
    for (const k of n.keys) stand.sent[k] = now;
    const u = users[n.uid];
    for (const sub of [...u.subs]) {
      try { await schicken(sub, { ...inSprache(n, sub.l, spieler), tag: n.key }, 86400); ok++; }
      catch (e) {
        fehler++;
        if (verfallen(e)) { u.subs = u.subs.filter(x => x !== sub); await db.doc(`data/users/${n.uid}/push`).set(packen({ subs: u.subs })); }
      }
    }
  }
  // alte Merker vergessen (Vater-Meldung kuerzer, damit der naechste Wurf wieder meldet)
  for (const [k, t] of Object.entries(stand.sent)) if (now - t > (k.includes('|vater|') ? 4 : 30) * 864e5) delete stand.sent[k];
  stand.seit = now;
  await db.doc('server/pushstate').set(packen(stand));
  console.log(`Verschickt: ${ok}, fehlgeschlagen: ${fehler}`);
  process.exit(0);
} catch (e) {
  console.log('Fehler:', e.code || e.name);
  process.exit(1);
}
