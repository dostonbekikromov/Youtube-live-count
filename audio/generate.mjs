// Original, jonli lekin yengil fon musiqasi (chill-pop/lo-fi uslubi, ~104 BPM). Tashqi namuna yoki litsenziyali audio ishlatilmaydi.
// Natija: audio/music.wav (mono, 24 kHz, 16-bit, ~4.6 daqiqa). Server uni cheksiz aylantiradi.
// Ishga tushirish: node audio/generate.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 24000, BPM = 104, BEAT = 60 / BPM, STEP = BEAT / 4, BAR = BEAT * 4;
const BARS = 120, DUR = BAR * BARS, N = Math.floor(SR * DUR);
let seed = 20261208; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const mid = n => 440 * Math.pow(2, (n - 69) / 12), TAU = 6.283185307;
const drums = new Float32Array(N), bass = new Float32Array(N), pad = new Float32Array(N), arp = new Float32Array(N), lead = new Float32Array(N);
const duck = new Float32Array(N).fill(1);

// Am – F – C – G (har biri 2 taktdan)
const prog = [
  { root: 45, tri: [57, 60, 64] },
  { root: 41, tri: [53, 57, 60] },
  { root: 48, tri: [55, 60, 64] },
  { root: 43, tri: [55, 59, 62] },
];
const penta = [69, 72, 74, 76, 79, 81, 84];                 // A C D E G A C
// bo'limlar (takt bo'yicha, 40 taktlik sikl): 0-7 kirish, 8-23 ritm, 24-31 to'liq, 32-39 yengil tanaffus
const sec = b => { const x = b % 40; return x < 8 ? 'intro' : x < 24 ? 'groove' : x < 32 ? 'full' : 'break'; };
const at = t => Math.floor(t * SR);

function env(buf, t0, len, f) { const i0 = at(t0), n = Math.floor(len * SR); for (let i = 0; i < n && i0 + i < N; i++) buf[i0 + i] += f(i / SR, i); }
const pluck = (buf, t0, hz, amp, dec, harm = [1, 0.3, 0.1]) => env(buf, t0, dec * 5, t => { const e = Math.exp(-t / dec) * Math.min(1, t / 0.004); let s = 0; for (let h = 0; h < harm.length; h++) s += harm[h] * Math.sin(TAU * hz * (h + 1) * t); return s * amp * e; });
const kick = (t0) => { env(drums, t0, 0.3, t => Math.sin(TAU * (45 * t + 75 * (1 - Math.exp(-t * 28)) / 28 * 1)) * 0.9 * Math.exp(-t / 0.09) * Math.min(1, t / 0.002)); const i0 = at(t0); for (let i = 0; i < SR * 0.25 && i0 + i < N; i++) duck[i0 + i] = Math.min(duck[i0 + i], 0.45 + 0.55 * (1 - Math.exp(-i / SR / 0.12))); };
const clap = (t0) => { let lp = 0; env(drums, t0, 0.2, t => { const n = rnd() * 2 - 1; lp += 0.5 * (n - lp); return (n - lp) * 0.28 * Math.exp(-t / 0.07); }); };
const hat = (t0, open) => { let lp = 0; env(drums, t0, open ? 0.25 : 0.06, t => { const n = rnd() * 2 - 1; lp += 0.7 * (n - lp); return (n - lp) * (open ? 0.1 : 0.07) * Math.exp(-t / (open ? 0.08 : 0.018)); }); };

for (let b = 0; b < BARS; b++) {
  const t0 = b * BAR, s = sec(b), ch = prog[Math.floor(b / 2) % 4], first = b % 2 === 0;
  // pad (yumshoq akkord, har 2 taktda)
  if (first) for (const n of ch.tri) for (const d of [0.9985, 1.0015]) env(pad, t0, BAR * 2 + 0.6, (t) => { const e = Math.min(1, t / 0.8) * Math.min(1, (BAR * 2 + 0.6 - t) / 0.6); return (Math.sin(TAU * mid(n) * d * t) + 0.2 * Math.sin(TAU * mid(n) * 2 * d * t)) * 0.03 * e; });
  // ritm
  if (s === 'groove' || s === 'full') {
    for (const beat of [0, 2]) kick(t0 + beat * BEAT);
    if (s === 'full' || b % 4 === 3) kick(t0 + 3.5 * BEAT);
    for (const beat of [1, 3]) clap(t0 + beat * BEAT);
    for (let k = 0; k < 8; k++) hat(t0 + k * BEAT / 2, k % 2 === 1 && s === 'full');
  }
  // bas (kirishda va tanaffusda ham yumshoq)
  if (s !== 'break' || b % 2 === 0) for (const [pos, note, len] of [[0, ch.root, 0.9], [2.5, ch.root + 12, 0.35], [3.5, ch.root + 7, 0.35]]) {
    if (s === 'intro' && pos > 0) continue;
    pluck(bass, t0 + pos * BEAT, mid(note), s === 'intro' ? 0.22 : 0.34, len * BEAT, [1, 0.25]);
  }
  // arpedjio (16-chi notalar, ritmik naqsh)
  const pat = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1], tones = [...ch.tri.map(n => n + 12), ch.tri[0] + 24];
  const vol = s === 'intro' ? 0.045 : s === 'break' ? 0.05 : 0.075;
  for (let k = 0; k < 16; k++) if (pat[k]) {
    const idx = [0, 1, 2, 1, 2, 3, 2, 1][(k + (b % 2) * 3) % 8];
    pluck(arp, t0 + k * STEP, mid(tones[idx]), vol * (k % 4 === 0 ? 1.25 : 0.85), 0.22, [1, 0.35, 0.12]);
  }
  // asosiy ohang (to'liq bo'limda), har sikl bir xil, esda qoladigan motiv
  if (s === 'full' || (s === 'groove' && b % 8 >= 4)) {
    const motif = [[0, 4, 0.5], [1.5, 5, 0.5], [2, 3, 0.75], [3.5, 2, 0.5]];
    let m = (b * 7919) % 5; for (const [pos, deg, ln] of motif) { const note = penta[(deg + (first ? 0 : 2) + m) % penta.length] + (deg > 4 ? 0 : 0);
      env(lead, t0 + pos * BEAT, ln * BEAT * 3, t => { const e = Math.exp(-t / (ln * BEAT * 0.8)) * Math.min(1, t / 0.01); return (Math.sin(TAU * mid(note) * t + 0.4 * Math.sin(TAU * 5 * t) * Math.min(1, t)) + 0.15 * Math.sin(TAU * mid(note) * 2 * t)) * 0.06 * e; }); }
  }
}

// aralashtirish: pad/arp/lead uchun "ritmik pasayish" (sidechain), kechikish (echo) va yengil aks-sado
function echo(x, delay, fb, mix) { const d = Math.floor(delay * SR), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const e = i >= d ? y[i - d] * fb : 0; y[i] = x[i] + e; } for (let i = 0; i < x.length; i++) y[i] = x[i] * (1 - mix) + y[i] * mix; return y; }
const eArp = echo(arp, BEAT * 0.75, 0.35, 0.6);
const eLead = echo(lead, BEAT * 0.75, 0.4, 0.6);
const out = new Float32Array(N);
for (let i = 0; i < N; i++) out[i] = drums[i] + bass[i] + (pad[i] + eArp[i] + eLead[i]) * duck[i];
// yengil xona aks-sadosi
let wet = new Float32Array(N);
for (const [dl, fb] of [[1051, 0.8], [1327, 0.78], [1583, 0.76]]) { const buf = new Float32Array(dl); let p = 0, lp = 0;
  for (let i = 0; i < N; i++) { const o = buf[p]; lp += 0.3 * (o - lp); buf[p] = (pad[i] + eArp[i] + eLead[i]) * 0.5 + lp * fb; wet[i] += o * 0.12; p = (p + 1) % dl; } }
for (let i = 0; i < N; i++) out[i] += wet[i];

// loop uchun 2 soniya kirish/chiqish, yumshoq limiter, normallashtirish
const fade = 2 * SR; for (let i = 0; i < fade; i++) { const g = i / fade; out[i] *= g; out[N - 1 - i] *= g; }
for (let i = 0; i < N; i++) out[i] = Math.tanh(out[i] * 1.4) / Math.tanh(1.4);
let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < N; i++) out[i] *= 0.6 / peak;
let rms = 0; for (const v of out) rms += v * v; rms = Math.sqrt(rms / N);

const pcm = Buffer.alloc(N * 2);
for (let i = 0; i < N; i++) pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(out[i] * 32767))), i * 2);
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
const dir = path.dirname(fileURLToPath(import.meta.url));
fs.writeFileSync(path.join(dir, 'music.wav'), Buffer.concat([h, pcm]));
console.log('yozildi: music.wav', (pcm.length / 1048576).toFixed(1), 'MB,', Math.round(DUR), 's, cho\'qqi', (20 * Math.log10(0.6)).toFixed(1), 'dBFS, RMS', (20 * Math.log10(rms)).toFixed(1), 'dBFS');
