// Tuersteher fuer alle Daten anderer Spieler (Sicherheitspruefung 2.1.2027). Laeuft im Spiel und beim Versand auf GitHub.
// Regel: gueltige Daten bleiben unveraendert, kaputte oder gefaelschte werden ersetzt oder weggelassen. Die Datenbank-Regeln
// koennen in den Text j nicht hineinsehen, darum muss hier geprueft werden.
(function (G) {
  var CHEF = '70UWGhoOOsefhZNwZ1leEXUgKly2', ZMAX = 8.64e15;
  var obj = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
  // Zahlen endlich, Texte begrenzt, nicht zu tief, keine gefaehrlichen Schluessel
  function rein(v, tief) {
    if (typeof v === 'number') return isFinite(v) && Math.abs(v) <= ZMAX ? v : 0;
    if (typeof v === 'string') return v.length > 130000 ? v.slice(0, 130000) : v;
    if (v === null || typeof v !== 'object') return v;
    if (tief > 14) return null;
    if (Array.isArray(v)) return v.slice(0, 5000).map(function (x) { return rein(x, tief + 1); });
    var o = {}; Object.keys(v).forEach(function (k) { if (!/^(__proto__|constructor|prototype|toString|valueOf|toJSON|then)$/.test(k)) o[k] = rein(v[k], tief + 1); });
    return o;
  }
  var zahl = function (o, l) { l.forEach(function (k) { var v = o[k]; if (v == null || typeof v === 'number' || typeof v === 'boolean') return; var n = typeof v === 'string' ? Number(v) : NaN; o[k] = isFinite(n) && Math.abs(n) <= ZMAX ? n : 0; }); };
  var text = function (o, l) { l.forEach(function (k) { var v = o[k]; if (v == null || typeof v === 'string') return; o[k] = typeof v === 'number' ? String(v) : ''; }); };
  var liste = function (o, l, gut) { l.forEach(function (k) { if (o[k] == null) return; o[k] = Array.isArray(o[k]) ? (gut ? o[k].filter(gut) : o[k]) : []; }); };
  var ding = function (o, l) { l.forEach(function (k) { if (o[k] != null && !obj(o[k])) o[k] = null; }); };
  var gene = function (o, l) { l.forEach(function (k) { if (o[k] != null && !(Array.isArray(o[k]) && o[k].every(function (x) { return x === null || typeof x === 'string'; }) && o[k].length)) o[k] = null; }); };
  function knoten(n, t) { // Ahnen im Stammbaum
    if (!obj(n) || t > 8) return null;
    text(n, ['n', 'b', 'c', 'k', 'u', 'o', 'foto', 'mc', 'zc', 'rzc']); zahl(n, ['mu', 'zm', 'rz', 're', 'ps']); gene(n, ['g']);
    ['m', 'f'].forEach(function (k) { if (n[k] != null) n[k] = knoten(n[k], t + 1); });
    return n;
  }
  function tier(p) {
    if (!obj(p)) return null;
    zahl(p, ['id', 'born', 'age', 'pts', 'care', 'tr', 'sauber', 'rp', 'vn', 'mat', 'cool', 'mu', 'zm', 'rz', 'ps', 're', 'gain', 'miss', 'bowl', 'toy', 'ren', 'fo', 'week', 'lieb', 'seen', 'tot']);
    text(p, ['name', 'type', 'breed', 'sex', 'color', 'spotc', 'mc', 'zc', 'rzc', 'so', 'sm', 'hg', 'dr', 'ds', 'dra', 'dsa', 'trd', 'foto']);
    gene(p, ['g']); liste(p, ['spots', 'his'], Array.isArray); liste(p, ['kids'], obj); liste(p, ['vo', 'fk'], function (x) { return typeof x === 'string'; });
    if (p.cups != null && !(Array.isArray(p.cups) && p.cups.every(function (x) { return typeof x === 'number'; }))) p.cups = null;
    ding(p, ['preg', 'fam', 'res', 'done']);
    if (p.fam) { p.fam.m = p.fam.m == null ? p.fam.m : knoten(p.fam.m, 0); p.fam.f = p.fam.f == null ? p.fam.f : knoten(p.fam.f, 0); }
    if (p.preg) { zahl(p.preg, ['t', 'n', 'pp', 'od']); text(p.preg, ['pn', 'pu', 'po', 'pb', 'pc', 'mb']); gene(p.preg, ['fg', 'mg', 'g']); }
    if (p.res) text(p.res, ['u', 'n']);
    (p.kids || []).forEach(function (k) { zahl(k, ['id', 'w']); text(k, ['n', 'b', 'c', 'd']); ding(k, ['l']); if (k.l) { gene(k.l, ['g']); } });
    return p;
  }
  var tiere = function (l) { return (Array.isArray(l) ? l : []).map(tier).filter(Boolean); };
  // eine Anmeldung zu Ausstellung, Abstimmung oder Rennen
  function anmeldung(e) {
    if (!obj(e) || typeof e.k !== 'string' || typeof e.t !== 'number') return null;
    zahl(e, ['p', 's', 'w']); text(e, ['n', 'o', 'owner']);
    if (typeof e.r !== 'number' && typeof e.r !== 'string') delete e.r;
    if (e.pet !== undefined) { e.pet = tier(e.pet); if (!e.pet) delete e.pet; }
    return e;
  }
  // Tagesthema: Anmeldung oder Stimme, auch als Liste oder Sammlung
  function thema(x, t) {
    if (Array.isArray(x)) return x.map(function (y) { return thema(y, t + 1); }).filter(Boolean);
    if (!obj(x) || t > 4) return null;
    if (x.w === undefined) { Object.keys(x).forEach(function (k) { if (x[k] && typeof x[k] === 'object') { x[k] = thema(x[k], t + 1); } }); return x; }
    zahl(x, ['w', 's', 'c']); text(x, ['n', 'u']); if (x.pet !== undefined) { x.pet = tier(x.pet); if (!x.pet) return null; }
    return x;
  }
  var nk = function (s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ''); };
  var vorn = function (id, u) { return typeof u === 'string' && u !== '' && id.indexOf(u + '_') === 0; };
  var ART = {
    players: function (d, id) {
      text(d, ['name']); if (id !== CHEF && /admin/.test(nk(d.name))) d.name = 'Züchter';
      zahl(d, ['seen', 'hs', 'zp', 'wurf']); if (d.seen > Date.now() + 36e5) d.seen = 0;
      if (d.pets != null) d.pets = tiere(d.pets);
      liste(d, ['dead', 'da'], obj); liste(d, ['fr']); (d.da || []).forEach(function (r) { text(r, ['k', 'to', 'von', 'wn', 'mn']); zahl(r, ['w', 'm', 't']); });
      if (Array.isArray(d.fr)) d.fr = d.fr.filter(function (x) { return typeof x === 'string'; });
      ding(d, ['vis', 'dw', 'gift', 'gz', 'tdw', 'zw']);
      ['wt', 'wtl', 'wv', 'wvl', 'wtb', 'wtbl', 'wvb', 'wvbl', 'wta', 'wva'].forEach(function (k) { if (d[k] != null) d[k] = thema(d[k], 0); });
      if (d.gzm != null && !Array.isArray(d.gzm)) d.gzm = null; if (d.zw) { zahl(d.zw, ['p']); ding(d.zw, ['v']); }
      if (d.tdw) { ding(d.tdw, ['a', 'v', 'al', 'vl']); ['a', 'al'].forEach(function (k) { var a = d.tdw[k]; if (a) { a.p = tier(a.p); if (!a.p) d.tdw[k] = null; } }); }
      if (d.dw) Object.keys(d.dw).forEach(function (k) { if (!Array.isArray(d.dw[k])) delete d.dw[k]; });
      return d;
    },
    shows: function (d) { d.e = (Array.isArray(d.e) ? d.e : []).map(anmeldung).filter(Boolean); return d; },
    ballots: function (d) { d.v = (Array.isArray(d.v) ? d.v : []).filter(function (b) { return obj(b) && typeof b.f === 'string' && typeof b.k === 'string' && (typeof b.r === 'number' || typeof b.r === 'string'); }); return d; },
    // Der Verkaeufer (u) muss wirklich der sein, dem das Angebot gehoert. Sonst koennte jemand fremde Tiere als „verkauft“ melden
    market: function (d, id) {
      if (!vorn(id, d.u)) return null;
      text(d, ['owner', 'to', 'toName', 'dad', 'dadPet', 'dadName', 'mom', 'buyer']); zahl(d, ['price', 'until', 'momId', 'dadId', 't']);
      if (d.price != null) d.price = Math.max(0, d.price);
      if (d.first != null && typeof d.first !== 'number') d.first = 0;
      if (d.got != null && typeof d.got === 'object') d.got = 0;
      if (d.litter) d.babies = tiere(d.babies); else { d.pet = tier(d.pet); if (!d.pet) return null; }
      return d;
    },
    zoo: function (d, id) { if (!vorn(id, d.u)) return null; text(d, ['owner']); zahl(d, ['price', 't']); d.pet = tier(d.pet); return d.pet ? d : null; }
  };
  ART.entries = ART.shows;
  // gibt gepruefte Daten zurueck oder undefined, wenn nichts Brauchbares da ist
  G.REIN = function (sammlung, id, d) {
    if (!obj(d)) return undefined;
    if (!Object.prototype.hasOwnProperty.call(ART, sammlung)) return d;
    try { return ART[sammlung](rein(d, 0), String(id)) || undefined; } catch (e) { return undefined; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
