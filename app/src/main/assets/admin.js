// Betreiber-Funktionen (Sperren, Muenzen, Abstimmungen) und Ideen der Züchter. Nur Web und App.
// Wer Betreiber ist, entscheidet firestore.rules auf dem Server. ADMIN hier blendet nur den Knopf ein.
(function () {
  if (!window.firebase || !firebase.apps.length) return;
  var ADMIN = '70UWGhoOOsefhZNwZ1leEXUgKly2';
  var fs = firebase.firestore(), me = null, polls = [], votes = [], bans = {}, bereit = false, offen = null, tester = {};
  window.tz = function (u) { return tester[u] ? ' ⭐' : ''; };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var knopf = function (text, fn, hell) { var b = el('button', 'b' + (hell ? ' o' : ''), text); b.style.cssText = 'width:100%;margin-top:8px'; b.onclick = fn; return b; };
  var feld = function (tag, ph, max) { var e = el(tag); e.placeholder = ph; e.maxLength = max; e.style.cssText = 'width:100%;box-sizing:border-box;margin-top:8px;font:inherit;font-size:16px;padding:10px;border:1px solid var(--line);border-radius:12px'; if (tag === 'textarea') e.style.minHeight = '80px'; return e; };
  var liste = function (q) { return q.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }); };
  var nameOf = function (u) { return (PL[u] && PL[u].name) || (bans[u] && bans[u].name) || 'Züchter'; };
  var fehlt = function () { toast('Das hat nicht geklappt. Bitte versuch es gleich noch einmal.'); };

  function fenster(titel, bauen) {
    zu();
    var o = el('div', 'tierkarte'), c = el('div', 'card');
    o.style.cssText = 'position:fixed;inset:0;z-index:995;background:rgba(10,30,45,.75);display:flex;padding:16px;overflow:auto';
    c.style.cssText = 'width:100%;max-width:360px;margin:auto';
    o.appendChild(c); document.body.appendChild(o);
    offen = { o: o, c: c, titel: titel, bauen: bauen };
    malen();
  }
  function malen() {
    if (!offen) return;
    var c = offen.c; c.textContent = '';
    c.appendChild(el('h3', '', offen.titel));
    offen.bauen(c);
    c.appendChild(knopf(offen.zuText || 'Schließen', zu));
  }
  function zu() { if (offen) offen.o.remove(); offen = null; }
  // neue Daten: nur neu zeichnen, wenn gerade niemand tippt
  function frisch() {
    var a = document.activeElement;
    if (offen && !(a && offen.o.contains(a) && /INPUT|TEXTAREA/.test(a.tagName))) malen();
  }

  // ---- Abstimmungen ----
  var laeuft = function (p) { return p.open && (!p.bis || Date.now() < p.bis); };
  var rest = function (ms) {
    var m = Math.max(1, Math.ceil(ms / 6e4)), x = m < 60 ? [m, 'Minute', 'Minuten'] : m < 1440 ? [Math.ceil(m / 60), 'Stunde', 'Stunden'] : [Math.ceil(m / 1440), 'Tag', 'Tagen'];
    return 'Endet in ' + x[0] + ' ' + (x[0] === 1 ? x[1] : x[2]);
  };
  var meine = function (p) { return votes.filter(function (v) { return v.poll === p.id && v.uid === me; })[0]; };
  function umfrage(c, p, verwalten) {
    var box = el('div'); box.style.cssText = 'margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:10px';
    box.appendChild(el('b', '', p.q));
    var alle = votes.filter(function (v) { return v.poll === p.id; }), m = meine(p);
    var ergebnis = verwalten || m || !laeuft(p);
    (p.opts || []).forEach(function (o, i) {
      if (!ergebnis) {
        box.appendChild(knopf(o, function () {
          if (!laeuft(p)) { toast('Die Abstimmung ist schon vorbei.'); return malen(); }
          if (window.GAST) { zu(); return window.gastFrage('Zum Abstimmen brauchst du ein Konto.'); }
          fs.doc('votes/' + p.id + '_' + me).set({ poll: p.id, uid: me, choice: i }).then(function () { toast('Stimme gezählt.'); }).catch(fehlt);
        }, true));
        return;
      }
      var n = alle.filter(function (v) { return v.choice === i; }).length, pr = alle.length ? Math.round(n * 100 / alle.length) : 0;
      var z = el('div', '', o + ' · ' + n + (n === 1 ? ' Stimme' : ' Stimmen') + (m && m.choice === i ? ' ✅' : '')); z.style.marginTop = '8px';
      var bar = el('div'); bar.style.cssText = 'height:8px;border-radius:99px;background:var(--sky);overflow:hidden';
      var f = el('div'); f.style.cssText = 'height:100%;background:#1d7ab8;width:' + pr + '%';
      bar.appendChild(f); box.appendChild(z); box.appendChild(bar);
    });
    if (!laeuft(p)) box.appendChild(el('div', 'mut', 'Beendet'));
    else if (p.bis) box.appendChild(el('div', 'mut', '⏳ ' + rest(p.bis - Date.now())));
    if (verwalten) {
      if (laeuft(p)) box.appendChild(knopf('Abstimmung beenden', function () { fs.doc('polls/' + p.id).update({ open: false }).catch(fehlt); }, true));
      box.appendChild(knopf('Löschen', function () {
        if (!confirm('Abstimmung wirklich löschen?')) return;
        alle.forEach(function (v) { fs.doc('votes/' + v.id).delete().catch(function () {}); });
        fs.doc('polls/' + p.id).delete().catch(fehlt);
      }, true));
    }
    c.appendChild(box);
  }

  // ---- Ideen (fuer alle Züchter) ----
  var entwurf = '';
  window.ideen = function () {
    if (!S.plock) return;
    fenster('💡 Ideen & Abstimmung', function (c) {
      var lauf = polls.slice(0, 5);
      if (lauf.length) lauf.forEach(function (p) { umfrage(c, p); });
      else c.appendChild(el('div', 'mut', 'Gerade läuft keine Abstimmung.'));
      var h = el('h3', '', 'Dein Vorschlag'); h.style.marginTop = '16px'; c.appendChild(h);
      c.appendChild(el('div', 'mut', 'Was wünschst du dir? Nur der Betreiber liest das.'));
      var t = feld('textarea', 'Deine Idee …', 500); t.value = entwurf; t.oninput = function () { entwurf = t.value; };
      c.appendChild(t);
      c.appendChild(knopf('Vorschlag senden', function () {
        var text = t.value.trim();
        if (text.length < 3) return toast('Schreib erst deine Idee auf.');
        if (window.boese && boese(text)) return toast('Bitte ohne Schimpfwörter.');
        if (Date.now() - (S.ideeT || 0) < 60000) return toast('Warte kurz bis zum nächsten Vorschlag.');
        S.ideeT = Date.now(); save(); entwurf = ''; t.value = '';
        fs.collection('ideas').add({ from: me, name: String(S.pname || 'Züchter').slice(0, 24), text: text.slice(0, 500), t: Date.now() })
          .then(function () { toast('Danke, dein Vorschlag ist angekommen.'); })
          .catch(function () { entwurf = text; t.value = text; fehlt(); });
      }));
    });
  };
  // ---- Fehler melden (fuer alle, sein Auftrag 26.12.): liegt in derselben Sammlung wie die Vorschlaege, erkennbar am Anfang ----
  var FEHLER = /^\[Fehler · ([^\]]{1,20})\] /, fehlerListe = [], fEntwurf = '', fWo = 'Stall';
  var geraet = function () { var a = navigator.userAgent; return /iPhone|iPod/.test(a) ? 'iPhone' : /iPad/.test(a) ? 'iPad' : /Android/.test(a) ? 'Android' : 'Computer'; };
  window.fehlerMelden = function () {
    if (!S.plock || !me) return toast('Melde dich erst an.');
    fenster('🛠️ Fehler melden', function (c) {
      c.appendChild(el('div', 'mut', 'Was klappt nicht? Schreib es einfach kurz auf.'));
      var w = el('b', '', 'Wo ist es passiert?'); w.style.cssText = 'display:block;margin-top:12px'; c.appendChild(w);
      var r = el('div'); r.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 4px'; c.appendChild(r);
      ['Stall', 'Laden', 'Turniere', 'Züchter', 'Heute', 'Sonstiges'].forEach(function (n) {
        var b = el('button', 'b' + (fWo === n ? '' : ' o'), n); b.style.cssText = 'padding:8px 13px;font-size:14px;width:auto;margin:0'; b.setAttribute('aria-pressed', fWo === n);
        b.onclick = function () { fWo = n; Array.prototype.forEach.call(r.children, function (x) { var an = x === b; x.className = 'b' + (an ? '' : ' o'); x.setAttribute('aria-pressed', an); }); }; r.appendChild(b);
      });
      var t = feld('textarea', 'Zum Beispiel: Ich tippe auf Füttern, aber es passiert nichts.', 400); t.value = fEntwurf; t.oninput = function () { fEntwurf = t.value; }; c.appendChild(t);
      var h = el('div', 'mut', 'Mitgeschickt werden dein Züchtername, die Version vom Spiel und ob du iPhone, Android oder Computer benutzt.'); h.style.cssText = 'font-size:12.5px;margin-top:8px'; c.appendChild(h);
      var los = knopf('Abschicken', function () {
        var text = t.value.trim();
        if (text.length < 5) return toast('Schreib kurz auf, was nicht klappt.');
        if (Date.now() - (S.fehlT || 0) < 60000) return toast('Warte kurz bis zur nächsten Meldung.');
        los.disabled = true;
        fs.collection('ideas').add({ from: me, name: String(S.pname || 'Züchter').slice(0, 24), text: ('[Fehler · ' + fWo + '] ' + text.slice(0, 400) + '\n— ' + geraet() + ', Version ' + String(window.FN_VERSION || 'App').slice(0, 12)).slice(0, 500), t: Date.now() })
          .then(function () { S.fehlT = Date.now(); save(); fEntwurf = ''; zu(); toast('Danke! Deine Meldung ist angekommen.'); })
          .catch(function () { los.disabled = false; toast('Das hat nicht geklappt. Prüfe dein Internet.'); });
      });
      c.appendChild(los);
    });
  };
  function fehlerSeite() {
    fenster('🛠️ Fehlermeldungen', function (c) {
      zurueck(c);
      if (!fehlerListe.length) c.appendChild(el('div', 'mut', 'Keine Fehlermeldungen. Alles gut!'));
      fehlerListe.forEach(function (i) {
        var box = el('div'); box.style.cssText = 'margin-top:10px;border:1px solid var(--line);border-radius:14px;padding:10px';
        box.appendChild(el('b', '', i.name + ' · ' + (i.text.match(FEHLER) || [])[1]));
        box.appendChild(el('div', 'mut', new Date(i.t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr'));
        var t = el('div', '', i.text.replace(FEHLER, '')); t.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px'; box.appendChild(t);
        box.appendChild(knopf('Erledigt (löschen)', function () { fs.doc('ideas/' + i.id).delete().catch(fehlt); }, true));
        c.appendChild(box);
      });
    });
  }
  // ---- Kurzumfrage fuer Tester (sein Auftrag 26.12.): geht seit 28.12. einmal sofort beim Einloggen auf (S.umfA), danach ueber die Karte „Hinweise fuer dich“; liegt auch in ideas ----
  var UMF = /^\[Umfrage\] /, umfListe = [], uWahl = [{}, {}, {}], uText = '', UFRAGEN = [
    ['Spaß', '😊 Was macht dir Spaß?', ['Züchten', 'Tiere pflegen', 'Turniere', 'Rennen', 'Handeln', 'Sammeln', 'Freunde']],
    ['Nervt', '😕 Was nervt dich?', ['Zu viel zu tippen', 'Zu wenig Münzen', 'Zu lange Wartezeiten', 'Zu unübersichtlich', 'Fehler im Spiel', 'Zu wenig los', 'Nichts']],
    ['Fehlt', '💡 Was fehlt dir noch?', ['Mehr Tierarten', 'Mehr Rassen', 'Mehr Spiele', 'Mehr mit anderen', 'Stall einrichten', 'Bessere Erklärung', 'Nichts']]];
  window.umfrageOffen = function () { return !!me && me !== ADMIN && !window.GAST && !!S.plock && !S.umf && !/^(apfel|apple|play|google)tester$/.test(String(S.pname || '').toLowerCase().replace(/[^a-z]/g, '')); };
  window.umfrageFragen = function () {
    if (!window.umfrageOffen()) return;
    fenster('📝 Kurze Umfrage', function (c) { offen.zuText = 'Später';
      c.appendChild(el('div', 'mut', 'Tippe an, was für dich passt. Mehrere Antworten sind okay. Sei ruhig ehrlich!'));
      UFRAGEN.forEach(function (f, n) {
        var h = el('b', '', f[1]); h.style.cssText = 'display:block;margin-top:14px'; c.appendChild(h);
        var r = el('div'); r.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px'; c.appendChild(r);
        f[2].forEach(function (a) {
          var b = el('button', '', a), mal = function () { b.className = 'b' + (uWahl[n][a] ? '' : ' o'); b.setAttribute('aria-pressed', !!uWahl[n][a]); };
          b.style.cssText = 'padding:8px 12px;font-size:14px;width:auto;margin:0'; mal();
          b.onclick = function () { uWahl[n][a] = !uWahl[n][a]; mal(); }; r.appendChild(b);
        });
      });
      var t = feld('textarea', 'Möchtest du noch etwas sagen? (freiwillig)', 200); t.value = uText; t.oninput = function () { uText = t.value; }; t.style.marginTop = '14px'; c.appendChild(t);
      var i = el('div', 'mut', 'Nur der Betreiber liest das. Er sieht deinen Züchternamen dazu.'); i.style.cssText = 'font-size:12.5px;margin-top:8px'; c.appendChild(i);
      var los = knopf('Abschicken', function () {
        var w = UFRAGEN.map(function (f, n) { return f[2].filter(function (a) { return uWahl[n][a]; }); }), text = uText.trim().slice(0, 200);
        if (!text && !w.some(function (x) { return x.length; })) return toast('Tippe erst etwas an.');
        if (text && window.boese && boese(text)) return toast('Bitte ohne Schimpfwörter.');
        los.disabled = true;
        // Antworten als Nummern, damit immer alles in die 500 Zeichen passt
        var kurz = w.map(function (x, n) { return x.map(function (a) { return UFRAGEN[n][2].indexOf(a); }).join(','); }).join('|');
        fs.collection('ideas').add({ from: me, name: String(S.pname || 'Züchter').slice(0, 24), text: '[Umfrage] ' + kurz + '\n' + text, t: Date.now() })
          .then(function () { S.umf = 1; save(); uWahl = [{}, {}, {}]; uText = ''; zu(); toast('Danke für deine ehrliche Meinung! 💙'); })
          .catch(function () { los.disabled = false; toast('Das hat nicht geklappt. Prüfe dein Internet.'); });
      });
      c.appendChild(los);
    });
  };
  // einmal von selbst, sobald kein anderes Fenster offen ist (ganz neue Zuechter: beim zweiten Einloggen, vorher haben sie noch nichts gesehen)
  var hatTier = null;
  setInterval(function () {
    if (!SYNC) return; if (hatTier === null) hatTier = (S.pets || []).length > 0;
    if (!hatTier || S.umfA || !window.umfrageOffen() || document.hidden || offen) return;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    if (document.querySelector('#login,#blatt,#fest,#box,#chat,#wasch,#nameask,#news,#agb,#anl,#kfrage,#mg,.tierkarte,.recht,[data-lauf]')) return;
    S.umfA = 1; save(); window.umfrageFragen();
  }, 1500);
  function umfrageSeite() {
    fenster('📝 Umfrage', function (c) {
      zurueck(c);
      // je Züchter zählt nur die neueste Antwort (Liste ist nach Zeit sortiert)
      var da = {}, l = umfListe.filter(function (i) { return da[i.from] ? false : (da[i.from] = 1); }).map(function (i) {
        var z = String(i.text).replace(UMF, '').split('\n'); return { i: i, w: z[0].split('|').map(function (x) { return x ? x.split(',').map(Number) : []; }), t: z.slice(1).join('\n').trim() };
      });
      if (!l.length) return c.appendChild(el('div', 'mut', 'Noch keine Antworten. Die Umfrage kommt bei jedem Züchter einmal beim Einloggen.'));
      c.appendChild(el('div', 'mut', l.length === 1 ? '1 Züchter hat geantwortet.' : l.length + ' Züchter haben geantwortet.'));
      UFRAGEN.forEach(function (f, n) {
        var h = el('h3', '', f[1]); h.style.margin = '16px 0 4px'; c.appendChild(h);
        f[2].map(function (a, k) { return [a, l.filter(function (x) { return (x.w[n] || []).indexOf(k) >= 0; }).length]; }).filter(function (x) { return x[1]; }).sort(function (a, b) { return b[1] - a[1]; }).forEach(function (x) {
          var z = el('div'); z.style.cssText = 'display:flex;justify-content:space-between;gap:8px;margin-top:7px'; z.appendChild(el('span', '', x[0])); z.appendChild(el('b', '', x[1] + '×')); c.appendChild(z);
          var b = el('div'); b.style.cssText = 'height:8px;border-radius:99px;background:var(--sky);overflow:hidden'; var g = el('div'); g.style.cssText = 'height:100%;background:#1d7ab8;width:' + Math.round(x[1] / l.length * 100) + '%'; b.appendChild(g); c.appendChild(b);
        });
      });
      var h = el('h3', '', 'Einzeln'); h.style.margin = '18px 0 0'; c.appendChild(h);
      l.forEach(function (x) {
        var box = el('div'); box.style.cssText = 'margin-top:10px;border:1px solid var(--line);border-radius:14px;padding:10px';
        box.appendChild(el('b', '', x.i.name));
        UFRAGEN.forEach(function (f, n) { var a = (x.w[n] || []).map(function (k) { return f[2][k]; }).filter(Boolean); if (a.length) box.appendChild(el('div', 'mut', f[0] + ': ' + a.join(', '))); });
        if (x.t) { var t = el('div', '', x.t); t.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px'; box.appendChild(t); }
        box.appendChild(knopf('Löschen', function () { if (confirm('Antwort wirklich löschen?')) umfListe.filter(function (i) { return i.from === x.i.from; }).forEach(function (i) { fs.doc('ideas/' + i.id).delete().catch(fehlt); }); }, true));
        c.appendChild(box);
      });
    });
  }
  window.ideenDa = function () { return bereit; };
  window.ideenNeu = function () { return polls.some(function (p) { return laeuft(p) && !meine(p); }); };

  // ---- Verwaltung (nur Betreiber) ----
  window.verwalterDa = function () { return me === ADMIN; };
  window.verwaltung = function () {
    fenster('🛠️ Verwaltung', function (c) {
      c.appendChild(knopf('🔑 Anmeldung: ' + (anmZu ? 'geschlossen' : 'offen') + (antraege.length ? ' (' + antraege.length + ')' : ''), freischalten));
      c.appendChild(knopf('🚩 Meldungen' + (meldungen.length ? ' (' + meldungen.length + ')' : ''), meldeSeite));
      var f = offeneFotos().length;
      c.appendChild(knopf('🛠️ Fehlermeldungen' + (fehlerListe.length ? ' (' + fehlerListe.length + ')' : ''), fehlerSeite));
      c.appendChild(knopf('📝 Umfrage' + (umfListe.length ? ' (' + umfListe.length + ')' : ''), umfrageSeite));
      c.appendChild(knopf('📷 Fotos prüfen' + (f ? ' (' + f + ')' : ''), fotos));
      c.appendChild(knopf('👥 Züchter: Münzen, Leckerlis, Tiere, Sperren', spieler));
      // nur die eigenen Tiere des Betreibers (sein Ja 26.12.)
      var babys = S.pets.filter(isBaby), w = knopf(babys.length ? '🐾 Alle meine Tiere erwachsen (' + babys.length + ')' : '🐾 Alle meine Tiere erwachsen', function () {
        if (me !== ADMIN) return;
        var l = S.pets.filter(isBaby);
        if (!l.length) return toast('Du hast gerade keine Babys.');
        l.forEach(function (q) { q.born = Math.min(+q.born || Date.now(), Date.now() - 36 * 864e5); q.age = 12; });
        save(); render(); malen();
        toast(l.length === 1 ? l[0].name + ' ist jetzt erwachsen.' : l.length + ' Tiere sind jetzt erwachsen.');
      });
      c.appendChild(w);
      c.appendChild(knopf('✉️ Kontaktanfragen' + (kontakte().length ? ' (' + kontakte().length + ')' : ''), kontaktSeite));
      c.appendChild(knopf('💡 Vorschläge lesen', vorschlaege));
      c.appendChild(knopf('🗳️ Abstimmungen', abstimmungen));
    });
  };
  var zurueck = function (c) { c.appendChild(knopf('‹ Zurück', window.verwaltung, true)); };

  function spieler() {
    var suche = '';
    fenster('👥 Züchter', function (c) {
      zurueck(c);
      c.appendChild(knopf('⭐ Ich selbst (' + (S.pname || 'Admin') + ')', function () { einer(me); }));
      var s = feld('input', 'Züchter suchen', 24); s.value = suche; c.appendChild(s);
      var box = el('div'); c.appendChild(box);
      var zeigen = function () {
        box.textContent = '';
        var ids = Object.keys(PL).concat(Object.keys(bans)).filter(function (u, i, a) { return u !== me && a.indexOf(u) === i && nameOf(u).toLowerCase().indexOf(suche.toLowerCase()) >= 0; });
        ids.sort(function (a, b) { return nameOf(a).localeCompare(nameOf(b)); });
        if (!ids.length) box.appendChild(el('div', 'mut', 'Niemand gefunden.'));
        ids.forEach(function (u) { box.appendChild(knopf((bans[u] ? '🚫 ' : '') + nameOf(u), function () { einer(u); }, true)); });
      };
      s.oninput = function () { suche = s.value; zeigen(); };
      zeigen();
    });
  }
  // ---- Tiere löschen: eigene sofort, bei anderen beim naechsten Oeffnen ihres Spiels (ueber die Geschenke-Sammlung) ----
  var loescht = {};
  var tierName = function (p) { return ((T[p.type] || {}).e || '🐾') + ' ' + String(p.name || 'Tier').slice(0, 40); };
  function tierWeg(id, ps, type) {
    var p = S.pets.find(function (x) { return x.id === id && x.type === type && String(x.ps || x.id) === ps; });
    if (!p) return null;
    if (heldL(id)) return false; // Wurf wird gerade aufgeteilt
    S.pets = S.pets.filter(function (x) { return x !== p; });
    if (S.mk && S.mk[id]) delete S.mk[id];
    if (MK[me + '_' + id]) fs.doc('market/' + me + '_' + id).delete().catch(function () {});
    save(); render();
    return p;
  }
  function tiereVon(u) {
    var name = u === me ? 'Meine Tiere' : nameOf(u);
    fenster('🗑️ ' + name, function (c) {
      c.appendChild(knopf('‹ Zurück', function () { einer(u); }, true));
      var l = u === me ? S.pets : ((PL[u] && PL[u].pets) || []);
      c.appendChild(el('div', 'mut', l.length ? 'Tippe auf das Tier, das gelöscht werden soll.' : 'Keine Tiere.'));
      l.forEach(function (p) {
        var bald = loescht[u + '_' + p.id];
        c.appendChild(knopf(tierName(p) + (bald ? ' · wird gelöscht' : ''), function () { if (!bald) tierFrage(u, p); }, true));
      });
    });
  }
  function tierFrage(u, p) {
    var name = nameOf(u), q = u === me ? p : clean(p);
    fenster('Tier löschen?', function (c) {
      var b = el('div'); b.style.cssText = 'width:180px;max-width:100%;margin:0 auto'; b.innerHTML = art(ik(q), q); c.appendChild(b);
      var t = el('div', '', tierName(p)); t.style.cssText = 'text-align:center;font-weight:800;font-size:18px'; c.appendChild(t);
      c.appendChild(el('p', 'mut', (u === me ? 'Das Tier ist sofort weg.' : 'Das Tier von ' + name + ' verschwindet, sobald ' + name + ' das Spiel öffnet. ' + name + ' bekommt einen Hinweis.') + ' Das lässt sich nicht rückgängig machen.'));
      c.appendChild(knopf('🗑️ Endgültig löschen', function () {
        var ps = String(p.ps || p.id);
        if (u === me) {
          var r = tierWeg(p.id, ps, p.type);
          toast(r ? p.name + ' ist gelöscht.' : r === false ? 'Geht gerade nicht: Erst muss der Wurf aufgeteilt werden.' : 'Das Tier ist nicht mehr da.');
          return tiereVon(u);
        }
        fs.collection('gifts').add({ to: u, coins: 0, weg: p.id, ps: ps, art: p.type, t: Date.now() }).then(function () { loescht[u + '_' + p.id] = 1; toast(p.name + ' wird gelöscht.'); tiereVon(u); }).catch(fehlt);
      }));
      c.appendChild(knopf('Abbrechen', function () { tiereVon(u); }, true));
    });
  }
  function einer(u) {
    var name = nameOf(u);
    fenster(name, function (c) {
      c.appendChild(knopf('‹ Zurück', spieler, true));
      if (bans[u]) {
        c.appendChild(el('p', '', 'Dieser Züchter ist gesperrt.'));
        c.appendChild(knopf('Sperre aufheben', function () { fs.doc('ok/' + u).set({ t: Date.now() }).catch(function () {}); fs.doc('bans/' + u).delete().then(function () { toast(name + ' ist wieder freigegeben.'); spieler(); }).catch(fehlt); }));
        return;
      }
      var n = feld('input', 'Wie viele Münzen?', 6); n.inputMode = 'numeric'; c.appendChild(n);
      c.appendChild(knopf('🪙 Münzen geben', function () {
        var z = Math.floor(Number(n.value));
        if (!(z > 0 && z <= 100000)) return toast('Bitte eine Zahl von 1 bis 100000.');
        n.value = '';
        fs.collection('gifts').add({ to: u, coins: z, t: Date.now() }).then(function () { toast(name + ' bekommt ' + z + ' Münzen.'); }).catch(fehlt);
      }));
      var l = feld('input', 'Wie viele Leckerlis?', 6); l.inputMode = 'numeric'; c.appendChild(l);
      c.appendChild(knopf('🍪 Leckerlis geben', function () {
        var z = Math.floor(Number(l.value));
        if (!(z > 0 && z <= 100000)) return toast('Bitte eine Zahl von 1 bis 100000.');
        l.value = '';
        fs.collection('gifts').add({ to: u, coins: 0, treats: z, t: Date.now() }).then(function () { toast(name + ' bekommt ' + z + ' Leckerlis.'); }).catch(fehlt);
      }));
      c.appendChild(knopf('🗑️ Tiere löschen', function () { tiereVon(u); }, true));
      if (u === me) return;
      c.appendChild(knopf(tester[u] ? '⭐ Tester-Abzeichen wegnehmen' : '⭐ Tester-Abzeichen geben', function () {
        var hat = !!tester[u], r = fs.doc('tester/' + u);
        (hat ? r.delete() : r.set({ t: Date.now() })).then(function () { toast(hat ? 'Abzeichen weggenommen.' : name + ' ist jetzt Tester ⭐'); einer(u); }).catch(fehlt);
      }, true));
      c.appendChild(knopf('🚫 Züchter sperren', function () {
        if (confirm(name + ' wirklich sperren?')) sperren(u, name, spieler);
      }, true));
    });
  }
  // ---- Meldungen ----
  // Der Versand auf dem Server legt jede Meldung als ideas/meldung_<Kennung> ab; nur der Betreiber liest sie
  var meldungen = [], meldHoert = false, meldZahl = 0;
  function meldungenHoeren() {
    if (meldHoert || me !== ADMIN) return;
    meldHoert = true;
    fs.collection('ideas').onSnapshot(function (q) {
      meldungen = liste(q).filter(function (i) { return i.meldung; }).sort(function (a, b) { return b.t - a.t; });
      if (meldungen.length > meldZahl) toast('🚩 Neue Meldung. Schau in die Verwaltung.');
      meldZahl = meldungen.length; frisch(); render();
    }, function () { meldHoert = false; });
  }
  setInterval(meldungenHoeren, 3000);
  function meldeSeite() {
    fenster('🚩 Meldungen', function (c) {
      zurueck(c);
      if (!meldungen.length) c.appendChild(el('div', 'mut', 'Keine offenen Meldungen.'));
      meldungen.forEach(function (m) {
        var box = el('div'); box.style.cssText = 'margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:10px';
        box.appendChild(el('b', '', 'Gemeldet: ' + (m.name || 'Züchter')));
        box.appendChild(el('div', 'mut', new Date(m.t).toLocaleDateString('de-DE') + ' · von ' + (m.melder || 'Züchter')));
        var t = el('div', '', m.text); t.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0';
        box.appendChild(t);
        if (m.about && m.about !== ADMIN) {
          if (bans[m.about]) box.appendChild(el('div', 'mut', '🚫 Schon gesperrt.'));
          else box.appendChild(knopf('🚫 Züchter sperren', function () {
            if (confirm((m.name || 'Züchter') + ' wirklich sperren?')) sperren(m.about, m.name || 'Züchter');
          }, true));
        }
        box.appendChild(knopf('✅ Erledigt', function () { fs.doc('ideas/' + m.id).delete().catch(fehlt); }));
        c.appendChild(box);
      });
    });
  }
  function sperren(u, name, danach) {
    fs.doc('bans/' + u).set({ name: name, t: Date.now() }).then(function () {
      // aus den oeffentlichen Listen nehmen
      ['players/', 'entries/', 'ballots/', 'shows/'].forEach(function (p) { fs.doc(p + u).delete().catch(function () {}); });
      fs.collection('market').get().then(function (q) { q.docs.forEach(function (d) { if (d.id.indexOf(u + '_') === 0) d.ref.delete(); }); }).catch(function () {});
      toast(name + ' ist gesperrt.'); if (danach) danach(); else frisch();
    }).catch(fehlt);
  }

  // ---- Fotos pruefen ----
  // Entscheidungen liegen als tester/foto_<Bild> in der Datenbank: schreiben darf nur der Betreiber, lesen alle Mitspieler
  function alleFotos() {
    var l = [], da = {};
    Object.keys(PL).forEach(function (u) {
      if (u === me || bans[u]) return;
      (PL[u].pets || []).forEach(function (p) {
        if (!p || !fotoOk(p.foto)) return;
        var h = fotoH(p.foto);
        if (da[u + h]) return;
        da[u + h] = 1;
        l.push({ u: u, h: h, foto: p.foto, tier: String(p.name || 'Tier').slice(0, 40) });
      });
    });
    return l;
  }
  function offeneFotos() { return alleFotos().filter(function (x) { return FOTOS[x.h] === undefined; }); }
  function entscheiden(h, ok) {
    fs.doc('tester/foto_' + h).set({ ok: ok, t: Date.now() }).then(function () { toast(ok ? 'Foto freigegeben.' : 'Foto abgelehnt.'); }).catch(fehlt);
  }
  function fotos() {
    fenster('📷 Fotos prüfen', function (c) {
      zurueck(c);
      var karte = function (x, frei) {
        var box = el('div'); box.style.cssText = 'margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:10px;text-align:center';
        var img = el('img'); img.src = x.foto; img.alt = ''; img.style.cssText = 'max-width:100%;max-height:260px;border-radius:12px';
        box.appendChild(img);
        box.appendChild(el('div', 'mut', x.tier + ' von ' + nameOf(x.u)));
        if (!frei) box.appendChild(knopf('✅ Freigeben', function () { entscheiden(x.h, true); }));
        box.appendChild(knopf(frei ? '❌ Doch wieder wegnehmen' : '❌ Ablehnen', function () {
          if (confirm('Foto von ' + nameOf(x.u) + ' ablehnen?')) entscheiden(x.h, false);
        }, true));
        c.appendChild(box);
      };
      var alle = alleFotos();
      var offen_ = alle.filter(function (x) { return FOTOS[x.h] === undefined; });
      var frei = alle.filter(function (x) { return FOTOS[x.h] === true; });
      if (!offen_.length) c.appendChild(el('p', 'mut', 'Gerade wartet kein Foto.'));
      offen_.forEach(function (x) { karte(x, false); });
      if (frei.length) c.appendChild(el('h3', '', 'Schon freigegeben'));
      frei.forEach(function (x) { karte(x, true); });
    });
  }
  // eigene Seite: abgelehnte Fotos entfernen (ein neues Hochladen ist dann frei); Fotos des Betreibers gelten sofort
  var fotosDa = false, fotoGemeldet = 0;
  function meineFotos() {
    if (!fotosDa || !SYNC || !S.plock) return;
    var weg = [];
    S.pets.forEach(function (p) {
      if (!p.foto || !fotoOk(p.foto)) return;
      var h = fotoH(p.foto);
      if (me === ADMIN) { if (FOTOS[h] !== true) { FOTOS[h] = true; entscheiden(h, true); } return; }
      if (FOTOS[h] === false) { delete p.foto; p.fo = (p.fo || 0) + 1; weg.push(p.name); }
    });
    if (me === ADMIN) {
      var n = offeneFotos().length;
      if (n > fotoGemeldet) { toast('📷 Ein Foto wartet. Schau in die Verwaltung.'); render(); }
      fotoGemeldet = n;
    }
    if (!weg.length) return;
    save(); render();
    fenster('📷 Foto nicht freigegeben', function (c) {
      c.appendChild(el('p', '', 'Das Foto von ' + weg.join(', ') + ' wurde nicht freigegeben. Du kannst kostenlos ein anderes hochladen.'));
    });
  }
  setInterval(meineFotos, 5000);

  // Kontaktformular aus dem Impressum: lange Nachrichten kommen in Teilen und werden hier zusammengesetzt
  var KONT = /^\[Kontakt (\w{1,8}) (\d)\/(\d)\] ([^\n]{1,90})\n/, kontListe = [];
  function kontakte() {
    var m = {};
    kontListe.forEach(function (i) { var x = KONT.exec(String(i.text)); if (!x) return; var k = i.from + x[1], e = m[k] || (m[k] = { name: i.name, mail: x[4], t: +i.t || 0, teile: [], ids: [] }); e.teile[+x[2]] = String(i.text).slice(x[0].length); e.ids.push(i.id); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.t - a.t; });
  }
  function kontaktSeite() {
    fenster('✉️ Kontaktanfragen', function (c) {
      zurueck(c);
      var l = kontakte();
      if (!l.length) c.appendChild(el('div', 'mut', 'Keine offenen Anfragen.'));
      l.forEach(function (i) {
        var box = el('div'); box.style.cssText = 'margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:10px';
        box.appendChild(el('b', '', i.name)); box.appendChild(el('div', 'mut', i.mail + ' · ' + new Date(i.t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })));
        var t = el('div', '', i.teile.join('')); t.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0'; box.appendChild(t);
        var a = el('a', 'b', '✉️ Per E-Mail antworten'); a.href = 'mailto:' + encodeURIComponent(i.mail).replace('%40', '@') + '?subject=' + encodeURIComponent('Deine Nachricht an Pfotania'); a.style.cssText = 'display:block;text-align:center;text-decoration:none;margin-bottom:8px'; box.appendChild(a);
        box.appendChild(knopf('✅ Erledigt (löschen)', function () { if (confirm('Anfrage wirklich löschen?')) i.ids.forEach(function (id) { fs.doc('ideas/' + id).delete().catch(fehlt); }); }, true));
        c.appendChild(box);
      });
    });
  }
  function vorschlaege() {
    var daten = null;
    var stop = fs.collection('ideas').onSnapshot(function (q) { daten = liste(q).filter(function (i) { return !i.meldung && !FEHLER.test(String(i.text)) && !UMF.test(String(i.text)) && !KONT.test(String(i.text)); }).sort(function (a, b) { return b.t - a.t; }); frisch(); }, function () { daten = []; fehlt(); frisch(); });
    fenster('💡 Vorschläge', function (c) {
      c.appendChild(knopf('‹ Zurück', function () { stop(); window.verwaltung(); }, true));
      if (!daten) return c.appendChild(el('div', 'mut', '…'));
      if (!daten.length) c.appendChild(el('div', 'mut', 'Noch keine Vorschläge.'));
      daten.forEach(function (i) {
        var box = el('div'); box.style.cssText = 'margin-top:10px;border:1px solid var(--line);border-radius:14px;padding:10px';
        box.appendChild(el('b', '', i.name));
        box.appendChild(el('div', 'mut', new Date(i.t).toLocaleDateString('de-DE')));
        var t = el('div', '', i.text); t.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px'; box.appendChild(t);
        box.appendChild(knopf('Erledigt (löschen)', function () { fs.doc('ideas/' + i.id).delete().catch(fehlt); }, true));
        c.appendChild(box);
      });
    });
  }
  function abstimmungen() {
    var neu = { q: '', o: ['', '', '', ''], std: 24 };
    fenster('🗳️ Abstimmungen', function (c) {
      zurueck(c);
      var q = feld('input', 'Frage', 120); q.value = neu.q; q.oninput = function () { neu.q = q.value; }; c.appendChild(q);
      neu.o.forEach(function (v, i) {
        var f = feld('input', 'Antwort ' + (i + 1) + (i > 1 ? ' (freiwillig)' : ''), 40); f.value = v; f.oninput = function () { neu.o[i] = f.value; }; c.appendChild(f);
      });
      c.appendChild(el('div', 'mut', 'Wie lange läuft sie?'));
      var d = el('select'); d.style.cssText = 'width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border:1px solid var(--line);border-radius:12px';
      [[1, '1 Stunde'], [6, '6 Stunden'], [24, '1 Tag'], [72, '3 Tage'], [168, '1 Woche'], [0, 'Ohne Ende (ich beende sie selbst)']].forEach(function (x) { var o = el('option', '', x[1]); o.value = x[0]; d.appendChild(o); });
      d.value = neu.std; d.onchange = function () { neu.std = Number(d.value); }; c.appendChild(d);
      c.appendChild(knopf('Abstimmung starten', function () {
        var opts = neu.o.map(function (x) { return x.trim(); }).filter(Boolean), frage = neu.q.trim();
        if (!frage || opts.length < 2) return toast('Frage und mindestens zwei Antworten fehlen.');
        fs.collection('polls').add({ q: frage, opts: opts, t: Date.now(), open: true, bis: neu.std ? Date.now() + neu.std * 36e5 : 0 }).then(function () { neu.q = ''; neu.o = ['', '', '', '']; toast('Abstimmung läuft.'); document.activeElement.blur(); malen(); }).catch(fehlt);
      }));
      polls.forEach(function (p) { umfrage(c, p, true); });
    });
  }

  // ---- Freischaltung neuer Züchter (nur Betreiber) ----
  var antraege = [], anmZu = false;
  window.anfragenNeu = function () { return antraege.length + (me === ADMIN ? offeneFotos().length + meldungen.length + kontakte().length : 0); };
  function freischalten() {
    fenster('🔑 Anmeldung', function (c) {
      zurueck(c);
      c.appendChild(el('div', 'mut', anmZu ? 'Die Anmeldung ist geschlossen. Neue Züchter kommen nur mit deiner Freischaltung rein.' : 'Die Anmeldung ist offen. Jeder kann sofort mitspielen.'));
      c.appendChild(knopf(anmZu ? '🔓 Anmeldung öffnen' : '🔒 Anmeldung schließen', function () {
        var r = fs.doc('config/zu'), neu = !anmZu;
        (neu ? r.set({ t: Date.now() }) : r.delete()).then(function () { toast(neu ? 'Anmeldung geschlossen.' : 'Anmeldung offen.'); }).catch(fehlt);
      }));
      if (!antraege.length) { if (anmZu) c.appendChild(el('div', 'mut', 'Gerade wartet niemand.')); }
      antraege.forEach(function (a) {
        var box = el('div'); box.style.cssText = 'margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:10px';
        box.appendChild(el('b', '', String(a.name || 'Ohne Namen').slice(0, 24)));
        box.appendChild(el('div', 'mut', new Date(a.t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })));
        box.appendChild(knopf('✅ Freischalten', function () {
          fs.doc('ok/' + a.id).set({ t: Date.now() }).then(function () { return fs.doc('antrag/' + a.id).delete(); }).then(function () { toast('Freigeschaltet.'); }).catch(fehlt);
        }));
        box.appendChild(knopf('Ablehnen', function () { fs.doc('antrag/' + a.id).delete().catch(fehlt); }, true));
        c.appendChild(box);
      });
    });
  }

  // ---- Sperre und Geschenke ----
  function sperre(da) {
    var o = document.getElementById('gesperrt');
    if (!da) { if (o) location.reload(); return; }
    window.gesperrt = true;
    if (o) return;
    o = el('div'); o.id = 'gesperrt';
    o.style.cssText = 'position:fixed;inset:0;z-index:1100;background:var(--sky);display:flex;align-items:center;justify-content:center;padding:16px';
    var c = el('div', 'card'); c.style.cssText = 'max-width:360px;width:100%;text-align:center';
    c.appendChild(el('h2', '', '🚫 Du bist gesperrt'));
    c.appendChild(el('p', '', 'Der Betreiber hat dein Konto gesperrt. Wenn du das für einen Fehler hältst, schreib an die Adresse im Impressum.'));
    c.appendChild(knopf('Impressum', function () { location.href = 'impressum.html'; }, true));
    c.appendChild(knopf('Konto löschen', function () { location.href = 'loeschen.html'; }, true));
    o.appendChild(c); document.body.appendChild(o);
  }
  var unterwegs = {};
  function geschenk(d) {
    if (!SYNC || !S.plock) return setTimeout(function () { geschenk(d); }, 1500);
    if (unterwegs[d.id]) return;
    unterwegs[d.id] = 1;
    var g = d.data();
    if (g.weg) {
      var fort = tierWeg(Number(g.weg), String(g.ps), g.art);
      if (fort === false) return setTimeout(function () { delete unterwegs[d.id]; geschenk(d); }, 60000);
      if (fort) fenster('Tier entfernt', function (c) { c.appendChild(el('p', '', 'Der Betreiber hat dein Tier „' + fort.name + '“ gelöscht. Wenn du das für einen Fehler hältst, schreib an die Adresse im Impressum.')); });
      d.ref.delete().catch(function () {});
      return;
    }
    var z = Math.max(0, Math.floor(Number(g.coins)) || 0), lk = Math.max(0, Math.floor(Number(g.treats)) || 0);
    S.geschenke = S.geschenke || [];
    if (S.geschenke.indexOf(d.id) < 0 && (z > 0 || lk > 0)) {
      S.money += z; S.treats = (S.treats || 0) + lk; S.geschenke = S.geschenke.concat(d.id).slice(-30); save(); render();
      toast((me === ADMIN ? '🎁 ' : '🎁 Geschenk vom Betreiber: ') + [z ? '+' + z + ' 🪙' : '', lk ? '+' + lk + ' 🍪' : ''].filter(Boolean).join(' und '));
    }
    d.ref.delete().catch(function () {});
  }

  // Restzeit mitlaufen lassen
  setInterval(function () { if (polls.some(function (p) { return p.bis; })) frisch(); }, 30000);

  firebase.auth().onAuthStateChanged(function (u) {
    if (!u || me) return;
    me = u.uid;
    var nichts = function () {};
    var neuZeichnen = function () { var a = document.activeElement; if (!a || a.tagName !== 'INPUT') render(); };
    fs.collection('polls').onSnapshot(function (q) { polls = liste(q).sort(function (a, b) { return b.t - a.t; }); var erst = !bereit; bereit = true; frisch(); if (erst || tab === 'stall') neuZeichnen(); }, nichts);
    fs.collection('votes').onSnapshot(function (q) { votes = liste(q); frisch(); if (tab === 'stall') neuZeichnen(); }, nichts);
    fs.collection('tester').onSnapshot(function (q) { tester = {}; for (var k in FOTOS) delete FOTOS[k]; q.docs.forEach(function (d) { if (d.id.indexOf('foto_') === 0) FOTOS[d.id.slice(5)] = !!d.data().ok; else tester[d.id] = 1; }); fotosDa = true; meineFotos(); frisch(); if (tester[me] && !S.tabz) { S.tabz = 1; save(); toast('⭐ Du hast das Tester-Abzeichen bekommen!'); } neuZeichnen(); }, nichts);
    fs.doc('bans/' + me).onSnapshot(function (d) { sperre(d.exists); }, nichts);
    fs.collection('gifts').where('to', '==', me).onSnapshot(function (q) { q.docs.forEach(geschenk); }, nichts);
    if (me === ADMIN) fs.collection('ideas').onSnapshot(function (q) {
      fehlerListe = liste(q).filter(function (i) { return !i.meldung && FEHLER.test(String(i.text)); }).sort(function (a, b) { return b.t - a.t; });
      kontListe = liste(q).filter(function (i) { return !i.meldung && KONT.test(String(i.text)); });
      var kNeu = kontakte().reduce(function (a, k) { return Math.max(a, k.t); }, 0);
      (function sagenK() { if (!SYNC || !S.plock) return setTimeout(sagenK, 1500); if (kNeu > (S.kontS || 0)) { S.kontS = kNeu; save(); toast('✉️ Neue Kontaktanfrage. Schau in die Verwaltung.'); } })();
      umfListe = liste(q).filter(function (i) { return !i.meldung && UMF.test(String(i.text)); }).sort(function (a, b) { return b.t - a.t; });
      var neueste = fehlerListe.length ? +fehlerListe[0].t || 0 : 0;
      (function sagen() { if (!SYNC || !S.plock) return setTimeout(sagen, 1500); if (neueste > (S.fehlS || 0)) { S.fehlS = neueste; save(); toast('🛠️ Neue Fehlermeldung. Schau in die Verwaltung.'); } })();
      frisch();
    }, nichts);
    if (me === ADMIN) { fs.doc('config/zu').onSnapshot(function (d) { var war = anmZu; anmZu = d.exists; if (war !== anmZu) { frisch(); neuZeichnen(); } }, nichts); fs.collection('antrag').onSnapshot(function (q) { var mehr = q.docs.length > antraege.length; antraege = liste(q).sort(function (a, b) { return a.t - b.t; }); if (mehr) toast('🔑 Jemand möchte mitspielen. Schau in die Verwaltung.'); frisch(); neuZeichnen(); }, nichts); fs.collection('bans').onSnapshot(function (q) { bans = {}; q.docs.forEach(function (d) { bans[d.id] = d.data(); }); frisch(); }, nichts); neuZeichnen(); }
  });
})();
