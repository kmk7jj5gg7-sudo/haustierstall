// Leckerlis kaufen: Kauf-Fenster, Kaufbedingungen und Meldung an die Kaufpruefung. Texte: Arthur 28.12.2026, 14:51; die zwei Haekchen im Wortlaut von Arthur, 15:08.
// Bruecke zur App: PfotaniaKauf.kaufen(ware, uid, appleKennung) und PfotaniaKauf.fertig(beleg).
// Dazu PfotaniaKauf.start(uid) beim Anmelden: Die App holt die echten Preise (kaufPreise({lk50:'0,99 €'})) und meldet offene Kaeufe noch einmal.
// Die App meldet zurueck: kaufMeldung({art:'ok',store:'google',token}|{art:'ok',store:'apple',id}|{art:'abbruch'|'ausstehend'|'fehler'}).
(function () {
  if (!window.KAUF_AN) return;
  var P = { 50: ['lk50', '0,99 €'], 200: ['lk200', '3,49 €'], 400: ['lk400', '5,99 €'], 800: ['lk800', '10,99 €'] }, laeuft = false, timer = 0;
  // Fassung der Haekchen-Texte. Aendert sich ein Wort, hier und in worker.js (TEXTE) eine neue Nummer anlegen, die alte dort stehen lassen.
  var FASSUNG = 'h1';
  var app = function () { return window.PfotaniaKauf; }, ort = function (n) { return 'pf_kauf_' + n + '_' + UID; };
  var lies = function (n, d) { try { return JSON.parse(localStorage.getItem(ort(n))) || d; } catch (e) { return d; } }, merk = function (n, v) { try { localStorage.setItem(ort(n), JSON.stringify(v)); } catch (e) {} };
  document.head.insertAdjacentHTML('beforeend', '<style>#kauf{position:fixed;inset:0;z-index:998;background:#0009;display:flex;align-items:flex-end;justify-content:center}#kauf>div{background:var(--p2);width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:26px 26px 0 0;padding:16px 16px calc(20px + env(safe-area-inset-bottom,0px));text-align:center}#kauf .pk{display:flex;justify-content:space-between;align-items:center;gap:10px;border:1px solid var(--line);border-radius:14px;padding:14px;font-size:20px;font-weight:800}#kauf label{display:flex;gap:12px;align-items:flex-start;text-align:left;border:2px solid #1245d6;border-radius:14px;padding:12px;margin:12px 0;line-height:1.4;cursor:pointer}#kauf input{width:26px;height:26px;flex:none;margin:0}#kauf .l{text-align:left;line-height:1.45;margin:10px 0}#kauf .kb{background:none;border:0;font:inherit;font-size:15px;color:inherit;text-decoration:underline;padding:12px;min-height:44px;cursor:pointer}</style>');
  function auf(titel, html) { zu(); var o = document.createElement('div'); o.id = 'kauf'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', titel); o.innerHTML = '<div><h2>' + titel + '</h2>' + html + '</div>'; document.body.append(o); o.onclick = function (e) { if (e.target === o) zu(); }; return o; }
  function zu() { var o = document.getElementById('kauf'); if (o) o.remove(); }
  var BED = [['Bezahlung', 'Einmalige Zahlung über Google Play oder den App Store, kein Abo. Alle Preise sind Endpreise.'],
    ['Bereitstellung', 'Die Leckerlis werden deinem Konto direkt nach der Zahlung gutgeschrieben.'],
    ['Widerruf und Rückgabe', 'Die Leckerlis werden sofort bereitgestellt. Dem stimmst du vor dem Kauf zu, dadurch erlischt dein gesetzliches Widerrufsrecht. Unabhängig davon kannst du den Kauf innerhalb von 14 Tagen zurückgeben, solange du keine der gekauften Leckerlis verwendet hast. Nach der ersten Verwendung ist keine Rückgabe mehr möglich.'],
    ['Verwendung', 'Im Spiel verdiente Leckerlis werden immer vor den gekauften verwendet.'],
    ['Erstattung', 'Wird der Kaufpreis erstattet, werden die gekauften Leckerlis wieder abgezogen, soweit sie noch da sind. Verdiente Leckerlis bleiben dir. War schon etwas davon verwendet, können wir weitere Käufe für dein Konto sperren.'],
    ['Minderjährige', 'Wer unter 18 ist, braucht die Zustimmung der Eltern.']];
  window.kaufBedingungen = function (danach) {
    var o = auf('Kaufbedingungen', BED.map(function (b, i) { return '<div class="l"><b>' + (i + 1) + '. ' + b[0] + '</b><br>' + b[1] + '</div>'; }).join('') + '<button class="b o big" id="kz">Schließen</button>');
    o.querySelector('#kz').onclick = function () { if (danach) danach(); else zu(); };
  };
  // Echte Preise aus dem Store, gemeldet von der App. Bis dahin gelten die Preise oben.
  window.kaufPreise = function (o) { Object.keys(P).forEach(function (n) { if (o && typeof o[P[n][0]] === 'string') P[n][1] = o[P[n][0]].slice(0, 20); }); render(); };
  window.kaufPreis = function (n) { return P[n] ? esc(P[n][1]) : ''; };
  window.kaufKnopf = function (n) { return '<button class="b s" style="width:100%" onclick="kaufen(' + n + ')">Kaufen</button>'; };
  // Kaufsperre (ks/{uid}): setzt nur die Kaufpruefung, wenn der Store Geld fuer angebrochene Leckerlis zurueckgegeben hat
  var gesperrt = false, sperre = function () { return firebase.firestore().doc('ks/' + UID).get({ source: 'server' }).then(function (s) { return gesperrt = s.exists; }); };
  function sperrInfo() { var o = auf('Käufe sind gesperrt', '<div class="l">Ein Kauf wurde erstattet, obwohl schon Leckerlis daraus verwendet waren. Deshalb kannst du mit diesem Konto gerade nichts kaufen. Spielen kannst du ganz normal weiter.</div><div class="l">Stimmt da etwas nicht? Schreib uns an pfotania@web.de.</div><button class="b big" id="kz">Schließen</button>'); o.querySelector('#kz').onclick = zu; }
  window.kaufen = function (n, ja) {
    var p = P[n]; if (!p) return;
    if (window.GAST) return window.gastFrage ? gastFrage('Zum Kaufen brauchst du ein Konto. So gehen deine Leckerlis nicht verloren.') : 0;
    if (!app()) return toast('Kaufen kannst du nur in der App.'); if (gesperrt) return sperrInfo();
    var o = auf('Leckerlis kaufen', '<div class="pk"><span>🍪 ' + n + ' Leckerlis</span><span style="white-space:nowrap">' + esc(p[1]) + '</span></div><label><input type="checkbox" id="kj"><span>Ich stimme ausdrücklich zu, dass mit der Bereitstellung der gekauften Leckerlis unmittelbar nach dem Kauf und damit vor Ablauf der Widerrufsfrist begonnen wird.</span></label><label><input type="checkbox" id="kj2"><span>Ich bestätige, dass ich weiß, dass ich mein Widerrufsrecht mit Beginn der Vertragserfüllung verliere.</span></label>' + (S.k18 ? '' : '<label><input type="checkbox" id="kj3"><span>Ich bin mindestens 18 Jahre alt oder meine Eltern haben Käufen in Pfotania zugestimmt.</span></label>') + '<div class="mut" style="font-size:15px;margin:0 0 12px">Ungenutzte Leckerlis kannst du trotzdem 14 Tage lang zurückgeben.</div><button class="b big" id="kw" disabled>Weiter zum Bezahlen</button><button class="b o big" id="kz">Abbrechen</button><button class="kb" id="kb">Kaufbedingungen</button>');
    var j = o.querySelector('#kj'), j2 = o.querySelector('#kj2'), j3 = o.querySelector('#kj3'), alle = function () { return j.checked && j2.checked && (!j3 || j3.checked); }, w = o.querySelector('#kw'), pruef = function () { w.disabled = !alle(); };
    j.checked = !!(ja && ja[0]); j2.checked = !!(ja && ja[1]); if (j3) { j3.checked = !!(ja && ja[2]); j3.onchange = pruef; } pruef(); j.onchange = j2.onchange = pruef;
    o.querySelector('#kz').onclick = zu;
    o.querySelector('#kb').onclick = function () { var h = [j.checked, j2.checked, !!(j3 && j3.checked)]; kaufBedingungen(function () { kaufen(n, h); }); };
    w.onclick = function () {
      if (!alle() || w.disabled) return; w.disabled = true; w.textContent = 'Einen Moment …';
      if (j3) { S.k18 = Date.now(); save(); } // die Frage nach dem Alter kommt nur einmal je Konto
      sperre().then(function (x) { return x ? null : kennung(UID); }).then(function (k) { if (!k) return sperrInfo(); merk('ja', { w: p[0], t: Date.now(), v: FASSUNG, j: S.k18, p: p[1] }); zu(); app().kaufen(p[0], UID, k); }).catch(function () { zu(); toast('Das hat nicht geklappt. Bitte versuch es noch einmal.'); });
    };
  };
  // ---- Meine Kaeufe: Stand jedes Kaufs und Widerruf. Der Betreiber sieht die letzten Kaeufe von allen. ----
  var tag = function (t) { return new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }); }, z = function (x) { return Math.max(0, +x || 0); };
  // neueste zuerst: Was von den gekauften noch da ist, zaehlt zuerst zum neuesten Kauf
  function staende(l, k) { return l.map(function (x) { var d = x.t && x.t.toMillis ? x.t.toMillis() : Date.now(), bis = d + 14 * 864e5, ganz = false; if (!x.e) { ganz = k >= x.b; k = ganz ? k - x.b : 0; }
    return { x: x, d: d, bis: bis, st: x.e === 'widerrufen' ? 'widerrufen' : x.e === 'angebrochen' ? 'rest' : x.e ? 'erstattet' : !ganz ? 'benutzt' : Date.now() > bis + 864e5 ? 'vorbei' : 'offen' }; }); }
  var WORT = { widerrufen: 'Widerrufen, das Geld wird erstattet', erstattet: 'Erstattet', rest: 'Erstattet, der Rest wurde abgezogen', benutzt: 'Schon verwendet, kein Widerruf mehr möglich', vorbei: 'Die 14 Tage sind vorbei', offen: 'Noch nichts verwendet' };
  function zeile(s, oben) { var a = (Object.keys(P).filter(function (n) { return P[n][0] === s.x.w; })[0] || 0), e = a && s.x.m === 1 ? ' · ' + esc(P[a][1]) : '';
    return '<div class="pk" style="font-size:16px;font-weight:400;margin-top:10px;text-align:left"><span style="min-width:0;overflow-wrap:anywhere">' + (oben || '') + '<b>🍪 ' + z(s.x.b) + ' Leckerlis</b><span class="mut" style="display:block">' + tag(s.d) + e + '</span><b style="display:block;font-size:14px' + (s.st === 'offen' ? ';color:var(--gt)' : '') + '">' + WORT[s.st] + '</b></span></div>'; }
  window.meineKaeufe = function () {
    if (window.GAST) return window.gastFrage ? gastFrage('Käufe gibt es nur mit einem Konto.') : 0;
    var chef = !!(window.verwalterDa && verwalterDa()), fs = firebase.firestore(), o = auf(chef ? 'Alle Käufe' : 'Meine Käufe', '<div id="kl" class="mut">Einen Moment …</div><button class="b o big" id="kz">Schließen</button>'); o.querySelector('#kz').onclick = zu;
    var kl = o.querySelector('#kl'), q = chef ? fs.collection('kk').orderBy('t', 'desc').limit(60) : fs.collection('kk').where('u', '==', UID);
    q.get().then(function (r) {
      var l = r.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).sort(function (a, b) { return (b.t ? b.t.toMillis() : 0) - (a.t ? a.t.toMillis() : 0); });
      if (!l.length) { kl.textContent = 'Noch keine Käufe.'; return; }
      var us = l.map(function (x) { return x.u; }).filter(function (u, i, a) { return a.indexOf(u) === i; });
      var zuL = []; return (chef ? fs.collection('ks').get().then(function (q) { zuL = q.docs.map(function (d) { return d.id; }); }) : Promise.resolve()).then(function () { return Promise.all(us.map(function (u) { return fs.doc('lk/' + u).get().then(function (s) { return staende(l.filter(function (x) { return x.u === u; }), s.exists ? z(s.data().k) : 0); }); })); }).then(function (g) {
        var a = [].concat.apply([], g).sort(function (x, y) { return y.d - x.d; }); kl.className = '';
        kl.innerHTML = a.map(function (s, i) {
          var oben = chef ? '<span class="mut" style="display:block">' + esc(String((PL[s.x.u] || {}).name || (s.x.u === UID ? S.pname : 'Gelöschtes Konto')).slice(0, 24)) + (s.x.p ? ' · Testkauf' : '') + '</span>' : '';
          return zeile(s, oben) + (chef && s.st === 'widerrufen' ? '<div class="mut" style="text-align:left;overflow-wrap:anywhere">Bitte das Geld in der Play Console zurückgeben. Bestellung: ' + esc(String(s.x.o)) + '</div>' : '')
            + (chef && s.st === 'rest' && zuL.indexOf(s.x.u) >= 0 ? '<button class="b o big" style="margin-top:8px" data-f="' + i + '">Käufe wieder erlauben</button>' : '')
            + (!chef && s.st === 'offen' ? '<button class="b o big" style="margin-top:8px" data-w="' + i + '">Vertrag widerrufen</button><div class="mut" style="font-size:14px">Möglich bis ' + tag(s.bis) + '</div>' : '');
        }).join('');
        kl.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { b.disabled = true; fs.doc('ks/' + a[b.dataset.f].x.u).delete().then(function () { toast('Dieses Konto darf wieder kaufen.'); meineKaeufe(); }).catch(function () { b.disabled = false; toast('Das hat nicht geklappt. Prüfe dein Internet.'); }); }; });
        kl.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { widerrufen(a[b.dataset.w]); }; });
      });
    }).catch(function () { kl.textContent = 'Das konnte nicht geladen werden. Prüfe dein Internet.'; });
  };
  function widerrufen(s) {
    var apfel = /^apple_/.test(s.x.id), o = auf('Vertrag widerrufen', zeile(s) + '<div class="l">' + (apfel ? 'Käufe aus dem App Store erstattet Apple. Dort kannst du den Kauf jetzt zurückgeben. Danach werden die ' + z(s.x.b) + ' Leckerlis abgezogen.' : 'Die ' + z(s.x.b) + ' Leckerlis werden sofort abgezogen. Danach bekommst du dein Geld über Google Play zurück.') + '</div><button class="b big" id="kw">' + (apfel ? 'Weiter zu Apple' : 'Widerruf bestätigen') + '</button><button class="b o big" id="kz">Abbrechen</button>');
    o.querySelector('#kz').onclick = meineKaeufe;
    var w = o.querySelector('#kw'); w.onclick = function () {
      if (apfel) { zu(); if (app() && app().erstattung) app().erstattung(String(s.x.o)); else window.open('https://reportaproblem.apple.com', '_blank'); return; }
      w.disabled = true; w.textContent = 'Einen Moment …';
      firebase.auth().currentUser.getIdToken().then(function (t) { return fetch(window.KAUF_URL.replace(/kauf$/, 'widerruf'), { method: 'POST', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ id: s.x.id }) }); })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (!r.ok) { meineKaeufe(); return toast(r.grund === 'angebrochen' ? 'Von diesem Kauf ist schon etwas verwendet.' : r.grund === 'frist' ? 'Die 14 Tage sind vorbei.' : r.grund === 'erledigt' ? 'Dieser Kauf ist schon widerrufen.' : 'Das hat nicht geklappt. Bitte versuch es später noch einmal.'); }
          if (r.mail === false) nachholen('widerruf', { id: s.x.id });
          firebase.firestore().collection('ideas').add({ from: UID, name: String(S.pname || 'Züchter').slice(0, 24), text: '[Widerruf] ' + z(s.x.b) + ' Leckerlis, Kauf vom ' + tag(s.d) + '. Bestellung: ' + s.x.o + '. Bitte das Geld in der Play Console zurückgeben.', t: Date.now() }).catch(function () {});
          var d = auf('Widerruf eingegangen', '<div class="l">Dein Widerruf vom ' + new Date().toLocaleString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' Uhr ist bei uns angekommen.</div><div class="l">' + z(s.x.b) + ' Leckerlis, Kauf vom ' + tag(s.d) + '<br>Bestellung: ' + esc(String(s.x.o)) + '</div><div class="l">Du bekommst dein Geld innerhalb von 14 Tagen über Google Play zurück.</div>' + (r.mail === null ? '' : '<div class="l">Die Bestätigung schicken wir dir auch per E-Mail.</div>') + '<button class="b big" id="kz">Schließen</button>'); d.querySelector('#kz').onclick = zu;
        }).catch(function () { meineKaeufe(); toast('Das hat nicht geklappt. Prüfe dein Internet.'); });
    };
  }
  // gleiche Rechnung wie appleKennung in worker.js
  function kennung(uid) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode('pfotania:' + uid)).then(function (b) { var h = [].map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-5' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32); }); }
  var nr = function (x) { return x.token || x.id; };
  window.kaufMeldung = function (m) {
    if (!m) return; if (m.art === 'abbruch') return;
    if (m.art === 'ausstehend') return toast('Deine Zahlung wird noch geprüft. Die Leckerlis kommen danach von selbst.');
    if (m.art !== 'ok' || !nr(m)) return toast('Der Kauf hat nicht geklappt. Dir wurde nichts berechnet.');
    if (!UID) return setTimeout(function () { kaufMeldung(m); }, 1000);
    var l = lies('offen', []), ja = lies('ja', null);
    if (!l.some(function (x) { return nr(x) === nr(m); })) l.push({ store: m.store, token: m.token, id: m.id, z: ja ? ja.t : 0, v: ja ? ja.v : '', j: ja ? ja.j : 0, w: ja ? ja.w : '', p: ja ? ja.p : '' }); // p = gezeigter Preis fuer die Bestaetigung
    merk('offen', l); melden();
  };
  // Beleg so lange melden, bis die Kaufpruefung geantwortet hat. Erst danach schliesst die App den Kauf ab.
  function melden() {
    clearTimeout(timer); var x = lies('offen', [])[0], u = firebase.auth().currentUser; if (!x || laeuft || !u || u.uid !== UID) return; laeuft = true;
    var weg = function () { merk('offen', lies('offen', []).filter(function (y) { return nr(y) !== nr(x); })); };
    u.getIdToken().then(function (t) { return fetch(window.KAUF_URL, { method: 'POST', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify(x) }); })
      .then(function (r) { return r.json(); }).then(function (r) {
        laeuft = false;
        if (r.ok) { weg(); if (r.mail === false) nachholen('kauf', x); if (app()) app().fertig(nr(x)); if (r.neu) toast('🍪 +' + r.b + ' Leckerlis. Danke für deinen Kauf!'); return melden(); }
        if (r.spaeter || r.grund === 'ausweis') { if (r.grund === 'ausstehend') { weg(); return melden(); } throw 0; } // ausstehend: die App meldet sich, wenn bezahlt ist
        weg(); toast('Der Kauf konnte nicht bestätigt werden. Bitte schreib uns über das Kontaktformular.'); melden();
      }).catch(function () { laeuft = false; timer = setTimeout(melden, 30000); });
  }
  // Bestaetigung per E-Mail kam nicht durch: alle paar Minuten noch einmal darum bitten
  function nachholen(weg, x) { var l = lies('brief', []); l.push({ a: weg, x: x, n: 0 }); merk('brief', l.slice(-20)); }
  function briefe() {
    var l = lies('brief', []), b = l[0], u = firebase.auth().currentUser; if (!b || !u || u.uid !== UID) return;
    l.shift(); if (++b.n < 300) l.push(b); merk('brief', l);
    u.getIdToken().then(function (t) { return fetch(window.KAUF_URL.replace(/kauf$/, b.a), { method: 'POST', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify(b.x) }); })
      .then(function (r) { return r.json(); }).then(function (r) { if (r.spaeter || r.mail === false || r.grund === 'ausweis') return; merk('brief', lies('brief', []).filter(function (y) { return JSON.stringify(y.x) !== JSON.stringify(b.x) || y.a !== b.a; })); }).catch(function () {});
  }
  window.kaufBriefe = briefe; setInterval(function () { if (UID && SYNC) briefe(); }, 300000);
  setInterval(function () { if (UID && !laeuft && lies('offen', []).length) melden(); }, 60000);
  window.addEventListener('online', melden);
  var w = setInterval(function () { if (UID && SYNC) { clearInterval(w); melden(); if (!window.GAST) sperre().catch(function () {}); if (!window.GAST && app() && app().start) app().start(UID); } }, 1000);
})();
