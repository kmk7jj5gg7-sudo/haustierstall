// Leckerlis kaufen: Kauf-Fenster, Kaufbedingungen und Meldung an die Kaufpruefung. Texte: Arthur 28.12.2026, 14:51.
// Bruecke zur App: PfotaniaKauf.kaufen(ware, uid, appleKennung) und PfotaniaKauf.fertig(beleg).
// Die App meldet zurueck: kaufMeldung({art:'ok',store:'google',token}|{art:'ok',store:'apple',id}|{art:'abbruch'|'ausstehend'|'fehler'}).
(function () {
  if (!window.KAUF_AN) return;
  var P = { 50: ['lk50', '0,99 €'], 200: ['lk200', '3,49 €'], 400: ['lk400', '5,99 €'], 800: ['lk800', '10,99 €'] }, laeuft = false, timer = 0;
  var app = function () { return window.PfotaniaKauf; }, ort = function (n) { return 'pf_kauf_' + n + '_' + UID; };
  var lies = function (n, d) { try { return JSON.parse(localStorage.getItem(ort(n))) || d; } catch (e) { return d; } }, merk = function (n, v) { try { localStorage.setItem(ort(n), JSON.stringify(v)); } catch (e) {} };
  document.head.insertAdjacentHTML('beforeend', '<style>#kauf{position:fixed;inset:0;z-index:998;background:#0009;display:flex;align-items:flex-end;justify-content:center}#kauf>div{background:var(--p2);width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:26px 26px 0 0;padding:16px 16px calc(20px + env(safe-area-inset-bottom,0px));text-align:center}#kauf .pk{display:flex;justify-content:space-between;align-items:center;gap:10px;border:1px solid var(--line);border-radius:14px;padding:14px;font-size:20px;font-weight:800}#kauf label{display:flex;gap:12px;align-items:flex-start;text-align:left;border:2px solid #1245d6;border-radius:14px;padding:12px;margin:12px 0;line-height:1.4;cursor:pointer}#kauf input{width:26px;height:26px;flex:none;margin:0}#kauf .l{text-align:left;line-height:1.45;margin:10px 0}#kauf .kb{background:none;border:0;font:inherit;font-size:15px;color:inherit;text-decoration:underline;padding:12px;min-height:44px;cursor:pointer}</style>');
  function auf(titel, html) { zu(); var o = document.createElement('div'); o.id = 'kauf'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', titel); o.innerHTML = '<div><h2>' + titel + '</h2>' + html + '</div>'; document.body.append(o); o.onclick = function (e) { if (e.target === o) zu(); }; return o; }
  function zu() { var o = document.getElementById('kauf'); if (o) o.remove(); }
  var BED = [['Bezahlung', 'Einmalige Zahlung über Google Play oder den App Store, kein Abo. Alle Preise sind Endpreise.'],
    ['Bereitstellung', 'Die Leckerlis werden deinem Konto direkt nach der Zahlung gutgeschrieben.'],
    ['Widerruf', 'Du kannst den Kauf innerhalb von 14 Tagen widerrufen, solange du keine der gekauften Leckerlis verwendet hast. Mit der ersten Verwendung erlischt das Widerrufsrecht.'],
    ['Verwendung', 'Im Spiel verdiente Leckerlis werden immer vor den gekauften verwendet.'],
    ['Erstattung', 'Wird der Kaufpreis erstattet, werden die gekauften Leckerlis wieder abgezogen.'],
    ['Minderjährige', 'Wer unter 18 ist, braucht die Zustimmung der Eltern.']];
  window.kaufBedingungen = function (danach) {
    var o = auf('Kaufbedingungen', BED.map(function (b, i) { return '<div class="l"><b>' + (i + 1) + '. ' + b[0] + '</b><br>' + b[1] + '</div>'; }).join('') + '<button class="b o big" id="kz">Schließen</button>');
    o.querySelector('#kz').onclick = function () { if (danach) danach(); else zu(); };
  };
  window.kaufKnopf = function (n) { return '<button class="b s" style="width:100%" onclick="kaufen(' + n + ')">Kaufen</button>'; };
  window.kaufen = function (n, ja) {
    var p = P[n]; if (!p) return;
    if (window.GAST) return window.gastFrage ? gastFrage('Zum Kaufen brauchst du ein Konto. So gehen deine Leckerlis nicht verloren.') : 0;
    if (!app()) return toast('Kaufen kannst du nur in der App.');
    var o = auf('Leckerlis kaufen', '<div class="pk"><span>🍪 ' + n + ' Leckerlis</span><span style="white-space:nowrap">' + p[1] + '</span></div><label><input type="checkbox" id="kj"><span>Ich stimme zu, dass die Leckerlis sofort bereitgestellt werden. Mir ist bekannt, dass mein Widerrufsrecht erlischt, sobald ich davon etwas verwende.</span></label><button class="b big" id="kw" disabled>Weiter zum Bezahlen</button><button class="b o big" id="kz">Abbrechen</button><button class="kb" id="kb">Kaufbedingungen</button>');
    var j = o.querySelector('#kj'), w = o.querySelector('#kw');
    j.checked = ja === true; w.disabled = !j.checked; j.onchange = function () { w.disabled = !j.checked; };
    o.querySelector('#kz').onclick = zu;
    o.querySelector('#kb').onclick = function () { var h = j.checked; kaufBedingungen(function () { kaufen(n, h); }); };
    w.onclick = function () {
      if (!j.checked || w.disabled) return; w.disabled = true; w.textContent = 'Einen Moment …';
      kennung(UID).then(function (k) { merk('ja', { w: p[0], t: Date.now() }); zu(); app().kaufen(p[0], UID, k); }).catch(function () { zu(); toast('Das hat nicht geklappt. Bitte versuch es noch einmal.'); });
    };
  };
  // gleiche Rechnung wie appleKennung in worker.js
  function kennung(uid) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode('pfotania:' + uid)).then(function (b) { var h = [].map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-5' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32); }); }
  var nr = function (x) { return x.token || x.id; };
  window.kaufMeldung = function (m) {
    if (!m) return; if (m.art === 'abbruch') return;
    if (m.art === 'ausstehend') return toast('Deine Zahlung wird noch geprüft. Die Leckerlis kommen danach von selbst.');
    if (m.art !== 'ok' || !nr(m)) return toast('Der Kauf hat nicht geklappt. Dir wurde nichts berechnet.');
    if (!UID) return setTimeout(function () { kaufMeldung(m); }, 1000);
    var l = lies('offen', []), ja = lies('ja', null);
    if (!l.some(function (x) { return nr(x) === nr(m); })) l.push({ store: m.store, token: m.token, id: m.id, z: ja ? ja.t : 0 });
    merk('offen', l); melden();
  };
  // Beleg so lange melden, bis die Kaufpruefung geantwortet hat. Erst danach schliesst die App den Kauf ab.
  function melden() {
    clearTimeout(timer); var x = lies('offen', [])[0], u = firebase.auth().currentUser; if (!x || laeuft || !u || u.uid !== UID) return; laeuft = true;
    var weg = function () { merk('offen', lies('offen', []).filter(function (y) { return nr(y) !== nr(x); })); };
    u.getIdToken().then(function (t) { return fetch(window.KAUF_URL, { method: 'POST', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify(x) }); })
      .then(function (r) { return r.json(); }).then(function (r) {
        laeuft = false;
        if (r.ok) { weg(); if (app()) app().fertig(nr(x)); if (r.neu) toast('🍪 +' + r.b + ' Leckerlis. Danke für deinen Kauf!'); return melden(); }
        if (r.spaeter || r.grund === 'ausweis') { if (r.grund === 'ausstehend') { weg(); return melden(); } throw 0; } // ausstehend: die App meldet sich, wenn bezahlt ist
        weg(); toast('Der Kauf konnte nicht bestätigt werden. Bitte schreib uns über das Kontaktformular.'); melden();
      }).catch(function () { laeuft = false; timer = setTimeout(melden, 30000); });
  }
  setInterval(function () { if (UID && !laeuft && lies('offen', []).length) melden(); }, 60000);
  window.addEventListener('online', melden);
  var w = setInterval(function () { if (UID && SYNC) { clearInterval(w); melden(); } }, 1000);
})();
