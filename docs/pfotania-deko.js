// Pfotania: Rahmen und Namensschilder als Zeichnung (SVG).
// Benutzung:  PFOTANIA_DEKO.rahmen.blueten.svg()        -> Rahmen, liegt ueber dem Tierbild, Mitte ist durchsichtig
//             PFOTANIA_DEKO.schild.blueten.svg('Minka')  -> Schild mit Namen (Name wird sicher eingesetzt)
// Rahmen: viewBox 200 x 177, freie Innenflaeche von 13/13 bis 187/164. Schild: viewBox -4 -14 248 92.
(function () {
const f = v => +v.toFixed(2);
const sicher = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lauf = (id, farben, xy) => `<linearGradient id="pd-${id}" ${xy}>${farben.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const RUNTER = 'x1="0" y1="0" x2="0" y2="1"', SCHRAEG = 'x1="0" y1="0" x2="1" y2="1"', QUER = 'x1="0" y1="0" x2="1" y2="0"';
const V = {
  gold: lauf('gold', [[0,'#fff0a8'],[.45,'#f6c640'],[1,'#d08d12']], RUNTER),
  nacht: lauf('nacht', [[0,'#1a2358'],[.6,'#4a3a94'],[1,'#8a55b5']], SCHRAEG),
  bogen: lauf('bogen', [[0,'#ffb3ba'],[.25,'#ffd9a0'],[.5,'#fdf3a6'],[.75,'#b7ecc0'],[1,'#b5d3fb']], QUER),
  stein: lauf('stein', [[0,'#c58cf5'],[1,'#6a2fc0']], SCHRAEG),
  rosa: lauf('rosa', [[0,'#ff9dbb'],[1,'#e94b7d']], RUNTER),
  creme: lauf('creme', [[0,'#fffdf6'],[1,'#f1dfbd']], RUNTER),
  karamell: lauf('karamell', [[0,'#f0c48a'],[1,'#d6985a']], RUNTER),
  bluete: lauf('bluete', [[0,'#ffe3ec'],[1,'#fbb9cd']], RUNTER),
  blau: lauf('blau', [[0,'#4fb2ee'],[1,'#17619b']], RUNTER)
};
const zack = (r, i) => { const q = i % 2 ? r * .45 : r; return f(Math.sin(i * .6283) * q) + ',' + f(-Math.cos(i * .6283) * q); };
const an = (x, y, a, r, h) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${f(r / 10)})">${h}</g>`;
const blume = (x, y, r, c) => an(x, y, 0, r, [0,72,144,216,288].map(a => `<circle r="4.8" cx="${f(Math.sin(a / 57.3) * 5.5)}" cy="${f(-Math.cos(a / 57.3) * 5.5)}" fill="${c}" stroke="#fff" stroke-width=".7"/>`).join('') + '<circle r="3" fill="#ffd95e"/>');
const blatt = (x, y, r, a) => an(x, y, a, r, '<path d="M0-11C8-5 8 5 0 11C-8 5-8-5 0-11" fill="#7cbf73"/>');
const stern = (x, y, r, c = '#ffe27a') => `<polygon transform="translate(${x} ${y})" points="${[...Array(10)].map((_, i) => zack(r, i)).join(' ')}" fill="${c}" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`;
const mond = (x, y, r) => an(x, y, 0, r, '<path d="M4-10A10.7 10.7 0 1 0 4 10A8.700 8.700 0 1 1 4-10" fill="#ffe27a"/>');
const glanz = (x, y, r) => an(x, y, 0, r, '<path d="M0-10Q1.500-1.500 10 0Q1.500 1.500 0 10Q-1.500 1.500-10 0Q-1.500-1.500 0-10" fill="#fff"/>');
const herz = (x, y, r, c, a = 0) => an(x, y, a, r, `<path d="M0 9C-14-1-9-11-4-9Q-1-8 0-4Q1-8 4-9C9-11 14-1 0 9" fill="${c}" stroke="#fff" stroke-width="1.600"/>`);
const pfote = (x, y, r, c, a = 0) => an(x, y, a, r, `<g fill="${c}"><path d="M0-1C5-1 8 9 3 9Q0 7.500-3 9C-8 9-5-1 0-1"/><ellipse cx="-7" cy="-1" rx="2.300" ry="3.200"/><ellipse cx="7" cy="-1" rx="2.300" ry="3.200"/><ellipse cx="-2.800" cy="-6" rx="2.400" ry="3.500"/><ellipse cx="2.800" cy="-6" rx="2.400" ry="3.500"/></g>`);
const krone = (x, y, r) => an(x, y, 0, r, '<path d="M-10 5L-12-5L-5-.5L0-8L5-.5L12-5L10 5Z" fill="url(#pd-gold)" stroke="#a56a05" stroke-width="1.200" stroke-linejoin="round"/><circle cy="1.500" r="1.700" fill="#e0385f"/><circle cx="-6" cy="2.200" r="1.200" fill="#3c8fe0"/><circle cx="6" cy="2.200" r="1.200" fill="#3c8fe0"/>');
const wolke = (x, y, r) => an(x, y, 0, r, '<path d="M-13 7a6 6 0 0 1 1.500-11.500a8 8 0 0 1 14.500-2a7 7 0 0 1 8 13.500z" fill="#fff" stroke="#c9d3ee" stroke-width="1"/>');
const diamant = (x, y, r) => an(x, y, 0, r, '<path d="M0-11L9 0L0 11L-9 0Z" fill="#b57bf0" stroke="#4b1c93" stroke-width="1.400" stroke-linejoin="round"/><path d="M0-11L-9 0H9Z" fill="#fff" opacity=".45"/><path d="M0-11L-3 0L0 11L3 0Z" fill="#fff" opacity=".35"/>');
const punkt = l => l.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700" fill="#fff"/>`).join('');
const ring = (fuell, rand, linie) => `<path fill-rule="evenodd" d="M24 2H176A22 22 0 0 1 198 24V153A22 22 0 0 1 176 175H24A22 22 0 0 1 2 153V24A22 22 0 0 1 24 2ZM27 13A14 14 0 0 0 13 27V150A14 14 0 0 0 27 164H173A14 14 0 0 0 187 150V27A14 14 0 0 0 173 13Z" fill="${fuell}" stroke="${rand}" stroke-width="2"/>` + (linie ? `<rect x="7.500" y="7.500" width="185" height="162" rx="18" fill="none" stroke="${linie}" stroke-width="1.700"/>` : '');
const R = (name, preis, v, inhalt) => ({ name, preis, svg: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 177" overflow="visible" aria-hidden="true"><defs>${v.map(k => V[k]).join('')}</defs>${inhalt}</svg>` });
const groesse = n => n.length > 13 ? 17 : n.length > 10 ? 21 : n.length > 7 ? 26 : 33;
const S = (name, preis, v, inhalt, farbe, rand, y = 50) => ({ name, preis, svg: n => { n = String(n); const g = groesse(n); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -14 248 92" overflow="visible" role="img" aria-label="${sicher(n)}"><defs>${v.map(k => V[k]).join('')}</defs>${inhalt}<text x="120" y="${f(y - (33 - g) * .3)}" text-anchor="middle" font-family="'Baloo 2',Nunito,system-ui,sans-serif" font-weight="700" font-size="${g}" ${n.length > 16 ? 'textLength="146" lengthAdjust="spacingAndGlyphs"' : ''} fill="${farbe}"${rand ? ` stroke="${rand}" stroke-width="5" paint-order="stroke" stroke-linejoin="round"` : ''}>${sicher(n)}</text></svg>`; } });
const pille = (fuell, rand, d = 3) => `<rect x="6" y="12" width="228" height="54" rx="27" fill="${fuell}" stroke="${rand}" stroke-width="${d}"/>`;
const licht = '<path d="M28 20H212" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>';

const PFOTANIA_DEKO = {
  rahmen: {
    pfoten: R('Pfoten', '200 Münzen', ['karamell'], ring('url(#pd-karamell)', '#9a6430') + [[8,8,-40],[192,8,40],[8,169,-140],[192,169,140]].map(([x,y,a]) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff6e4" stroke="#9a6430" stroke-width="2"/>` + pfote(x, y, 8, '#a86a35', a)).join('') + [[55,7.5,80],[100,7.5,100],[145,7.5,80],[55,169.5,-80],[100,169.5,-100],[145,169.5,-80],[7.5,58,0],[7.5,118,10],[192.5,58,10],[192.5,118,0]].map(([x,y,a]) => pfote(x, y, 4.6, '#8d5527', a)).join('')),
    blueten: R('Blüten', '40 Leckerlis', ['bluete'], ring('url(#pd-bluete)', '#f3a5bf') + blatt(40,6,10,75) + blatt(6,40,10,5) + blatt(160,171,10,75) + blatt(194,137,10,5) + blume(14,14,18,'#f0719b') + blume(56,6,11,'#ffb1c9') + blume(6,58,11,'#c79bf0') + blume(186,163,18,'#f0719b') + blume(144,171,11,'#c79bf0') + blume(194,119,11,'#ffb1c9')),
    sterne: R('Sternennacht', '40 Leckerlis', ['nacht'], ring('url(#pd-nacht)', '#f5d56b') + `<circle cx="16" cy="16" r="15" fill="#2a2f74" stroke="#f5d56b" stroke-width="2"/>` + mond(17,16,9) + stern(184,14,15) + stern(150,7.5,5) + stern(192.5,48,5) + stern(184,163,11) + stern(16,163,11) + stern(62,7.5,4) + stern(70,169.5,4) + stern(7.5,110,4) + punkt([[84,7.5],[106,7.5],[128,7.5],[7.5,52],[7.5,78],[192.5,80],[192.5,112],[45,169.5],[98,169.5],[128,169.5],[155,169.5]])),
    herzen: R('Herzen', '40 Leckerlis', ['rosa'], ring('url(#pd-rosa)', '#c22e60', '#ffd3e0') + herz(14,15,17,'#ff5a8a',-18) + herz(44,7,8,'#ffc2d5',8) + herz(7,48,8,'#ffc2d5',-8) + herz(186,162,17,'#ff5a8a',16) + herz(156,170,8,'#ffc2d5',-8) + herz(193,129,8,'#ffc2d5',10)),
    regenbogen: R('Regenbogen', '40 Leckerlis', ['bogen'], ring('url(#pd-bogen)', '#c9b6ea', '#fff') + wolke(20,162,15) + wolke(180,162,15) + stern(182,14,10,'#ffd34d') + stern(16,14,7,'#ffd34d')),
    edelstein: R('Edelstein', '100 Leckerlis', ['stein'], ring('url(#pd-stein)', '#4b1c93', '#dcb8ff') + diamant(13,13,16) + diamant(187,13,16) + diamant(13,164,16) + diamant(187,164,16) + diamant(100,7.5,9) + diamant(100,169.5,9) + glanz(24,4,8) + glanz(196,152,8)),
    gold: R('Gold', '100 Leckerlis', ['gold'], ring('url(#pd-gold)', '#a56a05', '#fff6cf') + [[13,13],[187,13],[13,164],[187,164]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="10" fill="url(#pd-gold)" stroke="#a56a05" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4.500" fill="#e0385f" stroke="#8d1737" stroke-width="1"/>`).join('') + krone(100,4,16) + glanz(46,7,8) + glanz(160,169,8)),
    pass: R('Züchter-Pass', 'nur mit Pass', ['blau','gold'], ring('url(#pd-blau)', '#d39a1c', '#ffe08a') + [[13,164],[187,164],[13,13],[187,13]].map(([x,y]) => stern(x, y, 11, '#f7c93f')).join('') + `<circle cx="100" cy="7" r="17" fill="url(#pd-gold)" stroke="#a56a05" stroke-width="2"/>` + pfote(100,7,10,'#7a4b00'))
  },
  schild: {
    pfoten: S('Knochen', '200 Münzen', ['creme'], `<path d="M36 18C32 0 4 4 9 23C-6 30-4 50 9 54C4 74 32 78 36 60H204C208 78 236 74 231 54C244 50 246 30 231 23C236 4 208 0 204 18Z" fill="url(#pd-creme)" stroke="#b08a52" stroke-width="3" stroke-linejoin="round"/>` + pfote(31,39,10,'#d9a565',-15) + pfote(209,39,10,'#d9a565',15), '#6b431b'),
    blueten: S('Blumenkranz', '25 Leckerlis', [], pille('#fff6f9','#f3a5bf') + blatt(44,13,11,75) + blatt(12,40,11,5) + blatt(196,66,11,75) + blatt(229,38,11,5) + blume(20,20,19,'#f0719b') + blume(48,9,11,'#ffb1c9') + blume(9,48,11,'#c79bf0') + blume(220,59,19,'#f0719b') + blume(190,70,11,'#c79bf0') + blume(232,32,11,'#ffb1c9'), '#a8345f'),
    sterne: S('Sternennacht', '25 Leckerlis', ['nacht'], `<rect x="6" y="11" width="228" height="56" rx="18" fill="url(#pd-nacht)" stroke="#f5d56b" stroke-width="3"/>` + mond(27,39,15) + stern(214,25,8) + stern(200,56,5) + stern(52,22,4) + stern(223,48,4,'#fff') + punkt([[70,60],[92,17],[150,16],[178,20],[160,61]]), '#fff'),
    herzen: S('Herzen', '25 Leckerlis', ['rosa'], pille('url(#pd-rosa)','#c22e60') + licht + herz(20,18,15,'#ff5a8a',-18) + herz(42,62,8,'#ffc2d5',10) + herz(221,58,15,'#ff5a8a',16) + herz(200,14,8,'#ffc2d5',-10), '#fff', '#c22e60'),
    regenbogen: S('Regenbogen', '25 Leckerlis', ['bogen'], `<rect x="4" y="10" width="232" height="58" rx="29" fill="#fff" stroke="#c9b6ea" stroke-width="2.500"/><rect x="9" y="15" width="222" height="48" rx="24" fill="url(#pd-bogen)"/>` + licht + wolke(26,58,15) + wolke(214,58,15), '#5b4a8a', '#fff', 49),
    edelstein: S('Edelstein', '60 Leckerlis', ['stein'], `<path d="M28 11H212L236 39L212 67H28L4 39Z" fill="url(#pd-stein)" stroke="#4b1c93" stroke-width="3" stroke-linejoin="round"/><path d="M28 11L48 39H4ZM212 11L192 39H236Z" fill="#fff" opacity=".3"/><path d="M48 39L28 67L4 39ZM192 39L212 67L236 39Z" fill="#2c0a66" opacity=".25"/>` + glanz(30,16,10) + glanz(214,60,8), '#fff'),
    gold: S('Krone', 'nur mit Turniersieg', ['gold'], pille('url(#pd-gold)','#a56a05') + '<rect x="13" y="19" width="214" height="40" rx="20" fill="none" stroke="#fff6cf" stroke-width="2"/>' + krone(120,3,20) + glanz(30,22,9) + glanz(212,55,7), '#5a3500', '', 53)
  },
  abzeichen: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" role="img" aria-label="Züchter-Pass"><defs>${V.gold}</defs><circle cx="20" cy="20" r="18" fill="url(#pd-gold)" stroke="#a56a05" stroke-width="2"/>${pfote(20,20,11,'#7a4b00')}</svg>`
};
if (typeof window !== 'undefined') window.PFOTANIA_DEKO = PFOTANIA_DEKO;
if (typeof module !== 'undefined') module.exports = PFOTANIA_DEKO;
})();
