// Melden, Blockieren, Konto loeschen, Impressum und Datenschutz (nur Web und App)
(function () {
  if (!window.firebase || !firebase.apps.length) return;
  var fs = firebase.firestore(), auth = firebase.auth();
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var knopf = function (text, fn, hell) { var b = el('button', 'b' + (hell ? ' o' : ''), text); b.style.cssText = 'width:100%;margin-top:8px'; b.onclick = fn; return b; };
  var blockiert = function (u) { return (S.blocked || []).indexOf(u) >= 0; };
  var spieler = function (u) { return (PL[u] && PL[u].name) || 'Spieler'; };

  function fenster() {
    var o = el('div'), c = el('div', 'card'); o.className = 'recht';
    o.style.cssText = 'position:fixed;inset:0;z-index:996;background:rgba(10,30,45,.75);display:flex;padding:16px;overflow:auto';
    c.style.cssText = 'width:100%;max-width:360px;margin:auto';
    o.appendChild(c); document.body.appendChild(o);
    return { c: c, zu: function () { o.remove(); } };
  }

  // ---- Melden ----
  window.melden = function (u, name) {
    var f = fenster(), c = f.c;
    c.appendChild(el('h3', '', (name || spieler(u)) + ' melden'));
    var wahl = el('select'); wahl.style.cssText = 'width:100%;font-size:16px;padding:10px;border-radius:12px';
    ['Beleidigung oder Belästigung', 'Unangemessener Name', 'Werbung oder Betrug', 'Etwas anderes'].forEach(function (g) { wahl.appendChild(el('option', '', g)); });
    var text = el('textarea'); text.maxLength = 500; text.placeholder = 'Was ist passiert? (freiwillig)';
    text.style.cssText = 'width:100%;box-sizing:border-box;margin-top:8px;font:inherit;font-size:16px;padding:10px;border-radius:12px;min-height:80px';
    var info = el('div', 'mut');
    c.appendChild(wahl); c.appendChild(text); c.appendChild(info);
    var senden = knopf('Meldung senden', function () {
      senden.disabled = true; info.textContent = '…';
      var warte = setTimeout(function () { senden.disabled = false; info.textContent = 'Keine Verbindung. Bitte später nochmal.'; }, 8000);
      fs.collection('reports').add({ from: UID, about: u, name: String(name || spieler(u)).slice(0, 24), grund: wahl.value, text: text.value.slice(0, 500), t: Date.now() })
        .then(function () { clearTimeout(warte); f.zu(); toast('Danke, die Meldung ist angekommen.'); })
        .catch(function () { clearTimeout(warte); senden.disabled = false; info.textContent = 'Melden ist noch nicht freigeschaltet.'; });
    });
    c.appendChild(senden); c.appendChild(knopf('Abbrechen', f.zu, true));
  };

  // ---- Blockieren ----
  window.blockieren = function (u) {
    S.blocked = blockiert(u) ? S.blocked.filter(function (x) { return x !== u; }) : (S.blocked || []).concat(u);
    save(); render(); toast(blockiert(u) ? spieler(u) + ' ist blockiert.' : spieler(u) + ' ist wieder freigegeben.');
  };

  // ---- Konto loeschen ----
  // Tiere ohne Foto warten danach ohne Spielernamen in der Zoohandlung, Tiere mit Foto werden ganz geloescht
  function tiereInDenZoo(uid) {
    var ohneSpur = function (n) { return n ? { n: n.n, b: n.b, c: n.c, k: null, l: n.l || null, m: ohneSpur(n.m), f: ohneSpur(n.f) } : null; };
    var nr = 0, neu = function (pet) {
      var fam = pet.fam ? { m: ohneSpur(pet.fam.m), f: ohneSpur(pet.fam.f) } : null;
      var p = Object.assign({}, pet, { pts: 0, care: 0, preg: null, kids: null, mok: true, cool: 0, fam: fam });
      delete p.foto; delete p.res;
      return fs.doc('zoo/' + uid + '_w' + (nr++) + '_' + Date.now()).set({ j: JSON.stringify({ u: '', price: 30, pet: p }) }).catch(function () {});
    };
    return fs.collection('zoo').get().then(function (s) {
      // schon frueher abgegebene Tiere ebenfalls ohne Verweis auf das Konto
      var alt = s.docs.filter(function (d) { return d.id.indexOf(uid + '_') === 0; });
      var alte = alt.map(function (d) {
        var o = null; try { o = JSON.parse(d.data().j); } catch (e) {}
        var weiter = o && o.pet && !o.pet.foto ? neu(o.pet) : Promise.resolve();
        return weiter.then(function () { return d.ref.delete(); });
      });
      var eigene = (S.pets || []).filter(function (p) { return !p.foto; }).map(function (p) { var f = fullPet(p); f.ps = p.ps || p.id; return neu(f); });
      return Promise.all(alte.concat(eigene));
    });
  }
  function allesLoeschen() {
    var uid = auth.currentUser.uid, weg = function (r) { return r.delete(); };
    var alle = function (q, filter) { return q.get().then(function (s) { return Promise.all(s.docs.filter(filter || function () { return true; }).map(function (d) { return weg(d.ref); })); }); };
    var meins = function (d) { return d.id.indexOf(uid + '_') === 0; };
    var m = fs.collection('messages');
    // Nachrichten zuerst: fehlt dafuer noch die Freigabe, bleibt alles andere unangetastet
    return alle(m.where('from', '==', uid)).then(function () { return alle(m.where('to', '==', uid)); })
      .then(function () { return alle(fs.collection('market'), meins); })
      .then(function () { return tiereInDenZoo(uid); })
      .then(function () {
        return Promise.all(['players/', 'entries/', 'ballots/', 'shows/'].map(function (p) { return weg(fs.doc(p + uid)); })
          .concat(['save', 'push'].map(function (n) { return weg(fs.doc('data/users/' + uid + '/' + n)); })));
      })
      .then(function () { return Promise.all(['ok/', 'antrag/', 'tester/'].map(function (p) { return weg(fs.doc(p + uid)).catch(function () {}); })); })
      // Vorschlaege, Stimmen und offene Geschenke (ohne neue Regeln einfach ueberspringen)
      .then(function () {
        return Promise.all([['ideas', 'from'], ['votes', 'uid'], ['gifts', 'to']].map(function (x) { return alle(fs.collection(x[0]).where(x[1], '==', uid)).catch(function () {}); }));
      });
  }
  function kontoWeg() {
    var f = fenster(), c = f.c;
    c.appendChild(el('h3', '', 'Konto löschen'));
    c.appendChild(el('p', '', 'Dein Konto, deine Münzen, Nachrichten und Angebote werden für immer gelöscht. Tiere mit Foto werden ganz gelöscht. Deine anderen Tiere kommen ohne deinen Namen in die Zoohandlung. Das lässt sich nicht rückgängig machen.'));
    var pw = el('input'); pw.type = 'password'; pw.placeholder = 'Dein Passwort zur Bestätigung';
    pw.style.cssText = 'width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1px solid #bfe3f7;border-radius:12px';
    var info = el('div', 'mut');
    c.appendChild(pw); c.appendChild(info);
    var los = knopf('Konto endgültig löschen', function () {
      var u = auth.currentUser;
      if (!pw.value) { info.textContent = 'Bitte gib dein Passwort ein.'; return; }
      los.disabled = true; info.textContent = 'Wird geprüft …';
      u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, pw.value)).then(function () {
        // ab jetzt schreibt das Spiel nichts mehr zurueck
        window.gesperrt = true; SYNC = false; info.textContent = 'Wird gelöscht …';
        return allesLoeschen().then(function () { return u.delete(); }).then(function () {
          try { ['hs1', 'hs_uid', 'hs_push_aus'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
          window.addEventListener('beforeunload', function () { try { localStorage.removeItem('hs1'); } catch (e) {} });
          location.reload();
        });
      }).catch(function (e) {
        window.gesperrt = false; SYNC = true; los.disabled = false;
        info.textContent = /password|credential/.test(e.code || '') ? 'Das Passwort ist falsch.' : /permission/.test(e.code || '') ? 'Löschen ist noch nicht freigeschaltet. Bitte schreib an die Adresse im Impressum.' : 'Das hat nicht geklappt. Prüfe dein Internet.';
      });
    });
    c.appendChild(los); c.appendChild(knopf('Abbrechen', f.zu, true));
  }

  // ---- Konto und Rechtliches ----
  window.kontoRecht = function () {
    var f = fenster(), c = f.c;
    c.appendChild(el('h3', '', 'Konto & Rechtliches'));
    [['Impressum', 'impressum.html'], ['Nutzungsbedingungen', 'nutzung.html'], ['Datenschutzerklärung', 'datenschutz.html']].forEach(function (x) {
      c.appendChild(knopf(x[0], function () { location.href = x[1]; }, true));
    });
    (S.blocked || []).forEach(function (u) { c.appendChild(knopf(spieler(u) + ' wieder freigeben', function () { window.blockieren(u); f.zu(); }, true)); });
    c.appendChild(knopf('Konto löschen', function () { f.zu(); kontoWeg(); }, true));
    c.appendChild(knopf('Schließen', f.zu));
  };

  // ---- Zustimmung zu den Nutzungsbedingungen (vor Namen, Nachrichten usw.) ----
  function zustimmung() {
    if (!UID || !SYNC || document.getElementById('agb')) return; // erst wenn der Spielstand geladen ist
    var merk = 'hs_agb_' + UID, ja = S.agb === 1;
    try { ja = ja || localStorage.getItem(merk) === '1'; } catch (e) {}
    if (ja) return;
    var f = fenster(), c = f.c, o = c.parentNode; o.id = 'agb'; o.style.zIndex = 998; o.style.background = '#dff1fb';
    c.appendChild(el('h3', '', 'Bevor es losgeht'));
    c.appendChild(el('p', '', 'Sei freundlich: keine Beleidigungen, nichts Sexuelles oder Gewaltsames, keine privaten Daten, kein Schummeln.'));
    [['Nutzungsbedingungen lesen', 'nutzung.html'], ['Datenschutzerklärung', 'datenschutz.html']].forEach(function (x) { c.appendChild(knopf(x[0], function () { location.href = x[1]; }, true)); });
    c.appendChild(knopf('Ich stimme den Nutzungsbedingungen zu', function () { S.agb = 1; try { localStorage.setItem(merk, '1'); } catch (e) {} save(); f.zu(); }));
  }

  var zeichnen = render;
  render = function () {
    zeichnen.apply(this, arguments);
    zustimmung();
    var m = document.getElementById('m');
    if (tab === 'players' && view && view.u !== UID && PL[view.u]) {
      var u = view.u, c = el('div', 'card');
      c.appendChild(knopf('🚩 Spieler melden', function () { window.melden(u); }, true));
      c.appendChild(knopf(blockiert(u) ? 'Blockierung aufheben' : '🚫 Spieler blockieren', function () { window.blockieren(u); }, true));
      m.appendChild(c);
    } else if ((tab === 'stall' || tab === 'players') && !window.uiPage && !view) {
      var k = knopf('⚙️ Konto & Rechtliches', window.kontoRecht, true); k.id = 'krecht'; m.appendChild(k);
    }
  };
  render();
})();
