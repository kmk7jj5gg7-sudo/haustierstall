// Kaufpruefung fuer Pfotania (Cloudflare Worker, kostenloser Tarif).
// Ablauf: Spiel schickt Ausweis (Firebase) und Kaufbeleg -> hier bei Google oder Apple nachfragen -> Leckerlis in Firestore gutschreiben.
// Jeder Beleg zaehlt genau einmal (kk/{store_...}). Antwort {ok:true,b:200} heisst: gutgeschrieben, die App darf den Kauf abschliessen.
// Geheimnisse (nur in Cloudflare eintragen, nie in den Code): FIREBASE_KONTO, APPLE_KEY, RESEND_KEY. Dazu die Angaben aus wrangler.toml.
const WAREN = { lk50: 50, lk200: 200, lk400: 400, lk800: 800 };
// Wortlaut der Haekchen vor dem Kauf, je Fassung. Nie aendern, nur neue Fassungen ergaenzen (Nachweis).
const TEXTE = { h1: ['Ich stimme ausdrücklich zu, dass mit der Bereitstellung der gekauften Leckerlis unmittelbar nach dem Kauf und damit vor Ablauf der Widerrufsfrist begonnen wird.', 'Ich bestätige, dass ich weiß, dass ich mein Widerrufsrecht mit Beginn der Vertragserfüllung verliere.'] };
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const roh = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const teil = s => JSON.parse(dec.decode(roh(s)));
const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
// Apple verlangt eine UUID als Kennung des Spielers. Die App bildet sie genauso.
export const appleKennung = async uid => { const h = await hex('pfotania:' + uid); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-5' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32); };
class Nein extends Error { constructor(grund, status = 400) { super(grund); this.status = status; } }
class Spaeter extends Error {}                                            // noch nicht entschieden: App soll es wieder versuchen

const cache = { jwk: null, bis: 0, tok: {} };
const holen = async (u, o) => { try { return await fetch(u, { ...o, signal: AbortSignal.timeout(8000) }); } catch (e) { throw new Spaeter('netz'); } };

// ---------- Wer fragt? Firebase-Ausweis pruefen ----------
async function wer(req, env) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), p = t.split('.');
  if (p.length !== 3 || t.length > 4096) throw new Nein('ausweis', 401);
  let k, d; try { k = teil(p[0]); d = teil(p[1]); } catch (e) { throw new Nein('ausweis', 401); }
  const jetzt = Date.now() / 1000, P = env.FIREBASE_PROJEKT;
  if (k.alg !== 'RS256' || d.aud !== P || d.iss !== 'https://securetoken.google.com/' + P || !(d.exp > jetzt) || !(d.iat <= jetzt + 60)
    || typeof d.sub !== 'string' || !/^[A-Za-z0-9]{10,128}$/.test(d.sub)) throw new Nein('ausweis', 401);
  if (!cache.jwk || cache.bis < Date.now()) {
    const r = await holen(env.JWK_URL || 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    if (!r.ok) throw new Spaeter('schluessel');
    cache.jwk = (await r.json()).keys; cache.bis = Date.now() + 36e5;
  }
  const j = cache.jwk.find(x => x.kid === k.kid); if (!j) { cache.bis = 0; throw new Nein('ausweis', 401); }
  const key = await crypto.subtle.importKey('jwk', { kty: j.kty, n: j.n, e: j.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  let gut = false; try { gut = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, roh(p[2]), enc.encode(p[0] + '.' + p[1])); } catch (e) {}
  if (!gut) throw new Nein('ausweis', 401);
  return { uid: d.sub, mail: typeof d.email === 'string' && d.email.length < 255 && /^[^\s@<>,;"]+@[^\s@<>,;"]+$/.test(d.email) ? d.email : '' };
}

// ---------- Schluessel fuer Google (Datenbank und Play) und Apple ----------
const pem = s => roh(s.replace(/-----[^-]+-----/g, '').replace(/\\n|\s/g, ''));
async function unterschreiben(kopf, inhalt, key, art) {
  const s = b64(enc.encode(JSON.stringify(kopf))) + '.' + b64(enc.encode(JSON.stringify(inhalt)));
  const [imp, sig] = art === 'RS' ? [{ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, 'RSASSA-PKCS1-v1_5'] : [{ name: 'ECDSA', namedCurve: 'P-256' }, { name: 'ECDSA', hash: 'SHA-256' }];
  const k = await crypto.subtle.importKey('pkcs8', pem(key), imp, false, ['sign']);
  return s + '.' + b64(await crypto.subtle.sign(sig, k, enc.encode(s)));
}
async function google(env) {
  const c = cache.tok.g; if (c && c.bis > Date.now()) return c.t;
  const k = JSON.parse(env.FIREBASE_KONTO), n = Math.floor(Date.now() / 1000), url = env.TOKEN_URL || 'https://oauth2.googleapis.com/token';
  const a = await unterschreiben({ alg: 'RS256', typ: 'JWT' }, { iss: k.client_email, aud: 'https://oauth2.googleapis.com/token', iat: n, exp: n + 3600,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/androidpublisher' }, k.private_key, 'RS');
  const r = await holen(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + a });
  if (!r.ok) throw new Spaeter('google-anmeldung');
  const t = (await r.json()).access_token; cache.tok.g = { t, bis: Date.now() + 30e5 }; return t;
}
const apple = env => { const n = Math.floor(Date.now() / 1000);
  return unterschreiben({ alg: 'ES256', kid: env.APPLE_KEY_ID, typ: 'JWT' }, { iss: env.APPLE_ISSUER, iat: n, exp: n + 600, aud: 'appstoreconnect-v1', bid: env.APP_IPHONE }, env.APPLE_KEY, 'ES'); };

// ---------- Beleg pruefen: gibt {id, ware, menge, probe, kaufzeit} zurueck ----------
async function vonGoogle(uid, x, env) {
  if (typeof x.token !== 'string' || !/^[\w.\-]{10,1500}$/.test(x.token)) throw new Nein('beleg');
  const basis = (env.PLAY_URL || 'https://androidpublisher.googleapis.com') + '/androidpublisher/v3/applications/' + env.APP_ANDROID + '/purchases/', kopf = { authorization: 'Bearer ' + await google(env) };
  const r = await holen(basis + 'productsv2/tokens/' + x.token, { headers: kopf });
  if (r.status === 400 || r.status === 404 || r.status === 410) throw new Nein('beleg');
  if (!r.ok) throw new Spaeter('google ' + r.status);
  const d = await r.json(), st = d.purchaseStateContext && d.purchaseStateContext.purchaseState, l = d.productLineItem || [];
  if (st === 'PENDING') throw new Spaeter('ausstehend');
  if (st !== 'PURCHASED') throw new Nein('storniert');
  if (d.obfuscatedExternalAccountId !== uid) throw new Nein('anderes-konto');
  if (l.length !== 1) throw new Nein('ware');
  const o = l[0].productOfferDetails || {}, ware = l[0].productId;
  return { id: 'google_' + await hex(x.token), ware, menge: o.quantity || 1, probe: !!d.testPurchaseContext, bestellung: d.orderId || '', land: d.regionCode || '',
    // verbrauchen, damit man dasselbe Paket wieder kaufen kann. Erst nach der Gutschrift.
    danach: async () => { if (o.consumptionState === 'CONSUMPTION_STATE_CONSUMED') return true;
      const c = await holen(basis + 'products/' + encodeURIComponent(ware) + '/tokens/' + x.token + ':consume', { method: 'POST', headers: kopf }); return c.ok; } };
}
async function vonApple(uid, x, env) {
  if (typeof x.id !== 'string' || !/^\d{5,25}$/.test(x.id)) throw new Nein('beleg');
  const kopf = { authorization: 'Bearer ' + await apple(env) }, pfad = '/inApps/v1/transactions/' + x.id;
  // Die Adressen stehen auch in wrangler.toml. Echte Kaeufe zuerst, sonst Testumgebung (Pruefer von Apple und TestFlight kaufen dort).
  let r = await holen(env.APPLE_URL + pfad, { headers: kopf }), probe = false;
  if (r.status === 404 || r.status === 401) {                             // 401 kommt auch fuer Testkaeufe, solange die App noch nicht veroeffentlicht ist
    const t = await holen(env.APPLE_TEST_URL + pfad, { headers: kopf });
    if (t.ok) { r = t; probe = true; } else if (r.status === 404 && t.status === 404) throw new Spaeter('apple-unbekannt'); // Apple braucht manchmal etwas
  }
  if (!r.ok) throw r.status === 400 ? new Nein('beleg') : new Spaeter('apple ' + r.status);
  const d = teil((await r.json()).signedTransactionInfo.split('.')[1]);   // kommt direkt von Apple ueber HTTPS
  if (d.bundleId !== env.APP_IPHONE) throw new Nein('andere-app');
  if (String(d.transactionId) !== x.id) throw new Nein('beleg');
  if (d.revocationDate) throw new Nein('storniert');
  if (String(d.appAccountToken || '').toLowerCase() !== await appleKennung(uid)) throw new Nein('anderes-konto');
  return { id: 'apple_' + (probe ? 'test_' : '') + d.transactionId, ware: d.productId, menge: d.quantity || 1, probe: probe || d.environment !== 'Production', bestellung: String(d.transactionId), land: d.storefront || '', preis: Number.isFinite(d.price) && /^[A-Z]{3}$/.test(d.currency || '') ? new Intl.NumberFormat('de-DE', { style: 'currency', currency: d.currency }).format(d.price / 1000) : '', danach: async () => true };
}

// ---------- Datenbank ----------
const db = env => (env.DB_URL || 'https://firestore.googleapis.com') + '/v1/projects/' + env.FIREBASE_PROJEKT + '/databases/(default)/documents';
const name = (env, p) => 'projects/' + env.FIREBASE_PROJEKT + '/databases/(default)/documents/' + p;
async function lies(env, p) {
  const r = await holen(db(env) + '/' + p, { headers: { authorization: 'Bearer ' + await google(env) } });
  if (r.status === 404) return null; if (!r.ok) throw new Spaeter('datenbank ' + r.status); return (await r.json()).fields || {};
}
async function gutschreiben(env, uid, k, b, ja) {
  const s = v => ({ stringValue: String(v) }), i = v => ({ integerValue: String(v) }), zeit = f => ({ fieldPath: f, setToServerValue: 'REQUEST_TIME' });
  const r = await holen(db(env) + ':commit', { method: 'POST', headers: { authorization: 'Bearer ' + await google(env), 'content-type': 'application/json' }, body: JSON.stringify({ writes: [
    { update: { name: name(env, 'kk/' + k.id), fields: { u: s(uid), w: s(k.ware), m: i(k.menge), b: i(b), o: s(k.bestellung), l: s(k.land), z: i(ja.z), v: s(ja.v), j: i(ja.j), ht: s((TEXTE[ja.v] || []).join('\n')), pr: s(k.preis || ja.p), p: { booleanValue: k.probe } } }, currentDocument: { exists: false }, updateTransforms: [zeit('t')] },
    { update: { name: name(env, 'lk/' + uid), fields: { a: s('kauf') } }, updateMask: { fieldPaths: ['a'] }, updateTransforms: [{ fieldPath: 'n', increment: i(b) }, { fieldPath: 'k', increment: i(b) }, zeit('t')] }
  ] }) });
  if (r.ok) return true;
  const alt = await lies(env, 'kk/' + k.id);                              // Beleg schon da?
  if (!alt) throw new Spaeter('datenbank ' + r.status);
  if (alt.u.stringValue !== uid) throw new Nein('schon-benutzt');
  return false;
}

// ---------- Rueckzahlung (Regel von Arthur, 28.12.2026): Geld zurueck nur, wenn von den gekauften nichts ausgegeben ist ----------
// Der Store hat das Geld zurueckgegeben: unangetastete Leckerlis wieder abziehen (e = 'abgezogen'). Ist schon etwas ausgegeben (Arthur, 28.12.2026, 20:09): den Rest abziehen,
// hoechstens so viele wie gekauft und nie verdiente (e = 'angebrochen', ab = abgezogen), und das Konto fuer weitere Kaeufe sperren (ks/{uid}). Freigeben kann es Arthur unter „Alle Kaeufe“.
// kulanz = Arthur hat das Geld selbst zurueckgegeben: abziehen ja, sperren nein.
// wer = Spieler widerruft selbst (Google): nur wenn alles da ist, sofort abziehen, e = 'widerrufen'. Das Geld gibt danach Arthur zurueck.
async function zurueck(env, id, nutzer, kulanz) {
  const kopf = { authorization: 'Bearer ' + await google(env), 'content-type': 'application/json' }, mit = async p => {
    const r = await holen(db(env) + '/' + p, { headers: kopf }); if (r.status === 404) return null; if (!r.ok) throw new Spaeter('datenbank ' + r.status); return r.json(); };
  for (let i = 0; i < 6; i++) {
    const kk = await mit('kk/' + id);
    if (nutzer && (!kk || kk.fields.u.stringValue !== nutzer)) throw new Nein('unbekannt', 404);
    if (nutzer && kk.fields.e) throw new Nein('erledigt');
    if (nutzer && Date.now() > Date.parse(kk.fields.t.timestampValue) + 15 * 864e5) throw new Nein('frist'); // 14 Tage, der letzte Tag zaehlt ganz
    if (!kk || kk.fields.e) return 'nichts';  // unbekannt oder schon erledigt
    const uid = kk.fields.u.stringValue, b = +kk.fields.b.integerValue, lk = await mit('lk/' + uid), z = f => +(lk && lk.fields[f] && lk.fields[f].integerValue || 0);
    const weg = Math.max(0, Math.min(b, z('k'), z('n'))), voll = !!lk && weg === b, e = nutzer ? 'widerrufen' : voll ? 'abgezogen' : 'angebrochen';
    if (nutzer && !voll) throw new Nein('angebrochen');
    const writes = [{ update: { name: kk.name, fields: { e: { stringValue: e }, ab: { integerValue: String(weg) } } }, updateMask: { fieldPaths: ['e', 'ab'] }, currentDocument: { updateTime: kk.updateTime }, updateTransforms: [{ fieldPath: 'et', setToServerValue: 'REQUEST_TIME' }] }];
    if (lk && !voll && !kulanz) writes.push({ update: { name: name(env, 'ks/' + uid), fields: { g: { stringValue: id } } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] });
    if (lk) writes.push({ update: { name: lk.name, fields: { n: { integerValue: String(z('n') - weg) }, k: { integerValue: String(z('k') - weg) }, a: { stringValue: 'zurueck' } } }, updateMask: { fieldPaths: ['n', 'k', 'a'] }, currentDocument: { updateTime: lk.updateTime }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] });
    const r = await holen(db(env) + ':commit', { method: 'POST', headers: kopf, body: JSON.stringify({ writes }) });
    if (r.ok) return e;
    if (![400, 409, 412].includes(r.status)) throw new Spaeter('datenbank ' + r.status); // 400/409: jemand war gleichzeitig dran, neu lesen
  }
  throw new Spaeter('datenbank voll');
}
// Google: einmal am Tag die zurueckgezahlten Kaeufe der letzten Tage holen
async function googleZurueck(env) {
  const basis = (env.PLAY_URL || 'https://androidpublisher.googleapis.com') + '/androidpublisher/v3/applications/' + env.APP_ANDROID + '/purchases/voidedpurchases?startTime=' + (Date.now() - 7 * 864e5);
  let seite = '';
  for (let i = 0; i < 5; i++) {
    const r = await holen(basis + seite, { headers: { authorization: 'Bearer ' + await google(env) } }); if (!r.ok) throw new Spaeter('google ' + r.status);
    const d = await r.json(); for (const v of (d.voidedPurchases || []).slice(0, 12)) await zurueck(env, 'google_' + await hex(v.purchaseToken), '', v.voidedSource === 1); // 1 = Arthur selbst in der Play Console
    const n = d.tokenPagination && d.tokenPagination.nextPageToken; if (!n) return; seite = '&token=' + encodeURIComponent(n);
  }
}
// Apple meldet Rueckzahlungen selbst. Der Meldung wird nicht geglaubt: Wir nehmen nur die Kaufnummer und fragen bei Apple nach.
async function appleMeldung(req, env) {
  let id; try { const d = teil(JSON.parse((await req.text()).slice(0, 60000)).signedPayload.split('.')[1]); if (d.notificationType !== 'REFUND') return { ok: true }; id = String(teil(d.data.signedTransactionInfo.split('.')[1]).transactionId); } catch (e) { throw new Nein('meldung'); }
  if (!/^\d{5,25}$/.test(id)) throw new Nein('meldung');
  const kopf = { authorization: 'Bearer ' + await apple(env) };
  for (const [u, v] of [[env.APPLE_URL, 'apple_'], [env.APPLE_TEST_URL, 'apple_test_']]) {
    const r = await holen(u + '/inApps/v1/transactions/' + id, { headers: kopf }); if (!r.ok) { if (r.status >= 500 || r.status === 429) throw new Spaeter('apple ' + r.status); continue; }
    const d = teil((await r.json()).signedTransactionInfo.split('.')[1]);
    if (d.bundleId === env.APP_IPHONE && d.revocationDate && String(d.transactionId) === id) await zurueck(env, v + id);
    return { ok: true };
  }
  return { ok: true };
}

// ---------- Bestaetigungen per E-Mail (Resend). Klappt der Versand nicht, bleibt der Kauf gueltig; das Spiel fragt dann spaeter noch einmal nach ----------
// RECHT wird von recht.py aus guthaben/rechtstexte.py und guthaben/kaufen.js erzeugt. Hier nichts von Hand aendern.
/*RECHT*/const RECHT = "<h2>Kaufbedingungen für Leckerlis</h2><ul><li><b>Bezahlung:</b> Einmalige Zahlung über Google Play oder den App Store, kein Abo. Alle Preise sind Endpreise.</li><li><b>Bereitstellung:</b> Die Leckerlis werden deinem Konto direkt nach der Zahlung gutgeschrieben.</li><li><b>Widerruf und Rückgabe:</b> Die Leckerlis werden sofort bereitgestellt. Dem stimmst du vor dem Kauf zu, dadurch erlischt dein gesetzliches Widerrufsrecht. Unabhängig davon kannst du den Kauf innerhalb von 14 Tagen zurückgeben, solange du keine der gekauften Leckerlis verwendet hast. Nach der ersten Verwendung ist keine Rückgabe mehr möglich.</li><li><b>Verwendung:</b> Im Spiel verdiente Leckerlis werden immer vor den gekauften verwendet.</li><li><b>Erstattung:</b> Wird der Kaufpreis erstattet, werden die gekauften Leckerlis wieder abgezogen, soweit sie noch da sind. Verdiente Leckerlis bleiben dir. War schon etwas davon verwendet, können wir weitere Käufe für dein Konto sperren.</li><li><b>Minderjährige:</b> Wer unter 18 ist, braucht die Zustimmung der Eltern.</li></ul><p>Hat ein Kauf einen Fehler, zum Beispiel weil gekaufte Leckerlis nicht ankommen, gelten die gesetzlichen Gewährleistungsrechte. Schreib uns an pfotania@web.de.</p><h2>Widerrufsbelehrung für gekaufte Leckerlis</h2><h3>Widerrufsrecht</h3>\n<p>Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.</p>\n<p>Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (Arthur Gossmann, Heidstrang 12, 44328 Dortmund, Telefon: [Telefonnummer, noch klären], E-Mail: pfotania@web.de) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist. Sie können Ihr Widerrufsrecht auch online im Spiel unter Laden, Leckerli-Shop, „Meine Käufe“, „Vertrag widerrufen“ ausüben. Wenn Sie diese Online-Funktion nutzen, übermitteln wir Ihnen auf einem dauerhaften Datenträger (z. B. per E-Mail) unverzüglich eine Eingangsbestätigung mit Informationen zum Inhalt der Widerrufserklärung sowie dem Datum und der Uhrzeit ihres Eingangs.</p>\n<p>Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.</p>\n<h3>Folgen des Widerrufs</h3>\n<p>Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.</p>\n<h3>Vorzeitiges Erlöschen</h3>\n<p>Das Widerrufsrecht erlischt bei digitalen Inhalten vorzeitig, wenn Sie ausdrücklich zugestimmt haben, dass wir vor Ablauf der Widerrufsfrist mit der Vertragserfüllung beginnen, wenn Sie Ihre Kenntnis davon bestätigt haben, dass Sie dadurch Ihr Widerrufsrecht verlieren, und wenn wir Ihnen darüber eine Bestätigung zur Verfügung gestellt haben. Unabhängig davon können Sie einen Kauf innerhalb von 14 Tagen zurückgeben, solange Sie keine der gekauften Leckerlis verwendet haben.</p>\n<h3>Muster-Widerrufsformular</h3>\n<p>(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)</p>\n<p>An Arthur Gossmann, Heidstrang 12, 44328 Dortmund, pfotania@web.de:<br>Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)<br>Bestellt am (*)/erhalten am (*)<br>Name des/der Verbraucher(s)<br>Anschrift des/der Verbraucher(s)<br>Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)<br>Datum<br>(*) Unzutreffendes streichen.</p>";/*ENDE*/
const sauber = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const datum = (t, uhr) => new Date(t).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: 'numeric', month: 'long', year: 'numeric', ...(uhr ? { hour: '2-digit', minute: '2-digit' } : {}) }) + (uhr ? ' Uhr' : '');
export function brief(art, id, f, preis) {
  const w = (n, d = '') => { const v = f[n]; return v ? v.stringValue ?? v.integerValue ?? v.timestampValue ?? d : d; }, menge = +w('b', 0), probe = !!(f.p && f.p.booleanValue), apfel = /^apple_/.test(id);
  const kauf = Date.parse(w('t')), laden = apfel ? 'App Store' : 'Google Play', zeilen = [['Artikel', menge + ' Leckerlis'], ['Preis', preis || w('pr')], ['Gekauft am', datum(kauf, true)], ['Bezahlt über', laden], ['Bestellnummer', w('o')]].filter(x => x[1]);
  const saetze = +w('z', 0) ? w('ht').split('\n').filter(Boolean) : [], abs = [], p = s => abs.push(['p', s]), h = s => abs.push(['h', s]), l = s => abs.push(['l', s]);
  let titel, betreff;
  if (art === 'kauf') {
    titel = 'Danke für deinen Kauf!'; betreff = 'Kaufbestätigung: ' + menge + ' Leckerlis';
    p('Dein Kauf in Pfotania hat geklappt. Die Leckerlis sind auf deinem Konto.'); abs.push(['t', zeilen]);
    if (saetze.length) { h('Deine Zustimmung'); p('Vor dem Kauf hast du am ' + datum(+w('z')) + ' bestätigt:'); saetze.forEach(l); p('Die Leckerlis wurden sofort bereitgestellt. Dein gesetzliches Widerrufsrecht ist damit erloschen.'); }
    h('Trotzdem zurückgeben'); p('Hast du von den gekauften Leckerlis noch nichts verwendet, kannst du den Kauf bis zum ' + datum(kauf + 14 * 864e5) + ' zurückgeben. Öffne dafür im Spiel: Laden, Leckerli-Shop, Meine Käufe.');
  } else {
    titel = 'Dein Widerruf ist angekommen'; betreff = 'Eingangsbestätigung: Dein Widerruf';
    p('Du hast im Spiel den Vertrag über diesen Kauf widerrufen. Dein Widerruf ist am ' + datum(Date.parse(w('et')), true) + ' bei uns eingegangen.'); abs.push(['t', zeilen]);
    p('Die ' + menge + ' Leckerlis wurden von deinem Konto abgezogen. Du bekommst dein Geld innerhalb von 14 Tagen über ' + laden + ' zurück.');
  }
  p('Hast du eine Frage? Antworte einfach auf diese E-Mail oder schreib an pfotania@web.de.');
  const fuss = 'Pfotania · Arthur Gossmann · Heidstrang 12 · 44328 Dortmund · pfotania@web.de', recht = art === 'kauf' ? RECHT : '';
  const html = '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + sauber(betreff) + '</title></head><body style="margin:0;background:#eef3fb;font-family:Arial,Helvetica,sans-serif;color:#14213d;font-size:16px;line-height:1.5"><div style="max-width:560px;margin:0 auto;padding:20px 12px">'
    + '<div style="background:#ffffff;border-radius:18px;padding:24px 22px"><div style="text-align:center"><img src="https://kmk7jj5gg7-sudo.github.io/pfotania/icon-192.png" width="64" height="64" alt="Pfotania" style="border-radius:14px"></div><h1 style="font-size:23px;line-height:1.25;text-align:center;margin:12px 0 16px">' + sauber(titel) + '</h1>'
    + (probe ? '<p style="background:#fff3cd;border-radius:10px;padding:10px 12px">Das ist ein Testkauf. Dir wurde nichts berechnet.</p>' : '')
    + abs.map(([a, s]) => a === 'h' ? '<h2 style="font-size:17px;margin:22px 0 6px">' + sauber(s) + '</h2>' : a === 'l' ? '<p style="margin:8px 0;padding:8px 12px;border-left:3px solid #1245d6;background:#f4f7fd">' + sauber(s) + '</p>'
      : a === 't' ? '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:14px 0">' + s.map(([x, y]) => '<tr><td style="padding:9px 10px 9px 0;border-bottom:1px solid #dde5f3;color:#55617a;vertical-align:top">' + x + '</td><td style="padding:9px 0;border-bottom:1px solid #dde5f3;text-align:right;font-weight:bold;word-break:break-word">' + sauber(y) + '</td></tr>').join('') + '</table>'
      : '<p style="margin:10px 0">' + sauber(s) + '</p>').join('') + '</div>'
    + (recht ? '<div style="padding:18px 22px 0;font-size:13px;color:#46526b">' + recht + '</div>' : '') + '<p style="text-align:center;font-size:13px;color:#46526b;padding:0 12px">' + fuss + '</p></div></body></html>';
  const flach = s => s.replace(/<li>/g, '\n- ').replace(/<br>|<\/(p|h2|h3|ul)>/g, '\n').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
  const text = [titel, probe ? 'Das ist ein Testkauf. Dir wurde nichts berechnet.' : '', ...abs.map(([a, s]) => a === 't' ? s.map(x => x.join(': ')).join('\n') : a === 'l' ? '- ' + s : s), recht && '----\n' + flach(recht), fuss].filter(Boolean).join('\n\n');
  return { betreff: (probe ? '[Test] ' : '') + betreff, html, text };
}
// true = verschickt (oder schon frueher), false = spaeter noch einmal, null = keine Adresse
async function bestaetigen(env, art, id, mail) {
  if (!mail) return null;
  try {
    const feld = art === 'kauf' ? 'mb' : 'mw', f = await lies(env, 'kk/' + id);
    if (!f || f[feld] || (art === 'kauf' && f.e)) return true;              // schon verschickt oder inzwischen erstattet
    const b = brief(art, id, f);
    if (!env.RESEND_KEY || /\[(Telefon|Mail)/.test(b.html)) { console.log('brief: noch nicht eingerichtet'); return false; }
    const r = await holen((env.MAIL_URL || 'https://api.resend.com') + '/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_KEY, 'content-type': 'application/json', 'idempotency-key': 'pfotania-' + art + '/' + id },
      body: JSON.stringify({ from: env.MAIL_VON || 'Pfotania <kauf@pfotania-spiel.de>', to: [mail], reply_to: 'pfotania@web.de', subject: b.betreff, html: b.html, text: b.text }) });
    if (!r.ok) { console.log('brief: Status', r.status); return false; }    // nie die Antwort ausgeben, darin kann die Adresse stehen
    await holen(db(env) + '/kk/' + id + '?updateMask.fieldPaths=' + feld, { method: 'PATCH', headers: { authorization: 'Bearer ' + await google(env), 'content-type': 'application/json' }, body: JSON.stringify({ fields: { [feld]: { integerValue: String(Date.now()) } } }) });
    return true;
  } catch (e) { console.log('brief:', e instanceof Spaeter ? e.message : e.name); return false; }
}

async function widerruf(req, env) {
  const { uid, mail } = await wer(req, env); let x; try { x = JSON.parse((await req.text()).slice(0, 1000)); } catch (e) { throw new Nein('beleg'); }
  if (!x || typeof x.id !== 'string' || !/^google_[0-9a-f]{64}$/.test(x.id)) throw new Nein('beleg'); // Apple-Kaeufe erstattet nur Apple
  try { await zurueck(env, x.id, uid); }
  catch (e) {                                                              // schon widerrufen, aber die E-Mail fehlt noch: nur die E-Mail nachholen
    const f = mail && e instanceof Nein && e.message === 'erledigt' ? await lies(env, 'kk/' + x.id) : null;
    if (!f || f.mw || f.e.stringValue !== 'widerrufen') throw e;
  }
  return { ok: true, mail: await bestaetigen(env, 'widerruf', x.id, mail) };
}

async function kauf(req, env) {
  const { uid, mail } = await wer(req, env);
  const text = await req.text(); if (text.length > 4000) throw new Nein('beleg');
  let x; try { x = JSON.parse(text); } catch (e) { throw new Nein('beleg'); }
  const k = x && x.store === 'google' ? await vonGoogle(uid, x, env) : x && x.store === 'apple' ? await vonApple(uid, x, env) : null;
  if (!k) throw new Nein('store');
  if (!Object.hasOwn(WAREN, k.ware) || !(k.menge >= 1 && k.menge <= 10)) throw new Nein('ware');
  if (k.probe && !await lies(env, 'tester/' + uid)) throw new Nein('nur-tester', 403); // Testkaeufe kosten nichts, also nur fuer Tester-Konten
  const b = WAREN[k.ware] * k.menge, zeit = n => Number.isSafeInteger(n) && n > 0 ? n : 0,
    ja = { z: zeit(x.z), v: Object.hasOwn(TEXTE, x.v) ? x.v : '', j: zeit(x.j), p: k.menge === 1 && x.w === k.ware && typeof x.p === 'string' && /^[\d.,\s€$£A-Za-zł]{1,20}$/.test(x.p) && /\d/.test(x.p) ? x.p : '' }, neu = await gutschreiben(env, uid, k, b, ja); // Zustimmung: Zeitpunkt, Fassung, Alter/Eltern
  const fertig = await k.danach();                                        // klappt das nicht, meldet die App den Kauf noch einmal, ohne zweite Gutschrift
  return { ok: true, b, neu, fertig, mail: await bestaetigen(env, 'kauf', k.id, mail) };
}

export default {
  async fetch(req, env) {
    const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'POST', 'content-type': 'application/json', 'cache-control': 'no-store' };
    const aus = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const pfad = new URL(req.url).pathname;
    if (!['/kauf', '/widerruf', '/apple'].includes(pfad) || req.method !== 'POST') return aus({ ok: false }, 404);
    try { return aus(await ({ '/kauf': kauf, '/widerruf': widerruf, '/apple': appleMeldung })[pfad](req, env)); }
    catch (e) {
      if (e instanceof Nein) return aus({ ok: false, grund: e.message }, e.status);
      console.log('spaeter:', e instanceof Spaeter ? e.message : e.name);  // nie Namen, Kennungen oder Belege ins Protokoll
      return aus({ ok: false, spaeter: true, grund: e instanceof Spaeter && e.message === 'ausstehend' ? 'ausstehend' : 'spaeter' }, 503);
    }
  },
  async scheduled(ev, env) { try { await googleZurueck(env); } catch (e) { console.log('spaeter:', e instanceof Spaeter ? e.message : e.name); } }
};
