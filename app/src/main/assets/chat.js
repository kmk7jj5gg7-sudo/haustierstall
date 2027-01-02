// Nachrichten zwischen Züchtern. Lesen duerfen sie nur Absender und Empfaenger (siehe firestore.rules).
(function () {
  if (!window.firebase || !firebase.apps.length) return;
  var fs = firebase.firestore(), me = null, inbox = [], outbox = [], offen = null, fehler = false;
  var MAX = 300;
  var alle = function () { return post().concat(outbox).sort(function (a, b) { return a.t - b.t; }); };
  // Begruessung vom Betreiber (sein Wunsch 26.12.): steht nur auf dem Geraet neuer Zuechter, wird nicht verschickt
  var gruss = function () { return S.wk && me && me !== CHEF ? [{ from: CHEF, to: me, name: 'Admin Arthur', t: S.wk, text: 'Willkommen in Pfotania! 🐾 Schön, dass du da bist. Bei Fragen schreib mir einfach hier. Viel Spaß!' }] : []; };
  var post = function () { return inbox.concat(gruss()); };
  var peer = function (m) { return m.from === me ? m.to : m.from; };
  var blocked = function (u) { return (S.blocked || []).indexOf(u) >= 0; };
  var nameOf = function (u) {
    if (PL[u] && PL[u].name) return PL[u].name;
    var m = post().filter(function (x) { return x.from === u; }).pop();
    return m && m.name && (u === CHEF || !/admin/i.test(String(m.name).normalize('NFKC').replace(/\s+/g, ''))) ? m.name : 'Züchter';
  };
  var neu = function (u) {
    var seen = (S.seen && S.seen[u]) || 0;
    return post().filter(function (m) { return m.from === u && m.t > seen && !blocked(u); }).length;
  };
  var neuGesamt = function () {
    var us = {}; post().forEach(function (m) { us[m.from] = 1; });
    return Object.keys(us).reduce(function (n, u) { return n + neu(u); }, 0);
  };
  var zeit = function (t) { return new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ---- Anzeige im Reiter „Züchter“ ----
  function badge() {
    [document.querySelector('#nav button[data-t=players]'), document.querySelector('.tile[data-p=msg]')].forEach(marke);
  }
  function marke(b) {
    if (!b) return;
    var alt = b.querySelector('.msgn'); if (alt) alt.remove();
    var n = neuGesamt(); if (!n) return;
    var s = el('span', 'msgn', String(n));
    s.style.cssText = 'display:inline-block;margin-left:4px;background:#c8552f;color:#fff;border-radius:9px;padding:0 6px;font-size:11px';
    b.appendChild(s);
  }
  function deco() {
    badge();
    if (tab !== 'players' || !me || (!view && window.uiPage !== 'msg')) return;
    var main = document.getElementById('m');
    var old = main.querySelector('#msgbox'); if (old) old.remove();
    var box = el('div', 'card'); box.id = 'msgbox';
    if (view) {
      if (view.u === me) return;
      var b = el('button', 'b', '✉️ Nachricht schreiben'); b.style.width = '100%';
      b.onclick = function () { open(view.u); };
      box.appendChild(b);
      main.insertBefore(box, main.children[1] || null);
      return;
    }
    if (fehler) box.appendChild(el('div', 'mut', 'Nachrichten sind noch nicht freigeschaltet.'));
    var last = {}; alle().forEach(function (m) { last[peer(m)] = m; });
    var us = Object.keys(last).filter(function (u) { return !blocked(u); }).sort(function (a, b) { return last[b].t - last[a].t; });
    if (!us.length && !fehler) box.appendChild(el('div', 'mut', 'Noch keine Nachrichten. Zum Schreiben bei „Alle Züchter“ jemanden antippen.'));
    us.forEach(function (u) {
      var b = el('button', 'b o'); b.style.cssText = 'width:100%;text-align:left;margin-top:6px';
      var n = neu(u);
      b.appendChild(el('div', '', nameOf(u) + (n ? '  •  ' + n + ' neu' : '')));
      var t = el('div', 'mut', last[u].from === me ? 'Du: ' : ''), lt = el('span', '', last[u].text); lt.setAttribute('translate', 'no'); t.appendChild(lt);
      t.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:400';
      b.appendChild(t);
      b.onclick = function () { open(u); };
      box.appendChild(b);
    });
    (S.blocked || []).forEach(function (u) {
      var b = el('button', 'b o', nameOf(u) + ' wieder freigeben'); b.style.cssText = 'width:100%;margin-top:6px';
      b.onclick = function () { S.blocked = S.blocked.filter(function (x) { return x !== u; }); save(); render(); };
      box.appendChild(b);
    });
    main.appendChild(box);
  }

  // ---- Chatfenster ----
  function liste() {
    if (!offen) return;
    var l = offen.list; l.textContent = '';
    var ms = alle().filter(function (m) { return peer(m) === offen.u; });
    if (!ms.length) l.appendChild(el('div', 'mut', fehler ? 'Nachrichten sind noch nicht freigeschaltet.' : 'Noch keine Nachrichten.'));
    ms.forEach(function (m) {
      var mein = m.from === me, w = el('div');
      w.style.cssText = 'margin:6px 0;display:flex;justify-content:' + (mein ? 'flex-end' : 'flex-start');
      var b = el('div');
      b.style.cssText = 'max-width:80%;padding:8px 12px;border-radius:16px;overflow-wrap:anywhere;white-space:pre-wrap;background:' + (mein ? '#1245d6;color:#fff' : 'var(--sky);color:var(--ink)');
      var mt = el('div', '', m.text); mt.setAttribute('translate', 'no'); b.appendChild(mt);
      var z = el('div', '', zeit(m.t)); z.style.cssText = 'font-size:10px;opacity:.7;text-align:right'; b.appendChild(z);
      w.appendChild(b); l.appendChild(w);
    });
    l.scrollTop = l.scrollHeight;
    var newest = ms.filter(function (m) { return m.from !== me; }).pop();
    if (newest && newest.t > ((S.seen && S.seen[offen.u]) || 0)) { S.seen = S.seen || {}; S.seen[offen.u] = newest.t; save(); badge(); }
  }
  function open(u) {
    var o = el('div'); o.id = 'chat';
    o.style.cssText = 'position:fixed;inset:0;z-index:990;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;padding:12px;padding-top:max(12px,env(safe-area-inset-top))';
    var card = el('div', 'card'); card.style.cssText = 'width:100%;max-width:420px;height:70vh;display:flex;flex-direction:column;margin:0';
    var head = el('div'); head.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap';
    var h = el('h3', '', dot(u) + ' ' + nameOf(u)); h.style.cssText = 'flex:1 1 100%;margin:0;overflow-wrap:anywhere';
    var bl = el('button', 'b o', 'Blockieren'), zu = el('button', 'b o', 'Schließen'), me_ = el('button', 'b o', '🚩');
    me_.title = 'Melden'; me_.setAttribute('aria-label', 'Melden'); me_.onclick = function () { window.melden(u, nameOf(u)); };
    head.appendChild(h); head.appendChild(me_); head.appendChild(bl); head.appendChild(zu);
    var list = el('div'); list.style.cssText = 'flex:1;overflow-y:auto;margin:8px 0';
    var info = el('div', 'mut');
    var row = el('div'); row.style.cssText = 'display:flex;gap:6px';
    var inp = el('input'); inp.type = 'text'; inp.maxLength = MAX; inp.placeholder = 'Nachricht schreiben'; inp.style.fontSize = '16px';
    var send = el('button', 'b', 'Senden');
    row.appendChild(inp); row.appendChild(send);
    card.appendChild(head); card.appendChild(list); card.appendChild(info); card.appendChild(row); o.appendChild(card);
    document.body.appendChild(o);
    offen = { u: u, list: list };
    var close = function () { offen = null; o.remove(); render(); };
    zu.onclick = close;
    bl.onclick = function () {
      if (!bl.dataset.sure) { bl.dataset.sure = '1'; bl.textContent = 'Wirklich?'; return; }
      S.blocked = (S.blocked || []).concat(u); save(); close();
    };
    var go = function () {
      var text = inp.value.trim().slice(0, MAX);
      if (!text || send.disabled) return;
      if (window.boese && boese(text)) { info.textContent = 'Bitte ohne Schimpfwörter.'; return; }
      send.disabled = true; info.textContent = '';
      var warte = setTimeout(function () { send.disabled = false; info.textContent = 'Keine Verbindung. Die Nachricht wird gesendet, sobald du wieder online bist.'; }, 8000);
      inp.value = '';
      fs.collection('messages').add({ from: me, to: u, name: String(S.pname || 'Züchter').slice(0, 24), text: text, t: Date.now() })
        .then(function () { clearTimeout(warte); send.disabled = false; info.textContent = ''; })
        .catch(function () { clearTimeout(warte); send.disabled = false; inp.value = text; info.textContent = 'Nicht gesendet. Bitte versuch es gleich noch einmal.'; });
    };
    send.onclick = go;
    inp.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    liste();
  }

  // Die Anzeige nach jedem Neuzeichnen ergaenzen
  window.hatChat = true;
  var zeichnen = render;
  render = function () { zeichnen.apply(this, arguments); deco(); };

  var stop = [];
  firebase.auth().onAuthStateChanged(function (u) {
    stop.forEach(function (f) { f(); }); stop = []; inbox = []; outbox = []; fehler = false;
    me = u ? u.uid : null;
    if (!me) return;
    var hoer = function (feld, setze) {
      stop.push(fs.collection('messages').where(feld, '==', me).onSnapshot(function (q) {
        setze(q.docs.map(function (d) { return d.data(); }));
        badge(); liste(); if (!offen && tab === 'players') deco();
      }, function () { fehler = true; liste(); if (tab === 'players') deco(); }));
    };
    hoer('to', function (x) { inbox = x; });
    hoer('from', function (x) { outbox = x; });
  });
})();
