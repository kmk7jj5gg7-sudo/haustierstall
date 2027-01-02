// Neueste Version sicherstellen (26.12.): Handys zeigten manchmal eine alte Startseite aus dem Zwischenspeicher.
// Vergleicht FN_VERSION (in index.html) mit version.json auf dem Server. Alte Kopien ohne FN_VERSION laden ebenfalls neu.
(function () {
  if (!/(^|\.)github\.io$|^fellnest\.test$/.test(location.hostname) || !window.fetch) return;
  var zuletzt = 0, start = Date.now();
  function merk(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function beschaeftigt() {
    if (Date.now() - start < 15000) return false;
    var a = document.activeElement;
    return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !!document.querySelector('#blatt,#fest,#box,#chat,#wasch,.tierkarte,.recht,[data-lauf]');
  }
  function pruefen() {
    if (document.hidden || Date.now() - zuletzt < 60000) return;
    zuletzt = Date.now();
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var v = j && j.v;
      if (typeof v !== 'string' || !/^[0-9a-f]{12}$/.test(v) || v === window.FN_VERSION) return;
      if (beschaeftigt()) { zuletzt = 0; return; }
      var m = String(merk('fn_neu') || '').split('|');
      if (m[0] === v && Date.now() - (+m[1] || 0) < 120000) return; // nicht im Kreis laden
      merk('fn_neu', v + '|' + Date.now());
      var q = new URLSearchParams(location.search); q.set('v', v);
      var los = function () { location.replace(location.pathname + '?' + q.toString()); };
      fetch(location.pathname, { cache: 'reload' }).then(los, los);
    }).catch(function () {});
  }
  pruefen();
  document.addEventListener('visibilitychange', pruefen);
  window.addEventListener('pageshow', pruefen);
  setInterval(pruefen, 120000);
})();
// Verbindet das Spiel mit Firebase (gleiche Funktionen wie vorher bei Claude).
// Daten werden als Text gespeichert, weil Firestore keine verschachtelten Listen erlaubt.
(function () {
  var cfg = window.FIREBASE_CONFIG || {};
  function screen(html) {
    var o = document.getElementById('login');
    if (!o) {
      o = document.createElement('div'); o.id = 'login';
      o.style.cssText = 'position:fixed;inset:0;z-index:1000;background:var(--sky);display:flex;align-items:center;justify-content:center;padding:16px';
      document.body.appendChild(o);
    }
    o.innerHTML = '<div class="card" style="max-width:360px;width:100%">' + html + '</div>';
    return o;
  }
  if (!cfg.projectId || cfg.projectId === 'HIER_EINSETZEN') { screen('<h3>Firebase fehlt</h3><p>Bitte die Werte in firebase-config.js eintragen.</p>'); return; }
  if (!window.firebase) { screen('<h3>Kein Internet</h3><p>Bitte Internet einschalten.</p><button class="b" onclick="location.reload()">Nochmal versuchen</button>'); return; }
  firebase.initializeApp(cfg);
  var fs = firebase.firestore(), auth = firebase.auth();
  var ERR = {
    'auth/email-already-in-use': 'Diese E-Mail hat schon ein Konto. Tippe auf „Anmelden“.',
    'auth/invalid-email': 'Die E-Mail-Adresse stimmt nicht.',
    'auth/weak-password': 'Das Passwort braucht mindestens 6 Zeichen.',
    'auth/invalid-credential': 'E-Mail oder Passwort ist falsch.',
    'auth/wrong-password': 'E-Mail oder Passwort ist falsch.',
    'auth/user-not-found': 'E-Mail oder Passwort ist falsch.',
    'auth/network-request-failed': 'Keine Internetverbindung.',
    'auth/operation-not-allowed': 'In Firebase ist „E-Mail-Adresse/Passwort“ noch nicht aktiviert.',
    'auth/configuration-not-found': 'In Firebase ist die Anmeldung (Authentication) noch nicht eingerichtet.'
  };
  // Gast-Start: „Anonym“ ist in Firebase seit 26.12. eingeschaltet. Auf false setzen, um ihn wieder auszuschalten
  var GAST_AN = true;
  function start() {
    var o = screen('<div style="text-align:center"><img src="logo.webp" alt="Pfotania" style="width:min(230px,64vw);height:auto;aspect-ratio:1;border-radius:32px;display:block;margin:0 auto 14px">' +
      '<p style="margin:0 0 14px">Hol dir dein erstes Tier und kümmere dich darum. Kostenlos und ohne Anmeldung.</p></div><div id="lx" class="mut" role="status"></div>' +
      '<button class="b big" id="g1" style="width:100%">Sofort losspielen</button>' +
      '<button class="b o big" id="g2" style="width:100%;margin-top:8px">Ich habe schon ein Konto</button>' +
      '<div class="mut" style="margin-top:12px;text-align:center">Es gelten unsere <a href="nutzung.html">Nutzungsbedingungen</a> und die <a href="datenschutz.html">Datenschutzerklärung</a>. <a href="impressum.html">Impressum</a></div>');
    if (window.sprachKnoepfe) { var sk = window.sprachKnoepfe(); sk.style.marginTop = '14px'; o.firstChild.appendChild(sk); }
    var g = o.querySelector('#g1');
    g.onclick = function () {
      g.disabled = true; g.textContent = '…';
      auth.signInAnonymously().catch(function (e) {
        if (/network/.test(e.code || '')) { g.disabled = false; g.textContent = 'Sofort losspielen'; o.querySelector('#lx').textContent = 'Keine Internetverbindung.'; return; }
        form(); document.getElementById('lx').textContent = 'Das geht gerade nur mit Konto. Es ist kostenlos.';
      });
    };
    o.querySelector('#g2').onclick = form;
  }
  // Gast legt ein Konto an: gleiche Kennung, alles bleibt erhalten
  window.kontoSichern = function (mail, pass) {
    var u = auth.currentUser;
    if (!u || !mail || !pass) return Promise.reject('Bitte E-Mail und Passwort eintragen.');
    if (!u.isAnonymous) { window.GAST = false; return Promise.resolve(); }
    return u.linkWithCredential(firebase.auth.EmailAuthProvider.credential(mail, pass)).then(function () { window.GAST = false; erstMail(); nachladen(); }, function (e) {
      return Promise.reject(/already/.test(e.code || '') ? 'Diese E-Mail hat schon ein Konto. Nimm eine andere oder tippe unten auf „Ich habe schon ein Konto“.' : ERR[e.code] || 'Das hat nicht geklappt (' + (e.code || e.message) + ').');
    });
  };
  // E-Mail bestaetigen: noetig zum Abstimmen und Verkaufen (Fenster dazu in index.html, Sperre in firestore.rules)
  function mailSchicken() { auth.languageCode = 'de'; return auth.currentUser.sendEmailVerification(); }
  function erstMail() { try { mailSchicken().then(function () { try { localStorage.setItem('hs_mail', Date.now()); } catch (e) {} }).catch(function () {}); } catch (e) {} }
  window.mailOk = function () { var u = auth.currentUser; return !!(u && u.emailVerified); };
  window.mailAdr = function () { var u = auth.currentUser; return (u && u.email) || ''; };
  window.mailSenden = function () {
    if (!auth.currentUser) return Promise.reject('Bitte melde dich neu an.');
    return mailSchicken().catch(function (e) { return Promise.reject(/too-many/.test(e.code || '') ? 'Zu viele Mails. Bitte warte ein bisschen und versuch es dann noch einmal.' : ERR[e.code] || 'Das hat nicht geklappt. Prüfe dein Internet.'); });
  };
  // nachsehen, ob der Link angetippt wurde; danach den Ausweis fuer die Datenbank erneuern
  window.mailPruefen = function () {
    var u = auth.currentUser; if (!u) return Promise.resolve(false);
    return u.reload().then(function () { u = auth.currentUser; return u && u.emailVerified ? u.getIdToken(true).then(function () { return true; }) : false; });
  };
  window.gastWechsel = function () {
    window.gesperrt = true;
    auth.signOut().then(function () { try { localStorage.removeItem('hs1'); sessionStorage.setItem('hs_form', '1'); } catch (e) {} location.reload(); })
      .catch(function () { window.gesperrt = false; });
  };
  function anfang() {
    var k = false; try { k = !!localStorage.getItem('hs_uid') || sessionStorage.getItem('hs_form') === '1'; } catch (e) {}
    if (GAST_AN && !k) start(); else form();
  }
  function form() {
    var field = 'style="width:100%;box-sizing:border-box;margin-bottom:8px;font:inherit;font-size:16px;padding:12px;border:1px solid var(--line);border-radius:12px"';
    var o = screen('<img src="logo.webp" alt="Pfotania" style="width:130px;height:130px;border-radius:26px;display:block;margin:0 auto 12px"><input type="text" inputmode="email" autocapitalize="off" id="lm" placeholder="E-Mail" ' + field + '>' +
      '<input type="password" id="lp" placeholder="Passwort (mind. 6 Zeichen)" ' + field + '><div id="lx" class="mut" style="margin-bottom:8px"></div>' +
      '<button class="b" id="l1" style="width:100%">Anmelden</button><button class="b o" id="l2" style="width:100%;margin-top:8px">Neues Konto erstellen</button>' +
      '<button class="b o" id="l3" style="width:100%;margin-top:8px">Passwort vergessen</button>' +
      '<div class="mut" style="margin-top:10px;text-align:center">Es gelten unsere <a href="nutzung.html">Nutzungsbedingungen</a> und die <a href="datenschutz.html">Datenschutzerklärung</a>. <a href="impressum.html">Impressum</a></div>');
    var say = function (t) { o.querySelector('#lx').textContent = t; };
    var mail = function () { return o.querySelector('#lm').value.trim(); };
    var pass = function () { return o.querySelector('#lp').value; };
    var fail = function (e) { say(ERR[e.code] || 'Das hat nicht geklappt (' + (e.code || e.message) + ').'); };
    o.querySelector('#l1').onclick = function () { say('…'); auth.signInWithEmailAndPassword(mail(), pass()).then(function () { try { localStorage.setItem('hs_neu', '1'); } catch (e) {} }, fail); };
    o.querySelector('#l2').onclick = function () { say('…'); auth.createUserWithEmailAndPassword(mail(), pass()).then(erstMail, fail); };
    o.querySelector('#l3').onclick = function () {
      auth.sendPasswordResetEmail(mail()).then(function () { say('Wenn es ein Konto gibt, kommt jetzt eine E-Mail zum Zurücksetzen.'); }).catch(fail);
    };
  }
  // Jeder kann mitspielen. Nur wenn der Betreiber die Anmeldung schliesst (config/zu), muessen Neue freigeschaltet werden.
  // Bei Fehlern (kein Netz, alte Regeln) geht es weiter; die eigentliche Sperre sitzt in firestore.rules.
  function freigabe(uid, weiter) {
    fs.doc('players/' + uid).get().then(function (p) {
      if (p.exists) return weiter();
      return fs.doc('ok/' + uid).get().then(function (f) {
        if (f.exists) return weiter();
        return fs.doc('config/zu').get().then(function (z) {
          if (!z.exists) return weiter();
          return fs.doc('antrag/' + uid).get().then(function (a) { warten(uid, a.exists); });
        });
      });
    }).catch(weiter);
  }
  function warten(uid, gesendet) {
    var o = screen('<h3>Die Anmeldung ist gerade geschlossen</h3><p id="wt"></p>' +
      '<input type="text" id="wn" maxlength="24" placeholder="Dein Name" style="width:100%;box-sizing:border-box;margin-bottom:8px;font:inherit;font-size:16px;padding:12px;border:1px solid var(--line);border-radius:12px">' +
      '<div id="wx" class="mut" style="margin-bottom:8px"></div><button class="b" id="w1" style="width:100%">Anfrage senden</button>' +
      '<button class="b o" id="w2" style="width:100%;margin-top:8px">Abmelden</button>');
    var name = o.querySelector('#wn'), knopf = o.querySelector('#w1'), text = o.querySelector('#wt'), info = o.querySelector('#wx');
    var stand = function (da) {
      text.textContent = da ? 'Deine Anfrage ist angekommen. Sobald du freigeschaltet bist, geht es hier von selbst weiter.' : 'Neue Züchter werden gerade einzeln freigeschaltet. Schreib deinen Namen, damit man dich erkennt.';
      name.style.display = knopf.style.display = da ? 'none' : '';
    };
    stand(gesendet);
    knopf.onclick = function () {
      var n = name.value.trim().slice(0, 24);
      if (n.length < 2) { info.textContent = 'Bitte mindestens 2 Zeichen.'; return; }
      if (window.boese && window.boese(n)) { info.textContent = 'Bitte ohne Schimpfwörter.'; return; }
      if (/a\s*d\s*m\s*i\s*n/i.test(n)) { info.textContent = 'Namen mit „Admin“ sind nicht erlaubt.'; return; }
      info.textContent = '…';
      fs.doc('antrag/' + uid).set({ name: n, t: Date.now() }).then(function () { info.textContent = ''; stand(true); })
        .catch(function () { info.textContent = 'Nicht gesendet. Bitte versuch es nochmal.'; });
    };
    o.querySelector('#w2').onclick = function () { auth.signOut().then(function () { location.reload(); }); };
    fs.doc('ok/' + uid).onSnapshot(function (f) { if (f.exists) location.reload(); }, function () {});
    fs.doc('config/zu').onSnapshot(function (z) { if (!z.exists && !z.metadata.fromCache) location.reload(); }, function () {});
  }
  var login = new Promise(function (ok) {
    auth.onAuthStateChanged(function (u) {
      if (!u) { if (!window.gesperrt) anfang(); return; }
      window.GAST = !!u.isAnonymous;
      if (u.emailVerified && u.getIdTokenResult) u.getIdTokenResult().then(function (r) { if (!r.claims.email_verified) return u.getIdToken(true); }).catch(function () {});
      var alt = localStorage.getItem('hs_uid');
      localStorage.setItem('hs_uid', u.uid);
      // Anderes Konto auf demselben Handy: fremden Spielstand nicht mitnehmen
      if (alt && alt !== u.uid) { localStorage.removeItem('hs1'); location.reload(); return; }
      freigabe(u.uid, function () { var o = document.getElementById('login'); if (o) o.remove(); ok(u.uid); });
    });
  });
  window.logout = function (btn) {
    if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Wirklich abmelden?'; return; }
    var uid = auth.currentUser.uid;
    fs.doc('data/users/' + uid + '/save').set({ j: JSON.stringify({ u: S.upd || 0, s: JSON.stringify(S) }) })
      .then(function () { return auth.signOut(); })
      .then(function () { localStorage.removeItem('hs1'); location.reload(); })
      .catch(function () { btn.textContent = 'Kein Internet – nicht abgemeldet'; });
  };
  // Unlesbares oder Gefaelschtes von anderen Spielern kommt gar nicht erst ins Spiel (schutz.js)
  var wrap = function (s) {
    var da = false, o;
    return { id: s.id, exists: s.exists, data: function () {
      if (!da) { da = true; try { o = s.exists ? lesen(s.data()) : undefined; } catch (e) { o = undefined; } if (o !== undefined) o = window.REIN(s.ref.parent.id, s.id, o); }
      return o;
    } };
  };
  // Angebote: j schreibt nur der Verkaeufer, r ist die eine Antwort des Empfaengers (an). So prueft es auch firestore.rules
  function lesen(d) {
    var o = JSON.parse(d.j);
    if (typeof d.r === 'string') try {
      var a = JSON.parse(d.r);
      ['sold', 'buyer', 'declined', 'got'].forEach(function (k) { if (a && a[k] !== undefined) o[k] = a[k]; });
    } catch (e) {}
    return o;
  }
  var markt = function (path) { return /^market\//.test(path); }, empfaenger = function (o) { return String(o.to || o.dad || ''); };
  // Kauf in der Tierhandlung: zaehlt mit, hoechstens 30 Tiere am Tag (gegen Leerkaufen). Alles in einem Schritt, damit ein Tier nie zweimal verkauft wird
  var KAUFMAX = 30;
  function kaufen(path, tun) {
    var k = fs.doc('kauf/' + auth.currentUser.uid), r = fs.doc(path), tag = function (t) { return Math.floor(t / 864e5); };
    var versuch = function (anders) {
      return fs.runTransaction(function (t) {
        return t.get(k).then(function (alt) {
          return t.get(r).then(function (s) {
            if (/^zoo/.test(path) ? !s.exists : s.exists) throw new Error('weg');
            var o = alt.exists ? alt.data() : null, heute = !!o && tag(o.t.toMillis()) === tag(Date.now());
            if (anders) heute = !!o && !heute;
            if (heute && o.n >= KAUFMAX) throw new Error('grenze');
            t.set(k, { t: firebase.firestore.FieldValue.serverTimestamp(), n: heute ? o.n + 1 : 1, k: path.replace('/', '_') });
            tun(t, r);
          });
        });
      });
    };
    var nein = function (e) { return e && e.code === 'permission-denied'; };
    // Zweiter Versuch, falls die Uhr am Handy falsch geht
    return versuch(false).catch(function (e) { if (!nein(e)) throw e; return versuch(true); });
  }
  var pack = function (o) { return { j: JSON.stringify(o) }; };
  var list = function (q) { return { docs: q.docs.map(wrap).filter(function (d) { return d.data() !== undefined; }) }; };
  // Umbau fuer viele Spieler, Schritt 1 (2.1.2027): Das Handy merkt sich Zuechter und Turniere (IndexedDB) und holt nur, was seitdem
  // geaendert wurde (Feld t = Serverzeit der letzten Aenderung). Einmal am Tag wird alles neu geholt, damit Geloeschtes verschwindet.
  var MERK = /^(players|shows|entries|ballots)$/, TAGMS = 864e5, merkDb = null;
  function lager() {
    if (!merkDb) merkDb = new Promise(function (ok, nein) {
      var r = indexedDB.open('pf-merk', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('d'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = r.onblocked = function () { nein(r.error); };
      setTimeout(function () { nein(new Error('zeit')); }, 3000);
    });
    return merkDb;
  }
  function merkLies(k) { return lager().then(function (d) { return new Promise(function (ok, nein) { var r = d.transaction('d').objectStore('d').get(k); r.onsuccess = function () { ok(r.result); }; r.onerror = function () { nein(r.error); }; }); }); }
  function merkSchreib(k, v) { return lager().then(function (d) { d.transaction('d', 'readwrite').objectStore('d').put(v, k); }).catch(function () {}); }
  window.merkWeg = function () { return lager().then(function (d) { d.transaction('d', 'readwrite').objectStore('d').clear(); }).catch(function () {}); };
  var merkStand = {}; window.ABRUFE = 0; // gezaehlte Abrufe der vier grossen Listen seit dem Oeffnen
  // liefert wie ein normales onSnapshot immer die ganze Sammlung
  function gemerkt(name, ok, fail) {
    var c = fs.collection(name), docs = {}, voll = 0, ms = function (t) { return t && t.toMillis ? t.toMillis() : 0; }, sp = 0, letzte = 0, fehler = 0;
    var eins = function (id, d) { return wrap({ id: id, exists: true, ref: { parent: { id: name } }, data: function () { return d; } }); }, fertig = {};
    var raus = function () {
      var l = Object.keys(docs).map(function (id) { return fertig[id] || (fertig[id] = eins(id, docs[id])); }).filter(function (d) { return d.data() !== undefined; });
      merkStand[name] = l; ok({ docs: l });
    };
    var setz = function (s) { var d = s.data(); docs[s.id] = { j: d.j, t: ms(d.t) }; delete fertig[s.id]; };
    var sichern = function () { clearTimeout(sp); sp = setTimeout(function () { merkSchreib(name, { voll: voll, docs: docs }); }, 4000); };
    var hoeren = function () {
      var ab = 0, neu = true; Object.keys(docs).forEach(function (id) { if (docs[id].t > ab) ab = docs[id].t; });
      letzte = Date.now();
      c.where('t', '>', firebase.firestore.Timestamp.fromMillis(Math.max(0, ab - 60000))).onSnapshot({ includeMetadataChanges: true }, function (q) {
        fehler = 0;
        if (neu && q.metadata.fromCache) return; // noch nicht beim Server gewesen: nicht mit altem Stand rechnen
        // beim ersten Mal alles nehmen: was schon vor der Bestaetigung da war, steht nicht mehr unter den Aenderungen
        var neues = neu ? q.docs.map(function (d) { return { type: 'added', doc: d }; }) : q.docChanges();
        window.ABRUFE += neues.length;
        neues.forEach(function (x) {
          if (x.type !== 'removed') { setz(x.doc); return; }
          var id = x.doc.id; // geloescht, oder ein altes Spiel hat ohne Zeitfeld gespeichert
          c.doc(id).get().then(function (s) { if (s.exists) setz(s); else { delete docs[id]; delete fertig[id]; } sichern(); raus(); }).catch(function () {});
        });
        var erst = neu; neu = false; if (!q.metadata.hasPendingWrites && (erst || neues.length)) sichern();
        if (erst || neues.length) raus();
      }, function (e) { if (++fehler > 3) return fail && fail(e); setTimeout(hoeren, 3000 * fehler); });
    };
    var alles = function () {
      return c.get({ source: 'server' }).then(function (q) { window.ABRUFE += q.docs.length; docs = {}; fertig = {}; q.docs.forEach(setz); voll = Date.now(); sichern(); fehler = 0; hoeren(); })
        .catch(function (e) { if (++fehler > 20) return fail && fail(e); setTimeout(alles, Math.min(30000, 250 * Math.pow(2, fehler))); });
    };
    merkLies(name).catch(function () { return null; }).then(function (m) {
      var da = Date.now();
      if (m && m.docs && m.voll <= da && da - m.voll < TAGMS) { docs = m.docs; voll = m.voll; hoeren(); } else alles();
    });
    return function () {};
  }
  var spaeter = [];
  function nachladen() { spaeter.splice(0).forEach(function (los) { los(); }); }
  var db = {
    doc: function (path) {
      var r = fs.doc(path), zu = function () { return !!window.GAST && !/^data\/users\//.test(path); }; // Gaeste schreiben nur ihren eigenen Spielstand
      return {
        get: function () { return r.get().then(wrap); },
        set: function (o) {
          if (window.gesperrt) return Promise.resolve();
          if (zu()) return Promise.reject(new Error('gast'));
          if (/^laden\//.test(path)) return kaufen(path, function (t, x) { t.set(x, pack(o)); }).catch(function (e) { if (e && e.code === 'permission-denied') return r.set(pack(o)); throw e; });
          return r.set(markt(path) ? Object.assign(pack(o), { an: empfaenger(o) }) : MERK.test(path.split('/')[0]) ? Object.assign(pack(o), { t: firebase.firestore.FieldValue.serverTimestamp() }) : pack(o));
        },
        update: function (patch) {
          if (window.gesperrt) return Promise.resolve();
          if (zu()) return Promise.reject(new Error('gast'));
          return fs.runTransaction(function (t) {
            return t.get(r).then(function (s) {
              if (!s.exists) throw new Error('fehlt');
              var d = s.data(), o = lesen(d);
              if (patch.sold && o.sold) throw new Error('schon verkauft');
              if (markt(path) && typeof d.an === 'string') { if (d.r) throw new Error('schon beantwortet'); t.update(r, { r: JSON.stringify(patch) }); }
              else t.set(r, pack(Object.assign(o, patch)));
            });
          });
        },
        delete: function () {
          if (zu()) return Promise.reject(new Error('gast'));
          var u = auth.currentUser;
          if (/^zoo\//.test(path) && u && path.indexOf('zoo/' + u.uid + '_') !== 0 && !(window.verwalterDa && window.verwalterDa()))
            return kaufen(path, function (t, x) { t.delete(x); }).catch(function (e) { if (e && e.code === 'permission-denied') return r.delete(); throw e; });
          return r.delete();
        }
      };
    },
    collection: function (name) {
      var c = fs.collection(name);
      return {
        get: function () { return merkStand[name] ? Promise.resolve({ docs: merkStand[name] }) : c.get().then(list); },
        onSnapshot: function (ok, fail) {
          var los = function () { return MERK.test(name) ? gemerkt(name, ok, fail) : c.onSnapshot(function (q) { if (name === 'market') nachtragen(q); ok(list(q)); }, fail); };
          // Gaeste koennen Zuechter, Turniere und Angebote nicht oeffnen: erst mit Konto laden (spart Abrufe)
          if (window.GAST && /^(players|shows|entries|ballots|market)$/.test(name)) { spaeter.push(los); return function () {}; }
          return los();
        }
      };
    }
  };
  // Mein Zuhause: haus/UID mit einzelnen Feldern, damit firestore.rules Bauzeit und Reihenfolge pruefen kann
  window.hausDb = (function () {
    var ref = function (u) { return fs.doc('haus/' + u); }, ich = function () { return ref(auth.currentUser.uid); }, zeit = firebase.firestore.FieldValue.serverTimestamp;
    var les = function (s) { var d = s.exists && s.data(); return d ? { b: d.b || {}, bk: d.bk || '', bt: d.bt && d.bt.toMillis ? d.bt.toMillis() : 0, d: d.d || [], f: d.f || {} } : null; };
    return {
      lies: function (u) { return ref(u).get().then(les); },
      start: function (k) {
        return fs.runTransaction(function (t) {
          return t.get(ich()).then(function (s) {
            if (!s.exists) { if (k !== 'haus') throw new Error('fehlt'); t.set(ich(), { b: { haus: 0, zaun: 0, blumen: 0, weg: 0, gem: 0, baum: 0, teich: 0, laube: 0 }, bk: k, bt: zeit(), d: [], f: { dach: 0, tuer: 0 } }); return; }
            if (s.data().bk) throw new Error('baut');
            t.update(ich(), { bk: k, bt: zeit() });
          });
        });
      },
      fertig: function (k) {
        return fs.runTransaction(function (t) {
          return t.get(ich()).then(function (s) {
            var x = les(s); if (!x || x.bk !== k) return x;
            x.b[k] = (x.b[k] || 0) + 1; x.bk = ''; t.update(ich(), { b: x.b, bk: '' }); return x;
          });
        });
      },
      deko: function (d, f) { return window.gesperrt ? Promise.resolve() : ich().update({ d: d, f: f }); }
    };
  })();
  // Eigene aeltere Angebote ohne Empfaenger-Feld ergaenzen
  var nach = {};
  function nachtragen(q) {
    var u = auth.currentUser; if (!u || u.isAnonymous || window.gesperrt) return;
    q.docs.forEach(function (s) {
      if (nach[s.id] || s.id.indexOf(u.uid + '_') !== 0 || typeof s.data().an === 'string') return;
      nach[s.id] = 1; try { s.ref.update({ an: empfaenger(lesen(s.data())) }).catch(function () {}); } catch (e) {}
    });
  }
  window.claude = {
    use: function (what) {
      return login.then(function (uid) {
        if (!uid) return null;
        if (what === 'db') return db;
        return { id: function () { return Promise.resolve(uid); }, isOwner: function () { return Promise.resolve(false); } };
      });
    }
  };
})();
