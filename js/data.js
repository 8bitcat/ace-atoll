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
  walrus:     { body: 0x9a6a5a, belly: 0xc89a88, head: 0x9a6a5a, ears: 'none', snout: 'muzzle', nose: 0x3a2420, extra: ['whiskers', 'tusks'], size: 1.15, wide: 1.25 },
  arcticfox:  { body: 0xf4f6fa, belly: 0xffffff, head: 0xf4f6fa, ears: 'pointy', snout: 'snout', nose: 0x1e1a20, extra: ['tail'], size: 0.95 },
  polarbear:  { body: 0xf2f4f0, belly: 0xffffff, head: 0xf2f4f0, ears: 'round', snout: 'muzzle', nose: 0x1a1a1e, extra: ['frostaura'], size: 1.35, wide: 1.2 },
  frog:       { body: 0x6cc24a, belly: 0xe4f4b0, head: 0x6cc24a, ears: 'none', snout: 'none', extra: ['bigeyes'], size: 0.85, wide: 1.15 },
};

// ---------- specialslagen (racketens) och superslagen (figurens) ----------
// speed: bollfart × · g: tyngd × · win: tajmingfönster × för mottagaren · reach: räckvidd × · stun/slow: mottagaren
// delay: mottagaren reagerar senare (s) · curve: sidoskruv · zig: antal sicksackar · phantom: [från, till] andel av
// flygtiden då bollen är osynlig · decoys: antal låtsasbollar · quake: skalv vid studsen (s stopp) · corner: till hörnet
// skid: glider lågt efter studsen · meteor: upp i himlen och ner som en meteor · ice/ink: täcker rivalens planhalva
export const SPECIALS = {
  blaze:   { col: 0xff7a20, speed: 1.45, g: 1.5, win: 0.62, reach: 0.8, fx: 'fire' },
  thunder: { col: 0xfff040, speed: 1.6, g: 1.6, stun: 0.5, fx: 'bolt', deep: true },
  gust:    { col: 0xb8f0ff, corner: true, T: 1.0, g: 1.1, slow: 0.62, fx: 'wind' },
  tide:    { col: 0x30d0ff, curve: 11, delay: 0.3, fx: 'wave' },
  frost:   { col: 0xd0f4ff, speed: 1.15, skid: true, slow: 0.8, win: 0.75, fx: 'ice' },
  quake:   { col: 0xd8a060, speed: 1.3, g: 1.4, quake: 0.4, fx: 'rock' },
  phantom: { col: 0xc8a0ff, speed: 1.2, phantom: [0.18, 0.72], delay: 0.2, fx: 'ghost' },
  split:   { col: 0xffe060, speed: 1.2, decoys: 2, delay: 0.25, fx: 'star' },
};
export const ULTRAS = {
  tsunami:   { col: 0x30c0ff, speed: 1.6, curve: 14, slow: 0.6, delay: 0.2, fx: 'wave' },
  rainbow:   { col: 0xff60c0, speed: 1.6, zig: 3, delay: 0.15, fx: 'rainbow' },
  glacier:   { col: 0xc8f4ff, speed: 1.4, skid: true, ice: true, slow: 0.5, win: 0.7, fx: 'ice' },
  inferno:   { col: 0xff6a10, speed: 1.75, g: 1.6, curve: 6, win: 0.6, reach: 0.75, fx: 'fire' },
  overdrive: { col: 0xffb020, speed: 2.1, g: 1.8, win: 0.6, reach: 0.8, fx: 'fire' },
  overload:  { col: 0x40f0ff, speed: 1.7, g: 1.6, stun: 0.7, zig: 1, fx: 'bolt' },
  landslide: { col: 0xff7a30, speed: 1.5, g: 1.5, quake: 0.75, deep: true, fx: 'rock' },
  shadow:    { col: 0x6a40c8, speed: 1.5, phantom: [0.06, 0.86], delay: 0.25, fx: 'ghost' },
  trickster: { col: 0xd0d0e0, speed: 1.4, decoys: 2, curve: 10, delay: 0.25, fx: 'star' },
  pincer:    { col: 0xff5040, speed: 1.45, decoys: 4, delay: 0.3, fx: 'star' },
  volcano:   { col: 0xff5a10, meteor: true, quake: 0.7, fx: 'fire' },
  inkstorm:  { col: 0x8a3ad8, speed: 1.4, phantom: [0.1, 0.8], ink: true, curve: 8, delay: 0.2, fx: 'ink' },
  stampede:  { col: 0xffe040, speed: 1.9, g: 1.7, stun: 0.9, fx: 'bolt', deep: true },
};

// ---------- öarna och rivalerna ----------
// stats 0–1: spd (springer), pow (slår hårt), acc (träffsäker), lob, drop (stoppbollar), smart (väljer hörn)
// special: rivalens eget specialslag (bossar och några till) · to: poäng till vinst
export const ISLANDS = [
  { id: 'cove', surface: 'grass', sky: [0x7fd0ff, 0xd8f4ff], sea: 0x1ab0c8, sand: 0xf3dc9a, court: 0x4fae4a, court2: 0x5cbd55, light: 0xfff4dc, fog: 0xbfe8ff,
    rivals: [
      { id: 'shelly', sp: 'turtle', spd: 0.25, pow: 0.25, acc: 0.45, lob: 0.2, drop: 0.05, smart: 0.15, to: 5, coins: 120, special: 'tide', gear: ['headband'], gc: 0xff5a4a },
      { id: 'pip', sp: 'sandpiper', spd: 0.55, pow: 0.3, acc: 0.5, lob: 0.15, drop: 0.25, smart: 0.3, to: 5, coins: 150, special: 'split', gear: ['cap'], gc: 0x30a0ff },
      { id: 'mango', sp: 'monkey', spd: 0.5, pow: 0.4, acc: 0.55, lob: 0.45, drop: 0.2, smart: 0.4, to: 5, coins: 180, special: 'gust', gear: ['shades'] },
      { id: 'bigclaw', sp: 'crab', boss: true, spd: 0.55, pow: 0.6, acc: 0.6, lob: 0.15, drop: 0.15, smart: 0.5, to: 7, coins: 400, special: 'thunder', tint: 0xc8302a, ultra: 'pincer', gear: ['pads', 'glow'] },
    ] },
  { id: 'lava', surface: 'clay', sky: [0xff9a6a, 0xffd8a8], sea: 0x2a6a8a, sand: 0x5a4a48, court: 0xc8582e, court2: 0xd86a3a, light: 0xffd2a0, fog: 0xffc0a0,
    rivals: [
      { id: 'ember', sp: 'salamander', spd: 0.7, pow: 0.45, acc: 0.55, lob: 0.15, drop: 0.3, smart: 0.45, to: 5, coins: 220, special: 'blaze', gear: ['mohawk'], gc: 0xffd040 },
      { id: 'basalt', sp: 'goat', spd: 0.45, pow: 0.75, acc: 0.55, lob: 0.1, drop: 0.1, smart: 0.45, to: 5, coins: 240, special: 'quake', gear: ['pads'], gc: 0x8a8a90 },
      { id: 'cinder', sp: 'fox', spd: 0.65, pow: 0.55, acc: 0.65, lob: 0.3, drop: 0.35, smart: 0.6, to: 5, coins: 260, special: 'phantom', gear: ['mask', 'scarf'], gc: 0x2a2a30 },
      { id: 'magmo', sp: 'gorilla', boss: true, spd: 0.6, pow: 0.85, acc: 0.65, lob: 0.15, drop: 0.15, smart: 0.6, to: 7, coins: 600, special: 'blaze', tint: 0xff5a20, ultra: 'volcano', gear: ['pads', 'chain', 'glow'] },
    ] },
  { id: 'reef', surface: 'hard', sky: [0xff8ab0, 0xffe0b0], sea: 0x16a0b8, sand: 0xffe6b8, court: 0x2a9ab8, court2: 0x34aac8, light: 0xffe0c8, fog: 0xffd0d8,
    rivals: [
      { id: 'finn', sp: 'dolphin', spd: 0.75, pow: 0.6, acc: 0.65, lob: 0.25, drop: 0.25, smart: 0.6, to: 5, coins: 300, special: 'tide', gear: ['shades'] },
      { id: 'puff', sp: 'puffer', spd: 0.5, pow: 0.7, acc: 0.7, lob: 0.5, drop: 0.3, smart: 0.6, to: 5, coins: 320, special: 'gust', gear: ['cap'], gc: 0xff6a9a },
      { id: 'sola', sp: 'seal', spd: 0.7, pow: 0.65, acc: 0.72, lob: 0.3, drop: 0.45, smart: 0.7, to: 5, coins: 340, special: 'frost', gear: ['scarf'], gc: 0x9ad8ff },
      { id: 'queenink', sp: 'octopus', boss: true, spd: 0.75, pow: 0.75, acc: 0.78, lob: 0.35, drop: 0.35, smart: 0.75, to: 7, coins: 800, special: 'tide', tint: 0x7a2aa8, ultra: 'inkstorm', gear: ['glow'] },
    ] },
  { id: 'storm', surface: 'cloud', sky: [0x3a3a7a, 0x8a7ac8], sea: 0x2a3a6a, sand: 0xd8d8f0, court: 0x6a5ac8, court2: 0x7a6ad8, light: 0xd8d8ff, fog: 0x6a6aa8,
    rivals: [
      { id: 'gale', sp: 'eagle', spd: 0.85, pow: 0.7, acc: 0.72, lob: 0.3, drop: 0.3, smart: 0.75, to: 5, coins: 400, special: 'gust', gear: ['shades', 'cape'], gc: 0x3a3aa8 },
      { id: 'nimbus', sp: 'sheep', spd: 0.6, pow: 0.75, acc: 0.8, lob: 0.55, drop: 0.35, smart: 0.75, to: 5, coins: 420, special: 'frost', gear: ['headband'], gc: 0x9a8aff },
      { id: 'volt', sp: 'lizard', spd: 0.9, pow: 0.8, acc: 0.78, lob: 0.2, drop: 0.4, smart: 0.8, to: 5, coins: 450, special: 'thunder', gear: ['shades', 'mohawk'], gc: 0xffe040 },
      { id: 'rumble', sp: 'yak', boss: true, spd: 0.85, pow: 0.95, acc: 0.85, lob: 0.25, drop: 0.3, smart: 0.85, to: 7, coins: 1200, special: 'thunder', tint: 0xffe040, ultra: 'stampede', gear: ['cape', 'pads', 'glow'] },
    ] },
  // Isfjorden (rapporten 19 dec, s5): isbana där bollen glider (låg studs, behåller farten), fem rivaler och bossen Isbjörnen
  { id: 'ice', surface: 'ice', sky: [0x6ab0e8, 0xe8f6ff], sea: 0x2a6a9a, sand: 0xeef4fa, court: 0x9ad0f0, court2: 0xb4e0f8, light: 0xf0f8ff, fog: 0xd8ecff,
    rivals: [
      { id: 'marlo', sp: 'seal', spd: 0.82, pow: 0.78, acc: 0.82, lob: 0.3, drop: 0.5, smart: 0.8, to: 5, coins: 480, special: 'tide', gear: ['scarf'], gc: 0x2a6aff },
      { id: 'flurry', sp: 'penguin', spd: 0.86, pow: 0.75, acc: 0.84, lob: 0.4, drop: 0.45, smart: 0.82, to: 5, coins: 500, special: 'frost', gear: ['headband'], gc: 0x60d0ff },
      { id: 'tusk', sp: 'walrus', spd: 0.62, pow: 0.95, acc: 0.82, lob: 0.2, drop: 0.3, smart: 0.84, to: 5, coins: 520, special: 'quake', gear: ['pads'], gc: 0x8a6a4a },
      { id: 'nix', sp: 'arcticfox', spd: 0.95, pow: 0.8, acc: 0.86, lob: 0.3, drop: 0.5, smart: 0.88, to: 5, coins: 550, special: 'phantom', gear: ['mask', 'scarf'], gc: 0x9ad8ff },
      { id: 'polaris', sp: 'polarbear', boss: true, spd: 0.9, pow: 0.97, acc: 0.9, lob: 0.3, drop: 0.35, smart: 0.92, to: 7, coins: 1500, special: 'frost', tint: 0x7ad0ff, ultra: 'glacier', gear: ['cape', 'pads', 'glow'] },
    ] },
];
export const RIVALS = ISLANDS.flatMap((is, i) => is.rivals.map((r, j) => ({ ...r, island: i, slot: j }))).map((r, idx) => ({ ...r, idx }));
// öns boss är den sista rivalen (Isfjorden har fem rivaler, de andra fyra)
export const bossOf = (i) => ISLANDS[i].rivals[ISLANDS[i].rivals.length - 1];
export const RIVAL_NAMES = { shelly: 'Shelly', pip: 'Pip', mango: 'Mango', bigclaw: 'Big Claw', ember: 'Ember', basalt: 'Basalt', cinder: 'Cinder', magmo: 'Magmo',
  finn: 'Finn', puff: 'Puff', sola: 'Sola', queenink: 'Queen Ink', gale: 'Gale', nimbus: 'Nimbus', volt: 'Volt', rumble: 'Rumble',
  marlo: 'Marlo', flurry: 'Flurry', tusk: 'Tusk', nix: 'Nix', polaris: 'Polaris' };

// ---------- racketarna ----------
// pow: bollfart · ctl: tajmingfönster och sikte · special: specialslaget · price: mynt (0 = start) · need: ö som måste vara klar
export const RACKETS = [
  { id: 'driftwood', pow: 1, ctl: 1, special: 'blaze', price: 0, col: 0xb08050, str: 0xf4ead0 },
  { id: 'palm', pow: 2, ctl: 2, special: 'gust', price: 1200, col: 0x3aa04a, str: 0xe8ffd8 },
  { id: 'boulder', pow: 3, ctl: 1, special: 'quake', price: 2200, col: 0x8a6a4a, str: 0xf0d8b0 },
  { id: 'coral', pow: 2, ctl: 3, special: 'tide', price: 3000, col: 0xff6a7a, str: 0xffe8ec, need: 1 },
  { id: 'ghostwood', pow: 3, ctl: 3, special: 'phantom', price: 4500, col: 0x6a5a8a, str: 0xe0d0ff, need: 1 },
  { id: 'obsidian', pow: 4, ctl: 2, special: 'thunder', price: 6500, col: 0x2a2232, str: 0xffb040, need: 2 },
  { id: 'starfish', pow: 3, ctl: 4, special: 'split', price: 8000, col: 0xffb030, str: 0xfff4c0, need: 2 },
  { id: 'pearl', pow: 3, ctl: 4, special: 'frost', price: 9500, col: 0xf4f0ff, str: 0x9ad8ff, need: 3 },
  { id: 'sunflare', pow: 4, ctl: 4, special: 'blaze', price: 14000, col: 0xffa020, str: 0xfff0a0, pack: 'starter' },
  { id: 'stormcaller', pow: 5, ctl: 4, special: 'thunder', price: 20000, col: 0x5a4ad8, str: 0xd8f0ff, need: 4 },
  { id: 'goldace', pow: 5, ctl: 5, special: 'blaze', price: 0, col: 0xffd040, str: 0xffffff, reward: 'champion' },
];

// ---------- hjältarna (spelarens figurer, människolika i low poly) ----------
// build: normal|slim|bulky · hair: spiky|ponytail|buns|none · head: robot|helmet|hood|kabuto|golem|null
// gear: mask, shades, stars, headphones, shards, cape, scarf, pads, glowlines, antenna, core, plates
// skins: tre designer per hjälte (första ingår, de andra kostar mynt). Färger: skin (hud), hair, top, pants, acc (detaljer),
// glow (lysande delar), shoe. key = designens namn (sk_<key>).
export const HEROES = {
  kai:   { build: 'normal', hair: 'spiky', gear: ['glowlines'], skins: [
    { key: 'classic', skin: 0xe8b088, hair: 0xff6a10, top: 0xd8302a, pants: 0x22222a, acc: 0xffb020, glow: 0xff6a10, shoe: 0xf4f4f4 },
    { key: 'midnight', skin: 0xe8b088, hair: 0x3aa0ff, top: 0x1a1a2a, pants: 0x101018, acc: 0x3aa0ff, glow: 0x3aa0ff, shoe: 0x2a2a3a, price: 600 },
    { key: 'gold', skin: 0xc88a60, hair: 0xfff0a0, top: 0xf0b020, pants: 0x2a2010, acc: 0xffffff, glow: 0xffe080, shoe: 0xf0b020, price: 1500 } ] },
  lani:  { build: 'slim', hair: 'ponytail', gear: ['headphones'], skins: [
    { key: 'classic', skin: 0xc88a5a, hair: 0xffd870, top: 0x18a8b0, pants: 0x0e5a70, acc: 0xff6a8a, glow: 0x60f0ff, shoe: 0xffffff },
    { key: 'neon', skin: 0xc88a5a, hair: 0xff60c0, top: 0x2a2a3a, pants: 0x1a1a2a, acc: 0x60ff90, glow: 0x60ff90, shoe: 0x60ff90, price: 600 },
    { key: 'sunset', skin: 0x9a6040, hair: 0x2a1a14, top: 0xff8a30, pants: 0x8a2a4a, acc: 0xffe060, glow: 0xffc040, shoe: 0xffe060, price: 1500 } ] },
  yuki:  { build: 'slim', hair: 'none', head: 'hood', gear: ['mask', 'shards', 'scarf'], skins: [
    { key: 'ice', skin: 0xf0d0b0, hair: 0x2a3a5a, top: 0xe8f0ff, pants: 0x2a3a5a, acc: 0x3a8ae8, glow: 0x90e8ff, shoe: 0x2a3a5a },
    { key: 'midnight', skin: 0xf0d0b0, hair: 0x101018, top: 0x1a1a2a, pants: 0x0a0a12, acc: 0xc82a3a, glow: 0xff4060, shoe: 0x0a0a12, price: 600 },
    { key: 'jade', skin: 0xf0d0b0, hair: 0x1a3a2a, top: 0x2a8a5a, pants: 0x14301e, acc: 0xf0d060, glow: 0x80ffb0, shoe: 0x14301e, price: 1500 } ] },
  jet:   { build: 'slim', hair: 'none', head: 'helmet', gear: ['glowlines'], skins: [
    { key: 'classic', skin: 0xd8a070, hair: 0x222222, top: 0xffd020, pants: 0x1a1a1a, acc: 0x1a1a1a, glow: 0xffe040, shoe: 0xffd020 },
    { key: 'neon', skin: 0xd8a070, hair: 0x222222, top: 0x1a1a24, pants: 0x101016, acc: 0x40ff80, glow: 0x40ff80, shoe: 0x40ff80, price: 600 },
    { key: 'lava', skin: 0xd8a070, hair: 0x222222, top: 0xe83a20, pants: 0x2a1010, acc: 0xffa020, glow: 0xffa020, shoe: 0x2a1010, price: 1500 } ] },
  bolt9: { build: 'normal', hair: 'none', head: 'robot', gear: ['antenna', 'core', 'pads'], skins: [
    { key: 'classic', skin: 0xa8b0bc, hair: 0x5a6270, top: 0x8a94a4, pants: 0x4a5260, acc: 0x2a3038, glow: 0x40f0ff, shoe: 0x2a3038 },
    { key: 'gold', skin: 0xf0c050, hair: 0xa07a20, top: 0xe0b040, pants: 0x6a5020, acc: 0x2a2010, glow: 0xff4030, shoe: 0x2a2010, price: 600 },
    { key: 'candy', skin: 0xffb0d0, hair: 0xff70b0, top: 0xffffff, pants: 0xff70b0, acc: 0x6a3a8a, glow: 0x9a60ff, shoe: 0x6a3a8a, price: 1500 } ] },
  mika:  { build: 'slim', hair: 'buns', gear: ['stars'], skins: [
    { key: 'candy', skin: 0xf4c8a8, hair: 0xff60b0, top: 0x8a3ad8, pants: 0x2a1a4a, acc: 0xffe040, glow: 0xff9ae0, shoe: 0xffffff },
    { key: 'neon', skin: 0xf4c8a8, hair: 0x40e0ff, top: 0x1a1a2a, pants: 0x101018, acc: 0xff40a0, glow: 0x40e0ff, shoe: 0xff40a0, price: 600 },
    { key: 'gold', skin: 0xb07850, hair: 0xfff4c0, top: 0xf0c040, pants: 0xffffff, acc: 0xff5a8a, glow: 0xffe080, shoe: 0xf0c040, price: 1500 } ] },
  ronin: { build: 'normal', hair: 'none', head: 'kabuto', gear: ['mask', 'pads', 'cape'], skins: [
    { key: 'classic', skin: 0xe0b088, hair: 0x1a1a1a, top: 0xb8222a, pants: 0x1a1a22, acc: 0xf0c040, glow: 0xff5040, shoe: 0x1a1a22 },
    { key: 'midnight', skin: 0xe0b088, hair: 0x1a1a1a, top: 0x1e1e2a, pants: 0x0e0e14, acc: 0xc0c8d8, glow: 0x80a0ff, shoe: 0x0e0e14, price: 600 },
    { key: 'jade', skin: 0xe0b088, hair: 0x1a1a1a, top: 0x1e7a50, pants: 0x14281e, acc: 0xf0c040, glow: 0x60ffa0, shoe: 0x14281e, price: 1500 } ] },
  nyx:   { build: 'slim', hair: 'none', head: 'hood', gear: ['cape', 'glowlines'], skins: [
    { key: 'shadow', skin: 0x2a2234, hair: 0x1a1424, top: 0x2a2236, pants: 0x14101c, acc: 0x8a50ff, glow: 0xb070ff, shoe: 0x14101c },
    { key: 'lava', skin: 0x2a1a1a, hair: 0x1a1010, top: 0x2a1818, pants: 0x140a0a, acc: 0xff4a10, glow: 0xff6a20, shoe: 0x140a0a, price: 600 },
    { key: 'ice', skin: 0x2a3444, hair: 0x101820, top: 0xdde8f4, pants: 0x1a2430, acc: 0x40d0ff, glow: 0x80f0ff, shoe: 0x1a2430, price: 1500 } ] },
  rex:   { build: 'bulky', hair: 'none', head: 'golem', gear: ['plates'], skins: [
    { key: 'lava', skin: 0x4a3a3a, hair: 0x2a2020, top: 0x3a2e2e, pants: 0x2a2222, acc: 0x5a4a48, glow: 0xff6a10, shoe: 0x2a2020 },
    { key: 'jungle', skin: 0x4a5a3a, hair: 0x2a3420, top: 0x3a4a2e, pants: 0x2a3422, acc: 0x6a7a4a, glow: 0x9aff40, shoe: 0x2a3420, price: 600 },
    { key: 'ice', skin: 0x8aa0b8, hair: 0x4a5a70, top: 0x7a90a8, pants: 0x4a5a70, acc: 0xc8dcf0, glow: 0x60e8ff, shoe: 0x4a5a70, price: 1500 } ] },
};
export const SKIN_KEYS = ['classic', 'midnight', 'gold', 'neon', 'sunset', 'ice', 'jade', 'candy', 'lava', 'shadow', 'jungle'];
// Ö-cupens designer (pris i veckans cup, en per ö). Byggs av hjältens första design med öns färger. Index 4 + ö.
export const CUP_SKINS = [
  { top: 0x2fae4a, pants: 0xf4ead0, acc: 0xffd23f, glow: 0xffe040, shoe: 0xffffff },
  { top: 0x2a1a1a, pants: 0x3a1010, acc: 0xff6a10, glow: 0xff4a10, shoe: 0xff6a10 },
  { top: 0x1ab0c8, pants: 0xff8ab0, acc: 0xffe6b8, glow: 0x60f0ff, shoe: 0xffffff },
  { top: 0x3a3a7a, pants: 0x1a1a3a, acc: 0xffe040, glow: 0xc0a0ff, shoe: 0xffe040 },
  { top: 0xeaf6ff, pants: 0x2a5a8a, acc: 0x9ad8ff, glow: 0x60e0ff, shoe: 0xffffff },
];
export const CUP_SKIN0 = 4;
// hjältenivå 10: guldversionen (index 3) – vit och guld med lysande gulddelar
export const GOLD_SKIN = 3;
const GOLD = { top: 0xfff4d8, pants: 0xc89020, acc: 0xffd040, glow: 0xffc020, shoe: 0xffd040 };
// hjältens design nr i: 0–2 i HEROES, 3 guldversionen (nivå 10), 4–7 Ö-cupens
export function heroSkin(H, i) {
  if (i === GOLD_SKIN) return { ...H.skins[0], ...GOLD, key: 'champ' };
  if (i >= CUP_SKIN0 && CUP_SKINS[i - CUP_SKIN0]) return { ...H.skins[0], ...CUP_SKINS[i - CUP_SKIN0], key: 'cup' };
  return H.skins[i] || H.skins[0];
}

// ---------- figurer att spela som ----------
// hero: hjälte (HEROES) eller sp: monster (bossarna, låses upp när bossen är slagen) · price: mynt · stats 1–5
export const CHARS = [
  { id: 'kai', hero: 'kai', price: 0, spd: 3, pow: 4, ctl: 3, ultra: 'inferno' },
  { id: 'lani', hero: 'lani', price: 1500, spd: 4, pow: 2, ctl: 4, ultra: 'tsunami' },
  { id: 'yuki', hero: 'yuki', price: 3000, spd: 3, pow: 2, ctl: 5, ultra: 'glacier' },
  { id: 'jet', hero: 'jet', price: 5000, spd: 5, pow: 3, ctl: 2, ultra: 'overdrive' },
  { id: 'bolt9', hero: 'bolt9', price: 7000, spd: 2, pow: 5, ctl: 3, ultra: 'overload' },
  { id: 'mika', hero: 'mika', price: 9000, spd: 4, pow: 3, ctl: 4, ultra: 'rainbow' },
  { id: 'ronin', hero: 'ronin', price: 11000, spd: 4, pow: 4, ctl: 3, ultra: 'trickster' },
  { id: 'nyx', hero: 'nyx', price: 14000, spd: 5, pow: 3, ctl: 3, ultra: 'shadow' },
  { id: 'rex', hero: 'rex', price: 18000, spd: 2, pow: 5, ctl: 4, ultra: 'landslide' },
  { id: 'kip', sp: 'crab', price: 0, boss: 'bigclaw', spd: 2, pow: 4, ctl: 4, ultra: 'pincer', gear: ['pads'], gc: 0xc8302a },
  { id: 'magmo', sp: 'gorilla', price: 0, boss: 'magmo', spd: 2, pow: 5, ctl: 3, ultra: 'volcano', gear: ['pads', 'chain'], gc: 0xff5a20 },
  { id: 'ink', sp: 'octopus', price: 0, boss: 'queenink', spd: 3, pow: 3, ctl: 5, ultra: 'inkstorm', gear: ['glow'], gc: 0x7a2aa8 },
  { id: 'rumble', sp: 'yak', price: 0, boss: 'rumble', spd: 3, pow: 5, ctl: 4, ultra: 'stampede', gear: ['cape', 'glow'], gc: 0xffe040 },
  { id: 'polaris', sp: 'polarbear', price: 0, boss: 'polaris', spd: 3, pow: 5, ctl: 4, ultra: 'glacier', gear: ['cape', 'glow'], gc: 0x7ad0ff },
];
export const CHAR_NAMES = { kai: 'Kai', lani: 'Lani', yuki: 'Yuki', jet: 'Jet', bolt9: 'Bolt-9', mika: 'Mika', ronin: 'Ronin', nyx: 'Nyx', rex: 'Rex', kip: 'Kip', magmo: 'Magmo', ink: 'Ink', rumble: 'Rumble', polaris: 'Polaris' };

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
  // Mästarpaketet (rapportval p7, 1.1): Rex, hans tre designer och 3 000 mynt. fresh = syns i appen först när App Store gett ett pris
  masterpack: { usd: '$4.99', once: true, coins: 3000, hero: 'rex', fresh: true },
};

// ---------- dagens gåva (sju kort) ----------
export const DAILY = [100, 150, 200, 250, { box: true, coins: 400 }, 350, { racketUp: true, coins: 800 }];
