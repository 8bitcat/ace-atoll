// Poly Racket – öarna, rivalerna, racketarna, figurerna och köpen. Allt eget: namn, figurer och stilar.
// Figurens utseende (spec) byggs i models.js av låga polygonformer.

// ---------- figurerna (djur från ön) ----------
// body/belly/head: färger · ears: round|long|pointy|none · snout: beak|muzzle|snout|none · extra: shell, horns,
// crest, fin, tentacles, claws, wool, spikes, tail, mane, cap · size: storlek
export const SPECIES = {
  otter:      { body: 0x9a6a46, belly: 0xe9c9a0, head: 0x9a6a46, ears: 'round', snout: 'muzzle', nose: 0x3a2618, extra: ['tail'], size: 1 },
  parrot:     { body: 0x2fbf5f, belly: 0xffd23f, head: 0xe8433b, ears: 'none', snout: 'beak', beak: 0xffc23a, extra: ['crest', 'tail'], size: 0.95 },
  crab:       { body: 0xe8553f, belly: 0xffb08a, head: 0xe8553f, ears: 'none', snout: 'none', extra: ['claws', 'stalks'], size: 0.95, wide: 1.25 },
  turtle:     { body: 0x5fae4f, belly: 0xe8dc8c, head: 0x7cc463, ears: 'none', snout: 'snout', nose: 0x2f5a25, extra: ['shell'], shell: 0x6b4a2a, size: 0.95 },
  sandpiper:  { body: 0xc9a77a, belly: 0xfaf0dc, head: 0xc9a77a, ears: 'none', snout: 'beak', beak: 0x3a3030, extra: ['tail'], size: 0.85, slim: 0.85 },
  monkey:     { body: 0x7a4b2a, belly: 0xf0c890, head: 0x7a4b2a, ears: 'round', snout: 'muzzle', nose: 0x3a2010, face: 0xf0c890, extra: ['tail'], size: 0.95 },
  salamander: { body: 0xff7a2a, belly: 0xffd060, head: 0xff7a2a, ears: 'none', snout: 'snout', nose: 0x7a2a10, extra: ['spikes', 'tail'], spots: 0x3a1a10, size: 0.9 },
  goat:       { body: 0x4a4a52, belly: 0x8a8a92, head: 0x5a5a62, ears: 'long', snout: 'muzzle', nose: 0x222226, extra: ['horns'], horn: 0xe0d0a8, size: 1.05 },
  fox:        { body: 0xe46a28, belly: 0xfff0e0, head: 0xe46a28, ears: 'pointy', snout: 'snout', nose: 0x1e1410, extra: ['tail'], size: 0.95 },
  gorilla:    { body: 0x3a3438, belly: 0x6a5a60, head: 0x3a3438, ears: 'round', snout: 'muzzle', nose: 0x1a1618, face: 0x7a6a70, extra: ['lava'], size: 1.3, wide: 1.2 },
  dolphin:    { body: 0x4a90c8, belly: 0xdcefff, head: 0x4a90c8, ears: 'none', snout: 'snout', nose: 0x2a5a88, extra: ['fin'], size: 1 },
  puffer:     { body: 0xf4c430, belly: 0xfff4c0, head: 0xf4c430, ears: 'none', snout: 'none', extra: ['spikes'], spots: 0xb07a10, size: 0.9, wide: 1.2 },
  seal:       { body: 0x8a9aa8, belly: 0xd8e0e8, head: 0x8a9aa8, ears: 'none', snout: 'muzzle', nose: 0x22262a, extra: ['whiskers'], size: 1 },
  octopus:    { body: 0x9a4ac8, belly: 0xe0a8f0, head: 0x9a4ac8, ears: 'none', snout: 'none', extra: ['tentacles', 'crown'], size: 1.25 },
  eagle:      { body: 0x6a4a2a, belly: 0xf4f0e8, head: 0xf4f0e8, ears: 'none', snout: 'beak', beak: 0xffb020, extra: ['crest', 'wings'], size: 1.05 },
  sheep:      { body: 0xf4f0ea, belly: 0xfaf8f4, head: 0x3a3a40, ears: 'long', snout: 'muzzle', nose: 0x1a1a1e, extra: ['wool'], size: 0.95, wide: 1.15 },
  lizard:     { body: 0x2ad0c0, belly: 0xc8fff4, head: 0x2ad0c0, ears: 'none', snout: 'snout', nose: 0x0a5a50, extra: ['spikes', 'tail', 'spark'], size: 0.9 },
  yak:        { body: 0x5a3a2a, belly: 0x8a6a50, head: 0x4a2e20, ears: 'long', snout: 'muzzle', nose: 0x1a1410, extra: ['horns', 'mane'], horn: 0xf0e4c8, size: 1.35, wide: 1.2 },
  penguin:    { body: 0x23262e, belly: 0xf6f6f0, head: 0x23262e, ears: 'none', snout: 'beak', beak: 0xff9a20, extra: [], size: 0.9 },
  frog:       { body: 0x6cc24a, belly: 0xe4f4b0, head: 0x6cc24a, ears: 'none', snout: 'none', extra: ['bigeyes'], size: 0.85, wide: 1.15 },
};

// ---------- öarna och rivalerna ----------
// stats 0–1: spd (springer), pow (slår hårt), acc (träffsäker), lob, drop (stoppbollar), smart (väljer hörn)
// special: rivalens eget specialslag (bossar och några till) · to: poäng till vinst
export const ISLANDS = [
  { id: 'cove', surface: 'grass', sky: [0x7fd0ff, 0xd8f4ff], sea: 0x1ab0c8, sand: 0xf3dc9a, court: 0x4fae4a, court2: 0x5cbd55, light: 0xfff4dc, fog: 0xbfe8ff,
    rivals: [
      { id: 'shelly', sp: 'turtle', spd: 0.25, pow: 0.25, acc: 0.45, lob: 0.2, drop: 0.05, smart: 0.15, to: 5, coins: 120 },
      { id: 'pip', sp: 'sandpiper', spd: 0.55, pow: 0.3, acc: 0.5, lob: 0.15, drop: 0.25, smart: 0.3, to: 5, coins: 150 },
      { id: 'mango', sp: 'monkey', spd: 0.5, pow: 0.4, acc: 0.55, lob: 0.45, drop: 0.2, smart: 0.4, to: 5, coins: 180 },
      { id: 'bigclaw', sp: 'crab', boss: true, spd: 0.55, pow: 0.6, acc: 0.6, lob: 0.15, drop: 0.15, smart: 0.5, to: 7, coins: 400, special: 'thunder', tint: 0xc8302a },
    ] },
  { id: 'lava', surface: 'clay', sky: [0xff9a6a, 0xffd8a8], sea: 0x2a6a8a, sand: 0x5a4a48, court: 0xc8582e, court2: 0xd86a3a, light: 0xffd2a0, fog: 0xffc0a0,
    rivals: [
      { id: 'ember', sp: 'salamander', spd: 0.7, pow: 0.45, acc: 0.55, lob: 0.15, drop: 0.3, smart: 0.45, to: 5, coins: 220, special: 'blaze' },
      { id: 'basalt', sp: 'goat', spd: 0.45, pow: 0.75, acc: 0.55, lob: 0.1, drop: 0.1, smart: 0.45, to: 5, coins: 240 },
      { id: 'cinder', sp: 'fox', spd: 0.65, pow: 0.55, acc: 0.65, lob: 0.3, drop: 0.35, smart: 0.6, to: 5, coins: 260 },
      { id: 'magmo', sp: 'gorilla', boss: true, spd: 0.6, pow: 0.85, acc: 0.65, lob: 0.15, drop: 0.15, smart: 0.6, to: 7, coins: 600, special: 'blaze', tint: 0xff5a20 },
    ] },
  { id: 'reef', surface: 'hard', sky: [0xff8ab0, 0xffe0b0], sea: 0x16a0b8, sand: 0xffe6b8, court: 0x2a9ab8, court2: 0x34aac8, light: 0xffe0c8, fog: 0xffd0d8,
    rivals: [
      { id: 'finn', sp: 'dolphin', spd: 0.75, pow: 0.6, acc: 0.65, lob: 0.25, drop: 0.25, smart: 0.6, to: 5, coins: 300, special: 'tide' },
      { id: 'puff', sp: 'puffer', spd: 0.5, pow: 0.7, acc: 0.7, lob: 0.5, drop: 0.3, smart: 0.6, to: 5, coins: 320 },
      { id: 'sola', sp: 'seal', spd: 0.7, pow: 0.65, acc: 0.72, lob: 0.3, drop: 0.45, smart: 0.7, to: 5, coins: 340, special: 'frost' },
      { id: 'queenink', sp: 'octopus', boss: true, spd: 0.75, pow: 0.75, acc: 0.78, lob: 0.35, drop: 0.35, smart: 0.75, to: 7, coins: 800, special: 'tide', tint: 0x7a2aa8 },
    ] },
  { id: 'storm', surface: 'cloud', sky: [0x3a3a7a, 0x8a7ac8], sea: 0x2a3a6a, sand: 0xd8d8f0, court: 0x6a5ac8, court2: 0x7a6ad8, light: 0xd8d8ff, fog: 0x6a6aa8,
    rivals: [
      { id: 'gale', sp: 'eagle', spd: 0.85, pow: 0.7, acc: 0.72, lob: 0.3, drop: 0.3, smart: 0.75, to: 5, coins: 400, special: 'gust' },
      { id: 'nimbus', sp: 'sheep', spd: 0.6, pow: 0.75, acc: 0.8, lob: 0.55, drop: 0.35, smart: 0.75, to: 5, coins: 420, special: 'frost' },
      { id: 'volt', sp: 'lizard', spd: 0.9, pow: 0.8, acc: 0.78, lob: 0.2, drop: 0.4, smart: 0.8, to: 5, coins: 450, special: 'thunder' },
      { id: 'rumble', sp: 'yak', boss: true, spd: 0.85, pow: 0.95, acc: 0.85, lob: 0.25, drop: 0.3, smart: 0.85, to: 7, coins: 1200, special: 'thunder', tint: 0xffe040 },
    ] },
];
export const RIVALS = ISLANDS.flatMap((is, i) => is.rivals.map((r, j) => ({ ...r, island: i, slot: j, idx: i * 4 + j })));
export const RIVAL_NAMES = { shelly: 'Shelly', pip: 'Pip', mango: 'Mango', bigclaw: 'Big Claw', ember: 'Ember', basalt: 'Basalt', cinder: 'Cinder', magmo: 'Magmo',
  finn: 'Finn', puff: 'Puff', sola: 'Sola', queenink: 'Queen Ink', gale: 'Gale', nimbus: 'Nimbus', volt: 'Volt', rumble: 'Rumble' };

// ---------- racketarna ----------
// pow: bollfart · ctl: tajmingfönster och sikte · special: specialslaget · price: mynt (0 = start) · need: ö som måste vara klar
export const RACKETS = [
  { id: 'driftwood', pow: 1, ctl: 1, special: 'blaze', price: 0, col: 0xb08050, str: 0xf4ead0 },
  { id: 'palm', pow: 2, ctl: 2, special: 'gust', price: 1200, col: 0x3aa04a, str: 0xe8ffd8 },
  { id: 'coral', pow: 2, ctl: 3, special: 'tide', price: 3000, col: 0xff6a7a, str: 0xffe8ec, need: 1 },
  { id: 'obsidian', pow: 4, ctl: 2, special: 'thunder', price: 6500, col: 0x2a2232, str: 0xffb040, need: 2 },
  { id: 'pearl', pow: 3, ctl: 4, special: 'frost', price: 9500, col: 0xf4f0ff, str: 0x9ad8ff, need: 3 },
  { id: 'sunflare', pow: 4, ctl: 4, special: 'blaze', price: 14000, col: 0xffa020, str: 0xfff0a0, pack: 'starter' },
  { id: 'stormcaller', pow: 5, ctl: 4, special: 'thunder', price: 20000, col: 0x5a4ad8, str: 0xd8f0ff, need: 4 },
  { id: 'goldace', pow: 5, ctl: 5, special: 'blaze', price: 0, col: 0xffd040, str: 0xffffff, reward: 'champion' },
];

// ---------- figurer att spela som ----------
// price: mynt · boss: låses upp när bossen är slagen · pack: ingår i köp
export const CHARS = [
  { id: 'otto', sp: 'otter', price: 0 },
  { id: 'kiki', sp: 'parrot', price: 1500 },
  { id: 'pingo', sp: 'penguin', price: 2500 },
  { id: 'hops', sp: 'frog', price: 4000 },
  { id: 'kip', sp: 'crab', price: 0, boss: 'bigclaw' },
  { id: 'magmo', sp: 'gorilla', price: 0, boss: 'magmo' },
  { id: 'ink', sp: 'octopus', price: 0, boss: 'queenink' },
  { id: 'rumble', sp: 'yak', price: 0, boss: 'rumble' },
];
export const CHAR_NAMES = { otto: 'Otto', kiki: 'Kiki', pingo: 'Pingo', hops: 'Hops', kip: 'Kip', magmo: 'Magmo', ink: 'Ink', rumble: 'Rumble' };

// ---------- uppgraderingar (mynt) ----------
export const UPS = ['power', 'control', 'speed'];
export const MAXUP = 10;
export const upCost = (lvl) => Math.round(120 * Math.pow(1.42, lvl) / 10) * 10;

// ---------- köpen i App Store ----------
// usd = basnivån (USA). once = engångsköp (kan återställas). coins = mynt som ges.
export const PRODUCTS = {
  allt:    { usd: '$24.99', once: true },
  starter: { usd: '$1.99', once: true, coins: 5000 },
  coins_s: { usd: '$0.99', coins: 1200 },
  coins_m: { usd: '$4.99', coins: 7500, tag: 'popular' },
  coins_l: { usd: '$19.99', coins: 40000, tag: 'best' },
  double:  { usd: '$3.99', once: true },
};

// ---------- dagens gåva (sju kort) ----------
export const DAILY = [100, 150, 200, 250, { box: true, coins: 400 }, 350, { racketUp: true, coins: 800 }];
