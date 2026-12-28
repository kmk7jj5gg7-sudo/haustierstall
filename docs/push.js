// Benachrichtigungen ein- und ausschalten. Verschickt werden sie von push/send.mjs (GitHub Actions).
(function () {
  var geht = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  var key = null, sub = null, reg = null, busy = false, bereit = false;
  function bytes(s) {
    s = (s + '===='.slice((s.length % 4) || 4)).replace(/-/g, '+').replace(/_/g, '/');
    return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); });
  }
  function doc() { return DB.doc('data/users/' + UID + '/push'); }
  function speichern(dazu, weg) {
    return doc().get().then(function (s) {
      var l = ((s.exists && s.data().subs) || []).filter(function (x) { return x.endpoint !== (dazu || {}).endpoint && x.endpoint !== weg; });
      if (dazu) { dazu.l = window.SPRACHE || 'de'; l.push(dazu); }
      return doc().set({ subs: l.slice(-5) });
    });
  }
  // merkt sich, wenn jemand selbst ausschaltet; sonst bleibt es an
  function merke(aus) { try { aus ? localStorage.setItem('hs_push_aus', '1') : localStorage.removeItem('hs_push_aus'); } catch (e) {} }
  function selbstAus() { try { return localStorage.getItem('hs_push_aus') === '1'; } catch (e) { return false; } }
  function abo() {
    return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }).then(function (s) { sub = s; return speichern(s.toJSON()); });
  }
  function ein() {
    if (busy) return; busy = true; merke(false);
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { toast('Nicht erlaubt. Du kannst es in den Einstellungen deines Handys ändern.'); return; }
      return abo().then(function () { toast('Benachrichtigungen sind an.'); });
    }).catch(function () { toast('Das hat nicht geklappt.'); }).then(function () { busy = false; render(); });
  }
  function aus() {
    merke(true); var alt = sub.endpoint; sub.unsubscribe().then(function () { sub = null; return speichern(null, alt); })
      .catch(function () {}).then(render);
  }
  var ziel = null; // der Platz im Zahnrad-Menue
  function karte() {
    var m = ziel;
    if (!m || !document.body.contains(m)) return;
    var c = document.createElement('div'); c.style.cssText = 'padding:0 2px 12px 44px';
    m.textContent = '';
    c.innerHTML = '<div class="mut"></div>';
    if (!bereit) { c.firstChild.textContent = 'Lädt … bitte gleich nochmal tippen.'; m.appendChild(c); return; }
    var t = c.querySelector('.mut'), knopf = function (name, fn, o) {
      var b = document.createElement('button'); b.className = 'b' + (o ? ' o' : ''); b.style.marginTop = '8px'; b.textContent = name; b.onclick = fn; c.appendChild(b);
    };
    if (!geht) t.textContent = ios ? 'Auf dem iPhone: In Safari unten auf „Teilen“ tippen, dann „Zum Home-Bildschirm“. Öffne das Spiel danach über das neue Symbol und melde dich an.' : 'Dieser Browser kann keine Benachrichtigungen.';
    else if (!key) t.textContent = 'Noch nicht freigeschaltet.';
    else if (Notification.permission === 'denied') t.textContent = 'In den Einstellungen deines Handys blockiert. Erlaube dort Mitteilungen für das Spiel.';
    else if (sub) { t.textContent = 'An: Geburt, Hunger, Turniere, Quiz, Nachrichten und Angebote.'; knopf('Ausschalten', aus, true); }
    else { t.textContent = 'Bei Geburt, Hunger, Turnieren, Quiz, Nachrichten und Angeboten Bescheid bekommen.'; knopf('Einschalten', ein); }
    m.appendChild(c);
  }
  // Neue Züchter gleich fragen: einmal, sobald Nutzungsbedingungen und andere Fenster weg sind.
  // Das Handy fragt nur nach einem Tipp auf einen Knopf, darum erst dieses eigene Fenster.
  function zugestimmt() { try { return S.agb === 1 || localStorage.getItem('hs_agb_' + UID) === '1'; } catch (e) { return S.agb === 1; } }
  function gefragt(setzen) { try { if (setzen) localStorage.setItem('hs_push_frage', '1'); return localStorage.getItem('hs_push_frage') === '1'; } catch (e) { return false; } }
  function frageZuerst() {
    var takt = setInterval(function () {
      if (sub || selbstAus() || gefragt() || Notification.permission !== 'default') { clearInterval(takt); return; }
      if (!zugestimmt() || window.gesperrt || document.querySelector('#agb,#news,#fest,#blatt,#erste,#login,.tierkarte')) return;
      clearInterval(takt);
      var o = document.createElement('div'); o.id = 'pushfrage';
      o.style.cssText = 'position:fixed;inset:0;z-index:990;background:rgba(20,50,70,.55);display:flex;align-items:center;justify-content:center;padding:20px';
      o.innerHTML = '<div class="card" style="max-width:340px;width:100%;margin:0"><h3>🔔 Benachrichtigungen erlauben?</h3><p>Dann erfährst du, wenn ein Baby geboren wird, ein Tier Hunger hat oder dir jemand schreibt.</p>' +
        '<button class="b" id="pj" style="width:100%">Ja, erlauben</button><button class="b o" id="pn2" style="width:100%;margin-top:8px">Später</button></div>';
      document.body.appendChild(o);
      o.querySelector('#pj').onclick = function () { gefragt(true); o.remove(); ein(); };
      o.querySelector('#pn2').onclick = function () { gefragt(true); o.remove(); };
    }, 1000);
  }
  // Nach einem Umzug auf eine neue Adresse: Anmeldung der alten Adresse abmelden, sonst kommt jede Nachricht doppelt
  function altWeg() {
    var hier = location.origin + location.pathname.replace(/[^\/]*$/, '');
    if (!/\/pfotania\/$/.test(hier)) return Promise.resolve();
    return navigator.serviceWorker.getRegistrations().then(function (l) {
      return Promise.all(l.filter(function (r) { return /\/haustierstall\/$/.test(r.scope); }).map(function (r) {
        return r.pushManager.getSubscription().then(function (s) { return s ? speichern(null, s.endpoint).then(function () { return s.unsubscribe(); }) : null; }).then(function () { return r.unregister(); });
      }));
    }).catch(function () {});
  }
  window.pushKarte = function (el) { ziel = el; karte(); };
  var zeichnen = render;
  render = function () { zeichnen.apply(this, arguments); karte(); };
  var warte = setInterval(function () {
    if (!DB || !UID || !SYNC) return;
    clearInterval(warte);
    Promise.all([
      DB.doc('config/push').get().then(function (s) { key = s.exists ? s.data().pub : null; }).catch(function () {}),
      geht ? altWeg().then(function () { return navigator.serviceWorker.register('sw.js'); }).then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
        reg = r; return r.pushManager.getSubscription().then(function (s) { sub = s; if (s) return speichern(s.toJSON()); });
      }).catch(function () {}) : null
    ]).then(function () {
      // Schon einmal erlaubt, aber Verbindung verloren: still wieder anmelden
      if (geht && reg && key && !sub && Notification.permission === 'granted' && !selbstAus()) return abo().catch(function () {});
    }).then(function () { bereit = true; render(); if (geht && reg && key) frageZuerst(); });
  }, 1000);
})();
