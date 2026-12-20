// Mästarserien: när en ö är klar (bossen slagen) kan varje rival på ön mötas igen på «Mästare» – först till 7,
// snabbare och med eget ULTRA. Vinst ger en guldstjärna per rival. Guldstjärnor på alla fyra rivaler på en ö ger
// hjälten en guldkant (en guldring runt figuren och en guldram på hjälteskärmen).
import { ISLANDS, RIVALS } from './data.js';
import { save, persist, isBeaten } from './save.js';

// rivalens ULTRA på Mästare: bossarna har sitt eget, de andra får det som hör till deras specialslag
const SP2UL = { blaze: 'inferno', thunder: 'overload', gust: 'rainbow', tide: 'tsunami', frost: 'glacier', quake: 'landslide', phantom: 'shadow', split: 'trickster' };
export const masterOpen = (i) => isBeaten(ISLANDS[i].rivals[3].id);
export const hasGold = (id) => !!save.gold[id];
export const islandMastered = (i) => ISLANDS[i].rivals.every((r) => hasGold(r.id));
export const goldEdges = () => ISLANDS.filter((_, i) => islandMastered(i)).length;
export const goldCount = () => RIVALS.filter((r) => hasGold(r.id)).length;
export function masterRival(r) {
  const up = (v, d) => Math.min(0.97, v + d);
  return { ...r, master: true, to: 7, spd: up(r.spd, 0.15), pow: up(r.pow, 0.1), acc: up(r.acc, 0.1), smart: up(r.smart, 0.1), drop: up(r.drop, 0.05),
    ultra: r.ultra || SP2UL[r.special] || 'inferno', coins: Math.round(r.coins * 1.5) };
}
// vinst på Mästare → { first (ny guldstjärna), edge (ön som just blev helt guld, annars -1) }
export function masterWin(r) {
  const first = !hasGold(r.id);
  save.gold[r.id] = true; persist();
  return { first, edge: first && islandMastered(r.island) ? r.island : -1 };
}
