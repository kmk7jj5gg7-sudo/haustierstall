// Leckerli-Konto: Der gueltige Stand steht in der Datenbank (lk/{uid}), nicht im Spielstand.
// Gutschriften nur mit bekanntem Grund, jeder Grund genau einmal (lkb/{uid}_{grund}); Betraege prueft firestore.rules.
// Gekaufte Leckerlis schreibt nur der Server gut. S.treats ist nur noch die Anzeige.
// S.lkq = noch nicht gebuchte Schritte, S.lks = Stand, den das Spiel zuletzt selbst gebildet hat.
(function () {
  if (!window.GUTHABEN_AN || !window.firebase) return;
  var fs = firebase.firestore(), uid = null, stand = null, laeuft = false, spaeter = 0, eigene = null;
  var zahl = function (x) { return Math.max(0, Math.floor(+x) || 0); };
  function q() { return Array.isArray(S.lkq) ? S.lkq : (S.lkq = []); }
  function soll() { return Math.max(0, q().reduce(function (a, x) { return a + (+x.b || 0); }, stand)); }
  function zeigen() { if (stand === null) return false; var n = soll(), neu = S.treats !== n; S.treats = S.lks = n; return neu; }
  // Gutschrift vormerken, z. B. lkGut('stufe_3', 10)
  window.lkGut = function (grund, betrag) {
    betrag = zahl(betrag); if (!betrag) return;
    ausgaben();
    if (window.lkWartet(grund)) return;
    q().push({ g: grund, b: betrag });
    S.treats = S.lks = zahl(S.treats) + betrag; bald();
  };
  window.lkWartet = function (grund) { return q().some(function (x) { return x.g === grund; }); };
  // Alles, was das Spiel von S.treats abzieht, wird als Ausgabe gebucht. Mehr als erlaubt wird nie uebernommen.
  function ausgaben() {
    if (S.lks === undefined) return;
    var d = zahl(S.treats) - S.lks;
    if (d < 0) { q().push({ a: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), b: d }); S.lks = S.treats; bald(); }
    else if (d > 0) S.treats = S.lks;
  }
  var alt = window.save; window.save = function () { ausgaben(); return alt.apply(this, arguments); };
  function bald(ms) { clearTimeout(spaeter); spaeter = setTimeout(buchen, ms || 300); }
  function buchen() {
    var x = q()[0]; if (!x || laeuft || stand === null || window.gesperrt) return;
    laeuft = true; eigene = null;
    var k = fs.doc('lk/' + uid), zeit = firebase.firestore.FieldValue.serverTimestamp(), beleg = x.g && fs.doc('lkb/' + uid + '_' + x.g);
    fs.runTransaction(function (t) {
      return t.get(k).then(function (s) {
        var n = s.exists ? zahl(s.data().n) : 0, g = s.exists ? zahl(s.data().k) : 0; // k = gekaufte, die noch nicht angefasst sind
        if (x.a) {
          if (s.exists && s.data().a === x.a) return n;               // war schon gebucht
          n = Math.max(0, n + x.b); t.update(k, { n: n, k: Math.min(g, n), a: x.a, t: zeit }); // verdiente zuerst ausgeben
          return n;
        }
        return t.get(beleg).then(function (b) {
          if (b.exists) return n;                                     // diesen Grund gab es schon
          t.set(beleg, { u: uid, g: x.g, b: x.b, t: zeit }); t.update(k, { n: n + x.b, k: g, a: x.g, t: zeit }); return n + x.b;
        });
      });
    }).then(function (n) { fertig(n); }, function (e) {
      laeuft = false;
      if (e && e.code === 'permission-denied' && x.g) return fertig(stand); // nicht erlaubt oder zu alt: verfaellt
      bald(15000);
    });
    function fertig(n) { laeuft = false; stand = eigene === null ? n : eigene; if (/^gesch_/.test(x.g || '')) fs.doc('gifts/' + x.g.slice(6)).delete().catch(function () {}); S.lkq = q().filter(function (y) { return x.a ? y.a !== x.a : y.g !== x.g; }); zeigen(); alt(); render(); if (q().length) bald(); }
  }
  var warte = setInterval(function () {
    if (!SYNC || !UID) return; clearInterval(warte); uid = UID;
    var k = fs.doc('lk/' + uid);
    var hoeren = function () {
      k.onSnapshot({ includeMetadataChanges: true }, function (s) {
        if (!s.exists || s.metadata.fromCache || s.metadata.hasPendingWrites) return;
        if (laeuft) { var x = q()[0]; if (eigene !== null || x && s.data().a === (x.a || x.g)) eigene = zahl(s.data().n); return; } // die Buchung meldet ihr Ergebnis selbst
        ausgaben(); stand = zahl(s.data().n);
        if (S.lks === undefined) S.lkq = [];                          // erster Start mit Konto
        if (zeigen()) { alt(); render(); }
        if (q().length) bald();
      }, function () { setTimeout(hoeren, 30000); });
    };
    var anlegen = function () {
      k.get().then(function (s) { if (!s.exists) return k.set({ n: 0, k: 0, a: '', t: firebase.firestore.FieldValue.serverTimestamp() }); })
        .then(hoeren, function () { setTimeout(anlegen, 15000); });
    };
    anlegen();
  }, 300);
  window.addEventListener('online', function () { bald(); });
})();
