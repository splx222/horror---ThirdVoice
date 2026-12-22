// Spatial audio engine: HRTF PannerNode per 3D source, raycast occlusion -> low-pass, zone reverb (ConvolverNode),
// separate music / voice / effects buses, master compressor. All SFX are synthesised (see synth.js).
import * as THREE from 'three';
import * as SYN from './synth.js';
import VOICE_DATA from '../data/voice-lines.json';
import SFX_GAIN from '../data/sfx-gain.json'; // extra playback gain for recordings that could not be raised to their level without distortion (tools/e2e/sfxbuild.mjs)
import AUDIO_FILES from 'virtual:audio-files'; // every file under public/assets/audio, listed at build/dev time (no 404 probing)

const BASE = import.meta.env.BASE_URL || '/';
// '<kind>/<name>' -> the file's path, e.g. 'sfx/rain' -> 'sfx/ambience/rain.wav'. Files are sorted into subfolders
// (tools/split-folders.mjs keeps every folder under 25 MB), so only the kind and the name count. When a name exists more
// than once, a file nearer the top wins (one just dropped into voice/ or sfx/ replaces the sorted one), then wav > mp3 > ogg.
const FILES = {};
{ const rank = { wav: 0, mp3: 1, ogg: 2 }, depth = (f) => f.split('/').length, score = (f) => depth(f) * 10 + rank[f.split('.').pop().toLowerCase()];
  for (const f of AUDIO_FILES) { const m = f.match(/^([^/]+)\/(?:.*\/)?([^/]+)\.(wav|mp3|ogg)$/i); if (!m) continue; const k = m[1] + '/' + m[2]; if (!FILES[k] || score(f) < score(FILES[k])) FILES[k] = f; } }
// file:// launch (double-clicked index.html): the audio is embedded in standalone/audio-pack.js (fetch is blocked there)
function packBytes(rel) {
  const pack = window.__TV_AUDIO; if (!pack) return null; const b64 = pack[rel]; if (!b64) return null;
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  delete pack[rel]; return u.buffer; // decoded once, then dropped from the pack
}
async function fileBytes(rel) {
  const pb = packBytes(rel); if (pb) return pb;
  if (location.protocol === 'file:') return null;
  const r = await fetch(`${BASE}assets/audio/${rel}`); if (!r.ok) return null;
  if ((r.headers.get('content-type') || '').includes('text/html')) return null;
  return r.arrayBuffer();
}
export const hasFile = (k) => !!FILES[k];
export const VOICE = new Map(VOICE_DATA.lines.map((l) => [l.id, l]));
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpQ = new THREE.Quaternion();

export function estDuration(text) { return Math.max(1.4, text.length / 13.5 + 0.5); }

function curve(amount) { const n = 256, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i * 2) / n - 1; c[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x)); } return c; }

class Handle {
  constructor(engine, o) {
    this.e = engine; this.o = o; this.nodes = []; this.srcs = []; this.pos = null; this.dead = false; this.occT = 0;
    this.baseLP = o.lp || 20000; this.userVol = o.vol ?? 1; this.occGain = 1; this.occLP = 20000;
    this.ended = new Promise((r) => (this._resolve = r));
  }
  get playing() { return !this.dead; }
  setVol(v, tc = 0.08) { this.userVol = v; if (this.pre) this.pre.gain.setTargetAtTime(v * (this.gm || 1), this.e.ctx.currentTime, tc); }
  fadeTo(v, sec) { this.userVol = v; if (this.pre) { const t = this.e.ctx.currentTime; this.pre.gain.cancelScheduledValues(t); this.pre.gain.setValueAtTime(this.pre.gain.value, t); this.pre.gain.linearRampToValueAtTime(v * (this.gm || 1), t + Math.max(0.01, sec)); } }
  setRate(r, tc = 0.1) { for (const s of this.srcs) if (s.playbackRate) s.playbackRate.setTargetAtTime(r, this.e.ctx.currentTime, tc); }
  setLP(f) { this.baseLP = f; if (!this.pos && this.lpf) this.lpf.frequency.setTargetAtTime(f, this.e.ctx.currentTime, 0.4); }
  setPos(p) { this.pos = p; }
  stop(fade = 0.08) {
    if (this.dead) return; this.dead = true;
    const t = this.e.ctx.currentTime;
    try { this.pre.gain.cancelScheduledValues(t); this.pre.gain.setValueAtTime(this.pre.gain.value, t); this.pre.gain.linearRampToValueAtTime(0, t + fade); } catch (e) {}
    for (const s of this.srcs) { try { s.stop(t + fade + 0.02); } catch (e) {} }
    setTimeout(() => this._cleanup(), (fade + 0.3) * 1000);
    this._resolve();
  }
  _cleanup() { this.dead = true; for (const n of this.nodes) { try { n.disconnect(); } catch (e) {} } this.e.handles.delete(this); this._resolve(); }
  worldPos(out) {
    const p = this.pos; if (!p) return null;
    if (typeof p === 'function') return out.copy(p());
    if (p.isObject3D) return p.getWorldPosition(out);
    return out.copy(p);
  }
}

export class AudioEngine {
  constructor() {
    this.ctx = null; this.handles = new Set(); this.bufCache = {}; this.voiceCache = new Map(); this.voiceLoading = new Map(); this.samples = {}; this.sampleFam = {}; this.samplesReady = Promise.resolve();
    this.vol = { master: 0.8, music: 0.8, voice: 1, sfx: 1 };
    try { Object.assign(this.vol, JSON.parse(localStorage.getItem('tv_vol') || '{}')); } catch (e) {}
    this.occluder = null; this.amb = {}; this.reverbKey = null; this.revSel = 0; this.lastStep = {};
    this.listenerPos = new THREE.Vector3(); this.listenerFwd = new THREE.Vector3(0, 0, -1);
    this.subs = null; this.t = 0; this.speaking = 0;
  }

  async start() {
    if (this.ctx) { if (this.ctx.state !== 'running') await this.ctx.resume(); return; }
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }));
    this.mixN = ctx.createGain();
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -16; this.comp.knee.value = 18; this.comp.ratio.value = 6; this.comp.attack.value = 0.004; this.comp.release.value = 0.22;
    this.masterN = ctx.createGain();
    this.mixN.connect(this.comp); this.comp.connect(this.masterN); this.masterN.connect(ctx.destination);
    this.bus = {};
    for (const k of ['sfx', 'voice', 'music']) { const g = ctx.createGain(); g.connect(this.mixN); this.bus[k] = g; }
    this.bus.amb = ctx.createGain(); this.bus.amb.connect(this.bus.sfx);
    // reverb: one convolver per room type, its impulse response set once (setting a ConvolverNode's buffer blocks the main
    // thread for 20-50 ms, which used to happen on every zone change); a zone change only crossfades their output gains
    this.revIn = ctx.createGain(); this.revIn.gain.value = 1;
    this.convMap = {}; this.revCur = null;
    this.irBuf = {};
    this.applyVolumes();
    this.setReverb('room', 0);
    this.samplesReady = this.loadSamples();
    if (ctx.state !== 'running') await ctx.resume();
  }

  applyVolumes() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.masterN.gain.setTargetAtTime(this.vol.master, t, 0.05);
    this.bus.music.gain.setTargetAtTime(this.vol.music, t, 0.05);
    this.bus.voice.gain.setTargetAtTime(this.vol.voice * 1.25, t, 0.05);
    this.bus.sfx.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
  }
  setVolume(name, v) { this.vol[name] = v; this.applyVolumes(); try { localStorage.setItem('tv_vol', JSON.stringify(this.vol)); } catch (e) {} }

  // ---------- buffers ----------
  getBuf(key) {
    if (this.bufCache[key]) return this.bufCache[key];
    // a real recording in public/assets/audio/sfx/<key>.* replaces the synthesized sound
    const smp = this.samples[key] || this._variantSample(key); if (smp) return smp;
    const data = SYN.generate(key); if (!data) return null;
    const b = this.ctx.createBuffer(1, data.length, 22050); b.copyToChannel(data, 0); this.bufCache[key] = b; return b;
  }
  preload(keys) { for (const k of keys) this.getBuf(k); }
  // synthesize, a few at a time in idle moments, every sound that has no recording, so none is generated mid-game
  async warmSynth() { await this.samplesReady; for (const k of SYN.keys()) { if (this.samples[k] || this.bufCache[k] || this._variantSample(k)) continue; this.getBuf(k); await new Promise((r) => setTimeout(r, 20)); } }
  // step_tile_3 missing but step_tile_0/1 present -> reuse one of those (the game adds random pitch)
  _variantSample(key) {
    const m = key.match(/^(.*)_(\d+)$/); if (!m) return null;
    const fam = this.sampleFam[m[1]]; if (!fam || !fam.length) return null; return fam[+m[2] % fam.length];
  }
  async loadSamples() {
    const keys = Object.keys(FILES).filter((k) => k.startsWith('sfx/'));
    await Promise.all(keys.map(async (k) => {
      try {
        const ab = await fileBytes(FILES[k]); if (!ab) return; const b = await this.ctx.decodeAudioData(ab); const name = k.slice(4);
        this.samples[name] = b; const m = name.match(/^(.*)_(\d+)$/); if (m) (this.sampleFam[m[1]] ||= []).push(b);
      } catch (e) { console.warn('sound file could not be decoded:', k, e); }
    }));
    for (const k of Object.keys(this.samples)) delete this.bufCache[k]; // synthesized copies made before the files arrived
  }

  // ---------- reverb ----------
  getIR(key) {
    if (this.irBuf[key]) return this.irBuf[key];
    const [dur, damp, early] = SYN.IRS[key] || SYN.IRS.room; const rate = this.ctx.sampleRate;
    const ch = SYN.makeIR(rate, dur, damp, early, true);
    const b = this.ctx.createBuffer(2, ch[0].length, rate); b.copyToChannel(ch[0], 0); b.copyToChannel(ch[1], 1); this.irBuf[key] = b; return b;
  }
  _conv(key) {
    let c = this.convMap[key]; if (c) return c;
    const ctx = this.ctx, cv = ctx.createConvolver(); cv.normalize = true; cv.buffer = this.getIR(key); const o = ctx.createGain(); o.gain.value = 0; cv.connect(o); o.connect(this.mixN);
    c = this.convMap[key] = { c: cv, o, on: false, off: 0 }; return c;
  }
  // every room type's convolver made in idle moments (the opening), so no zone change ever builds one
  async warmReverbs() { if (!this.ctx) return; for (const k of Object.keys(SYN.IRS)) { if (!this.convMap[k]) { this._conv(k); await new Promise((r) => setTimeout(r, 60)); } } }
  setReverb(key, wet = 0.5, fade = 1.0) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    if (key !== this.reverbKey) {
      const cur = this.revCur, nx = this._conv(key);
      if (cur) {
        cur.o.gain.cancelScheduledValues(t); cur.o.gain.setValueAtTime(cur.o.gain.value, t); cur.o.gain.linearRampToValueAtTime(0, t + fade);
        const tok = cur.off = (cur.off || 0) + 1; setTimeout(() => { if (cur.off === tok && cur !== this.revCur && cur.on) { try { this.revIn.disconnect(cur.c); } catch (e) {} cur.on = false; } }, (fade + 0.2) * 1000); // idle convolvers cost audio-thread time
      }
      if (!nx.on) { this.revIn.connect(nx.c); nx.on = true; } nx.off = (nx.off || 0) + 1;
      nx.o.gain.cancelScheduledValues(t); nx.o.gain.setValueAtTime(nx.o.gain.value, t); nx.o.gain.linearRampToValueAtTime(wet, t + fade);
      this.revCur = nx; this.reverbKey = key;
    } else if (this.revCur) { this.revCur.o.gain.setTargetAtTime(wet, t, 0.3); }
  }

  // ---------- core chain ----------
  _chain(input, o, preNodes = []) {
    const ctx = this.ctx, h = new Handle(this, o);
    h.pre = ctx.createGain(); h.pre.gain.value = o.fadeIn ? 0 : (o.vol ?? 1);
    h.occG = ctx.createGain(); h.lpf = ctx.createBiquadFilter(); h.lpf.type = 'lowpass'; h.lpf.frequency.value = o.lp || 20000; h.lpf.Q.value = 0.5;
    input.connect(h.pre); h.pre.connect(h.occG); h.occG.connect(h.lpf);
    h.nodes.push(h.pre, h.occG, h.lpf, ...preNodes);
    let out = h.lpf;
    if (o.pos) {
      h.pos = o.pos;
      const p = (h.panner = ctx.createPanner());
      p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = o.ref ?? 1.6; p.rolloffFactor = o.rolloff ?? 1.35; p.maxDistance = o.max ?? 90;
      p.coneInnerAngle = 360; p.coneOuterAngle = 360;
      const v = h.worldPos(tmpV); if (v) { p.positionX.value = v.x; p.positionY.value = v.y; p.positionZ.value = v.z; }
      out.connect(p); out = p; h.nodes.push(p);
    } else if (o.pan) {
      const sp = ctx.createStereoPanner(); sp.pan.value = o.pan; out.connect(sp); out = sp; h.nodes.push(sp);
    }
    const bus = this.bus[o.bus || 'sfx'];
    out.connect(bus);
    const send = o.reverb ?? (o.pos ? 0.35 : 0.12);
    if (send > 0) { h.send = ctx.createGain(); h.send.gain.value = send; h.lpf.connect(h.send); h.send.connect(this.revIn); h.nodes.push(h.send); }
    if (o.fadeIn) { const t = ctx.currentTime; h.pre.gain.setValueAtTime(0, t); h.pre.gain.linearRampToValueAtTime(o.vol ?? 1, t + o.fadeIn); }
    this.handles.add(h);
    return h;
  }

  play(key, o = {}) {
    if (!this.ctx) return null;
    const buf = typeof key === 'string' ? this.getBuf(key) : key; if (!buf) return null;
    const gm = typeof key === 'string' && SFX_GAIN[key] && buf === (this.samples[key] || null) ? SFX_GAIN[key] : 1;
    if (gm !== 1) o = { ...o, vol: (o.vol ?? 1) * gm };
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = !!o.loop;
    const rnd = o.rand ?? 0; src.playbackRate.value = (o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * rnd);
    const h = this._chain(src, o); h.gm = gm; h.userVol /= gm; h.srcs.push(src); h.nodes.push(src);
    src.onended = () => { if (!o.loop) h._cleanup(); };
    const when = this.ctx.currentTime + (o.delay || 0);
    if (o.loop) src.loopStart = 0;
    src.start(when, o.offset || 0);
    h.duration = buf.duration / src.playbackRate.value;
    this._occNow(h);
    return h;
  }

  // one-shot with random variant: sfxv('doorCreak', 3, {...})
  variant(base, n, o = {}) { return this.play(`${base}_${Math.floor(Math.random() * n)}`, { rand: 0.05, ...o }); }

  step(surface, o = {}) {
    const last = this.lastStep[surface] ?? -1; let i; do { i = Math.floor(Math.random() * 4); } while (i === last); this.lastStep[surface] = i;
    return this.play(`step_${surface}_${i}`, { rand: 0.07, vol: o.vol ?? 0.6, ...o });
  }

  // ---------- ambience (loops, crossfaded) ----------
  setAmbience(map, fade = 2.5) {
    if (!this.ctx) return;
    for (const k of Object.keys(this.amb)) if (!(k in map)) { this.amb[k].h.fadeTo(0, fade); const h = this.amb[k].h; setTimeout(() => h.stop(0.1), fade * 1000 + 200); delete this.amb[k]; }
    for (const [k, spec] of Object.entries(map)) {
      const s = typeof spec === 'number' ? { vol: spec } : spec;
      if (this.amb[k]) { this.amb[k].h.fadeTo(s.vol, fade); if (s.lp) this.amb[k].h.setLP(s.lp); }
      else {
        const h = this.play(k, { loop: true, bus: 'amb', vol: 0.0001, lp: s.lp, reverb: 0.05, rate: s.rate });
        if (h) { h.fadeTo(s.vol, fade); this.amb[k] = { h }; }
      }
    }
  }

  // ---------- voice ----------
  async loadVoice(id) {
    if (this.voiceCache.has(id)) return this.voiceCache.get(id);
    if (this.voiceLoading.has(id)) return this.voiceLoading.get(id);
    const p = (async () => {
      const rel = FILES['voice/' + id];
      if (rel) { try { const ab = await fileBytes(rel); if (ab) { const b = await this.ctx.decodeAudioData(ab); this.voiceCache.set(id, b); return b; } } catch (e) { console.warn('voice file could not be decoded:', rel, e); } }
      this.voiceCache.set(id, null); return null;
    })();
    this.voiceLoading.set(id, p); const b = await p; this.voiceLoading.delete(id); return b;
  }
  preloadVoices(ids) { return Promise.all(ids.map((i) => this.loadVoice(i))); }
  hasVoice(id) { return !!this.voiceCache.get(id); }

  _fx(name, input) {
    const c = this.ctx; const mk = (type, f, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const chain = (...ns) => { for (let i = 0; i < ns.length - 1; i++) ns[i].connect(ns[i + 1]); return ns; };
    let ns = [], extra = [];
    switch (name) {
      case 'phone': { const sh = c.createWaveShaper(); sh.curve = curve(1.4); const g = c.createGain(); g.gain.value = 1.5; ns = chain(mk('highpass', 380), mk('lowpass', 3100), sh, g); break; }
      case 'tape': { const g = c.createGain(); g.gain.value = 1.15; ns = chain(mk('highpass', 180), mk('peaking', 1600, 0.8), mk('lowpass', 4800), g); ns[1].gain.value = 4; break; }
      case 'reel': { const sh = c.createWaveShaper(); sh.curve = curve(0.7); ns = chain(mk('highpass', 220), mk('lowpass', 3600), sh); break; }
      case 'speaker': { const sh = c.createWaveShaper(); sh.curve = curve(2.4); const g = c.createGain(); g.gain.value = 1.1; ns = chain(mk('highpass', 450), mk('lowpass', 3000), sh, g); break; }
      case 'pa': { const d = c.createDelay(0.5); d.delayTime.value = 0.11; const fb = c.createGain(); fb.gain.value = 0.28; d.connect(fb); fb.connect(d); const s = mk('highpass', 320); const l = mk('lowpass', 3900); const j = c.createGain(); chain(s, l, j); l.connect(d); d.connect(j); ns = [s, j]; extra = [d, fb, l]; break; }
      case 'radio': { const sh = c.createWaveShaper(); sh.curve = curve(0.8); ns = chain(mk('highpass', 320), mk('lowpass', 4200), sh); break; }
      case 'glass': { const g = c.createGain(); g.gain.value = 0.9; ns = chain(mk('lowpass', 2800), mk('peaking', 900, 0.7), g); break; }
      case 'warm': { const g = c.createGain(); g.gain.value = 1.0; ns = chain(mk('lowpass', 6500), g); break; }
      case 'whisper': { const g = c.createGain(); g.gain.value = 1.35; ns = chain(mk('highpass', 260), g); break; }
      default: { const g = c.createGain(); ns = [g]; }
    }
    input.connect(ns[0]);
    return { out: ns[ns.length - 1], nodes: [...ns, ...extra] };
  }

  // Play a voice line. Returns {handle, duration, missing, done}. opts: pos, fx, vol, inhuman, bed, nobed
  hasVoice(id) { return hasFile('voice/' + id); }
  async voice(id, o = {}) {
    const line = VOICE.get(id) || {};
    const buf = this.ctx ? await this.loadVoice(id) : null;
    const fxName = o.fx ?? line.fx ?? 'none';
    const est = estDuration(line.text || '...');
    if (!buf || !this.ctx) {
      // missing file: only a faint murmur marks the speaker (subtitles carry the line)
      const h = this.ctx && o.murmur !== false ? this.play('voiceMurmur', { pos: o.pos, vol: 0.5, bus: 'voice' }) : null;
      const d = o.duration || est; if (h) setTimeout(() => h.stop(0.2), d * 900);
      return { handle: h, duration: d, missing: true, done: new Promise((r) => setTimeout(r, d * 1000)) };
    }
    const ctx = this.ctx, mixIn = ctx.createGain(); const srcs = [];
    let layers = [{ r: 1, d: 0, g: 1 }];
    const inh = o.inhuman ?? 0;
    if (fxName === 'echo') layers = [{ r: 1, d: 0, g: 1 }, { r: 0.88 - inh * 0.1, d: 0.035, g: 0.6 }, { r: 1.13 + inh * 0.1, d: 0.07, g: 0.5 }, { r: 0.76 - inh * 0.12, d: 0.12, g: 0.42 }, ...(inh > 0.4 ? [{ r: 0.6, d: 0.18, g: 0.35 }, { r: 1.45, d: 0.05, g: 0.3 }] : [])];
    else if (fxName === 'echo-soft') layers = [{ r: 1, d: 0, g: 1 }, { r: 0.97, d: 0.02, g: 0.5 }];
    else if (fxName === 'echo-whisper') layers = [{ r: 1, d: 0, g: 0.9 }, { r: 0.9, d: 0.04, g: 0.6 }, { r: 1.1, d: 0.08, g: 0.5 }];
    const t0 = ctx.currentTime + 0.05;
    for (const L of layers) {
      const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = L.r * (o.rate ?? 1);
      const g = ctx.createGain(); g.gain.value = L.g / Math.sqrt(layers.length * 0.8); s.connect(g); g.connect(mixIn); s.start(t0 + L.d); srcs.push(s);
    }
    let input = mixIn, fxIn = mixIn;
    if (fxName === 'echo' || fxName === 'echo-soft' || fxName === 'echo-whisper') { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = fxName === 'echo-whisper' ? 5000 : 7000; mixIn.connect(l); fxIn = l; if (fxName === 'echo-whisper') { const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500; l.connect(hp); fxIn = hp; } }
    const fx = this._fx(['echo', 'echo-soft', 'echo-whisper'].includes(fxName) ? 'none' : fxName, fxIn);
    // hiss / static bed for tape-like fx
    const extraNodes = [mixIn, ...fx.nodes];
    const beds = [];
    const bedKey = o.bed ?? ({ tape: 'tapeHiss', reel: 'tapeHiss', phone: 'static', radio: 'static', speaker: 'static' })[fxName];
    const bedVol = { tape: 0.5, reel: 0.8, phone: 0.28, radio: 0.4, speaker: 0.35 }[fxName] ?? 0;
    if (bedKey && bedVol && o.nobed !== true) { const bb = this.getBuf(bedKey); if (bb) { const bs = ctx.createBufferSource(); bs.buffer = bb; bs.loop = true; const bg = ctx.createGain(); bg.gain.value = bedVol * 0.18; bs.connect(bg); bg.connect(fx.nodes[0]); bs.start(t0); srcs.push(bs); extraNodes.push(bg); beds.push(bs); } }
    const h = this._chain(fx.out, { ...o, bus: 'voice', vol: o.vol ?? 1, reverb: o.reverb ?? (o.pos ? 0.35 : fxName === 'phone' ? 0.02 : 0.12) }, extraNodes);
    h.srcs.push(...srcs);
    const dur = buf.duration / (o.rate ?? 1) + 0.05;
    // timing follows the audio clock (onended), not wall-clock timers: a pause suspends the AudioContext, and a timer would
    // cut the rest of the line off while paused; slower Echo layers also run longer than the main one and must finish
    let left = srcs.length, resDone; const done = new Promise((res) => { resDone = res; });
    srcs.forEach((s, i) => { s.onended = () => { if (i === 0) resDone(); if (--left === 0) { for (const b of beds) { try { b.stop(); } catch (e) {} } setTimeout(() => h._cleanup(), 600); } }; });
    this._occNow(h);
    return { handle: h, duration: dur, missing: false, done };
  }

  // ---------- per-frame ----------
  _occNow(h) { const p = h.worldPos(tmpV2); if (!p) return; this._updateOcc(h, p, true); }
  _updateOcc(h, p, immediate = false) {
    const ctx = this.ctx, t = ctx.currentTime; const lis = this.listenerPos;
    let n = 0, dist = lis.distanceTo(p);
    if (h.o.occlude !== false && this.occluder) n = this.occluder(lis, p);
    const lpTarget = Math.min(h.baseLP, n === 0 ? 20000 : n === 1 ? 1500 : n === 2 ? 800 : 480, 20000 / (1 + dist * 0.09) + 2400);
    const gTarget = Math.pow(0.55, n);
    const tc = immediate ? 0.001 : 0.15;
    h.lpf.frequency.setTargetAtTime(Math.max(300, lpTarget), t, tc); h.occG.gain.setTargetAtTime(gTarget, t, tc);
    if (h.send) h.send.gain.setTargetAtTime((h.o.reverb ?? 0.35) * (1 + Math.min(1.2, dist / 25)) * (n ? 0.6 : 1), t, 0.2);
  }
  update(dt, camera) {
    if (!this.ctx) return;
    this.t += dt; const ctx = this.ctx, l = ctx.listener, t = ctx.currentTime;
    camera.updateMatrixWorld(); camera.getWorldPosition(this.listenerPos);
    camera.getWorldQuaternion(tmpQ); this.listenerFwd.set(0, 0, -1).applyQuaternion(tmpQ); const up = tmpV.set(0, 1, 0).applyQuaternion(tmpQ);
    const lp = this.listenerPos, f = this.listenerFwd;
    if (l.positionX) { l.positionX.setValueAtTime(lp.x, t); l.positionY.setValueAtTime(lp.y, t); l.positionZ.setValueAtTime(lp.z, t); l.forwardX.setValueAtTime(f.x, t); l.forwardY.setValueAtTime(f.y, t); l.forwardZ.setValueAtTime(f.z, t); l.upX.setValueAtTime(up.x, t); l.upY.setValueAtTime(up.y, t); l.upZ.setValueAtTime(up.z, t); }
    else { l.setPosition(lp.x, lp.y, lp.z); l.setOrientation(f.x, f.y, f.z, up.x, up.y, up.z); }
    for (const h of this.handles) {
      if (h.dead || !h.panner) continue;
      const p = h.worldPos(tmpV2); if (!p) continue;
      h.panner.positionX.setTargetAtTime(p.x, t, 0.03); h.panner.positionY.setTargetAtTime(p.y, t, 0.03); h.panner.positionZ.setTargetAtTime(p.z, t, 0.03);
      h.occT -= dt; if (h.occT <= 0) { h.occT = 0.14; this._updateOcc(h, p); }
    }
  }
  stopAll(fade = 0.3) { for (const h of [...this.handles]) h.stop(fade); this.amb = {}; }
}
