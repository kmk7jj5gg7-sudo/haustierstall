// Kaufpruefung fuer Pfotania (Cloudflare Worker, kostenloser Tarif).
// Ablauf: Spiel schickt Ausweis (Firebase) und Kaufbeleg -> hier bei Google oder Apple nachfragen -> Leckerlis in Firestore gutschreiben.
// Jeder Beleg zaehlt genau einmal (kk/{store_...}). Antwort {ok:true,b:200} heisst: gutgeschrieben, die App darf den Kauf abschliessen.
// Geheimnisse (nur in Cloudflare eintragen, nie in den Code): FIREBASE_KONTO, APPLE_KEY. Dazu die Angaben aus wrangler.toml.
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
  return d.sub;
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
  return { id: 'apple_' + (probe ? 'test_' : '') + d.transactionId, ware: d.productId, menge: d.quantity || 1, probe: probe || d.environment !== 'Production', bestellung: String(d.transactionId), land: d.storefront || '', danach: async () => true };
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
    { update: { name: name(env, 'kk/' + k.id), fields: { u: s(uid), w: s(k.ware), m: i(k.menge), b: i(b), o: s(k.bestellung), l: s(k.land), z: i(ja.z), v: s(ja.v), j: i(ja.j), ht: s((TEXTE[ja.v] || []).join('\n')), p: { booleanValue: k.probe } } }, currentDocument: { exists: false }, updateTransforms: [zeit('t')] },
    { update: { name: name(env, 'lk/' + uid), fields: { a: s('kauf') } }, updateMask: { fieldPaths: ['a'] }, updateTransforms: [{ fieldPath: 'n', increment: i(b) }, { fieldPath: 'k', increment: i(b) }, zeit('t')] }
  ] }) });
  if (r.ok) return true;
  const alt = await lies(env, 'kk/' + k.id);                              // Beleg schon da?
  if (!alt) throw new Spaeter('datenbank ' + r.status);
  if (alt.u.stringValue !== uid) throw new Nein('schon-benutzt');
  return false;
}

// ---------- Rueckzahlung (Regel von Arthur, 28.12.2026): Geld zurueck nur, wenn von den gekauften nichts ausgegeben ist ----------
// Der Store hat das Geld zurueckgegeben: unangetastete Leckerlis wieder abziehen. Ist schon etwas ausgegeben, nur vermerken (e = 'angebrochen').
// wer = Spieler widerruft selbst (Google): nur wenn alles da ist, sofort abziehen, e = 'widerrufen'. Das Geld gibt danach Arthur zurueck.
async function zurueck(env, id, nutzer) {
  const kopf = { authorization: 'Bearer ' + await google(env), 'content-type': 'application/json' }, mit = async p => {
    const r = await holen(db(env) + '/' + p, { headers: kopf }); if (r.status === 404) return null; if (!r.ok) throw new Spaeter('datenbank ' + r.status); return r.json(); };
  for (let i = 0; i < 6; i++) {
    const kk = await mit('kk/' + id);
    if (nutzer && (!kk || kk.fields.u.stringValue !== nutzer)) throw new Nein('unbekannt', 404);
    if (nutzer && kk.fields.e) throw new Nein('erledigt');
    if (nutzer && Date.now() > Date.parse(kk.fields.t.timestampValue) + 15 * 864e5) throw new Nein('frist'); // 14 Tage, der letzte Tag zaehlt ganz
    if (!kk || kk.fields.e) return 'nichts';  // unbekannt oder schon erledigt
    const uid = kk.fields.u.stringValue, b = +kk.fields.b.integerValue, lk = await mit('lk/' + uid), z = f => +(lk && lk.fields[f] && lk.fields[f].integerValue || 0);
    const voll = !!lk && z('k') >= b && z('n') >= b, e = nutzer ? 'widerrufen' : voll ? 'abgezogen' : 'angebrochen';
    if (nutzer && !voll) throw new Nein('angebrochen');
    const writes = [{ update: { name: kk.name, fields: { e: { stringValue: e } } }, updateMask: { fieldPaths: ['e'] }, currentDocument: { updateTime: kk.updateTime }, updateTransforms: [{ fieldPath: 'et', setToServerValue: 'REQUEST_TIME' }] }];
    if (voll) writes.push({ update: { name: lk.name, fields: { n: { integerValue: String(z('n') - b) }, k: { integerValue: String(z('k') - b) }, a: { stringValue: 'zurueck' } } }, updateMask: { fieldPaths: ['n', 'k', 'a'] }, currentDocument: { updateTime: lk.updateTime }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] });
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
    const d = await r.json(); for (const v of (d.voidedPurchases || []).slice(0, 12)) await zurueck(env, 'google_' + await hex(v.purchaseToken));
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

async function widerruf(req, env) {
  const uid = await wer(req, env); let x; try { x = JSON.parse((await req.text()).slice(0, 1000)); } catch (e) { throw new Nein('beleg'); }
  if (!x || typeof x.id !== 'string' || !/^google_[0-9a-f]{64}$/.test(x.id)) throw new Nein('beleg'); // Apple-Kaeufe erstattet nur Apple
  await zurueck(env, x.id, uid); return { ok: true };
}

async function kauf(req, env) {
  const uid = await wer(req, env);
  const text = await req.text(); if (text.length > 4000) throw new Nein('beleg');
  let x; try { x = JSON.parse(text); } catch (e) { throw new Nein('beleg'); }
  const k = x && x.store === 'google' ? await vonGoogle(uid, x, env) : x && x.store === 'apple' ? await vonApple(uid, x, env) : null;
  if (!k) throw new Nein('store');
  if (!Object.hasOwn(WAREN, k.ware) || !(k.menge >= 1 && k.menge <= 10)) throw new Nein('ware');
  if (k.probe && !await lies(env, 'tester/' + uid)) throw new Nein('nur-tester', 403); // Testkaeufe kosten nichts, also nur fuer Tester-Konten
  const b = WAREN[k.ware] * k.menge, zeit = n => Number.isSafeInteger(n) && n > 0 ? n : 0,
    ja = { z: zeit(x.z), v: Object.hasOwn(TEXTE, x.v) ? x.v : '', j: zeit(x.j) }, neu = await gutschreiben(env, uid, k, b, ja); // Zustimmung: Zeitpunkt, Fassung, Alter/Eltern
  const fertig = await k.danach();                                        // klappt das nicht, meldet die App den Kauf noch einmal, ohne zweite Gutschrift
  return { ok: true, b, neu, fertig };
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
