// Ljudet: AI-ljud från audio/ (vår lokala AI) när filerna finns, annars spelets egna syntljud (WebAudio).
// Musiken: audio/music/<namn>.m4a, annars en enkel syntslinga i ö-stil (steeldrum + bas) tills AI-musiken är klar.
// Capacitors filserver svarar på ljudfiler med status 0 – därför godtas status 0 när filen inte är tom (APPLE-FEL.md).
let ctx = null, master = null, sfxBus = null, musBus = null, on = { sfx: true, music: true };
const buf = new Map(), loading = new Set();
const SFX_FILES = ['hit', 'hit_perfect', 'hit_soft', 'smash', 'serve', 'serve_perfect', 'bounce', 'net', 'whiff', 'toss', 'fault',
  'point_win', 'point_lose', 'win', 'lose', 'special_blaze', 'special_gust', 'special_tide', 'special_thunder', 'special_frost',
  'special_quake', 'special_phantom', 'special_split', 'ultra', 'ultra_ready', 'counter', 'shock', 'power_ready', 'click', 'open', 'coin', 'buy', 'reward', 'levelup', 'target', 'target_bull', 'unlock', 'crowd'];
const MUSIC = ['menu', 'match', 'boss'];

export function initAudio(settings) {
  on.sfx = settings.sound !== false; on.music = settings.music !== false;
  const unlock = () => {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
        sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
        musBus = ctx.createGain(); musBus.gain.value = 0.16; musBus.connect(master);
        for (const n of SFX_FILES) load('sfx/' + n);
        for (const n of MUSIC) load('music/' + n);
        if (wantMusic) playMusic(wantMusic, true);
      } catch { ctx = null; }
    }
    if (ctx?.state === 'suspended') ctx.resume();
  };
  for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlock, { passive: true });
}
async function load(name) {
  if (buf.has(name) || loading.has(name) || !ctx) return;
  loading.add(name);
  try {
    const r = await fetch(`audio/${name}.m4a`);
    if (!r.ok && r.status !== 0) throw new Error(r.status);
    const ab = await r.arrayBuffer();
    if (!ab.byteLength) throw new Error('tom');
    buf.set(name, await ctx.decodeAudioData(ab));
  } catch { /* ingen fil: syntljudet används */ } finally { loading.delete(name); }
}
export function setSound(v) { on.sfx = v; }
export function setMusic(v) { on.music = v; if (!v) stopMusic(); else if (wantMusic) playMusic(wantMusic, true); }

// ---------- effekter ----------
let lastAt = {};
export function sfx(name, vol = 1) {
  if (!on.sfx || !ctx) return;
  const now = ctx.currentTime;
  if (lastAt[name] && now - lastAt[name] < 0.03) return;
  lastAt[name] = now;
  const b = buf.get('sfx/' + name);
  if (b) { const s = ctx.createBufferSource(); s.buffer = b; const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(sfxBus); s.start(); return; }
  synth(name, vol);
}
function tone(f, t0, dur, type = 'sine', vol = 0.3, f2 = null, bus = sfxBus) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(t0, dur, vol = 0.3, hp = 800, bus = sfxBus) {
  const n = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource(); s.buffer = n;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(bus); s.start(t0);
}
function synth(name, vol) {
  const t = ctx.currentTime, v = vol;
  switch (name) {
    case 'hit': noise(t, 0.06, 0.5 * v, 1200); tone(420, t, 0.08, 'triangle', 0.25 * v, 200); break;
    case 'hit_perfect': noise(t, 0.07, 0.55 * v, 1500); tone(660, t, 0.12, 'triangle', 0.3 * v, 330); tone(1320, t + 0.02, 0.15, 'sine', 0.12 * v); break;
    case 'hit_soft': noise(t, 0.05, 0.3 * v, 900); tone(300, t, 0.07, 'triangle', 0.2 * v, 180); break;
    case 'smash': noise(t, 0.12, 0.7 * v, 600); tone(220, t, 0.18, 'sawtooth', 0.2 * v, 80); break;
    case 'serve': noise(t, 0.07, 0.5 * v, 1100); tone(380, t, 0.1, 'triangle', 0.25 * v, 190); break;
    case 'serve_perfect': noise(t, 0.08, 0.6 * v, 1400); tone(700, t, 0.14, 'triangle', 0.3 * v, 350); break;
    case 'bounce': tone(160, t, 0.06, 'sine', 0.25 * v, 90); break;
    case 'net': noise(t, 0.15, 0.25 * v, 300); tone(120, t, 0.12, 'sine', 0.2 * v); break;
    case 'whiff': noise(t, 0.18, 0.18 * v, 2500); break;
    case 'toss': tone(500, t, 0.06, 'sine', 0.08 * v, 700); break;
    case 'fault': tone(330, t, 0.15, 'square', 0.08 * v); tone(247, t + 0.15, 0.2, 'square', 0.08 * v); break;
    case 'point_win': [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.07, 0.18, 'triangle', 0.18 * v)); noise(t + 0.05, 0.6, 0.08 * v, 1500); break;
    case 'point_lose': tone(392, t, 0.18, 'triangle', 0.15 * v); tone(330, t + 0.16, 0.28, 'triangle', 0.15 * v); break;
    case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.25, 'triangle', 0.2 * v)); break;
    case 'lose': [392, 349, 330, 262].forEach((f, i) => tone(f, t + i * 0.15, 0.3, 'triangle', 0.15 * v)); break;
    case 'special_blaze': noise(t, 0.4, 0.4 * v, 300); tone(180, t, 0.4, 'sawtooth', 0.15 * v, 900); break;
    case 'special_gust': noise(t, 0.6, 0.35 * v, 2000); tone(600, t, 0.5, 'sine', 0.1 * v, 1400); break;
    case 'special_tide': tone(300, t, 0.5, 'sine', 0.2 * v, 700); tone(450, t + 0.1, 0.5, 'sine', 0.15 * v, 900); break;
    case 'special_thunder': noise(t, 0.6, 0.8 * v, 80); tone(90, t, 0.5, 'sawtooth', 0.25 * v, 40); break;
    case 'special_frost': [1800, 2400, 2100, 2700].forEach((f, i) => tone(f, t + i * 0.05, 0.2, 'sine', 0.08 * v)); break;
    case 'special_quake': noise(t, 0.5, 0.7 * v, 60); tone(70, t, 0.45, 'sawtooth', 0.3 * v, 35); break;
    case 'special_phantom': tone(900, t, 0.5, 'sine', 0.12 * v, 300); tone(1350, t + 0.05, 0.45, 'sine', 0.06 * v, 450); noise(t, 0.3, 0.1 * v, 3000); break;
    case 'special_split': [880, 1320, 1760].forEach((f, i) => tone(f, t + i * 0.04, 0.25, 'triangle', 0.12 * v, f * 0.6)); noise(t, 0.15, 0.3 * v, 1500); break;
    case 'ultra': noise(t, 0.9, 0.6 * v, 120); tone(110, t, 0.9, 'sawtooth', 0.25 * v, 880); tone(220, t + 0.05, 0.8, 'square', 0.1 * v, 1760); [523, 659, 784, 1047].forEach((f, i) => tone(f, t + 0.25 + i * 0.05, 0.4, 'triangle', 0.15 * v)); break;
    case 'ultra_ready': [523, 784, 1047, 1568].forEach((f, i) => tone(f, t + i * 0.07, 0.25, 'square', 0.1 * v)); noise(t, 0.4, 0.15 * v, 2500); break;
    case 'counter': tone(1568, t, 0.12, 'square', 0.12 * v); tone(2093, t + 0.06, 0.2, 'square', 0.12 * v); noise(t, 0.12, 0.4 * v, 2000); break;
    case 'shock': noise(t, 0.6, 0.6 * v, 50); tone(55, t, 0.5, 'sine', 0.4 * v, 30); break;
    case 'power_ready': [660, 880, 1100].forEach((f, i) => tone(f, t + i * 0.06, 0.14, 'triangle', 0.15 * v)); break;
    case 'click': tone(900, t, 0.04, 'triangle', 0.15 * v, 700); break;
    case 'open': tone(500, t, 0.08, 'triangle', 0.12 * v, 800); break;
    case 'coin': tone(988, t, 0.08, 'square', 0.08 * v); tone(1319, t + 0.07, 0.16, 'square', 0.08 * v); break;
    case 'buy': [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.06, 0.15, 'triangle', 0.15 * v)); break;
    case 'reward': case 'unlock': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.3, 'triangle', 0.17 * v)); break;
    case 'levelup': [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.28, 'square', 0.08 * v)); break;
    case 'target': tone(880, t, 0.12, 'triangle', 0.18 * v); break;
    case 'star': [1047, 1568].forEach((f, i) => tone(f, t + i * 0.05, 0.14, 'triangle', 0.16 * v)); break;
    case 'target_bull': [880, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.05, 0.2, 'triangle', 0.18 * v)); break;
    case 'crowd': noise(t, 1.2, 0.12 * v, 700); break;
    default: tone(600, t, 0.05, 'sine', 0.1 * v);
  }
}

// ---------- musik ----------
let wantMusic = null, musSrc = null, musTimer = null, musName = null;
export function playMusic(name, force = false) {
  wantMusic = name;
  if (!ctx || !on.music) return;
  if (musName === name && !force && (musSrc || musTimer)) return;
  stopMusic(); musName = name;
  const b = buf.get('music/' + name);
  if (b) { musSrc = ctx.createBufferSource(); musSrc.buffer = b; musSrc.loop = true; musSrc.connect(musBus); musSrc.start(); return; }
  // syntslinga: steeldrum-arpeggio över en bas (byts mot AI-musiken när filen finns)
  const prog = name === 'boss' ? [[220, 262, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]] : name === 'match' ? [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]] : [[262, 330, 392], [294, 349, 440], [220, 262, 330], [196, 247, 294]];
  const bpm = name === 'boss' ? 146 : name === 'match' ? 136 : 100, beat = 60 / bpm;
  let bar = 0, next = ctx.currentTime + 0.1;
  const sched = () => {
    if (!ctx || musName !== name) return;
    while (next < ctx.currentTime + 1.2) {
      const ch = prog[bar % prog.length];
      tone(ch[0] / 2, next, beat * 1.8, 'triangle', 0.35, null, musBus);
      tone(ch[0] / 2, next + beat * 2, beat * 1.6, 'triangle', 0.3, null, musBus);
      const pat = [0, 1, 2, 1, 2, 0, 1, 2];
      for (let i = 0; i < 8; i++) {
        if (name === 'menu' && i % 2 === 1 && bar % 2) continue;
        tone(ch[pat[i]] * 2, next + i * beat / 2, beat * 0.45, 'sine', 0.22, null, musBus);
        tone(ch[pat[i]] * 4.02, next + i * beat / 2, beat * 0.2, 'sine', 0.05, null, musBus);
      }
      if (name !== 'menu') for (let i = 0; i < 4; i++) noise(next + i * beat + beat / 2, 0.05, 0.12, 5000, musBus);
      next += beat * 4; bar++;
    }
    musTimer = setTimeout(sched, 400);
  };
  sched();
}
// musiken tystnar ett slag (matchboll) och kommer tillbaka
export function duckMusic(sec = 1.2) {
  if (!ctx || !musBus) return;
  const g = musBus.gain, t0 = ctx.currentTime;
  g.cancelScheduledValues(t0); g.setValueAtTime(0.16, t0); g.linearRampToValueAtTime(0.0001, t0 + 0.1);
  g.setValueAtTime(0.0001, t0 + sec); g.linearRampToValueAtTime(0.16, t0 + sec + 0.5);
}
export function stopMusic() {
  if (musSrc) { try { musSrc.stop(); } catch { /* ok */ } musSrc = null; }
  if (musTimer) { clearTimeout(musTimer); musTimer = null; }
  musName = null;
}
