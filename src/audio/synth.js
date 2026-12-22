// Procedural sound library: every effect / ambience / music cue is synthesised in code (22.05 kHz, lo-fi on purpose).
import * as D from './dsp.js';
const { SR, arr, white, pink, brown, lp, hp, bp, ad, env, mixInto, mix, osc, ring, loopify, norm, gain, sat, impulses, rr, rand, TAU, fadeEdges, lpSweep, biq } = D;

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------- footsteps ----------------
function footstep(surface) {
  let a;
  switch (surface) {
    case 'tile': {
      a = arr(0.3); white(a); hp(a, 700); lp(a, 4200); ad(a, 0.002, 0.03);
      const r = ring(0.3, [[rr(1500, 2000), 0.25, 0.05], [rr(2600, 3200), 0.12, 0.03]]); mixInto(a, r, 0, 0.5);
      const t = arr(0.3); osc(t, rr(120, 150)); ad(t, 0.001, 0.04); mixInto(a, t, 0, 0.6); break;
    }
    case 'metal': {
      a = ring(0.5, [[rr(180, 240), 0.5, 0.18], [rr(520, 640), 0.35, 0.12], [rr(1100, 1400), 0.2, 0.09], [rr(2200, 2600), 0.08, 0.05]], 0.001);
      const n = arr(0.5); white(n); hp(n, 900); ad(n, 0.001, 0.015); mixInto(a, n, 0, 0.5); break;
    }
    case 'wood': {
      a = arr(0.35); osc(a, (t) => rr(95, 105) + 40 * Math.exp(-t * 40)); ad(a, 0.002, 0.07);
      const n = arr(0.35); white(n); bp(n, rr(500, 900), 1.2); ad(n, 0.003, 0.06); mixInto(a, n, 0, 0.7);
      if (rand() < 0.4) { const c = arr(0.35); white(c); bp(c, rr(1400, 2200), 8); ad(c, 0.02, 0.1); mixInto(a, c, 0.03, 0.12); } break;
    }
    case 'mud': {
      a = arr(0.4); white(a); lp(a, rr(350, 520)); env(a, (t) => (t < 0.02 ? t / 0.02 : Math.exp(-(t - 0.02) / 0.09)));
      const n = arr(0.4); white(n); hp(n, 1800); lp(n, 4000); ad(n, 0.06, 0.04); mixInto(a, n, 0.03, 0.12);
      const q = arr(0.4); osc(q, (t) => 110 - 40 * t * 4); ad(q, 0.004, 0.07); mixInto(a, q, 0, 0.35); break;
    }
    case 'carpet': { a = arr(0.25); white(a); lp(a, 600); ad(a, 0.01, 0.05); break; }
    case 'grass': { a = arr(0.3); white(a); bp(a, 1400, 0.7); ad(a, 0.02, 0.07); break; }
    default: { // concrete
      a = arr(0.28); white(a); lp(a, rr(900, 1500)); ad(a, 0.002, 0.045);
      const t = arr(0.28); osc(t, rr(70, 90)); ad(t, 0.001, 0.05); mixInto(a, t, 0, 0.7);
      const c = arr(0.28); white(c); hp(c, 2500); ad(c, 0.001, 0.008); mixInto(a, c, 0, 0.35);
    }
  }
  return norm(a, 0.8);
}

// ---------------- generic helpers ----------------
function dripSound() { const a = arr(0.4); osc(a, (t) => 1300 - 700 * Math.min(1, t * 9)); ad(a, 0.001, 0.04); return gain(a, 0.5); }
function clang(base, sec = 1.5, dec = 0.5) {
  const m = [[1, 1, dec], [2.76, 0.6, dec * 0.7], [5.4, 0.4, dec * 0.5], [8.93, 0.25, dec * 0.35], [13.3, 0.12, dec * 0.2]];
  return ring(sec, m.map(([r, am, d]) => [base * r, am, d]));
}
function breath(len = 1.6, hiss = 1, inhaleFirst = true, lowF = 400, highF = 2800) {
  const a = arr(len); white(a); bp(a, 1200, 0.5); lp(a, highF); hp(a, lowF);
  env(a, (t) => { const p = t / len; const inh = Math.sin(Math.PI * Math.min(1, p / 0.42)) * (p < 0.42 ? 1 : 0); const exh = p > 0.5 ? Math.sin(Math.PI * Math.min(1, (p - 0.5) / 0.5)) * 0.8 : 0; return (inhaleFirst ? inh : 0) * 0.9 + exh; });
  return gain(a, 0.9 * hiss);
}
function screamSynth(len = 1.4, pitch = 640) {
  const a = arr(len);
  osc(a, (t) => pitch * (1 + 0.35 * Math.min(1, t * 2)) * (1 + 0.025 * Math.sin(TAU * 6 * t)), 'saw', 0.6);
  const f1 = a.slice(), f2 = a.slice(); bp(f1, 900, 3); bp(f2, 2400, 4);
  const n = arr(len); white(n, 0.5); bp(n, 1800, 1);
  const o = mix(f1, gain(f2, 0.8), n); sat(o, 3); env(o, (t) => Math.min(1, t / 0.05) * Math.exp(-Math.max(0, t - len * 0.6) / 0.25));
  return norm(o, 0.85);
}

// ---------------- registry ----------------
const gens = {};
const def = (k, fn) => { gens[k] = fn; };

['concrete', 'tile', 'metal', 'wood', 'mud', 'carpet', 'grass'].forEach((s) => { for (let i = 0; i < 4; i++) def(`step_${s}_${i}`, () => { D.rseed(77 + i * 131 + s.length * 7); return footstep(s); }); });

// ---- ambience loops ----
def('rain', () => {
  D.rseed(11); const L = 10.5, a = arr(L); pink(a, 0.5); hp(a, 500); lp(a, 8000);
  const d = arr(L); impulses(d, 1400, 0.4, 0.0012); hp(d, 2500);
  const m = arr(L); white(m, 0.12); bp(m, 3600, 0.6);
  return norm(loopify(mix(a, d, m), 0.5), 0.55);
});
def('rainSoft', () => { D.rseed(12); const a = arr(8.5); pink(a, 0.5); lp(a, 1800); hp(a, 200); return norm(loopify(a, 0.5), 0.45); });
def('wind', () => {
  D.rseed(21); const a = arr(12.4); brown(a, 1); bp(a, 420, 0.6);
  env(a, (t) => 0.45 + 0.4 * Math.sin(TAU * t / 6) + 0.25 * Math.sin(TAU * t / 4 + 1.3) * Math.sin(TAU * t / 3));
  const b = arr(12.4); white(b); bp(b, 900, 2); env(b, (t) => 0.08 * (1 + Math.sin(TAU * t / 3 + 0.7)) * (1 + Math.sin(TAU * t / 6)));
  return norm(loopify(mix(a, b), 0.4), 0.5);
});
def('forest', () => {
  D.rseed(31); const L = 14.4, a = arr(L); brown(a); lp(a, 700); env(a, (t) => 0.5 + 0.3 * Math.sin(TAU * t / 7));
  const c = arr(L); // crickets
  for (let k = 0; k < 6; k++) { const f = 3900 + k * 130; const tmp = arr(L); osc(tmp, f, 'sine', 0.05); env(tmp, (t) => (Math.sin(TAU * t * (11 + k * 0.7)) > 0.3 ? 1 : 0) * (0.5 + 0.5 * Math.sin(TAU * t / (L / 3) + k))); mixInto(c, tmp); }
  const o = arr(L); // distant branch creaks
  const cr = arr(1.0); osc(cr, (t) => 300 + 200 * Math.sin(t * 9), 'saw', 0.1); lp(cr, 900); ad(cr, 0.2, 0.3); mixInto(o, cr, 5.2); mixInto(o, cr, 11.3, 0.6);
  return norm(loopify(mix(a, gain(c, 0.35), o), 0.5), 0.5);
});
def('hum', () => { const L = 2, a = arr(L); [[60, 0.5], [120, 0.35], [180, 0.15], [240, 0.12], [300, 0.05]].forEach(([f, am]) => osc(a, f, 'sine', am)); const n = arr(L); white(n, 0.03); lp(n, 2000); return norm(mix(a, n), 0.5); });
def('roomtone', () => { D.rseed(41); const a = arr(8.5); pink(a, 0.4); lp(a, 450); hp(a, 40); const b = arr(8.5); osc(b, 55, 'sine', 0.08); return norm(loopify(mix(a, b), 0.5), 0.4); });
def('ventilation', () => {
  D.rseed(42); const L = 8.5, a = arr(L); pink(a, 0.6); lp(a, 600); hp(a, 60);
  env(a, (t) => 0.7 + 0.2 * Math.sin(TAU * t / 4.25));
  const b = arr(L); white(b, 0.12); bp(b, 1700, 3); env(b, (t) => 0.5 + 0.5 * Math.sin(TAU * t * 11));
  const c = arr(L); osc(c, 47, 'sine', 0.1);
  return norm(loopify(mix(a, b, c), 0.5), 0.5);
});
def('drone', () => { const L = 10, a = arr(L); [[41, 0.5], [41.4, 0.4], [55, 0.25], [82.4, 0.12], [123, 0.05]].forEach(([f, am]) => osc(a, (t) => f * (1 + 0.003 * Math.sin(TAU * t / 5)), 'sine', am)); const n = arr(L); brown(n, 0.5); lp(n, 200); return norm(loopify(mix(a, n), 0.4), 0.5); });
def('machine', () => {
  D.rseed(43); const L = 6, a = arr(L); osc(a, 48, 'saw', 0.3); osc(a, 96.5, 'saw', 0.15); lp(a, 420);
  const p = arr(L); env(p, () => 1); osc(p, 2, 'sine', 0); const n = arr(L); white(n, 0.2); lp(n, 900); env(n, (t) => 0.6 + 0.4 * Math.sin(TAU * t * 2.5));
  return norm(loopify(mix(a, n), 0.3), 0.55);
});
def('elevatorMotor', () => {
  D.rseed(44); const L = 6.2, a = arr(L); osc(a, 52, 'saw', 0.3); osc(a, 104.5, 'saw', 0.18); osc(a, 208, 'sine', 0.06); lp(a, 700);
  const n = arr(L); white(n, 0.3); bp(n, 500, 0.8); env(n, (t) => 0.5 + 0.5 * Math.sin(TAU * t * 3.2)); impulses(n, 20, 0.15, 0.003);
  return norm(loopify(mix(a, n), 0.3), 0.6);
});
def('cableScrape', () => { D.rseed(45); const L = 5.5, a = arr(L); white(a); bp(a, 2400, 6); env(a, (t) => 0.4 + 0.6 * Math.abs(Math.sin(TAU * t * 0.7))); const b = arr(L); white(b); bp(b, 1300, 8); env(b, (t) => 0.3 + 0.3 * Math.sin(TAU * t * 1.9)); return norm(loopify(mix(a, gain(b, 0.8)), 0.3), 0.4); });
def('crtWhine', () => { const a = arr(2); osc(a, 7800, 'sine', 0.1); osc(a, 3900, 'sine', 0.04); return norm(a, 0.2); });
def('static', () => { D.rseed(46); const a = arr(3.2); white(a); hp(a, 300); env(a, (t) => 0.6 + 0.4 * Math.sin(TAU * t * 7) * Math.sin(TAU * t * 1.3)); return norm(loopify(a, 0.2), 0.5); });
def('staticBurst', () => { D.rseed(47); const a = arr(0.5); white(a); hp(a, 400); env(a, (t) => (t < 0.45 ? 1 : 0) * (rand() < 0.85 ? 1 : 0.2)); return norm(fadeEdges(a, 0.02), 0.7); });
def('tapeMotor', () => { const L = 2, a = arr(L); osc(a, 40, 'saw', 0.15); lp(a, 250); const n = arr(L); white(n, 0.08); hp(n, 2000); lp(n, 6500); return norm(mix(a, n), 0.35); });
def('tapeHiss', () => { D.rseed(48); const a = arr(4.4); white(a); hp(a, 2500); lp(a, 9000); return norm(loopify(a, 0.3), 0.15); });
def('vcr', () => { D.rseed(49); const L = 3, a = arr(L); osc(a, 60, 'saw', 0.12); lp(a, 300); const n = arr(L); white(n, 0.1); bp(n, 3000, 1.5); return norm(mix(a, n), 0.35); });
def('engineIdle', () => { const L = 2, a = arr(L); osc(a, (t) => 29 + 0.0, 'saw', 0.5); osc(a, 58, 'saw', 0.3); osc(a, 87, 'saw', 0.1); lp(a, 260); env(a, (t) => 0.75 + 0.25 * Math.sin(TAU * t * 14.5)); const n = arr(L); white(n, 0.1); lp(n, 500); return norm(mix(a, n), 0.5); });
def('wipers', () => {
  D.rseed(50); const L = 3.4, a = arr(L);
  for (const t0 of [0.2, 1.9]) { const sw = arr(0.8); white(sw); bp(sw, 1500, 0.8); env(sw, (t) => Math.sin(Math.PI * Math.min(1, t / 0.8)) * 0.6); mixInto(a, sw, t0);
    const sq = arr(0.8); osc(sq, (t) => 1900 + 700 * Math.sin(t * 10), 'sine', 0.08); env(sq, (t) => Math.sin(Math.PI * Math.min(1, t / 0.8))); mixInto(a, sq, t0); }
  return norm(a, 0.45);
});
def('droneHigh', () => { const L = 8, a = arr(L); osc(a, 3100, 'sine', 0.03); osc(a, 3115, 'sine', 0.03); osc(a, 4660, 'sine', 0.01); return norm(loopify(a, 0.3), 0.12); });

// ---- birds / crickets ----
def('birds', () => {
  D.rseed(60); const L = 16.5, a = arr(L);
  for (let k = 0; k < 22; k++) {
    const t0 = rr(0.2, L - 1.5), f0 = rr(2200, 4200), n = Math.floor(rr(2, 6)), sp = rr(0.08, 0.16);
    for (let j = 0; j < n; j++) { const c = arr(0.12); osc(c, (t) => f0 * (1 + 0.5 * Math.sin(t * 40 + k)) * (1 + 0.3 * t * 8), 'sine', 0.12); ad(c, 0.008, 0.03); mixInto(a, c, t0 + j * sp); }
  }
  const w = arr(L); pink(w, 0.2); lp(w, 500); mixInto(a, w, 0, 0.4);
  return norm(loopify(a, 0.5), 0.5);
});
def('crickets', () => { D.rseed(61); const L = 8.4, c = arr(L); for (let k = 0; k < 5; k++) { const tmp = arr(L); osc(tmp, 4100 + k * 90, 'sine', 0.08); env(tmp, (t) => (Math.sin(TAU * t * (12 + k * 0.6)) > 0.2 ? 1 : 0) * (0.6 + 0.4 * Math.sin(TAU * t / 2.1 + k))); mixInto(c, tmp); } return norm(loopify(c, 0.4), 0.3); });

// ---- one-shots ----
def('thunder', () => {
  D.rseed(70); const L = 6.2, a = arr(L); brown(a, 1);
  lpSweep(a, (t) => 700 * Math.exp(-t * 0.6) + 60);
  env(a, (t) => { const p = (t < 0.15 ? t / 0.15 : Math.exp(-(t - 0.15) / 1.6)); return p * (0.6 + 0.4 * Math.sin(t * 9) * Math.sin(t * 5.3)); });
  const k = arr(L); white(k); hp(k, 1500); env(k, (t) => Math.exp(-t * 12) * 0.25); mixInto(a, k, 0, 1);
  return norm(a, 0.8);
});
def('thunderFar', () => { D.rseed(71); const a = arr(7); brown(a); lpSweep(a, (t) => 260 * Math.exp(-t * 0.5) + 50); env(a, (t) => (t < 0.8 ? t / 0.8 : Math.exp(-(t - 0.8) / 2.2))); return norm(a, 0.6); });
for (let i = 0; i < 3; i++) {
  def(`doorCreak_${i}`, () => {
    D.rseed(80 + i); const L = 1.6 + i * 0.3, a = arr(L); const f0 = rr(180, 260);
    osc(a, (t) => f0 + 160 * Math.sin(t * rr(2.5, 4)) * (t / L) + 80 * t, 'saw', 0.4);
    bp(a, 700, 4); const n = arr(L); white(n); bp(n, 1300, 6); env(n, (t) => 0.2 * Math.abs(Math.sin(t * 7)));
    const o = mix(a, n); env(o, (t) => Math.sin(Math.PI * Math.min(1, t / L)) ** 0.7); return norm(o, 0.5);
  });
}
def('doorClose', () => { const a = arr(0.7); osc(a, (t) => 62 - 20 * t * 3, 'sine', 0.9); ad(a, 0.002, 0.09); const n = arr(0.7); white(n); lp(n, 1500); ad(n, 0.001, 0.05); mixInto(a, n, 0, 0.5); const c = arr(0.2); white(c); hp(c, 2000); ad(c, 0.001, 0.01); mixInto(a, c, 0.06, 0.4); return norm(a, 0.85); });
def('doorOpenLatch', () => { const a = arr(0.25); white(a); bp(a, 2200, 3); ad(a, 0.001, 0.015); const b = arr(0.25); osc(b, 90, 'sine', 0.6); ad(b, 0.001, 0.03); mixInto(a, b, 0.02); return norm(a, 0.6); });
def('doorLocked', () => { D.rseed(90); const a = arr(0.8); for (let i = 0; i < 5; i++) { const c = clang(rr(900, 1500), 0.25, 0.04); mixInto(a, c, i * rr(0.06, 0.12), 0.4); } return norm(a, 0.6); });
def('metalGate', () => {
  D.rseed(91); const L = 2.6, a = arr(L); osc(a, (t) => 520 + 500 * Math.sin(t * 2.2) + 120 * t, 'saw', 0.3); bp(a, 1100, 8);
  const n = arr(L); white(n); bp(n, 2300, 10); env(n, (t) => 0.3 * (0.5 + 0.5 * Math.sin(t * 13)));
  const o = mix(a, n); env(o, (t) => Math.sin(Math.PI * Math.min(1, t / L)) ** 0.6); return norm(o, 0.55);
});
def('metalCreak', () => { D.rseed(92); const L = 2.2, a = arr(L); osc(a, (t) => 330 + 260 * Math.sin(t * 2.6), 'saw', 0.3); bp(a, 800, 9); env(a, (t) => Math.sin(Math.PI * Math.min(1, t / L)) ** 0.5); lp(a, 2200); return norm(a, 0.5); });
def('gateClang', () => norm(mix(clang(310, 2.4, 0.9), gain(clang(222, 2.4, 0.7), 0.6)), 0.8));
def('clang', () => norm(clang(480, 1.4, 0.35), 0.75));
def('clangLow', () => norm(clang(160, 2, 0.6), 0.8));
def('leverClunk', () => { const a = arr(0.6); osc(a, (t) => 140 - 60 * t * 3, 'sine', 0.9); ad(a, 0.001, 0.06); const c = clang(820, 0.6, 0.12); mixInto(a, c, 0.0, 0.4); const n = arr(0.6); white(n); hp(n, 2500); ad(n, 0.001, 0.008); mixInto(a, n, 0.12, 0.4); return norm(a, 0.85); });
def('breaker', () => { const a = arr(1.1); osc(a, (t) => 80 - 40 * Math.min(1, t * 4), 'sine', 1); ad(a, 0.001, 0.12); const c = clang(1200, 0.8, 0.1); mixInto(a, c, 0, 0.3); const h = arr(1.1); osc(h, 60, 'sine', 0.4); env(h, (t) => Math.exp(-t * 2.5)); mixInto(a, h, 0.05); const n = arr(1.1); white(n); hp(n, 3000); ad(n, 0.001, 0.02); mixInto(a, n, 0, 0.5); return norm(a, 0.9); });
def('switch', () => { const a = arr(0.15); white(a); bp(a, 3000, 2); ad(a, 0.001, 0.008); const b = arr(0.15); osc(b, 1900, 'sine', 0.3); ad(b, 0.001, 0.012); mixInto(a, b, 0.008); return norm(a, 0.55); });
def('click', () => { const a = arr(0.1); white(a); hp(a, 1500); ad(a, 0.0005, 0.006); return norm(a, 0.5); });
def('paper', () => { D.rseed(93); const a = arr(0.7); white(a); bp(a, 3500, 0.7); env(a, (t) => (0.3 + 0.7 * Math.abs(Math.sin(t * 38 + Math.sin(t * 9) * 3))) * Math.sin(Math.PI * Math.min(1, t / 0.7))); return norm(a, 0.5); });
def('glassCrunch', () => { D.rseed(94); const a = arr(0.5); for (let i = 0; i < 14; i++) { const g = arr(0.06); white(g); hp(g, 3000); ad(g, 0.0005, 0.008); mixInto(a, g, rr(0, 0.35), rr(0.3, 1)); } return norm(a, 0.6); });
def('glassCrack', () => { D.rseed(95); const a = arr(1.2); for (let i = 0; i < 8; i++) { const g = arr(0.4); white(g); hp(g, 2500); ad(g, 0.0005, 0.03); mixInto(a, g, i * rr(0.01, 0.14), rr(0.4, 1)); const r = ring(0.5, [[rr(3000, 6000), 0.2, 0.1]]); mixInto(a, r, i * 0.05, 0.3); } return norm(a, 0.8); });
def('glassShatter', () => { D.rseed(96); const a = arr(2); for (let i = 0; i < 60; i++) { const g = arr(0.15); white(g); hp(g, rr(2500, 5000)); ad(g, 0.0005, 0.01); mixInto(a, g, rr(0, 1.4) ** 1.5 * 0.9, rr(0.1, 0.7)); } const b = arr(0.4); white(b); lp(b, 2500); ad(b, 0.001, 0.08); mixInto(a, b, 0); return norm(a, 0.85); });
def('drawer', () => { D.rseed(97); const a = arr(0.9); white(a); lp(a, 1500); env(a, (t) => Math.sin(Math.PI * Math.min(1, t / 0.8)) * 0.3 * (0.6 + 0.4 * Math.sin(t * 60))); const k = arr(0.9); osc(k, 85, 'sine', 0.6); ad(k, 0.001, 0.05); mixInto(a, k, 0.75); return norm(a, 0.6); });
def('cassetteInsert', () => { const a = arr(0.6); const c1 = arr(0.1); white(c1); bp(c1, 2000, 2); ad(c1, 0.001, 0.01); mixInto(a, c1, 0); const c2 = arr(0.15); osc(c2, 110, 'sine', 0.8); ad(c2, 0.001, 0.04); mixInto(a, c2, 0.2); const c3 = arr(0.1); white(c3); hp(c3, 3000); ad(c3, 0.001, 0.006); mixInto(a, c3, 0.34); return norm(a, 0.7); });
def('tapePlay', () => { const a = arr(0.4); const c = arr(0.12); white(c); bp(c, 1800, 2); ad(c, 0.001, 0.012); mixInto(a, c, 0); const m = arr(0.4); osc(m, (t) => 40 + 80 * Math.min(1, t * 4), 'saw', 0.25); lp(m, 250); env(m, (t) => Math.min(1, t * 5)); mixInto(a, m, 0.05); return norm(a, 0.5); });
def('tapeStop', () => { const a = arr(0.5); osc(a, (t) => 120 * Math.exp(-t * 7), 'saw', 0.3); lp(a, 400); env(a, (t) => Math.exp(-t * 6)); const c = arr(0.1); white(c); hp(c, 2500); ad(c, 0.001, 0.01); mixInto(a, c, 0.02, 0.5); return norm(a, 0.5); });
def('phoneRing', () => {
  const L = 3.2, a = arr(L);
  for (const t0 of [0.0, 0.5]) { const b = arr(0.4); osc(b, 1400, 'sine', 0.4); osc(b, 1560, 'sine', 0.3); env(b, (t) => (0.5 + 0.5 * Math.sin(TAU * 22 * t)) * Math.exp(-t * 1.8)); mixInto(a, b, t0); }
  return norm(a, 0.7);
});
def('phonePickup', () => { const a = arr(0.4); osc(a, 220, 'sine', 0.4); ad(a, 0.001, 0.02); const b = arr(0.4); white(b); bp(b, 1800, 1.5); ad(b, 0.001, 0.03); mixInto(a, b, 0.0, 0.5); const c = arr(0.2); white(c); lp(c, 900); ad(c, 0.04, 0.05); mixInto(a, c, 0.18, 0.4); return norm(a, 0.6); });
def('phoneDead', () => { const a = arr(1.6); osc(a, 425, 'sine', 0.3); env(a, (t) => (t < 1.5 ? 1 : 0)); return norm(fadeEdges(a, 0.03), 0.35); });
def('phoneHangup', () => { const a = arr(0.3); white(a); bp(a, 1500, 1); ad(a, 0.001, 0.02); const b = arr(0.3); osc(b, 150, 'sine', 0.7); ad(b, 0.001, 0.05); mixInto(a, b, 0.0, 0.7); return norm(a, 0.6); });
def('scream', () => screamSynth(1.5, 640));
def('screamLow', () => screamSynth(1.8, 380));
def('screamMany', () => { D.rseed(111); const a = arr(3.2); for (let i = 0; i < 12; i++) { const s = screamSynth(rr(1.4, 2.4), rr(300, 900)); mixInto(a, s, rr(0, 0.7), rr(0.25, 0.5)); } sat(a, 1.6); return norm(a, 0.85); });
for (let i = 0; i < 3; i++) {
  def(`breathScared_${i}`, () => { D.rseed(120 + i); return norm(mix(breath(rr(1.2, 1.6), 1, true), breath(rr(0.9, 1.2), 0.7, true)), 0.5); });
  def(`breathRun_${i}`, () => { D.rseed(130 + i); const a = arr(2); for (let k = 0; k < 3; k++) mixInto(a, breath(0.62, 1.1, true, 300, 3500), k * 0.62); return norm(a, 0.7); });
  def(`gasp_${i}`, () => { D.rseed(140 + i); const a = arr(0.6); white(a); bp(a, 1600, 0.6); env(a, (t) => (t < 0.35 ? Math.sin(Math.PI * t / 0.35) : 0)); return norm(a, 0.6); });
}
def('breathLow', () => { D.rseed(150); const a = arr(3.4); mixInto(a, breath(1.8, 1, true, 200, 1800), 0); mixInto(a, breath(1.5, 0.8, true, 200, 1600), 1.9); return norm(a, 0.6); });
def('heartbeat', () => { const a = arr(0.7); const b1 = arr(0.3); osc(b1, 52, 'sine', 1); ad(b1, 0.004, 0.06); mixInto(a, b1, 0.0); const b2 = arr(0.3); osc(b2, 44, 'sine', 0.7); ad(b2, 0.004, 0.05); mixInto(a, b2, 0.22); return norm(a, 0.9); });
def('bulbPop', () => { const a = arr(0.4); white(a); hp(a, 1500); ad(a, 0.0005, 0.012); const r = ring(0.4, [[3100, 0.2, 0.06]]); mixInto(a, r, 0.0, 0.5); const s = arr(0.4); white(s); hp(s, 600); env(s, (t) => 0.1 * Math.exp(-t * 14)); mixInto(a, s, 0.02); return norm(a, 0.8); });
def('lampBuzz', () => { D.rseed(160); const a = arr(1.2); osc(a, 120, 'sine', 0.3); osc(a, 240, 'sine', 0.2); osc(a, 360, 'sine', 0.1); const n = arr(1.2); white(n); hp(n, 2000); env(n, (t) => rand() < 0.1 ? 0.2 : 0.04); return norm(fadeEdges(mix(a, n), 0.02), 0.5); });
def('lightsOut', () => { const a = arr(1.2); osc(a, (t) => 220 * Math.exp(-t * 4.5) + 30, 'saw', 0.4); lp(a, 600); env(a, (t) => Math.exp(-t * 3)); const c = arr(0.5); white(c); hp(c, 1500); ad(c, 0.001, 0.02); mixInto(a, c, 0, 0.6); return norm(a, 0.8); });
def('powerUp', () => { const a = arr(3.2); osc(a, (t) => 30 + 90 * Math.min(1, t / 2.2) ** 2, 'saw', 0.4); lp(a, 500); env(a, (t) => Math.min(1, t / 1.5)); const h = arr(3.2); osc(h, 60, 'sine', 0.4); env(h, (t) => Math.min(1, t / 2)); const c = arr(3.2); osc(c, (t) => 60 + 600 * Math.min(1, t / 2.2) ** 3, 'sine', 0.06); return norm(mix(a, h, c), 0.7); });
def('powerDown', () => { const a = arr(2.6); osc(a, (t) => 120 * Math.exp(-t * 1.5) + 20, 'saw', 0.5); lp(a, 500); env(a, (t) => Math.exp(-t * 1.2)); return norm(a, 0.7); });
def('chairFall', () => { D.rseed(170); const a = arr(1.4); const t1 = arr(0.5); osc(t1, 90, 'sine', 1); ad(t1, 0.001, 0.07); mixInto(a, t1, 0); for (let i = 0; i < 4; i++) mixInto(a, clang(rr(500, 900), 0.4, 0.06), 0.1 + i * rr(0.09, 0.15), 0.3); const n = arr(1.4); white(n); lp(n, 1200); ad(n, 0.001, 0.05); mixInto(a, n, 0, 0.4); return norm(a, 0.85); });
def('pipeKnock', () => { const a = arr(1.8); for (const t0 of [0, 0.45, 0.9]) { const c = clang(250, 0.8, 0.22); lp(c, 1500); mixInto(a, c, t0, 0.8); } return norm(a, 0.7); });

// ---------------- random scares (placeholders: a recording public/assets/audio/sfx/<key>.wav replaces each one) ----------------
const squeak = (len, f0) => { const a = arr(len); osc(a, (t) => f0 * (1 + 0.18 * Math.sin(TAU * 38 * t)) * (1 - 0.15 * t / len), 'sine', 0.6); osc(a, (t) => f0 * 2.02, 'sine', 0.12); env(a, (t) => Math.sin(Math.PI * Math.min(1, t / len)) ** 0.6); return a; };
const clicks = (a, from, to, rate, f = 4500) => { const c = arr((to - from) + 0.05); impulses(c, rate, 1, 0.0006); bp(c, f, 1.2); mixInto(a, c, from, 0.9); };
def('scareRat', () => { const a = arr(2.0); clicks(a, 0, 0.55, 90); clicks(a, 0.75, 1.15, 120, 3800); mixInto(a, squeak(0.12, 4200), 0.6, 0.35); mixInto(a, squeak(0.09, 4700), 1.3, 0.3); mixInto(a, squeak(0.14, 3900), 1.48, 0.25); return norm(a, 0.6); });
def('scareRatSqueak', () => { const a = arr(1.6); for (const [t, f, l] of [[0, 4100, 0.13], [0.22, 4600, 0.08], [0.31, 4300, 0.1], [0.9, 3800, 0.18]]) mixInto(a, squeak(l, f), t, 0.6); clicks(a, 0.45, 0.8, 70, 3000); lp(a, 3500); return norm(a, 0.55); });
def('scarePipeGroan', () => { const a = arr(2.6); osc(a, (t) => 52 + 14 * Math.sin(TAU * 0.9 * t) + 6 * Math.sin(TAU * 7 * t), 'saw', 0.7); bp(a, 160, 1.4); env(a, (t) => Math.min(1, t / 0.4) * (0.6 + 0.4 * Math.sin(TAU * 11 * t)) * Math.exp(-Math.max(0, t - 1.7) / 0.3)); const k = clang(210, 0.9, 0.2); lp(k, 1200); mixInto(a, k, 1.85, 0.9); sat(a, 1.6); return norm(a, 0.75); });
def('scareDrip', () => { const a = arr(3.2); let t = 0, g = 0.4; for (let i = 0; i < 7; i++) { const d = ring(0.35, [[rr(1150, 1350), 0.6, 0.05], [rr(1900, 2300), 0.3, 0.03], [rr(420, 480), 0.25, 0.08]]); mixInto(a, d, t, g); t += rr(0.55, 0.3) - i * 0.02; g = Math.min(0.85, g + 0.07); } return norm(a, 0.6); });
def('scareTray', () => { const a = arr(1.8); const k = arr(0.4); osc(k, 120, 'sine', 1); ad(k, 0.001, 0.05); mixInto(a, k, 0, 0.6); for (let i = 0; i < 14; i++) { const h = ring(0.6, [[rr(1800, 2600), 0.5, rr(0.08, 0.2)], [rr(3600, 5200), 0.3, rr(0.05, 0.12)], [rr(6500, 8000), 0.12, 0.04]]); mixInto(a, h, rr(0, 1.0) * (i < 5 ? 0.25 : 1), rr(0.15, 0.45)); } const n = arr(1.8); white(n); hp(n, 2500); ad(n, 0.001, 0.12); mixInto(a, n, 0, 0.25); return norm(a, 0.8); });
def('scareBottle', () => { const a = arr(3.0); const r = arr(2.3); white(r); bp(r, 900, 2.5); env(r, (t) => (0.5 + 0.5 * Math.sin(TAU * (7 - 2 * t) * t)) * Math.min(1, t / 0.2) * Math.exp(-Math.max(0, t - 1.8) / 0.3)); mixInto(a, r, 0, 0.4); const rumble = arr(2.3); osc(rumble, (t) => 2900 - 300 * t, 'sine', 0.04); mixInto(a, rumble, 0, 1); mixInto(a, ring(0.6, [[2400, 0.5, 0.12], [5100, 0.3, 0.06]]), 2.25, 0.7); return norm(a, 0.6); });
def('scareChairScrape', () => { const a = arr(1.8); const s = arr(1.25); white(s); bp(s, 700, 2); env(s, (t) => (0.55 + 0.45 * Math.sign(Math.sin(TAU * (28 + 10 * t) * t))) * Math.min(1, t / 0.05) * Math.exp(-Math.max(0, t - 0.9) / 0.15)); mixInto(a, s, 0, 0.8); const h = arr(1.25); osc(h, (t) => 360 + 60 * Math.sin(TAU * 3 * t), 'saw', 0.12); bp(h, 900, 4); env(h, (t) => Math.exp(-Math.max(0, t - 0.9) / 0.15)); mixInto(a, h, 0, 1); const k = arr(0.4); osc(k, 85); ad(k, 0.001, 0.06); mixInto(a, k, 1.3, 0.6); return norm(a, 0.7); });
def('scareTypewriter', () => { const a = arr(1.9); for (const t of [0, 0.21, 0.36, 0.95, 1.5]) { const c = arr(0.12); white(c); bp(c, rr(2200, 3200), 2); ad(c, 0.0005, 0.012); const b = arr(0.12); osc(b, rr(260, 320)); ad(b, 0.001, 0.02); mixInto(c, b, 0, 0.6); mixInto(a, c, t, rr(0.6, 1)); } return norm(a, 0.6); });
def('scareFan', () => { const a = arr(5.0); const sp = (t) => (t < 1.6 ? t / 1.6 : t < 3.2 ? 1 : Math.max(0, 1 - (t - 3.2) / 1.6)); osc(a, (t) => 30 + 80 * sp(t), 'saw', 0.4); bp(a, 220, 1.2); const n = arr(5.0); white(n); lp(n, 1100); env(n, (t) => sp(t) * (0.6 + 0.4 * Math.sin(TAU * (4 + 22 * sp(t)) * t))); mixInto(a, n, 0, 0.55); const rt = arr(5.0); impulses(rt, 14, 1, 0.002); bp(rt, 1800, 2); env(rt, (t) => sp(t)); mixInto(a, rt, 0, 0.35); mixInto(a, clang(330, 0.7, 0.15), 0.05, 0.25); fadeEdges(a, 0.05); return norm(a, 0.7); });
def('scareBall', () => { const a = arr(3.2); let t = 0, d = 0.62, g = 1; for (let i = 0; i < 8; i++) { const b = arr(0.2); osc(b, (u) => 140 + 90 * Math.exp(-u * 60)); ad(b, 0.001, 0.035); const n = arr(0.2); white(n); bp(n, 800, 1); ad(n, 0.001, 0.01); mixInto(b, n, 0, 0.5); mixInto(a, b, t, g); t += d; d *= 0.72; g *= 0.8; } return norm(a, 0.7); });
def('scareDrag', () => { const a = arr(2.8); const s = arr(2.6); brown(s); white(s, 0.15); bp(s, 300, 0.9); env(s, (t) => { const ph = (t * 1.4) % 1; return (ph < 0.65 ? Math.sin(Math.PI * ph / 0.65) : 0) * Math.min(1, t / 0.1); }); mixInto(a, s, 0, 1); const g = arr(2.6); white(g); bp(g, 1700, 3); env(g, (t) => { const ph = (t * 1.4) % 1; return ph < 0.65 ? 0.25 * Math.sin(Math.PI * ph / 0.65) : 0; }); mixInto(a, g, 0, 1); return norm(a, 0.75); });
// room scares (story/roomscares.js): stand-ins until recordings are dropped into public/assets/audio/sfx/
for (let v = 0; v < 3; v++) def(`bookFall_${v}`, () => { D.rseed(300 + v * 7); const a = arr(0.9); // a book lands flat: a dull slap, the pages flutter shut
  const k = arr(0.3); osc(k, (u) => rr(95, 125) - 40 * Math.min(1, u * 12), 'sine', 1); ad(k, 0.001, 0.05); mixInto(a, k, 0, 0.8);
  const n = arr(0.3); white(n); bp(n, rr(700, 1100), 1.1); ad(n, 0.001, 0.035); mixInto(a, n, 0, 0.9);
  const f = arr(0.35); white(f); hp(f, 2600); ad(f, 0.01, 0.09); mixInto(a, f, 0.03, 0.25);
  if (v !== 1) { const b = arr(0.2); white(b); bp(b, rr(500, 800), 1.3); ad(b, 0.001, 0.02); mixInto(a, b, rr(0.12, 0.2), 0.35); } // a small second tip-over
  return norm(a, 0.85); });
def('fallBox_0', () => { D.rseed(320); const a = arr(1.4); const k = arr(0.4); osc(k, (u) => 78 - 25 * Math.min(1, u * 8), 'sine', 1); ad(k, 0.001, 0.09); mixInto(a, k, 0, 1);
  const n = arr(0.5); white(n); lp(n, 900); ad(n, 0.001, 0.1); mixInto(a, n, 0, 0.8);
  for (let i = 0; i < 6; i++) mixInto(a, clang(rr(900, 1700), 0.25, 0.03), 0.04 + rr(0, 0.35), 0.12); // whatever is inside rattles
  return norm(a, 0.85); });
for (let v = 0; v < 2; v++) def(`doorSlam_${v}`, () => { D.rseed(340 + v * 11); const a = arr(2.2); // a door slammed hard: the boom, the latch, the frame rattling
  const k = arr(0.7); osc(k, (u) => rr(52, 62) - 18 * Math.min(1, u * 5), 'sine', 1); ad(k, 0.001, 0.2); mixInto(a, k, 0, 1);
  const n = arr(0.6); white(n); lp(n, 1600); ad(n, 0.001, 0.12); mixInto(a, n, 0, 0.9);
  const c = arr(0.15); white(c); hp(c, 2400); ad(c, 0.001, 0.012); mixInto(a, c, 0.012, 0.6);
  mixInto(a, ring(1.4, [[rr(170, 230), 0.5, 0.35], [rr(390, 470), 0.3, 0.22], [rr(900, 1150), 0.12, 0.1]]), 0.01, 0.35);
  for (let i = 0; i < 5; i++) mixInto(a, clang(rr(1200, 2200), 0.2, 0.02), 0.08 + i * rr(0.05, 0.09), 0.08 * (5 - i) / 5);
  return norm(a, 0.95); });
def('scareKnock3', () => { const a = arr(2.6); for (const t of [0, 0.62, 1.24]) { const k = arr(0.35); osc(k, (u) => 95 + 40 * Math.exp(-u * 50)); ad(k, 0.001, 0.07); const n = arr(0.35); white(n); bp(n, 650, 1.4); ad(n, 0.001, 0.04); mixInto(k, n, 0, 0.8); mixInto(a, k, t, 0.9); } return norm(a, 0.75); });
def('scareMetalDoor', () => { const a = arr(3.0); const b = arr(1.2); osc(b, (t) => 48 + 30 * Math.exp(-t * 8)); ad(b, 0.002, 0.35); mixInto(a, b, 0, 1); mixInto(a, clang(140, 2.6, 0.9), 0, 0.5); mixInto(a, clang(410, 1.4, 0.3), 0.01, 0.2); const n = arr(0.5); white(n); lp(n, 900); ad(n, 0.001, 0.08); mixInto(a, n, 0, 0.6); lp(a, 2500); return norm(a, 0.8); });
def('scareRelay', () => { const a = arr(3.4); const k = arr(0.3); white(k); bp(k, 1500, 1.5); ad(k, 0.0005, 0.02); osc(k, 70, 'square', 0.3); mixInto(a, k, 0, 0.9); const h = arr(2.9); osc(h, (t) => 60 * Math.min(1, 0.4 + t), 'saw', 0.5); osc(h, 120, 'sine', 0.2); bp(h, 240, 1.5); env(h, (t) => Math.min(1, t / 0.5) * Math.exp(-Math.max(0, t - 1.8) / 0.25) * (0.8 + 0.2 * Math.sin(TAU * 9 * t))); mixInto(a, h, 0.1, 0.8); mixInto(a, k, 2.4, 0.6); return norm(a, 0.7); });
def('wheelchair', () => { D.rseed(180); const L = 3.4, a = arr(L); white(a); bp(a, 500, 0.9); env(a, (t) => (0.5 + 0.5 * Math.sin(TAU * t * 6.2)) * Math.sin(Math.PI * Math.min(1, t / L)) * 0.5); const r = arr(L); osc(r, (t) => 3400 + 200 * Math.sin(t * 1.3), 'sine', 0.03); env(r, (t) => Math.sin(Math.PI * Math.min(1, t / L))); const sq = arr(L); impulses(sq, 8, 0.4, 0.004); hp(sq, 800); return norm(mix(a, r, sq), 0.45); });
def('bedCreak', () => { D.rseed(181); const a = arr(1.1); osc(a, (t) => 240 + 120 * Math.sin(t * 12) + 90 * t, 'saw', 0.25); bp(a, 600, 6); env(a, (t) => Math.sin(Math.PI * Math.min(1, t / 1.1))); return norm(a, 0.4); });
def('concrete', () => { D.rseed(182); const a = arr(3); brown(a); lp(a, 400); env(a, (t) => Math.min(1, t / 0.2) * Math.exp(-t / 1.1)); for (let i = 0; i < 30; i++) { const g = arr(0.1); white(g); lp(g, rr(900, 2400)); ad(g, 0.001, 0.012); mixInto(a, g, rr(0.1, 2.2), rr(0.1, 0.5)); } return norm(a, 0.8); });
def('electric', () => { D.rseed(183); const a = arr(1.5); impulses(a, 120, 0.9, 0.0008); hp(a, 1200); env(a, (t) => (rand() < 0.6 ? 1 : 0.15) * Math.exp(-t * 0.8)); osc(a, 120, 'sine', 0.1); return norm(a, 0.6); });
def('pulse', () => { const a = arr(1.6); osc(a, (t) => 48 * Math.exp(-t * 1.6) + 22, 'sine', 1); env(a, (t) => (t < 0.01 ? t / 0.01 : Math.exp(-t * 2.6))); const n = arr(1.6); brown(n); lp(n, 200); env(n, (t) => Math.exp(-t * 3)); return norm(mix(a, n), 0.9); });
def('stinger', () => { D.rseed(190); const a = arr(2.2); [[233, 0.3], [247, 0.3], [349, 0.2], [370, 0.2], [466, 0.15]].forEach(([f, am]) => osc(a, (t) => f * (1 - 0.15 * t), 'saw', am)); lp(a, 2600); const n = arr(2.2); white(n); hp(n, 800); env(n, (t) => 0.4); const o = mix(a, n); env(o, (t) => (t < 0.02 ? t / 0.02 : Math.exp(-(t - 0.02) / 0.5))); sat(o, 2); return norm(o, 0.95); });
def('stingerSoft', () => { const a = arr(1.2); [[233, 0.3], [349, 0.2], [466, 0.1]].forEach(([f, am]) => osc(a, f, 'saw', am)); lp(a, 1200); env(a, (t) => Math.exp(-t * 3.5)); return norm(a, 0.6); });
def('throwHit', () => { D.rseed(195); const a = arr(1.0); for (let i = 0; i < 6; i++) { const c = clang(rr(900, 2400), 0.2, 0.025); mixInto(a, c, i * i * 0.025 + i * 0.03, 0.5 / (1 + i * 0.4)); } return norm(a, 0.7); });
def('flashlightClick', () => { const a = arr(0.12); white(a); bp(a, 2600, 2); ad(a, 0.0005, 0.007); const b = arr(0.12); osc(b, 1500, 'sine', 0.3); ad(b, 0.0005, 0.01); mixInto(a, b, 0.005); return norm(a, 0.5); });
def('keycard', () => { const a = arr(0.6); const b1 = arr(0.15); osc(b1, 1200, 'sine', 0.5); ad(b1, 0.002, 0.05); mixInto(a, b1, 0.0); const b2 = arr(0.15); osc(b2, 1800, 'sine', 0.5); ad(b2, 0.002, 0.06); mixInto(a, b2, 0.18); return norm(a, 0.5); });
def('denied', () => { const a = arr(0.5); osc(a, 220, 'square', 0.2); lp(a, 1200); env(a, (t) => (t < 0.4 ? 1 : 0)); return norm(fadeEdges(a, 0.01), 0.4); });
def('eleDing', () => { const a = ring(1.6, [[880, 0.6, 0.5], [1760, 0.2, 0.3]]); const b = ring(1.6, [[660, 0.6, 0.6]]); const o = arr(1.8); mixInto(o, a, 0); mixInto(o, b, 0.45); return norm(o, 0.5); });
def('eleStart', () => { const a = arr(1.0); osc(a, (t) => 70 - 30 * t, 'sine', 0.8); ad(a, 0.002, 0.2); const c = clang(260, 1, 0.25); mixInto(a, c, 0, 0.3); const n = arr(1); white(n); lp(n, 600); ad(n, 0.01, 0.2); mixInto(a, n, 0.0, 0.4); return norm(a, 0.8); });
def('eleStop', () => { const a = arr(1.2); osc(a, (t) => 50 + 30 * Math.exp(-t * 6), 'sine', 0.9); ad(a, 0.002, 0.25); const c = clang(200, 1.2, 0.4); mixInto(a, c, 0.05, 0.35); return norm(a, 0.85); });
def('eleDoor', () => { D.rseed(200); const L = 3.2, a = arr(L); white(a); bp(a, 380, 1.5); env(a, (t) => Math.sin(Math.PI * Math.min(1, t / L)) * 0.5 * (0.6 + 0.4 * Math.sin(t * 28))); const m = arr(L); osc(m, 85, 'saw', 0.2); lp(m, 300); env(m, (t) => Math.sin(Math.PI * Math.min(1, t / L))); const sq = arr(L); osc(sq, (t) => 800 + 400 * Math.sin(t * 3), 'sine', 0.04); env(sq, (t) => Math.sin(Math.PI * Math.min(1, t / L))); return norm(mix(a, m, sq), 0.6); });
def('engineStart', () => {
  const L = 3, a = arr(L); const st = arr(1.4); osc(st, (t) => 90 + 40 * t, 'saw', 0.4); lp(st, 800); env(st, (t) => 0.5 + 0.5 * Math.sin(TAU * t * 9)); mixInto(a, st, 0);
  const e = arr(L); osc(e, (t) => 22 + 7 * Math.min(1, t / 0.6), 'saw', 0.5); osc(e, (t) => 44 + 14 * Math.min(1, t / 0.6), 'saw', 0.3); lp(e, 300); env(e, (t) => Math.min(1, t / 0.2)); mixInto(a, e, 1.3);
  return norm(a, 0.8);
});
def('engineOff', () => { const a = arr(1.2); osc(a, (t) => 30 * Math.exp(-t * 3) + 6, 'saw', 0.5); osc(a, (t) => 60 * Math.exp(-t * 3) + 12, 'saw', 0.3); lp(a, 260); env(a, (t) => Math.exp(-t * 2.2)); const c = arr(0.3); osc(c, 80, 'sine', 0.6); ad(c, 0.001, 0.05); mixInto(a, c, 0.5); return norm(a, 0.8); });
def('carDoor', () => { const a = arr(0.7); osc(a, (t) => 70 - 20 * t * 4, 'sine', 0.9); ad(a, 0.001, 0.08); const n = arr(0.7); white(n); lp(n, 1800); ad(n, 0.001, 0.04); mixInto(a, n, 0, 0.6); const c = clang(1100, 0.5, 0.06); mixInto(a, c, 0.03, 0.25); return norm(a, 0.85); });
def('seatbelt', () => { const a = arr(0.5); white(a); bp(a, 2200, 2); env(a, (t) => Math.sin(Math.PI * Math.min(1, t / 0.35)) * 0.4); const c = clang(1600, 0.2, 0.02); mixInto(a, c, 0.38, 0.3); return norm(a, 0.5); });
def('chime', () => { const a = ring(2.2, [[1046, 0.5, 0.6], [1568, 0.25, 0.5], [2093, 0.1, 0.3]]); return norm(a, 0.5); });
def('rattle', () => { D.rseed(210); const a = arr(0.9); for (let i = 0; i < 9; i++) { const c = clang(rr(600, 1800), 0.15, 0.02); mixInto(a, c, rr(0, 0.7), rr(0.2, 0.5)); } return norm(a, 0.5); });
def('footRunExtra', () => { const a = arr(0.2); white(a); lp(a, 3000); ad(a, 0.001, 0.02); return norm(a, 0.3); });
def('whisperEcho', () => { D.rseed(220); const L = 3.2, a = arr(L); white(a); bp(a, 2300, 1.2); const m = arr(L); white(m); bp(m, 1100, 1.5); const o = mix(a, gain(m, 0.7)); env(o, (t) => { const s = Math.max(0, Math.sin(TAU * (t * 3.1 + Math.sin(t * 1.7)))); return s * s * Math.sin(Math.PI * Math.min(1, t / L)); }); return norm(o, 0.5); });
def('voiceMurmur', () => { D.rseed(221); const L = 1.5, a = arr(L); osc(a, (t) => 150 + 20 * Math.sin(t * 7), 'saw', 0.3); bp(a, 700, 2); env(a, (t) => 0.5 + 0.5 * Math.sin(TAU * t * 4)); return norm(a, 0.06); });
def('clockTick', () => { const L = 2, a = arr(L); const t1 = arr(0.1); white(t1); bp(t1, 3000, 3); ad(t1, 0.0005, 0.006); mixInto(a, t1, 0.0, 1); const t2 = arr(0.1); white(t2); bp(t2, 2300, 3); ad(t2, 0.0005, 0.006); mixInto(a, t2, 1.0, 0.7); return norm(a, 0.5); });
def('siren', () => { const L = 4, a = arr(L); osc(a, (t) => 520 + 330 * (0.5 - 0.5 * Math.cos(TAU * t / 4)), 'saw', 0.5); lp(a, 2000); sat(a, 1.4); return norm(loopify(a, 0.01), 0.55); });
def('scrapeStone', () => { D.rseed(230); const a = arr(2.5); white(a); lp(a, 900); env(a, (t) => Math.sin(Math.PI * Math.min(1, t / 2.5)) * (0.5 + 0.5 * Math.abs(Math.sin(t * 17)))); return norm(a, 0.5); });
def('sparkle', () => { D.rseed(231); const a = arr(1.4); for (let i = 0; i < 6; i++) mixInto(a, ring(0.6, [[rr(2000, 5000), 0.3, 0.1]]), i * 0.05, 0.4); return norm(a, 0.4); });
def('curtain', () => { D.rseed(232); const a = arr(0.8); white(a); bp(a, 1800, 0.5); env(a, (t) => Math.sin(Math.PI * Math.min(1, t / 0.8)) * 0.3); return norm(a, 0.4); });
def('stairs', () => { D.rseed(233); const a = arr(0.5); for (let i = 0; i < 3; i++) mixInto(a, footstep('concrete'), i * 0.18, 0.7); return norm(a, 0.7); });

// radio music — simple wistful instrumental (original), through a radio filter
def('radioMusic', () => {
  const beat = 2.4, chords = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]];
  const L = beat * chords.length * 2, a = arr(L);
  for (let c = 0; c < chords.length * 2; c++) {
    const ch = chords[c % chords.length];
    ch.forEach((m, k) => { const n = arr(2.6); osc(n, midi(m + 12), 'sine', 0.25); osc(n, midi(m + 12) * 2.01, 'sine', 0.06); ad(n, 0.01, 0.9); mixInto(a, n, c * beat + k * 0.3, 0.7); });
    const bass = arr(2.4); osc(bass, midi(ch[0] - 12), 'sine', 0.4); ad(bass, 0.02, 0.7); mixInto(a, bass, c * beat, 0.6);
    const mel = arr(1.6); osc(mel, midi(ch[2] + 24 + (c % 3 === 0 ? 2 : 0)), 'tri', 0.15); ad(mel, 0.03, 0.4); mixInto(a, mel, c * beat + 1.2, 0.6);
  }
  bp(a, 1400, 0.35); const n = arr(L); white(n, 0.015); mixInto(a, n);
  return norm(loopify(a, 0.5), 0.5);
});
// Elizabeth's lullaby: a wordless hummed melody (original, loosely cradle-song shaped), female register
def('lullaby', () => {
  const n = (m, b) => [m, b];
  const mel = [n(71, 0.5), n(71, 0.5), n(74, 1), n(71, 0.5), n(71, 0.5), n(74, 1), n(71, 0.5), n(74, 0.5), n(79, 1), n(78, 1.5), n(76, 0.5), n(76, 1),
    n(72, 0.5), n(74, 0.5), n(76, 1), n(72, 0.5), n(74, 0.5), n(76, 1), n(72, 0.5), n(76, 0.5), n(81, 1), n(79, 1.5), n(78, 0.5), n(74, 1),
    n(71, 0.5), n(74, 0.5), n(79, 1), n(76, 0.5), n(74, 0.5), n(71, 1), n(69, 0.5), n(72, 0.5), n(71, 2)];
  const beat = 1.05; let total = 0; mel.forEach(([, b]) => (total += b * beat)); const a = arr(total + 1.6); let t0 = 0;
  for (const [m, b] of mel) {
    const d = b * beat, nn = arr(d + 0.5), f = midi(m);
    osc(nn, (t) => f * (1 + 0.012 * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 2.5)), 'sine', 0.5);
    osc(nn, (t) => f * 2 * (1 + 0.012 * Math.sin(TAU * 5.2 * t)), 'sine', 0.22);
    osc(nn, (t) => f * 3 * (1 + 0.012 * Math.sin(TAU * 5.2 * t)), 'sine', 0.1);
    osc(nn, (t) => f * 4, 'sine', 0.03);
    const br = arr(d + 0.5); white(br, 0.05); bp(br, 1800, 1);
    mixInto(nn, br); env(nn, (t) => Math.min(1, t / 0.12) * (t < d ? 1 : Math.exp(-(t - d) / 0.15)));
    mixInto(a, nn, t0, 0.8); t0 += d;
  }
  lp(a, 3200); return norm(a, 0.6);
});

// ---------------- impulse responses (for ConvolverNode) ----------------
export function makeIR(ctxRate, dur, damp = 0.5, early = [], stereo = true) {
  const len = Math.floor(ctxRate * dur), chs = stereo ? 2 : 1, out = [];
  for (let c = 0; c < chs; c++) {
    D.rseed(5000 + c * 17 + Math.floor(dur * 100));
    const a = new Float32Array(len); let y = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctxRate, e = Math.exp(-t * (6.9 / dur)), k = Math.max(0.04, 1 - damp * (0.25 + t * 1.6)); // progressive damping
      y += k * ((rand() * 2 - 1) * e - y); a[i] = y;
    }
    for (const [tm, am] of early) { const i = Math.floor(tm * ctxRate * (1 + (c ? 0.07 : 0))); if (i < len) a[i] += am * (c ? -1 : 1); }
    let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(a[i])); for (let i = 0; i < len; i++) a[i] *= 0.9 / m;
    out.push(a);
  }
  return out;
}
export const IRS = {
  corridor: [1.9, 0.5, [[0.012, 0.8], [0.027, 0.6], [0.045, 0.45]]],
  tile: [2.6, 0.35, [[0.008, 0.9], [0.02, 0.7], [0.036, 0.6], [0.05, 0.4]]],
  small: [0.5, 0.55, [[0.004, 0.8], [0.01, 0.6]]],
  elevator: [0.7, 0.2, [[0.003, 0.9], [0.007, 0.8], [0.013, 0.7], [0.021, 0.5]]],
  lab: [3.4, 0.45, [[0.02, 0.6], [0.05, 0.5], [0.09, 0.4]]],
  forest: [1.3, 0.8, [[0.06, 0.4], [0.14, 0.3]]],
  car: [0.18, 0.6, [[0.002, 0.7], [0.005, 0.5]]],
  room: [0.55, 0.55, [[0.006, 0.7], [0.012, 0.5]]],
  child: [0.4, 0.7, [[0.005, 0.6]]],
  outdoor: [0.9, 0.9, [[0.08, 0.3]]],
  dry: [0.12, 0.8, []],
};

// ---------------- public API ----------------
const cache = {};
export function has(key) { return !!gens[key]; }
export function generate(key) {
  if (!gens[key]) { console.warn('no synth for', key); return null; }
  if (!cache[key]) { D.rseed(key.split('').reduce((a, c) => a * 33 + c.charCodeAt(0), 5381)); cache[key] = gens[key](); }
  return cache[key];
}
export const keys = () => Object.keys(gens);
