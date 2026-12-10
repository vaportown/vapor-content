#!/usr/bin/env node
/**
 * Deterministic, zero-dependency procedural PCM/WAV tactile SFX generator
 * for Vapor Town explainer videos (subtle mechanical ticks, scene transitions,
 * keystroke taps, and a warm harmonic end-card chord).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CONTENT_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
const AUDIO_DIR = resolve(CONTENT_DIR, "public/audio");
const SAMPLE_RATE = 44100;

mkdirSync(AUDIO_DIR, { recursive: true });

function writeMonoWav(filename, samples) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  buf.writeUInt16LE(2, 32); // block align
  buf.writeUInt16LE(16, 34); // bits per sample
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  writeFileSync(resolve(AUDIO_DIR, filename), buf);
}

function makeSamples(durationSec, fn) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = fn(i / SAMPLE_RATE, i / n);
  }
  return out;
}

// 1. Crisp Swiss mechanical tick (for badge/card snap-in)
writeMonoWav(
  "tick.wav",
  makeSamples(0.065, (t) => {
    const env = Math.exp(-t * 95);
    const body = Math.sin(2 * Math.PI * 1420 * t) * 0.55;
    const click = Math.sin(2 * Math.PI * 3650 * t) * Math.exp(-t * 240) * 0.45;
    return (body + click) * env * 0.24;
  }),
);

// 2. Soft warm low-pass pulse (for scene cut / beat shift)
writeMonoWav(
  "beat.wav",
  makeSamples(0.24, (t) => {
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 15);
    const freq = 135 * Math.exp(-t * 4.5) + 58;
    const sub = Math.sin(2 * Math.PI * freq * t) * 0.7;
    const harmonic = Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.22 * Math.exp(-t * 28);
    return (sub + harmonic) * env * 0.26;
  }),
);

// 3. Verified / success chime (two-note fifth interval, subtle and clean)
writeMonoWav(
  "verify.wav",
  makeSamples(0.45, (t) => {
    const n1 = Math.sin(2 * Math.PI * 523.25 * t) * Math.exp(-t * 9.5) * 0.45;
    const t2 = Math.max(0, t - 0.075);
    const n2 =
      t >= 0.075
        ? Math.sin(2 * Math.PI * 783.99 * t2) * Math.exp(-t2 * 7.5) * 0.45
        : 0;
    const attack = Math.min(1, t / 0.006);
    return (n1 + n2) * attack * 0.22;
  }),
);

// 4. Closing Vapor harmonic chord (warm major 9th pad, short & crisp)
writeMonoWav(
  "outro.wav",
  makeSamples(1.6, (t) => {
    const attack = Math.min(1, t / 0.08);
    const decay = Math.exp(-t * 2.1);
    const freqs = [220.0, 277.18, 329.63, 493.88]; // A3, C#4, E4, B4
    let sum = 0;
    for (let k = 0; k < freqs.length; k++) {
      const f = freqs[k];
      sum += Math.sin(2 * Math.PI * f * t + k * 0.3) * (0.28 / (1 + k * 0.15));
    }
    return sum * attack * decay * 0.24;
  }),
);

console.log("[content:generate-sfx] Generated 4 deterministic tactile WAV cues in content/public/audio/.");
