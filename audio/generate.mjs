// Original ambient fon musiqasi generatori (hech qanday tashqi namuna yoki litsenziyali audio ishlatilmaydi).
// Natija: audio/ambient.wav (mono, 16 kHz, 16-bit, ~6 daqiqa). Server uni cheksiz aylantiradi.
// Ishga tushirish: node audio/generate.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 16000, CHORD_S = 15, N_CHORDS = 24, DUR = CHORD_S * N_CHORDS;
const out = new Float32Array(SR * DUR);
const dry = new Float32Array(SR * DUR);
let seed = 20261208;                                     // doimiy urug' → har safar bir xil natija
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const mid = n => 440 * Math.pow(2, (n - 69) / 12);       // MIDI → Hz

// Iliq akkordlar (C major oilasi): Cmaj9 – Am9 – Fmaj9 – G6/9
const chords = [
  [48, 55, 59, 62, 64],    // C  G B D E
  [45, 52, 55, 59, 62],    // Am9
  [41, 48, 52, 55, 60],    // Fmaj9
  [43, 50, 57, 59, 62],    // G6/9
];
const penta = [72, 74, 76, 79, 81, 84];                  // C D E G A C (pentatonika)

function addNote(buf, t0, dur, hz, amp, attack, release, harm) {
  const i0 = Math.floor(t0 * SR), n = Math.floor((dur + release) * SR);
  const ph = rnd() * 6.283, tremF = 0.05 + rnd() * 0.05, tremP = rnd() * 6.283;
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const t = i / SR;
    const env = Math.min(1, t / attack) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / release));
    const trem = 1 + 0.12 * Math.sin(6.283 * tremF * t + tremP);
    let s = 0;
    for (let h = 0; h < harm.length; h++) s += harm[h] * Math.sin(6.283 * hz * (h + 1) * t + ph * (h + 1));
    buf[i0 + i] += s * amp * env * trem;
  }
}

// 1) pad (akkord)
for (let c = 0; c < N_CHORDS; c++) {
  const ch = chords[c % 4], t0 = c * CHORD_S;
  for (const n of ch) {
    const hz = mid(n);
    addNote(dry, t0, CHORD_S, hz * 0.9985, 0.045, 5, 6, [1, 0.22, 0.08]);   // ozgina "detune" — keng, issiq tovush
    addNote(dry, t0, CHORD_S, hz * 1.0015, 0.045, 5, 6, [1, 0.22, 0.08]);
  }
  addNote(dry, t0, CHORD_S, mid(ch[0] - 12), 0.06, 6, 6, [1, 0.12]);        // past bas
}
// 2) siyrak qo'ng'iroqcha notalar (yumshoq, uzoq so'nadi)
for (let t = 6; t < DUR - 10;) {
  const n = penta[Math.floor(rnd() * penta.length)], hz = mid(n);
  const i0 = Math.floor(t * SR), len = Math.floor(7 * SR);
  for (let i = 0; i < len && i0 + i < dry.length; i++) {
    const x = i / SR, env = Math.min(1, x / 0.02) * Math.exp(-x / 1.8);
    dry[i0 + i] += env * (0.05 * Math.sin(6.283 * hz * x) + 0.012 * Math.sin(6.283 * hz * 2 * x));
  }
  t += 5 + rnd() * 8;
}

// 3) Shreder aks-sadosi (reverb): 4 comb + 2 allpass, ho'l/quruq nisbati 40/60
function comb(x, delay, fb) { const y = new Float32Array(x.length), d = new Float32Array(delay); let p = 0, lp = 0;
  for (let i = 0; i < x.length; i++) { const o = d[p]; lp += 0.35 * (o - lp); y[i] = o; d[p] = x[i] + lp * fb; p = (p + 1) % delay; } return y; }
function allpass(x, delay, g) { const y = new Float32Array(x.length), d = new Float32Array(delay); let p = 0;
  for (let i = 0; i < x.length; i++) { const o = d[p]; const v = x[i] + g * o; d[p] = v; y[i] = o - g * v; p = (p + 1) % delay; } return y; }
const combs = [1423, 1637, 1789, 1951].map((d, i) => comb(dry, d, 0.84 - i * 0.015));
let wet = new Float32Array(dry.length);
for (const c of combs) for (let i = 0; i < wet.length; i++) wet[i] += c[i] * 0.25;
wet = allpass(allpass(wet, 347, 0.5), 113, 0.5);
for (let i = 0; i < out.length; i++) out[i] = dry[i] * 0.6 + wet[i] * 0.8;

// 4) boshi va oxiri sekin kirish/chiqish (aylantirilganda uzilish sezilmasin), normallashtirish
const fade = 6 * SR;
for (let i = 0; i < fade; i++) { const g = i / fade; out[i] *= g; out[out.length - 1 - i] *= g; }
let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
const target = 0.5;                                      // cho'qqi ≈ −6 dBFS; serverda ovoz sozlanadi
for (let i = 0; i < out.length; i++) out[i] *= target / peak;
let rms = 0; for (const v of out) rms += v * v; rms = Math.sqrt(rms / out.length);

// 5) WAV (16-bit mono)
const pcm = Buffer.alloc(out.length * 2);
for (let i = 0; i < out.length; i++) pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(out[i] * 32767))), i * 2);
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ambient.wav');
fs.writeFileSync(file, Buffer.concat([h, pcm]));
console.log('yozildi:', file, (pcm.length / 1048576).toFixed(1), 'MB,', DUR, 's, cho\'qqi', (20 * Math.log10(target)).toFixed(1), 'dBFS, RMS', (20 * Math.log10(rms)).toFixed(1), 'dBFS');
