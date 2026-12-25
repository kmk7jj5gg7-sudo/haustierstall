// Betreiber-Funktionen (Sperren, Muenzen, Abstimmungen) und Ideen der Spieler. Nur Web und App.
// Wer Betreiber ist, entscheidet firestore.rules auf dem Server. ADMIN hier blendet nur den Knopf ein.
(function () {
  if (!window.firebase || !firebase.apps.length) return;
  var ADMIN = '70UWGhoOOsefhZNwZ1leEXUgKly2';
  var fs = firebase.firestore(), me = null, polls = [], votes = [], bans = {}, bereit = false, offen = null, tester = {};
  window.tz = function (u) { return tester[u] ? ' ⭐' : ''; };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var knopf = function (text, fn, hell) { var b = el('button', 'b' + (hell ? ' o' : ''), text); b.style.cssText = 'width:100%;margin-top:8px'; b.onclick = fn; return b; };
  var feld = function (tag, ph, max) { var e = el(tag); e.placeholder = ph; e.maxLength = max; e.style.cssText = 'width:100%;box-sizing:border-box;margin-top:8px;font:inherit;font-size:16px;padding:10px;border:1px solid #bfe3f7;border-radius:12px'; if (tag === 'textarea') e.style.minHeight = '80px'; return e; };
  var liste = function (q) { return q.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }); };
  var nameOf = function (u) { return (PL[u] && PL[u].name) || (bans[u] && bans[u].name) || 'Spieler'; };
  var fehlt = function () { toast('Das hat nicht geklappt. Sind die neuen Regeln in Firebase veröffentlicht?'); };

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
    c.appendChild(knopf('Schließen', zu));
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
    var box = el('div'); box.style.cssText = 'margin-top:12px;border:1px solid #bfe3f7;border-radius:14px;padding:10px';
    box.appendChild(el('b', '', p.q));
    var alle = votes.filter(function (v) { return v.poll === p.id; }), m = meine(p);
    var ergebnis = verwalten || m || !laeuft(p);
    (p.opts || []).forEach(function (o, i) {
      if (!ergebnis) {
        box.appendChild(knopf(o, function () {
          if (!laeuft(p)) { toast('Die Abstimmung ist schon vorbei.'); return malen(); }
          fs.doc('votes/' + p.id + '_' + me).set({ poll: p.id, uid: me, choice: i }).then(function () { toast('Stimme gezählt.'); }).catch(fehlt);
        }, true));
        return;
      }
      var n = alle.filter(function (v) { return v.choice === i; }).length, pr = alle.length ? Math.round(n * 100 / alle.length) : 0;
      var z = el('div', '', o + ' · ' + n + (n === 1 ? ' Stimme' : ' Stimmen') + (m && m.choice === i ? ' ✅' : '')); z.style.marginTop = '8px';
      var bar = el('div'); bar.style.cssText = 'height:8px;border-radius:99px;background:#dff1fb;overflow:hidden';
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

  // ---- Ideen (fuer alle Spieler) ----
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
        fs.collection('ideas').add({ from: me, name: String(S.pname || 'Spieler').slice(0, 24), text: text.slice(0, 500), t: Date.now() })
          .then(function () { toast('Danke, dein Vorschlag ist angekommen.'); })
          .catch(function () { entwurf = text; t.value = text; fehlt(); });
      }));
    });
  };
  window.ideenDa = function () { return bereit; };
  window.ideenNeu = function () { return polls.some(function (p) { return laeuft(p) && !meine(p); }); };

  // ---- Verwaltung (nur Betreiber) ----
  window.verwalterDa = function () { return me === ADMIN; };
  window.verwaltung = function () {
    fenster('🛠️ Verwaltung', function (c) {
      c.appendChild(knopf('🔑 Neue Spieler freischalten' + (antraege.length ? ' (' + antraege.length + ')' : ''), freischalten));
      c.appendChild(knopf('👥 Spieler: Münzen, Leckerlies, Sperren', spieler));
      c.appendChild(knopf('💡 Vorschläge lesen', vorschlaege));
      c.appendChild(knopf('🗳️ Abstimmungen', abstimmungen));
    });
  };
  var zurueck = function (c) { c.appendChild(knopf('‹ Zurück', window.verwaltung, true)); };

  function spieler() {
    var suche = '';
    fenster('👥 Spieler', function (c) {
      zurueck(c);
      var s = feld('input', 'Spieler suchen', 24); s.value = suche; c.appendChild(s);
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
  function einer(u) {
    var name = nameOf(u);
    fenster(name, function (c) {
      c.appendChild(knopf('‹ Zurück', spieler, true));
      if (bans[u]) {
        c.appendChild(el('p', '', 'Dieser Spieler ist gesperrt.'));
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
      var l = feld('input', 'Wie viele Leckerlies?', 6); l.inputMode = 'numeric'; c.appendChild(l);
      c.appendChild(knopf('🍪 Leckerlies geben', function () {
        var z = Math.floor(Number(l.value));
        if (!(z > 0 && z <= 100000)) return toast('Bitte eine Zahl von 1 bis 100000.');
        l.value = '';
        fs.collection('gifts').add({ to: u, coins: 0, treats: z, t: Date.now() }).then(function () { toast(name + ' bekommt ' + z + ' Leckerlies.'); }).catch(fehlt);
      }));
      c.appendChild(knopf(tester[u] ? '⭐ Tester-Abzeichen wegnehmen' : '⭐ Tester-Abzeichen geben', function () {
        var hat = !!tester[u], r = fs.doc('tester/' + u);
        (hat ? r.delete() : r.set({ t: Date.now() })).then(function () { toast(hat ? 'Abzeichen weggenommen.' : name + ' ist jetzt Tester ⭐'); einer(u); }).catch(fehlt);
      }, true));
      c.appendChild(knopf('🚫 Spieler sperren', function () {
        if (!confirm(name + ' wirklich sperren?')) return;
        fs.doc('bans/' + u).set({ name: name, t: Date.now() }).then(function () {
          // aus den oeffentlichen Listen nehmen
          ['players/', 'entries/', 'ballots/', 'shows/'].forEach(function (p) { fs.doc(p + u).delete().catch(function () {}); });
          fs.collection('market').get().then(function (q) { q.docs.forEach(function (d) { if (d.id.indexOf(u + '_') === 0) d.ref.delete(); }); }).catch(function () {});
          toast(name + ' ist gesperrt.'); spieler();
        }).catch(fehlt);
      }, true));
    });
  }
  function vorschlaege() {
    var daten = null;
    var stop = fs.collection('ideas').onSnapshot(function (q) { daten = liste(q).sort(function (a, b) { return b.t - a.t; }); frisch(); }, function () { daten = []; fehlt(); frisch(); });
    fenster('💡 Vorschläge', function (c) {
      c.appendChild(knopf('‹ Zurück', function () { stop(); window.verwaltung(); }, true));
      if (!daten) return c.appendChild(el('div', 'mut', '…'));
      if (!daten.length) c.appendChild(el('div', 'mut', 'Noch keine Vorschläge.'));
      daten.forEach(function (i) {
        var box = el('div'); box.style.cssText = 'margin-top:10px;border:1px solid #bfe3f7;border-radius:14px;padding:10px';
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
      var d = el('select'); d.style.cssText = 'width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border:1px solid #bfe3f7;border-radius:12px';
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

  // ---- Freischaltung neuer Spieler (nur Betreiber) ----
  var antraege = [];
  window.anfragenNeu = function () { return antraege.length; };
  function freischalten() {
    fenster('🔑 Neue Spieler', function (c) {
      zurueck(c);
      if (!antraege.length) c.appendChild(el('div', 'mut', 'Gerade wartet niemand.'));
      antraege.forEach(function (a) {
        var box = el('div'); box.style.cssText = 'margin-top:12px;border:1px solid #bfe3f7;border-radius:14px;padding:10px';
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
    o.style.cssText = 'position:fixed;inset:0;z-index:1100;background:#dff1fb;display:flex;align-items:center;justify-content:center;padding:16px';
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
    var g = d.data(), z = Math.max(0, Math.floor(Number(g.coins)) || 0), lk = Math.max(0, Math.floor(Number(g.treats)) || 0);
    S.geschenke = S.geschenke || [];
    if (S.geschenke.indexOf(d.id) < 0 && (z > 0 || lk > 0)) {
      S.money += z; S.treats = (S.treats || 0) + lk; S.geschenke = S.geschenke.concat(d.id).slice(-30); save(); render();
      toast('🎁 Geschenk vom Betreiber: ' + [z ? '+' + z + ' 🪙' : '', lk ? '+' + lk + ' 🍪' : ''].filter(Boolean).join(' und '));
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
    fs.collection('tester').onSnapshot(function (q) { tester = {}; q.docs.forEach(function (d) { tester[d.id] = 1; }); if (tester[me] && !S.tabz) { S.tabz = 1; save(); toast('⭐ Du hast das Tester-Abzeichen bekommen!'); } neuZeichnen(); }, nichts);
    fs.doc('bans/' + me).onSnapshot(function (d) { sperre(d.exists); }, nichts);
    fs.collection('gifts').where('to', '==', me).onSnapshot(function (q) { q.docs.forEach(geschenk); }, nichts);
    if (me === ADMIN) { fs.collection('antrag').onSnapshot(function (q) { var mehr = q.docs.length > antraege.length; antraege = liste(q).sort(function (a, b) { return a.t - b.t; }); if (mehr) toast('🔑 Jemand möchte mitspielen. Schau in die Verwaltung.'); frisch(); neuZeichnen(); }, nichts); fs.collection('bans').onSnapshot(function (q) { bans = {}; q.docs.forEach(function (d) { bans[d.id] = d.data(); }); frisch(); }, nichts); neuZeichnen(); }
  });
})();
