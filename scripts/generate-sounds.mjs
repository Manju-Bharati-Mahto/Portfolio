// Renders the desktop sounds to public/sounds/*.wav. Run: npm run sounds
// Everything is an original built from sine waves and noise. No Microsoft audio is used.
import { mkdirSync, writeFileSync } from "node:fs";

const RATE = 22050;
const OUT = new URL("../public/sounds/", import.meta.url);

// Seeded noise, so running this twice gives identical files.
let seed = 7;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;

const clip = (seconds) => new Float32Array(Math.ceil(seconds * RATE));

function tone(buf, { freq, to = freq, at = 0, attack = 0.005, length, gain, shape = "sine" }) {
  let phase = 0;
  const start = Math.floor(at * RATE);
  for (let i = 0; i < length * RATE && start + i < buf.length; i++) {
    const t = i / RATE;
    phase += (2 * Math.PI * freq * (to / freq) ** (t / length)) / RATE;
    const env = t < attack ? t / attack : Math.exp((-6 * (t - attack)) / (length - attack));
    const wave = shape === "sine" ? Math.sin(phase) : (2 / Math.PI) * Math.asin(Math.sin(phase));
    buf[start + i] += wave * env * gain;
  }
}

function bell(buf, freq, at, gain, length = 2) {
  tone(buf, { freq, at, length, gain });
  tone(buf, { freq: freq * 2.01, at, length: length * 0.6, gain: gain * 0.3 });
  tone(buf, { freq: freq * 3.98, at, length: length * 0.25, gain: gain * 0.1 });
}

/** Band-passed noise burst: ticks and crumpled paper. */
function burst(buf, at, length, freq, gain) {
  const f = 2 * Math.sin((Math.PI * Math.min(freq, RATE / 6)) / RATE);
  let low = 0;
  let band = 0;
  const start = Math.floor(at * RATE);
  const n = Math.floor(length * RATE);
  for (let i = 0; i < n && start + i < buf.length; i++) {
    const high = random() - low - band;
    band += f * high;
    low += f * band;
    buf[start + i] += band * (1 - i / n) ** 2 * gain;
  }
}

/** Small Schroeder reverb: four combs in parallel, then two all-passes. */
function reverb(buf, mix, spread = 1) {
  const wet = new Float32Array(buf.length);
  for (const [delay, feedback] of [[0.0297, 0.8], [0.0371, 0.78], [0.0411, 0.76], [0.0437, 0.74]]) {
    const d = Math.floor(delay * spread * RATE);
    const line = new Float32Array(buf.length);
    for (let i = 0; i < buf.length; i++) {
      line[i] = buf[i] + (i >= d ? line[i - d] * feedback : 0);
      wet[i] += line[i] / 4;
    }
  }
  for (const delay of [0.005, 0.0017]) {
    const d = Math.floor(delay * RATE);
    const src = wet.slice();
    for (let i = 0; i < wet.length; i++) wet[i] = -0.7 * src[i] + (i >= d ? src[i - d] + 0.7 * wet[i - d] : 0);
  }
  for (let i = 0; i < buf.length; i++) buf[i] += wet[i] * mix;
}

/** `channels` is one buffer for mono, or [left, right]. */
function save(name, channels, peak) {
  const tracks = Array.isArray(channels) ? channels : [channels];
  const length = tracks[0].length;
  const max = Math.max(...tracks.map((t) => t.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  const fade = Math.min(length, Math.floor(0.04 * RATE));
  const frame = tracks.length * 2;
  const wav = Buffer.alloc(44 + length * frame);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + length * frame, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(tracks.length, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * frame, 28);
  wav.writeUInt16LE(frame, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(length * frame, 40);
  tracks.forEach((track, ch) => {
    track.forEach((v, i) => {
      const tail = Math.min(1, (length - i) / fade);
      wav.writeInt16LE(Math.round((v / max) * peak * tail * 32767), 44 + i * frame + ch * 2);
    });
  });
  writeFileSync(new URL(`${name}.wav`, OUT), wav);
  console.log(`${name}.wav  ${(wav.length / 1024).toFixed(0)} KB`);
}

mkdirSync(OUT, { recursive: true });

/** A soft glass note: slow to speak, with a faint shimmer an octave and a fifth above. */
function glass(buf, freq, at, gain, length, detune) {
  const f = freq * detune;
  tone(buf, { freq: f, at, attack: 0.035, length, gain });
  tone(buf, { freq: f * 2, at: at + 0.01, attack: 0.06, length: length * 0.75, gain: gain * 0.32 });
  tone(buf, { freq: f * 3.003, at: at + 0.02, attack: 0.09, length: length * 0.5, gain: gain * 0.12 });
}

// The Windows 7 mood, not its melody: an airy pad blooms under four rising glass notes.
// Left and right are tuned a hair apart, which is what makes it sound wide.
const startup = [0.9985, 1.0015].map((detune, side) => {
  const buf = clip(5);
  for (const freq of [73.42, 146.83, 220, 293.66, 369.99, 440]) tone(buf, { freq: freq * detune, attack: 1.1, length: 4.8, gain: freq < 100 ? 0.1 : 0.075, shape: "triangle" });
  [[440, 0.05, 2.4], [587.33, 0.48, 2.4], [739.99, 0.9, 2.6], [880, 1.4, 3.4]].forEach(([f, at, len], i) => glass(buf, f, at, 0.17 * (i % 2 === side ? 1 : 0.72), len, detune));
  glass(buf, 1174.66, 1.46, 0.06, 3, detune);
  reverb(buf, 0.85, side ? 1.07 : 1);
  return buf;
});
save("startup", startup, 0.7);

const shutdown = clip(2.8);
for (const freq of [146.83, 220, 277.18]) tone(shutdown, { freq, attack: 0.2, length: 2.4, gain: 0.09, shape: "triangle" });
[[880, 0], [659.25, 0.28], [440, 0.58]].forEach(([f, at]) => bell(shutdown, f, at, 0.15));
reverb(shutdown, 0.5);
save("shutdown", shutdown, 0.6);

const ding = clip(1.5);
bell(ding, 783.99, 0, 0.2, 1.1);
bell(ding, 523.25, 0.07, 0.17, 1.3);
reverb(ding, 0.25);
save("ding", ding, 0.65);

const recycle = clip(0.75);
for (let i = 0; i < 16; i++) burst(recycle, i * 0.035 + Math.abs(random()) * 0.02, 0.05, 1400 + Math.abs(random()) * 2200, 1 - i / 20);
save("recycle", recycle, 0.6);

const click = clip(0.06);
burst(click, 0, 0.02, 3200, 1);
tone(click, { freq: 1500, to: 700, length: 0.03, gain: 0.12 });
save("click", click, 0.4);

const open = clip(0.16);
burst(open, 0, 0.018, 2600, 0.5);
tone(open, { freq: 520, to: 780, length: 0.12, gain: 0.2 });
save("open", open, 0.28);

const close = clip(0.14);
burst(close, 0, 0.02, 1800, 0.5);
tone(close, { freq: 440, to: 280, length: 0.1, gain: 0.2 });
save("close", close, 0.28);

for (const [name, freq, to] of [["minimize", 620, 240], ["maximize", 300, 720]]) {
  const buf = clip(0.24);
  tone(buf, { freq, to, attack: 0.02, length: 0.2, gain: 1 });
  save(name, buf, 0.28);
}

// Games
const card = clip(0.09);
burst(card, 0, 0.05, 2400, 1);
burst(card, 0.012, 0.03, 900, 0.6);
save("card", card, 0.35);

const hit = clip(0.09);
burst(hit, 0, 0.012, 2800, 0.5);
tone(hit, { freq: 1180, to: 820, length: 0.07, gain: 0.35, attack: 0.001 });
save("hit", hit, 0.5);

const win = clip(1.8);
[[523.25, 0], [659.25, 0.11], [783.99, 0.22], [1046.5, 0.36]].forEach(([f, at]) => bell(win, f, at, 0.16, 1.3));
reverb(win, 0.35);
save("win", win, 0.6);

const lose = clip(1.2);
[[392, 0], [329.63, 0.18], [261.63, 0.38]].forEach(([f, at]) => bell(lose, f, at, 0.16, 0.8));
reverb(lose, 0.25);
save("lose", lose, 0.5);

// Impacts with short, inharmonic resonances.
for (const [name, base, strikes] of [
  ["wood", 425, [0, .021]],
  ["dice", 790, [0, .048, .12, .155, .23, .264, .29]],
  ["ivory", 1260, [0, .065]],
  ["sweep", 285, [0, .018, .038]],
]) {
  const buf = clip(.5);
  strikes.forEach((at, i) => {
    const gain = .76 ** i;
    burst(buf, at, .024, base * 3, gain);
    for (const ratio of [1, 1.61, 2.87]) {
      tone(buf, { at, freq: base * ratio * (1 + .14 * random()), gain: gain / ratio, attack: .001, length: .13 / ratio });
    }
  });
  save(name, buf, .43);
}
const bubble = clip(.32);
tone(bubble, { freq: 470, to: 1600, length: .19, attack: .024, gain: .65 });
bell(bubble, 1175, .07, .17, .24);
save("bubble", bubble, .32);

// Belt ratchet and icing dispenser.
const conveyor = clip(.31);
for (const at of [0, .065, .13, .195]) {
  burst(conveyor, at, .038, 1050, .32);
  tone(conveyor, { at, freq: 242, to: 136, length: .086, gain: .34, attack: .001 });
}
save("conveyor", conveyor, .28);
const frost = clip(.44);
burst(frost, 0, .33, 1800, .4);
tone(frost, { freq: 320, to: 890, attack: .14, length: .34, gain: .27 });
bell(frost, 1175, .25, .14, .18);
save("frost", frost, .32);

// Purble Pairs: a bouncing celesta run and a ringing final chord.
const clovers = clip(2.8);
[523.25,659.25,783.99,1046.5,987.77,783.99,880,1046.5,1174.66,1318.51].forEach((freq,i) => {
  bell(clovers, freq, i * .15, .18, .55);
  tone(clovers, {freq:freq/2, at:i*.15, gain:.09, length:.28});
});
[261.63,392,523.25,659.25,1046.5,1567.98].forEach((freq,i) =>
  bell(clovers, freq, 1.65 + i*.055, .13, .84));
reverb(clovers,.26);
save("clovers",clovers,.54);
