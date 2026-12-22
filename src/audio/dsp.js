// Tiny offline DSP toolkit used to synthesise every sound effect (no downloaded audio).
export const SR = 22050;

let _r = 987654321;
export function rseed(n) { _r = n >>> 0 || 1; }
export function rand() { _r ^= _r << 13; _r >>>= 0; _r ^= _r >>> 17; _r ^= _r << 5; _r >>>= 0; return _r / 4294967296; }
export const rr = (a, b) => a + (b - a) * rand();

export const arr = (sec) => new Float32Array(Math.max(1, Math.floor(sec * SR)));
export const TAU = Math.PI * 2;

export function white(a, amp = 1) { for (let i = 0; i < a.length; i++) a[i] = (rand() * 2 - 1) * amp; return a; }
export function pink(a, amp = 1) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < a.length; i++) {
    const w = rand() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11 * amp; b6 = w * 0.115926;
  }
  return a;
}
export function brown(a, amp = 1) { let l = 0; for (let i = 0; i < a.length; i++) { const w = rand() * 2 - 1; l = (l + 0.02 * w) / 1.02; a[i] = l * 3.5 * amp; } return a; }

// RBJ biquad, in place
export function biq(a, type, f, q = 0.707, gainDb = 0) {
  f = Math.min(f, SR * 0.45);
  const w0 = TAU * f / SR, cw = Math.cos(w0), sw = Math.sin(w0), al = sw / (2 * q), A = Math.pow(10, gainDb / 40);
  let b0, b1, b2, a0, a1, a2;
  switch (type) {
    case 'lp': b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break;
    case 'hp': b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break;
    case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break;
    case 'peak': b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; break;
    default: return a;
  }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y; a[i] = y;
  }
  return a;
}
export const lp = (a, f, q) => biq(a, 'lp', f, q);
export const hp = (a, f, q) => biq(a, 'hp', f, q);
export const bp = (a, f, q = 1) => biq(a, 'bp', f, q);

// time-varying cutoff one-pole low-pass: fn(t) -> Hz
export function lpSweep(a, fn) {
  let y = 0;
  for (let i = 0; i < a.length; i++) { const f = Math.min(fn(i / SR), SR * 0.45), k = 1 - Math.exp(-TAU * f / SR); y += k * (a[i] - y); a[i] = y; }
  return a;
}
export function gain(a, g) { for (let i = 0; i < a.length; i++) a[i] *= g; return a; }
export function env(a, fn) { for (let i = 0; i < a.length; i++) a[i] *= fn(i / SR); return a; }
// adsr-ish: attack, then exponential decay
export function ad(a, att, dec) { return env(a, (t) => (t < att ? t / att : Math.exp(-(t - att) / dec))); }
export function fadeEdges(a, s = 0.01) { const n = Math.floor(s * SR); for (let i = 0; i < n && i < a.length; i++) { const g = i / n; a[i] *= g; a[a.length - 1 - i] *= g; } return a; }
export function mixInto(dst, src, at = 0, g = 1) { const o = Math.floor(at * SR); for (let i = 0; i < src.length && o + i < dst.length; i++) if (o + i >= 0) dst[o + i] += src[i] * g; return dst; }
export function mix(...parts) { const n = Math.max(...parts.map((p) => p.length)); const o = new Float32Array(n); for (const p of parts) for (let i = 0; i < p.length; i++) o[i] += p[i]; return o; }
export function sat(a, drive = 2) { const n = Math.tanh(drive); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * drive) / n; return a; }
export function norm(a, peak = 0.9) { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); if (m > 0) { const g = peak / m; for (let i = 0; i < a.length; i++) a[i] *= g; } return a; }
// make a loop seamless by cross-fading the tail into the head
export function loopify(a, xf = 0.4) {
  const n = Math.floor(xf * SR), L = a.length - n, o = new Float32Array(L);
  for (let i = 0; i < L; i++) o[i] = a[i];
  for (let i = 0; i < n; i++) { const t = i / n; o[i] = a[i] * t + a[L + i] * (1 - t); }
  return o;
}
export function osc(a, freqFn, shape = 'sine', amp = 1, phase0 = 0) {
  let ph = phase0;
  for (let i = 0; i < a.length; i++) {
    const f = typeof freqFn === 'number' ? freqFn : freqFn(i / SR);
    ph += f / SR; if (ph > 1e6) ph -= 1e6;
    const p = ph - Math.floor(ph);
    let v;
    switch (shape) {
      case 'saw': v = 2 * p - 1; break;
      case 'square': v = p < 0.5 ? 1 : -1; break;
      case 'tri': v = 4 * Math.abs(p - 0.5) - 1; break;
      default: v = Math.sin(TAU * p);
    }
    a[i] += v * amp;
  }
  return a;
}
export function impulses(a, rate, amp = 1, decay = 0.002) {
  const n = Math.floor(a.length * rate / SR);
  for (let k = 0; k < n; k++) {
    const s = Math.floor(rand() * a.length), g = rr(0.3, 1) * amp, l = Math.floor(decay * SR * 4);
    for (let i = 0; i < l && s + i < a.length; i++) a[s + i] += g * Math.exp(-i / (decay * SR)) * (rand() * 2 - 1);
  }
  return a;
}
// resonant ring (modal) hit: list of [freq, amp, decay]
export function ring(sec, modes, att = 0.001) {
  const a = arr(sec);
  for (const [f, amp, dec] of modes) for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] += Math.sin(TAU * f * t) * amp * Math.exp(-t / dec) * (t < att ? t / att : 1); }
  return a;
}
