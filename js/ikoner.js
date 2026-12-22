// Spelets egna ikoner (img/ikoner.webp, ritade i kod av tools/ikoner.mjs). Texterna i menyerna skriver vanliga tecken (🎾, ★, ✕);
// här byts de mot ikonen så fort de hamnar på skärmen. Delningar och notiser går inte via DOM:en och behåller tecknen.
import { N, ROWS, KARTA } from './ikonkarta.js';
const FE = /\uFE0F/g, KEYS = Object.keys(KARTA), rad = {};
KEYS.forEach((k) => { rad[k.replace(FE, '')] = KARTA[k]; });
// porträtt och racketar har inga egna tecken: de får en plats i det privata området
export const ik = (key) => (key in KARTA ? String.fromCharCode(0xE000 + KARTA[key]) : '');
export const djur = (sp) => ik('d:' + sp);
export const hjalte = (h) => ik('h:' + h);
export const ansikte = (c) => (c?.hero ? hjalte(c.hero) : djur(c?.sp));
export const racketIkon = (id) => ik('r:' + id);

const tecken = KEYS.filter((k) => !/^[dhr]:/.test(k)).map((k) => k.replace(FE, '')).sort((a, b) => b.length - a.length);
const RE = new RegExp(`(${tecken.join('|')}|[\\uE000-\\uE0FF])\\uFE0F?`, 'u');
const cell = (n) => { const e = document.createElement('i'); e.className = 'ik'; e.setAttribute('aria-hidden', 'true'); e.style.backgroundPosition = `${(n % N) / (N - 1) * 100}% ${Math.floor(n / N) / (ROWS - 1) * 100}%`; return e; };
function byt(node) {
  const s = node.nodeValue; if (!s || !RE.test(s)) return;
  const f = document.createDocumentFragment(); let rest = s, m;
  while ((m = RE.exec(rest))) {
    if (m.index) f.append(rest.slice(0, m.index));
    const c = m[1].charCodeAt(0); f.append(cell(c >= 0xE000 && c <= 0xE0FF ? c - 0xE000 : rad[m[1]]));
    rest = rest.slice(m.index + m[0].length);
  }
  if (rest) f.append(rest);
  node.replaceWith(f);
}
function sok(n) {
  if (n.nodeType === 3) return byt(n);
  if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode);
  L.forEach(byt);
}
export function startIkoner() {
  document.documentElement.style.setProperty('--ikn', `${N * 100}% ${ROWS * 100}%`);
  sok(document.body);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') byt(m.target); else m.addedNodes.forEach(sok); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}
