// Benachrichtigungen in der Android-App. Gegenstueck: Meldungen.java. Verschickt wird mit push/send.mjs. (Im Browser macht das push.js.)
(function () {
  var A = window.PfotaniaApp; if (!A || !A.bereit || !A.bereit()) return;
  var an = null, laeuft = false, laut = false, ziel = null; // an = Adresse dieses Handys beim Mitteilungsdienst
  function doc() { return DB.doc('data/users/' + UID + '/push'); }
  function speichern(dazu, weg) {
    return doc().get().then(function (s) {
      var l = ((s.exists && s.data().subs) || []).filter(function (x) { return x.endpoint !== weg && (!dazu || x.endpoint !== dazu.endpoint); });
      if (dazu) { dazu.l = window.SPRACHE || 'de'; l.push(dazu); }
      return doc().set({ subs: l.slice(-5) });
    });
  }
  function lies(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setz(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} }
  window.appMeldung = function (was, wert) {
    if (was === 'antwort') {
      if (wert === 'granted') { A.adresse(); return; }
      laeuft = false; laut = false; toast('Nicht erlaubt. Du kannst es in den Einstellungen deines Handys ändern.'); render(); return;
    }
    if (was !== 'adresse') return;
    var sagen = laut; laut = false;
    if (!wert) { laeuft = false; if (sagen) toast('Das hat nicht geklappt. Bitte später nochmal.'); render(); return; }
    var alt = lies('hs_app_adr'), neu = 'fcm:' + wert;
    speichern({ endpoint: neu, fcm: wert }, alt && alt !== neu ? alt : undefined).then(function () {
      an = neu; setz('hs_app_adr', neu); if (sagen) toast('Benachrichtigungen sind an.');
    }).catch(function () { if (sagen) toast('Das hat nicht geklappt. Bitte später nochmal.'); }).then(function () { laeuft = false; render(); });
  };
  function ein() { if (laeuft) return; laeuft = true; laut = true; setz('hs_push_aus'); A.fragen(); }
  function aus() {
    var alt = an; setz('hs_push_aus', '1');
    speichern(null, alt).then(function () { an = null; setz('hs_app_adr'); A.aus(); toast('Benachrichtigungen sind aus.'); })
      .catch(function () { toast('Das hat nicht geklappt. Bitte später nochmal.'); }).then(function () { render(); });
  }
  function karte() {
    var m = ziel; if (!m || !document.body.contains(m)) return;
    var c = document.createElement('div'); c.style.cssText = 'padding:0 2px 12px 44px'; c.innerHTML = '<div class="mut"></div>'; m.textContent = '';
    var t = c.firstChild, knopf = function (name, fn, o) { var b = document.createElement('button'); b.className = 'b' + (o ? ' o' : ''); b.style.marginTop = '8px'; b.textContent = name; b.onclick = fn; c.appendChild(b); };
    if (A.recht() === 'denied') { t.textContent = 'In den Einstellungen deines Handys ausgeschaltet. Erlaube dort Benachrichtigungen für Pfotania.'; knopf('Einstellungen öffnen', function () { A.einstellungen(); }); }
    else if (an) { t.textContent = 'An: Geburt, Hunger, Turniere, Quiz, Nachrichten und Angebote.'; knopf('Ausschalten', aus, true); }
    else { t.textContent = 'Bei Geburt, Hunger, Turnieren, Quiz, Nachrichten und Angeboten Bescheid bekommen.'; knopf('Einschalten', ein); }
    m.appendChild(c);
  }
  window.pushKarte = function (el) { ziel = el; karte(); };
  var zeichnen = render; render = function () { zeichnen.apply(this, arguments); karte(); };
  // aus den Handy-Einstellungen zurueck: still einschalten, wenn es jetzt erlaubt ist
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { still(); karte(); } });
  function still() { if (typeof DB !== 'undefined' && DB && UID && SYNC && !an && !laeuft && lies('hs_push_aus') !== '1' && lies('hs_push_frage') === '1' && A.recht() === 'granted') { laeuft = true; A.adresse(); } }
  function zugestimmt() { return S.agb === 1 || lies('hs_agb_' + UID) === '1'; }
  function frage() {
    var o = document.createElement('div'); o.id = 'pushfrage';
    o.style.cssText = 'position:fixed;inset:0;z-index:990;background:rgba(20,50,70,.55);display:flex;align-items:center;justify-content:center;padding:20px';
    o.innerHTML = '<div class="card" style="max-width:340px;width:100%;margin:0"><h3>🔔 Benachrichtigungen erlauben?</h3><p>Dann erfährst du, wenn ein Baby geboren wird, ein Tier Hunger hat oder dir jemand schreibt.</p>' +
      '<button class="b" id="pj" style="width:100%">Ja, erlauben</button><button class="b o" id="pn2" style="width:100%;margin-top:8px">Später</button></div>';
    document.body.appendChild(o);
    o.querySelector('#pj').onclick = function () { setz('hs_push_frage', '1'); o.remove(); ein(); };
    o.querySelector('#pn2').onclick = function () { setz('hs_push_frage', '1'); setz('hs_push_aus', '1'); o.remove(); };
  }
  var warte = setInterval(function () {
    if (!DB || !UID || !SYNC) return; clearInterval(warte);
    if (lies('hs_push_frage') === '1') { still(); return; }
    var takt = setInterval(function () {
      if (an || lies('hs_push_frage') === '1') { clearInterval(takt); return; }
      if (!zugestimmt() || window.gesperrt || document.querySelector('#agb,#news,#fest,#blatt,#erste,#login,.tierkarte')) return;
      clearInterval(takt); frage();
    }, 1000);
  }, 1000);
})();
