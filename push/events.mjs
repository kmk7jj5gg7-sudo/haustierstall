// Welche Benachrichtigungen sind gerade faellig? Reine Rechnung ohne Datenbank.
import '../docs/schutz.js'; // derselbe Tuersteher wie im Spiel: kaputte oder gefaelschte Daten eines Spielers duerfen den Versand nicht stoppen
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const sammlung = (name, docs) => Object.fromEntries(Object.entries(docs || {}).map(([id, x]) => [id, globalThis.REIN(name, id, x)]).filter(x => x[1] !== undefined));
function sauber(d) {
  const users = {};
  for (const [uid, u] of Object.entries(d.users)) {
    const s = obj(u && u.save) ? u.save : null;
    users[uid] = { ...u, save: s && { ...s, pets: (globalThis.REIN('players', uid, { pets: s.pets }) || {}).pets || [], haus: obj(s.haus) ? s.haus : null,
      vis: obj(s.vis) ? Object.fromEntries(Object.entries(s.vis).filter(x => Number.isFinite(x[1]) && x[1] > 0 && x[1] < 4e12)) : {}, blocked: Array.isArray(s.blocked) ? s.blocked : [] } };
  }
  const zeit = docs => { for (const x of Object.values(docs)) x.e = x.e.filter(e => e.t > 0 && e.t < 4e12); return docs; };
  return { ...d, users, players: sammlung('players', d.players), market: sammlung('market', d.market), shows: zeit(sammlung('shows', d.shows)), entries: zeit(sammlung('entries', d.entries)),
    messages: (d.messages || []).filter(m => typeof m.from === 'string' && typeof m.to === 'string') };
}
const H = 36e5, TAG = 24 * H, RUNDE = 5 * H;
const TIER = { cat: 'Katzen', dog: 'Hunde', rabbit: 'Kaninchen', hamster: 'Hamster', pig: 'Schweine', horse: 'Pferde' };
// Babyklassen haben den Schluessel 'cat_baby' usw.
const BABY = { cat: 'Katzenbaby', dog: 'Hundebaby', rabbit: 'Kaninchenbaby', hamster: 'Hamsterbaby', pig: 'Schweinebaby', horse: 'Pferdebaby' };
for (const [k, v] of Object.entries(BABY)) TIER[k + '_baby'] = v;
const kurz = (s, n = 60) => String(s ?? '').slice(0, n);

// Mein Zuhause: nur Bauten ab 1 Stunde (Arthur 2.1.2027, 12:05). [Minuten, Text] je Stufe, Zeiten wie in docs/haus.js
const BAU = { haus: [0, [480, 'Dein Großes Haus ist fertig.'], [1440, 'Dein Traumhaus ist fertig.']], zaun: [0, [60, 'Dein Weißer Zaun ist fertig.'], [240, 'Deine Steinmauer ist fertig.']],
  blumen: [0, [90, 'Die Blumen am Zaun sind fertig.']], gem: [[120, 'Dein Gemüsegarten ist fertig.']], baum: [[180, 'Dein Apfelbaum ist fertig.']], teich: [[360, 'Dein Teich ist fertig.']], laube: [[720, 'Deine Gartenlaube ist fertig.']] };

export function ruhezeit(now) {
  const h = +new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23' }).format(now).slice(0, 2);
  return h < 8 || h >= 22;
}

// d = { users: {uid:{save}}, market: {id:doc}, entries: {uid:doc}, shows: {uid:doc}, messages: [..], reports: [..], admins: [uid] }
// Ergebnis: [{uid, key, title, body}] – key verhindert doppelte Meldungen
export function faellig(roh, now) {
  const d = sauber(roh);
  const out = [], leise = ruhezeit(now);
  const neu = (uid, key, title, body) => { if (d.users[uid]) out.push({ uid, key: uid + '|' + key, title, body }); };
  const runde = Math.floor(now / RUNDE);

  for (const [uid, { save }] of Object.entries(d.users)) {
    if (!save) continue;
    const pets = save.pets || [];
    for (const p of pets) {
      if (p.preg && p.preg.t && p.preg.t <= now) {
        neu(uid, `geburt|${p.id}|${p.preg.t}`, '🍼 Babys!', `${kurz(p.name)} hat Babys bekommen.`);
        if (p.preg.pu && !p.preg.od && p.preg.pu !== uid)
          neu(p.preg.pu, `vater|${uid}|${p.id}`, '🍼 Babys!', `${kurz(p.preg.pn)} ist Vater geworden. Der Besitzer der Mutter wählt zuerst.`);
      }
    }
    if (leise) continue;
    // bk ist leer, sobald der Spieler den fertigen Bau im Spiel gesehen hat
    const hs = save.haus, bau = hs && Object.hasOwn(BAU, hs.bk) && BAU[hs.bk][(hs.b && +hs.b[hs.bk]) || 0];
    if (bau && hs.bt > 0 && hs.bt + bau[0] * 6e4 <= now && now - hs.bt < 7 * TAG) neu(uid, `bau|${hs.bk}|${hs.bt}`, '🏡 Fertig gebaut!', bau[1]);
    if (pets.length && save.dayAt && now - save.dayAt >= TAG)
      neu(uid, `hunger|${save.dayAt}`, '🍖 Hunger!', 'Deine Tiere haben Hunger und warten auf dich.');
    if (save.quizAt && now - save.quizAt >= TAG)
      neu(uid, `quiz|${save.quizAt}`, '❓ Quiz', 'Das Quiz ist wieder da: 3 neue Fragen.');
  }

  // Besuche: jemand hat ein Tier gestreichelt
  // Eine Nachricht je Besucher und Tag, auch wenn er viele Tiere streichelt (28.12.2026)
  if (!leise) for (const [uid, { save }] of Object.entries(d.users)) {
    const besuche = {};
    for (const [k, t] of Object.entries((save && save.vis) || {})) {
      const [to, id] = k.split('|');
      if (to === uid || !(now - t < TAG)) continue;
      const tier = ((d.users[to] && d.users[to].save && d.users[to].save.pets) || []).find(p => p.id == id);
      if (!tier) continue;
      const tag = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(t);
      (besuche[`${to}|${tag}`] = besuche[`${to}|${tag}`] || []).push(tier);
    }
    for (const [z, tiere] of Object.entries(besuche)) {
      const [to, tag] = z.split('|');
      neu(to, `streich|${uid}|${tag}`, '🤚 Besuch', `${kurz(save.pname, 24)} hat ${tiere.length === 1 ? kurz(tiere[0].name) : tiere.length + ' deiner Tiere'} gestreichelt.`);
    }
  }

  // Turniere: eine Runde ist entschieden, sobald ihr 5-Stunden-Fenster vorbei ist
  const ergebnis = (docs, art) => {
    for (const [uid, x] of Object.entries(docs)) for (const e of x.e || []) {
      const r = Math.floor(e.t / RUNDE);
      if (r < runde && runde - r <= 2) neu(uid, `${art}|${e.k}|${e.t}`, '🏆 Turnier entschieden', `Dein Ergebnis bei der ${TIER[e.k] || ''}-${art === 'aus' ? 'Ausstellung' : 'Abstimmung'} ist da.`);
    }
  };
  // Ausstellung: eine pro Tag, entschieden um 22 Uhr deutscher Zeit (aeltere Anmeldungen wie frueher)
  const AUSAB = 1798002000000;
  ergebnis(Object.fromEntries(Object.entries(d.shows).map(([u, x]) => [u, { e: (x.e || []).filter(e => e.t < AUSAB) }])), 'aus');
  const istRennen = e => String(e.k).startsWith('rennen');
  // Seit 2.1.2027, 22 Uhr, zwei Runden am Tag (Ende 14 und 22 Uhr), wie rundS in index.html
  const tagVon = t => { const [d, h] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).format(t + 2 * H).split(' '); return d >= '2027-01-03' && +h >= 16 ? d + 'b' : d; };
  for (const [uid, x] of Object.entries(d.shows)) for (const e of x.e || [])
    if (!istRennen(e) && e.t >= AUSAB && tagVon(e.t) < tagVon(now) && now - e.t < 2 * TAG)
      neu(uid, `aus|${e.k}|${e.t}`, '🏆 Ausstellung entschieden', `Dein Ergebnis bei der ${TIER[e.k] || ''}-Ausstellung ist da.`);
  // Hunderennen: alle 4 Stunden, ab 5 Hunden. Gleiche Rechnung wie rplan in index.html. Nachts nicht, dann kommt die Nachricht ab 8 Uhr
  if (!leise) for (const r of rennen(d.shows, now)) if (now - r.ab < 20 * H) r.g.forEach((e, i) =>
    neu(e.u, `rennen|${e.k}|${e.t}`, i ? '🐕 Hunderennen gelaufen' : '🥇 Rennen gewonnen!', i ? `${kurz(e.n, 20)} ist Platz ${i + 1} von ${r.g.length}. Schau dir das Rennen an.` : `${kurz(e.n, 20)} hat gegen ${r.g.length - 1} Hunde gewonnen.`));
  // Abstimmung: eine pro Tag, entschieden um 22 Uhr (aeltere Anmeldungen wie frueher)
  const VAB = 1798002000000;
  ergebnis(Object.fromEntries(Object.entries(d.entries).map(([u, x]) => [u, { e: (x.e || []).filter(e => e.t < VAB) }])), 'ab');
  for (const [uid, x] of Object.entries(d.entries)) for (const e of x.e || [])
    if (e.t >= VAB && tagVon(e.t) < tagVon(now) && now - e.t < 2 * TAG)
      neu(uid, `ab|${e.k}|${e.t}`, '🏆 Abstimmung entschieden', `Dein Ergebnis bei der ${TIER[e.k] || ''}-Abstimmung ist da.`);
  if (!leise) {
    const offen = Object.entries(d.entries).flatMap(([u, x]) => (x.e || []).filter(e => tagVon(e.t) === tagVon(now)).map(() => u));
    for (const uid of Object.keys(d.users)) if (offen.some(u => u !== uid)) neu(uid, `stimme|${tagVon(now).slice(0, 10)}`, '🗳️ Abstimmung', 'Neue Tiere warten auf deine Stimme.');
  }

  for (const [id, l] of Object.entries(d.market)) {
    if (((l && d.users[l.to] && d.users[l.to].save && d.users[l.to].save.blocked) || []).includes(l.u)) continue;
    if (!l) continue;
    if (l.litter) {
      if (l.got) continue;
      if (!l.first) {
        if (now < l.until) {
          neu(l.dad, `vater|${l.u}|${l.momId}`, '🍼 Babys!', `${kurz(l.dadPet)} ist Vater geworden. ${kurz(l.owner, 24)} wählt zuerst.`);
          if (l.until - now < TAG && !leise) neu(l.u, `frist|${id}`, '⏰ Wähle dein Baby', `Sonst gehören alle Babys von ${kurz(l.mom)} dem Vater-Besitzer.`);
        } else neu(l.dad, `alle|${id}`, '🍼 Alle Babys gehören dir', `${kurz(l.owner, 24)} hat nicht rechtzeitig gewählt. Öffne das Spiel.`);
      } else if (now < l.until && (l.babies || []).length) neu(l.dad, `dran|${id}`, '🍼 Du bist dran', `Such dir ein Baby aus dem Wurf von ${kurz(l.mom)} aus.`);
    } else if (l.to) {
      const wer = `${kurz(l.pet && l.pet.name)}|${l.price}`;
      if (l.sold) neu(l.u, `verkauft|${id}|${wer}`, '💶 Verkauft', `${kurz(l.pet && l.pet.name)} wurde gekauft: +${Number(l.price) || 0} 🪙`);
      else if (l.declined) neu(l.u, `nein|${id}|${wer}|${l.to}`, '💶 Abgelehnt', `${kurz(l.toName, 24)} hat dein Angebot abgelehnt.`);
      else neu(l.to, `angebot|${id}|${wer}`, '💶 Kaufangebot', `${kurz(l.owner, 24)} bietet dir ${kurz(l.pet && l.pet.name)} für ${Number(l.price) || 0} 🪙 an.`);
    }
  }

  // Paarungsanfragen: stehen im Profil des Fragenden (da), Antworten im Profil des Gefragten (dw)
  if (!leise) for (const [u, p] of Object.entries(d.players || {})) {
    for (const r of (Array.isArray(p.da) ? p.da : []).slice(0, 60)) {
      if (!r || typeof r.k !== 'string' || !r.k.startsWith(u + '_') || typeof r.to !== 'string' || r.to === u || !(now - r.t < 2 * TAG)) continue;
      if ((d.users[r.to]?.save?.blocked || []).includes(u)) continue;
      const a = (d.players[r.to]?.dw || {})[r.k];
      if (!a) neu(r.to, `paar|${r.k}`, '❤️ Paarungsanfrage', `${kurz(p.name, 24)} möchte ${kurz(r.von === 'w' ? r.mn : r.wn)} mit ${kurz(r.von === 'w' ? r.wn : r.mn)} paaren.`);
      else neu(u, `paarantwort|${r.k}`, a[0] ? '❤️ Ja zur Paarung' : '❤️ Anfrage abgelehnt', `${kurz(d.players[r.to].name, 24)} hat auf deine Paarungsanfrage geantwortet.`);
    }
  }

  // Je Absender nur die neueste Nachricht (gegen Massen-Mitteilungen). Der Name kommt aus dem Profil, nicht aus der Nachricht (gegen falsche Namen)
  const post = new Map();
  for (const m of d.messages) { const k = m.from + '|' + m.to, a = post.get(k); if (!a || m.t > a.t) post.set(k, m); }
  for (const m of post.values()) {
    const blockiert = d.users[m.to]?.save?.blocked || [];
    if (!blockiert.includes(m.from)) neu(m.to, `post|${m.id}`, `✉️ ${kurz(d.players?.[m.from]?.name || 'Züchter', 24)}`, kurz(m.text, 120));
  }
  // Meldungen: nur ein Hinweis an die Spielleitung, ohne Namen und Text
  for (const r of d.reports || []) for (const uid of d.admins || [])
    neu(uid, `report|${r.id}`, '🚩 Neue Meldung', 'Schau in die Verwaltung unter „Meldungen“.');
  return out;
}

// Alle neuen Turnier-Ergebnisse eines Züchters in eine einzige Nachricht (Arthurs Wunsch 26.12.2026).
// sent: schon verschickte Schluessel. "keys" enthaelt alle Schluessel, die mit der Nachricht erledigt sind.
export function buendeln(liste, sent) {
  const raus = [], turnier = {}, gesehen = new Set();
  for (const n of liste) {
    if (sent[n.key] || gesehen.has(n.key)) continue;
    gesehen.add(n.key);
    if (n.key.startsWith(n.uid + '|aus|') || n.key.startsWith(n.uid + '|ab|')) (turnier[n.uid] ||= []).push(n);
    else raus.push({ ...n, keys: [n.key] });
  }
  for (const [uid, l] of Object.entries(turnier)) raus.push(l.length === 1 ? { ...l[0], keys: [l[0].key] }
    : { uid, key: l[0].key, keys: l.map(n => n.key), title: '🏆 Turniere entschieden', body: `Schau dir deine ${l.length} Ergebnisse an.` });
  return raus;
}

// Nachrichten aus dem Kontaktformular liegen in Stuecken "[Kontakt kennung 1/3] mail\ntext" in ideas: zusammensetzen, unvollstaendige warten bis zum naechsten Lauf
export function kontaktPost(docs, erledigt, hoechstens = 10) {
  const g = new Map();
  for (const d of docs) {
    const m = /^\[Kontakt (\w{1,8}) (\d{1,2})\/(\d{1,2})\] ([^\n]{0,200})\n([\s\S]*)$/.exec(String(d.text || '')); if (!m || typeof d.from !== 'string') continue;
    const key = 'kontakt_' + d.from + '_' + m[1]; if (erledigt[key]) continue;
    const a = g.get(key) || { key, n: +m[3], mail: m[4].trim(), name: String(d.name || 'Ohne Namen').slice(0, 24), t: [] }; a.t[+m[2] - 1] = m[5]; g.set(key, a);
  }
  return [...g.values()].filter(a => a.n > 0 && a.t.length === a.n && a.t.filter(x => typeof x === 'string').length === a.n).slice(0, hoechstens)
    .map(a => ({ key: a.key, mail: /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(a.mail) ? a.mail : undefined, text: `Von: ${a.name}\nE-Mail: ${a.mail}\n\n${a.t.join('')}\n\n----\nDiese Nachricht kommt aus dem Kontaktformular im Impressum. Mit „Antworten“ schreibst du direkt an den Absender.` }));
}

export function rennen(shows, now) {
  const slot = t => { const [d, h] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).format(t).split(' '); const s = d + '|' + h >= '2027-01-02|18' ? 4 : 6; return d + '|' + String((Math.floor(+h / s) + 1) * s).padStart(2, '0'); };
  const jetzt = slot(now - 6e4), raus = [], w = e => Math.max(0, Math.min(1.7, +e.w || 0));
  let vor = now; while (slot(vor) === slot(now)) vor -= 6e4; // Beginn des laufenden Abschnitts = Start des letzten Rennens
  for (const k of ['rennen', 'rennen_baby']) {
    const ein = {}; let pool = [];
    Object.entries(shows).flatMap(([u, x]) => (Array.isArray(x.e) ? x.e : []).map(e => ({ ...e, u }))).filter(e => e.k === k && +e.t > now - 14 * TAG && e.pet && typeof e.pet === 'object')
      .sort((x, y) => x.t - y.t || (x.u < y.u ? -1 : 1)).forEach(e => { (ein[slot(+e.t)] ||= []).push(e); });
    for (const s of Object.keys(ein).sort()) {
      for (const e of ein[s]) if (!pool.some(x => x.u === e.u)) pool.push(e);
      if (s < jetzt && pool.length >= 5) { const l = pool.reduce((a, e) => Math.max(a, +e.t), 0); raus.push({ s, ab: Math.min(vor, l + (slot(l) > '2027-01-02|18' ? 4 : 6) * H), g: pool.sort((x, y) => w(y) - w(x) || x.t - y.t || (x.u < y.u ? -1 : 1)) }); pool = []; }
    }
  }
  return raus;
}
