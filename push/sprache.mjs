// Benachrichtigung in der Sprache des Geraets (sub.l). Dieselben Woerter wie im Spiel; klappt etwas nicht, bleibt es Deutsch.
import { createRequire } from 'node:module';
const holen = createRequire(import.meta.url), da = {};
let namen = null;
export function inSprache(n, l, spieler = {}) {
  const de = { title: n.title, body: n.body };
  if (l !== 'en' && l !== 'pl' && l !== 'uk') return de;
  try {
    if (!namen) { namen = new Set(); for (const p of Object.values(spieler)) { namen.add(String(p.name || '').trim()); for (const q of p.pets || []) namen.add(String((q && q.name) || '').trim()); } }
    const W = da[l] ||= holen('../docs/sprache.js')(l, holen(`../docs/sprache-${l}.js`), x => namen.has(x));
    // Nachrichten von Spielern: weder Name noch Text anfassen
    return String(n.key).includes('|post|') || String(n.key).startsWith('post|') ? de : { title: W(n.title), body: W(n.body) };
  } catch { return de; }
}
