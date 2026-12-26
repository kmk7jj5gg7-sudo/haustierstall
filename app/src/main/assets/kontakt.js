// Kontaktformular im Impressum (Arthurs Auftrag 26.12.2026). Die Nachricht liegt als "[Kontakt ...]" in ideas; lesen kann sie nur der Betreiber.
// Firebase wird erst beim Absenden geladen. Der Absender bekommt eine kurzlebige Kennung, die danach wieder geloescht wird.
(function () {
  var f = document.getElementById('kf'); if (!f) return;
  var g = function (i) { return document.getElementById(i); }, V = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  var sag = function (t, ok) { var s = g('ks'); s.textContent = t; s.style.color = ok ? '#1f7a45' : '#b3261e'; };
  g('kt').oninput = function () { g('kz').textContent = g('kt').value.length; };
  var lade = function (u) { return new Promise(function (ok, nein) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = nein; document.head.appendChild(s); }); };
  var letzte = 0;
  f.onsubmit = function (e) {
    e.preventDefault();
    var name = g('kn').value.trim(), mail = g('km').value.trim(), text = g('kt').value.trim();
    if (g('kw').value) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) { sag('Bitte gib deine E-Mail-Adresse richtig ein.'); g('km').focus(); return; }
    if (text.length < 5) { sag('Bitte schreib kurz, worum es geht.'); g('kt').focus(); return; }
    if (Date.now() - letzte < 60000) { sag('Bitte warte eine Minute bis zur nächsten Nachricht.'); return; }
    var b = g('kb'), app, nutzer; b.disabled = true; sag('Wird gesendet …', true);
    var zeit = new Promise(function (_, nein) { setTimeout(function () { nein(new Error('zeit')); }, 20000); });
    var los = (window.firebase ? Promise.resolve() : lade(V + 'app-compat.js').then(function () { return lade(V + 'auth-compat.js'); }).then(function () { return lade(V + 'firestore-compat.js'); }).then(function () { return lade('firebase-config.js'); }))
      .then(function () {
        app = firebase.apps.filter(function (a) { return a.name === 'kontakt'; })[0] || firebase.initializeApp(window.FIREBASE_CONFIG, 'kontakt');
        return app.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
      }).then(function () { return app.auth().signInAnonymously(); })
      .then(function (r) {
        nutzer = r.user; var k = Math.random().toString(36).slice(2, 8), teile = [], t = Date.now();
        for (var i = 0; i < text.length; i += 350) teile.push(text.slice(i, i + 350));
        return Promise.all(teile.map(function (s, i) {
          return app.firestore().collection('ideas').add({ from: nutzer.uid, name: (name || 'Ohne Namen').slice(0, 24), text: '[Kontakt ' + k + ' ' + (i + 1) + '/' + teile.length + '] ' + mail + '\n' + s, t: t });
        }));
      });
    Promise.race([los, zeit]).then(function () {
      letzte = Date.now(); f.reset(); g('kz').textContent = '0'; sag('✅ Danke! Deine Nachricht ist angekommen.', true);
    }).catch(function () { sag('Das hat nicht geklappt. Schreib uns bitte an Gossmann-Arthur@web.de.'); })
      .then(function () { b.disabled = false; if (nutzer) nutzer.delete().catch(function () {}); });
  };
})();
