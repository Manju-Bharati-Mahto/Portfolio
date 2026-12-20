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
function reverb(buf, mix) {
  const wet = new Float32Array(buf.length);
  for (const [delay, feedback] of [[0.0297, 0.8], [0.0371, 0.78], [0.0411, 0.76], [0.0437, 0.74]]) {
    const d = Math.floor(delay * RATE);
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

function save(name, buf, peak) {
  const max = buf.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const fade = Math.min(buf.length, Math.floor(0.04 * RATE));
  const wav = Buffer.alloc(44 + buf.length * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + buf.length * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(buf.length * 2, 40);
  buf.forEach((v, i) => {
    const tail = Math.min(1, (buf.length - i) / fade);
    wav.writeInt16LE(Math.round((v / max) * peak * tail * 32767), 44 + i * 2);
  });
  writeFileSync(new URL(`${name}.wav`, OUT), wav);
  console.log(`${name}.wav  ${(wav.length / 1024).toFixed(0)} KB`);
}

mkdirSync(OUT, { recursive: true });

const startup = clip(4.6);
for (const freq of [146.83, 220, 293.66, 369.99]) tone(startup, { freq, attack: 0.9, length: 4.4, gain: 0.12, shape: "triangle" });
[[587.33, 0.1, 2.2], [880, 0.42, 2.2], [739.99, 0.78, 2.2], [1174.66, 1.18, 3]].forEach(([f, at, len]) => bell(startup, f, at, 0.16, len));
reverb(startup, 0.5);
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
