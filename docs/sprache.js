// Sprache des Spiels: Deutsch ist die Grundlage, Englisch, Polnisch und Ukrainisch werden beim Anzeigen eingesetzt.
// Gespeichert bleibt immer der deutsche Text, darum spielen alle Sprachen zusammen. Woerter: sprache-en.js, -pl.js, -uk.js
(function (G) {
  var MO = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' '),
    TG = 'Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag'.split(' '),
    KT = { en: ['January February March April May June July August September October November December'.split(' '), 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')],
      pl: ['stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' '), 'poniedziałek wtorek środa czwartek piątek sobota niedziela'.split(' ')],
      uk: ['січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня'.split(' '), 'понеділок вівторок середа четвер п’ятниця субота неділя'.split(' ')] };
  var AB = /[A-Za-zÄÖÜäöüßé]/;
  function bau(l, buch, tabu) {
    var genau = new Map(), muster = [], merk = new Map(); var eigen = tabu || function () { return false; };
    // Automatische Namen wie „Katze 12“ und Rassen sind keine selbst gewaehlten Namen: immer uebersetzen
    tabu = function (x) { return eigen(x) && !/^(Baby )?(Katze|Hund|Kaninchen|Hamster|Schwein|Pferd|Tier|Welpe)( \d+)?$/.test(x) && !/^(Windhund|Dackel|Mops|Hauskatze|Siamkatze|Perserkatze|Goldhamster|Zwerghamster|Teddyhamster|Widderkaninchen|Deutscher Riese|Löwenkopfkaninchen|Feldhamster|Neufundländer|Schottische Faltohrkatze|Pekinese|German Rex|Heilige Birma|Deutsches Edelschwein|Deutsches Landschwein|Schwäbisch-Hällisches Schwein|Araber|Friese|Haflinger|Shetlandpony)$/.test(x); };
    var norm = function (s) { return s.replace(/­/g, '').replace(/\s+/g, ' ').trim(); };
    for (var k in buch) {
      var n = norm(k); if (n.indexOf('¤') < 0) { genau.set(n, buch[k]); continue; }
      var st = n.split('¤'), fest = st.reduce(function (a, b) { return b.length > a.length ? b : a; }, ''), g = st.join('').length;
      if (!AB.test(st.join(''))) continue;
      muster.push({ s: st, fest: fest, g: g, z: buch[k], r: null });
    }
    muster.sort(function (a, b) { return b.g - a.g || a.s.length - b.s.length; });
    var tausend = function (s) { return s.replace(/\d{1,3}(\.\d{3})+(?![\d.])/g, function (x) { return x.replace(/\./g, l === 'en' ? ',' : ' '); }); };
    function datum(s) {
      var treffer = false, r = s.replace(new RegExp('(\\d{1,2})\\. (' + MO.join('|') + ')', 'g'), function (_, d, m) { treffer = true; return d + ' ' + KT[l][0][MO.indexOf(m)]; })
        .replace(new RegExp('(^|[ (])(' + TG.join('|') + ')(?=$|[ ,)])', 'g'), function (_, v, t) { treffer = true; return v + KT[l][1][TG.indexOf(t)]; });
      return treffer && !/[a-zäöüß]{3,}/i.test(s.replace(new RegExp(MO.join('|') + '|' + TG.join('|'), 'g'), '')) ? r : null;
    }
    function setz(z, w) {
      var i = 0; z = z.replace(/\[(\d):([^\]]*)\]/g, function (_, n, f) {
        f = f.split('/'); var x = Math.abs(parseInt(String(w[n - 1]).replace(/\D/g, ''), 10)); if (isNaN(x)) return f[f.length - 1];
        if (x === 1 || (l === 'uk' && x % 10 === 1 && x % 100 !== 11)) return f[0]; if (f.length < 3) return f[1];
        return x % 10 >= 2 && x % 10 <= 4 && !(x % 100 >= 12 && x % 100 <= 14) ? f[1] : f[2];
      }).replace(/¤/g, function () { var x = w[i++]; if (x === undefined) return ''; var u = tabu(x) ? null : W0(x, 1); return u === null ? tausend(x) : u; });
      if (l === 'en') z = z.replace(/\b(Dog|Cat|Rabbit|Hamster|Pig|Horse)s (show|vote|cup|tournament|babies|baby|breeds|mixes)/g, '$1 $2');
      return z.replace(/(\d{1,2}:\d\d):00/g, '$1');
    }
    // erst genaue Treffer, dann lange Muster, zuletzt kurze wie „¤ und ¤“
    function einmal(s, stufe) {
      if (!stufe) { if (genau.has(s)) return genau.get(s); return datum(s); }
      for (var i = 0; i < muster.length; i++) {
        var m = muster[i]; if (stufe === 1 ? m.g < 9 : m.g >= 9) continue; if (s.length < m.g || s.indexOf(m.fest) < 0) continue;
        if (!m.r) m.r = new RegExp('^' + m.s.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }).join('([^]*?)') + '$');
        var t = m.r.exec(s); if (t) return setz(m.z, t.slice(1).map(function (x) { return x.trim() === x ? x : x; }));
      }
      return null;
    }
    // null = nichts gefunden
    function W0(s, tief) {
      s = norm(s); if (!s || !AB.test(s)) return null;
      if (merk.has(s)) return merk.get(s);
      merk.set(s, null);
      var r = null, a, b, x;
      a = /^[^A-Za-zÄÖÜäöüßé0-9„(+−-]+/.exec(s); b = /[^A-Za-zÄÖÜäöüßé0-9.!?)“%…]+$/.exec(s); // Zeichen am Rand abnehmen
      var v = a ? a[0] : '', h = b ? b[0] : '', o = [[s, '', '']], kern = s.slice(v.length, s.length - h.length);
      if (kern && v) o.push([s.slice(v.length), v, '']); if (kern && h) o.push([s.slice(0, s.length - h.length), '', h]); if (kern && v && h) o.push([kern, v, h]);
      for (var st = 0; st < 3 && r === null; st++) for (var i = 0; i < o.length && r === null; i++) { x = einmal(o[i][0], st); if (x !== null) r = o[i][1] + x + o[i][2]; }
      if (r === null) { // Zusatz in Klammern
        a = /^(.*?) ?\(([^()]+)\)$/.exec(s);
        if (a) { var p = a[1] && !tabu(a[1]) ? W0(a[1], 1) : null, q = tabu(a[2]) ? null : W0(a[2], 1); if (p !== null || q !== null) r = (p === null ? a[1] : p) + (a[1] ? ' ' : '') + '(' + (q === null ? a[2] : q) + ')'; }
      }
      if (r === null) r = teile(s, / · /, ' · ');
      if (r === null) r = teile(s, /(?<=[.!?…]) /, ' ');
      if (r === null) r = teile(s, / × /, ' × ');
      if (r === null) r = teile(s, /: /, ': ');
      if (r === null) r = teile(s, /, /, ', ');
      if (merk.size > 6000) merk.clear();
      merk.set(s, r); return r;
    }
    function teile(s, w, dazu) {
      var t = s.split(w); if (t.length < 2) return null; var ok = false;
      var r = t.map(function (x) { if (tabu(x)) return x; var u = W0(x, 1); if (u !== null) { ok = true; return u; } return tausend(x); }).join(dazu);
      return ok ? r : null;
    }
    return function (s) {
      if (typeof s !== 'string') return s; if (!AB.test(s)) return /\d\.\d{3}(?!\d)/.test(s) ? tausend(s) : s;
      var kurz = s.trim(); if (tabu(kurz)) return s;
      var r = W0(s); if (r === null) return s;
      return (/^\s/.test(s) ? ' ' : '') + r + (/\s$/.test(s) ? ' ' : '');
    };
  }
  if (typeof module !== 'undefined') { module.exports = bau; return; }

  // ---- im Browser ----
  var MERK = 'hs_sprache', l = null;
  try { l = localStorage.getItem(MERK); } catch (e) {}
  if (!/^(de|en|pl|uk)$/.test(l || '')) {
    var alt = false; try { alt = !!(localStorage.getItem('hs_uid') || localStorage.getItem('hs1')); } catch (e) {}
    var h = String((navigator.languages && navigator.languages[0]) || navigator.language || 'de').slice(0, 2).toLowerCase();
    l = alt || h === 'de' ? 'de' : h === 'pl' || h === 'uk' ? h : 'en'; // wer schon spielt, behaelt Deutsch
    if (alt) try { localStorage.setItem(MERK, 'de'); } catch (e) {}
  }
  G.SPRACHE = l; G.SPRACHEN = [['de', 'Deutsch'], ['en', 'English'], ['pl', 'Polski'], ['uk', 'Українська']];
  G.spracheSetzen = function (n) {
    if (n === l) return; try { localStorage.setItem(MERK, n); } catch (e) {}
    try { if (G.save) G.save(); } catch (e) {}
    setTimeout(function () { location.reload(); }, 250);
  };
  G.sprachKnoepfe = function () {
    var r = document.createElement('div'); r.setAttribute('translate', 'no'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Sprache / Language / Język / Мова'); r.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px';
    G.SPRACHEN.forEach(function (x) { var an = x[0] === l, b = document.createElement('button'); b.type = 'button'; b.lang = x[0]; b.className = an ? 'b' : 'b o'; b.textContent = x[1]; b.style.cssText = 'padding:10px 4px;font:800 14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; b.setAttribute('aria-pressed', an); b.onclick = function () { G.spracheSetzen(x[0]); }; r.appendChild(b); });
    return r;
  };
  // Rechtstexte liegen je Sprache als eigene Seite vor
  G.sprachSeite = function (u) { return l === 'de' ? u : u.replace(/^(nutzung|datenschutz|loeschen)\.html/, '$1-' + l + '.html'); };
  G.W = function (s) { return s; };
  if (l === 'de') return;
  document.documentElement.lang = l;
  // Avenir Next kennt keine kyrillischen Buchstaben, sonst mischt das Handy zwei Schriften (30.12.2026)
  if (l === 'uk') { var sf = document.createElement('style'); sf.textContent = 'body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important}'; document.head.appendChild(sf); }
  G.spracheLos = function (buch) {
    // Namen von Spielern und Tieren nie uebersetzen
    var namen = new Set(), stand = 0;
    var sammle = function () {
      var j = Date.now(); if (j - stand < 1500) return; stand = j; namen = new Set();
      var n = function (x) { if (x && typeof x === 'string') namen.add(x.trim()); }, tiere = function (q) { if (q) (Array.isArray(q) ? q : Object.values(q)).forEach(function (p) { if (p && typeof p === 'object') { n(p.name); if (p.pet) n(p.pet.name); n(p.owner); n(p.uname); n(p.dadName); n(p.momName); } }); };
      try { n(S.pname); tiere(S.pets); } catch (e) {}
      try { Object.values(PL).forEach(function (p) { n(p.name); tiere(p.pets); }); } catch (e) {}
      try { tiere(ZO); } catch (e) {} try { tiere(MK); } catch (e) {}
    };
    var rate = bau(l, buch, function (x) { return namen.has(x); });
    var W = G.W = function (s) { sammle(); return rate(s); };
    var roh = new WeakMap(), offen = G.SPR_OFFEN = null;
    var sperr = function (e) { return !e || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(e.nodeName) || !!(e.closest && e.closest('[translate=no]')); };
    var knoten = function (n) {
      var t = n.data, a = roh.get(n); if (a && a[1] === t) return;
      if (a) roh.delete(n); if (!/[A-Za-zÄÖÜäöüßé]|\d\.\d{3}/.test(t) || sperr(n.parentElement)) return;
      if (n.parentElement.nodeName !== 'BUTTON') sammle();
      var u = n.parentElement.nodeName === 'BUTTON' ? rate(t) : W(t);
      if (u !== t) { roh.set(n, [t, u]); n.data = u; if (G.SPR_ALLE) G.SPR_ALLE(u, t); } else if (G.SPR_OFFEN) G.SPR_OFFEN(t, n);
    };
    var ATT = ['placeholder', 'aria-label', 'title', 'alt'];
    var att = function (e, k) { var v = e.getAttribute(k); if (!v || sperr(e)) return; var m = e['_spr_' + k]; if (m === v) return; var u = W(v); if (u !== v) { e['_spr_' + k] = u; e.setAttribute(k, u); } };
    var baum = function (n) {
      if (n.nodeType === 3) return knoten(n); if (n.nodeType !== 1 && n.nodeType !== 9 && n.nodeType !== 11) return;
      if (n.nodeType === 1) { if (/^(SCRIPT|STYLE)$/.test(n.nodeName)) return; ATT.forEach(function (k) { if (n.hasAttribute(k)) att(n, k); }); if (n.nodeName === 'A') seite(n); }
      var w = document.createTreeWalker(n, 5), x; while ((x = w.nextNode())) { if (x.nodeType === 3) knoten(x); else { for (var i = 0; i < 4; i++) if (x.hasAttribute(ATT[i])) att(x, ATT[i]); if (x.nodeName === 'A') seite(x); } }
    };
    var seite = function (a) { var u = a.getAttribute('href'); if (u && /^(nutzung|datenschutz|loeschen)\.html/.test(u)) a.setAttribute('href', G.sprachSeite(u)); };
    // Das Spiel liest manchmal seine eigenen Texte: dafuer immer das deutsche Original liefern
    var tc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
    Object.defineProperty(Node.prototype, 'textContent', { configurable: true, enumerable: true, set: tc.set, get: function () {
      if (this.nodeType === 3) { var a = roh.get(this); return a && a[1] === this.data ? a[0] : this.data; }
      if (this.nodeType !== 1 && this.nodeType !== 11) return tc.get.call(this);
      var w = document.createTreeWalker(this, 4), x, r = ''; while ((x = w.nextNode())) { var b = roh.get(x); r += b && b[1] === x.data ? b[0] : x.data; } return r;
    } });
    G.sprText = function (e) { return tc.get.call(e); };
    new MutationObserver(function (m) {
      for (var i = 0; i < m.length; i++) { var x = m[i];
        if (x.type === 'characterData') knoten(x.target); else if (x.type === 'attributes') att(x.target, x.attributeName);
        else for (var j = 0; j < x.addedNodes.length; j++) baum(x.addedNodes[j]); }
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATT });
    baum(document.documentElement);
    // Bilder zum Teilen und die Teilen-Funktion vom Handy
    var P = G.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    if (P) ['fillText', 'strokeText', 'measureText'].forEach(function (k) { var f = P[k]; P[k] = function (t) { arguments[0] = W(String(t)); return f.apply(this, arguments); }; });
    if (navigator.share) { var sh = navigator.share.bind(navigator); try { navigator.share = function (d) { d = Object.assign({}, d); if (d.text) d.text = W(d.text); if (d.title) d.title = W(d.title); return sh(d); }; } catch (e) {} }
  };
  var v = (document.currentScript && document.currentScript.src.split('?')[1]) || '';
  document.write('<script src="sprache-' + l + '.js' + (v ? '?' + v : '') + '"><\/script>');
})(typeof window !== 'undefined' ? window : globalThis);
