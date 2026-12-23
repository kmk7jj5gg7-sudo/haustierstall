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
      if (dazu) l.push(dazu);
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
  function karte() {
    var m = document.getElementById('m');
    if (!m || !bereit || window.uiPage || view || (tab !== 'players' && (tab !== 'stall' || sub))) return;
    var c = document.createElement('div'); c.className = 'card';
    c.innerHTML = '<h3>🔔 Benachrichtigungen</h3><div class="mut"></div>';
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
  var zeichnen = render;
  render = function () { zeichnen.apply(this, arguments); karte(); };
  var warte = setInterval(function () {
    if (!DB || !UID || !SYNC) return;
    clearInterval(warte);
    Promise.all([
      DB.doc('config/push').get().then(function (s) { key = s.exists ? s.data().pub : null; }).catch(function () {}),
      geht ? navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
        reg = r; return r.pushManager.getSubscription().then(function (s) { sub = s; if (s) return speichern(s.toJSON()); });
      }).catch(function () {}) : null
    ]).then(function () {
      // Schon einmal erlaubt, aber Verbindung verloren: still wieder anmelden
      if (geht && reg && key && !sub && Notification.permission === 'granted' && !selbstAus()) return abo().catch(function () {});
    }).then(function () { bereit = true; render(); });
  }, 1000);
})();
