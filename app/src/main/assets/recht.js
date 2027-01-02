// Melden, Blockieren, Konto loeschen, Impressum und Datenschutz (nur Web und App)
(function () {
  if (!window.firebase || !firebase.apps.length) return;
  var fs = firebase.firestore(), auth = firebase.auth();
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var knopf = function (text, fn, hell) { var b = el('button', 'b' + (hell ? ' o' : ''), text); b.style.cssText = 'width:100%;margin-top:8px'; b.onclick = fn; return b; };
  var blockiert = function (u) { return (S.blocked || []).indexOf(u) >= 0; };
  var spieler = function (u) { return (PL[u] && PL[u].name) || 'Züchter'; };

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
  // Tiere ohne Foto warten danach ohne Züchternamen in der Tierhandlung, Tiere mit Foto werden ganz geloescht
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
        fs.doc('kauf/' + uid).delete().catch(function () {});
        fs.doc('haus/' + uid).delete().catch(function () {});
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
    var gast = !!window.GAST;
    c.appendChild(el('h3', '', gast ? 'Spielstand löschen' : 'Konto löschen'));
    c.appendChild(el('p', '', 'Dein Konto, deine Münzen, Nachrichten und Angebote werden für immer gelöscht. Tiere mit Foto werden ganz gelöscht. Deine anderen Tiere kommen ohne deinen Namen in die Tierhandlung. Das lässt sich nicht rückgängig machen.'));
    var pw = el('input'); pw.type = 'password'; pw.placeholder = 'Dein Passwort zur Bestätigung';
    pw.style.cssText = 'width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1px solid var(--line);border-radius:12px';
    var info = el('div', 'mut');
    if (!gast) c.appendChild(pw); c.appendChild(info);
    var los = knopf(gast ? 'Alles endgültig löschen' : 'Konto endgültig löschen', function () {
      var u = auth.currentUser;
      if (!gast && !pw.value) { info.textContent = 'Bitte gib dein Passwort ein.'; return; }
      los.disabled = true; info.textContent = 'Wird geprüft …';
      (gast ? Promise.resolve() : u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, pw.value))).then(function () {
        // ab jetzt schreibt das Spiel nichts mehr zurueck
        window.gesperrt = true; SYNC = false; info.textContent = 'Wird gelöscht …';
        return allesLoeschen().then(function () { return u.delete().catch(function (e) { if (!gast) throw e; return auth.signOut(); }); }).then(function () {
          try { ['hs1', 'hs_uid', 'hs_push_aus'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
          if (window.merkWeg) window.merkWeg();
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
    c.appendChild(el('h3', '', 'Regeln und Datenschutz'));
    [['Impressum', 'impressum.html'], ['Nutzungsbedingungen', 'nutzung.html'], ['Datenschutzerklärung', 'datenschutz.html']].forEach(function (x) {
      c.appendChild(knopf(x[0], function () { location.href = window.sprachSeite ? window.sprachSeite(x[1]) : x[1]; }, true));
    });
    (S.blocked || []).forEach(function (u) { c.appendChild(knopf(spieler(u) + ' wieder freigeben', function () { window.blockieren(u); f.zu(); }, true)); });
    c.appendChild(knopf('Schließen', f.zu));
  };

  // ---- Zahnrad: alles Persoenliche an einem Ort ----
  function einstellungen() {
    if (!UID || !SYNC || document.getElementById('einst')) return;
    var o = el('div'), c = el('div', 'card'); o.id = 'einst';
    o.style.cssText = 'position:fixed;inset:0;z-index:985;background:rgba(10,30,45,.6);display:flex;align-items:flex-end;justify-content:center';
    c.style.cssText = 'width:100%;max-width:480px;margin:0;border-radius:24px 24px 0 0;padding:16px 18px calc(22px + env(safe-area-inset-bottom,0px));max-height:88vh;overflow:auto';
    var zu = function () { o.remove(); };
    o.onclick = function (e) { if (e.target === o) zu(); };
    var kopf = el('div'); kopf.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px';
    var titel = el('b', '', '⚙️ Einstellungen'); titel.style.fontSize = '21px';
    var x = el('button', '', '✕'); x.setAttribute('aria-label', 'Schließen'); x.style.cssText = 'border:0;background:none;font-size:24px;color:var(--m2);padding:4px 8px;cursor:pointer'; x.onclick = zu;
    kopf.appendChild(titel); kopf.appendChild(x); c.appendChild(kopf);
    var zeile = function (bild, name, unter, fn, rot) {
      var z = el('button'); z.style.cssText = 'display:flex;align-items:center;gap:12px;width:100%;border:0;border-top:1px solid var(--l3);background:none;padding:11px 2px;text-align:left;font:inherit;color:inherit;cursor:pointer';
      var i = el('span', '', bild); i.style.cssText = 'font-size:22px;width:30px;text-align:center';
      var t = el('span'); t.style.flex = '1';
      var n = el('b', '', name); n.style.cssText = 'display:block;font-size:16px' + (rot ? ';color:var(--rt)' : '');
      t.appendChild(n); if (unter) { var u = el('span', 'mut', unter); u.style.cssText = 'display:block;font-size:12.5px'; t.appendChild(u); }
      var p = el('span', 'mut', '›'); p.style.fontSize = '20px';
      z.appendChild(i); z.appendChild(t); z.appendChild(p); z.onclick = function () { fn(n); }; c.appendChild(z); return z;
    };
    if (window.GAST) zeile('🔒', 'Konto anlegen', 'Du spielst als Gast. Sichere deine Tiere', function () { zu(); window.gastFrage(); });
    else zeile('🐱', 'Mein Profil', 'so sehen dich andere', function () { zu(); nav2('players'); seite('me'); });
    if (window.neuerName && !window.GAST) zeile('✏️', 'Züchtername ändern', (S.pname || '–') + ' · ' + (window.namensPreis || 150) + ' 🍪', function () { zu(); window.neuerName(); });
    if (window.pushKarte) {
      var platz = el('div'); platz.style.display = 'none';
      var z = zeile('🔔', 'Benachrichtigungen', 'an oder aus', function () {
        if (platz.style.display === 'none') { platz.style.display = ''; window.pushKarte(platz); } else platz.style.display = 'none';
      });
      z.insertAdjacentElement('afterend', platz);
    }
    if (window.farbe) {
      var fz = el('div'); fz.style.cssText = 'border-top:1px solid var(--l3);padding:11px 2px';
      var ft = el('div'); ft.style.cssText = 'display:flex;align-items:center;gap:12px';
      var fi = el('span', '', '🌙'); fi.style.cssText = 'font-size:22px;width:30px;text-align:center'; ft.appendChild(fi);
      var fn_ = el('b', '', 'Nachtmodus'); fn_.style.fontSize = '16px'; ft.appendChild(fn_); fz.appendChild(ft);
      var fr = el('div'); fr.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1.5fr;gap:6px;margin-top:8px'; fz.appendChild(fr);
      var malen = function () {
        fr.textContent = '';
        [['hell', 'Hell'], ['dunkel', 'Dunkel'], ['auto', 'Wie mein Handy']].forEach(function (w) {
          var an = window.farbeJetzt === w[0], b = el('button', an ? 'b' : 'b o', w[1]); b.style.cssText = 'padding:10px 4px;font-size:14px'; b.setAttribute('aria-pressed', an);
          b.onclick = function () { window.farbe(w[0]); malen(); }; fr.appendChild(b);
        });
      };
      malen(); c.appendChild(fz);
    }
    if (window.sprachKnoepfe) {
      var sz = el('div'); sz.style.cssText = 'border-top:1px solid var(--l3);padding:11px 2px';
      var st = el('div'); st.style.cssText = 'display:flex;align-items:center;gap:12px;margin-bottom:8px';
      var si = el('span', '', '🌐'); si.style.cssText = 'font-size:22px;width:30px;text-align:center'; st.appendChild(si);
      var sn = el('b', '', 'Sprache'); sn.style.fontSize = '16px'; st.appendChild(sn); sz.appendChild(st);
      sz.appendChild(window.sprachKnoepfe()); c.appendChild(sz);
    }
    if (!window.GAST && window.mailFertig && !window.mailFertig()) zeile('✉️', 'E-Mail bestätigen', 'Nötig zum Abstimmen und Verkaufen', function () { zu(); window.mailFenster(); });
    if (window.fehlerMelden) zeile('🛠️', 'Fehler melden', 'Etwas klappt nicht?', function () { zu(); window.fehlerMelden(); });
    zeile('📄', 'Regeln und Datenschutz', 'Nutzung, Datenschutz, Impressum', function () { zu(); window.kontoRecht(); });
    if (window.logout && !window.GAST) zeile('🚪', 'Abmelden', '', function (n) { window.logout(n); });
    zeile('🗑️', window.GAST ? 'Spielstand löschen' : 'Konto löschen', '', function () { zu(); kontoWeg(); }, true);
    o.appendChild(c); document.body.appendChild(o);
  }
  window.einstellungen = einstellungen;
  (function () {
    var h = document.querySelector('header'); if (!h) return;
    var s = document.createElement('style'); s.textContent = 'header h1{font-size:20px!important}header{gap:6px;padding-left:12px!important;padding-right:12px!important}#hd{margin-left:auto}#zahn{flex:none;width:34px;height:34px;border-radius:50%;border:2.5px solid #ff7a00;background:var(--w);font-size:17px;line-height:1;padding:0;cursor:pointer}@media(max-width:350px){header h1{display:none}#zahn{width:30px;height:30px;font-size:14px}}';
    document.head.appendChild(s);
    var z = el('button', '', '⚙️'); z.id = 'zahn'; z.setAttribute('aria-label', 'Einstellungen'); z.onclick = einstellungen; h.appendChild(z);
  })();

  // ---- Zustimmung zu den Nutzungsbedingungen (vor Namen, Nachrichten usw.) ----
  function zustimmung() {
    if (!UID || !SYNC || document.getElementById('agb')) return; // erst wenn der Spielstand geladen ist
    var merk = 'hs_agb_' + UID, ja = S.agb === 1;
    try { ja = ja || localStorage.getItem(merk) === '1'; } catch (e) {}
    if (ja) return;
    var f = fenster(), c = f.c, o = c.parentNode; o.id = 'agb'; o.style.zIndex = 998; o.style.background = 'var(--sky)';
    c.appendChild(el('h3', '', 'Bevor es losgeht'));
    c.appendChild(el('p', '', 'Sei freundlich: keine Beleidigungen, nichts Sexuelles oder Gewaltsames, keine privaten Daten, kein Schummeln.'));
    [['Nutzungsbedingungen lesen', 'nutzung.html'], ['Datenschutzerklärung', 'datenschutz.html']].forEach(function (x) { c.appendChild(knopf(x[0], function () { location.href = window.sprachSeite ? window.sprachSeite(x[1]) : x[1]; }, true)); });
    c.appendChild(knopf('Ich stimme den Nutzungsbedingungen zu', function () { S.agb = 1; try { localStorage.setItem(merk, '1'); } catch (e) {} save(); f.zu(); if (window.askName) askName(); }));
  }

  var zeichnen = render;
  render = function () {
    zeichnen.apply(this, arguments);
    zustimmung();
    var m = document.getElementById('m');
    if (tab === 'players' && view && view.u !== UID && PL[view.u]) {
      var u = view.u, c = el('div', 'card');
      c.appendChild(knopf('🚩 Züchter melden', function () { window.melden(u); }, true));
      c.appendChild(knopf(blockiert(u) ? 'Blockierung aufheben' : '🚫 Züchter blockieren', function () { window.blockieren(u); }, true));
      m.appendChild(c);
    }
  };
  render();
})();
