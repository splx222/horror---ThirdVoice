// Turns the raw sound recordings (assets-src/sfx-raw) into game-ready files in public/assets/audio/sfx:
// loops cut to a seamless length, one-shots trimmed to the event, footsteps / breaths sliced into variants, missing sounds made
// from similar recordings (pitch, filters), and every file's loudness matched to the synthesized sound the mix was tuned with.
// Runs its own small static server (no dev server needed). Usage: node tools/e2e/sfxbuild.mjs [key ...]   (no keys = all)
import fs from 'fs';
import { chromium } from 'playwright';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { rawMap, partsOf, joinWav } from '../raw-audio.mjs';
process.chdir(path.dirname(fileURLToPath(import.meta.url))); // paths below are relative to tools/e2e
// own static server (no Vite HMR: Vite kept reloading the page during long runs)
const ROOT = path.resolve('../..'); const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  const jm = u.match(/\/assets-src\/sfx-raw\/@join\/(.+)\.wav$/); if (jm) { const parts = partsOf(path.resolve(RAW), jm[1]); if (!parts.length) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(joinWav(parts)); return; } // a recording stored in parts
  const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(5191, '127.0.0.1', ok)); const LAB = 'http://127.0.0.1:5191/tools/sfx-lab.html';

const RAW = '../../assets-src/sfx-raw/', OUT = '../../public/assets/audio/sfx/';
const raw = rawMap(path.resolve(RAW)); // key -> 'ambience/rain...' (any subfolder) or '@join/rain.wav' (stored as parts)
// a built sound replaces the existing file of that name, in whatever subfolder of sfx/ it was sorted into
const outFile = (key) => { const hit = (function find(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { const x = find(p); if (x) return x; } else if (e.name === key + '.wav') return p; } return null; })(OUT); return hit || OUT + key + '.wav'; };
const LO = 22050, MID = 32000, HI = 44100;

// adj: dB relative to the synthesized sound's loudness (the mix was balanced on those); real recordings with a wider spectrum
// read louder than a synth tone at the same RMS, so beds sit a little lower
const S = [];
const loop = (key, o) => S.push({ type: 'loop', key, sr: MID, adj: -1, ...o, from: undefined, src: raw[o.from ?? key] });
const one = (key, o = {}) => S.push({ type: 'oneshot', key, sr: HI, adj: 0, ...o, src: raw[o.src ?? key] });
const slice = (key, o) => S.push({ type: 'slice', key, sr: HI, adj: 0, ...o, src: raw[o.src ?? key + '_0'] });
const segs = (key, o) => S.push({ type: 'segments', key, sr: HI, adj: 0, ...o, src: raw[o.src ?? key + '_0'] });

// ---- ambience beds and machine loops ----
loop('rain', { len: 24, start: 40, ch: 2, xf: 2 });
loop('rainSoft', { from: 'rain', len: 20, start: 150, sr: LO, lp: 1600, xf: 2, adj: -1 });       // rain heard through a roof
loop('wind', { len: 24, start: 6, ch: 2, xf: 2 });
loop('forest', { len: 24, start: 8, xf: 2 });
loop('birds', { len: 20, start: 1, xf: 1.5 });
loop('crickets', { len: 8, start: 0.3, xf: 0.6 });
loop('roomtone', { len: 20, start: 30, sr: LO, xf: 2 });
loop('hum', { len: 16, start: 4, sr: LO, xf: 1.5 });
loop('machine', { len: 16, start: 2, sr: LO, xf: 1.5 });
loop('ventilation', { len: 16, start: 4, sr: LO, xf: 1.5 });
loop('drone', { len: 5.4, start: 0.6, sr: LO, xf: 0.6 });
loop('droneHigh', { from: 'crtWhine', len: 6, start: 20, sr: HI, rate: 0.25, hp: 1800, xf: 0.8, adj: 0 }); // a thin high tone near the Echo
loop('clockTick', { len: 12, start: 2, sr: LO, period: [0.45, 1.3], xf: 0.04, adj: 0 });
loop('tapeHiss', { len: 8, start: 0.5, xf: 0.8 });
loop('tapeMotor', { len: 12, start: 6, sr: LO, xf: 1 });
loop('crtWhine', { len: 10, start: 6, sr: HI, xf: 1, adj: -3 });
loop('engineIdle', { len: 10, start: 5, sr: LO, xf: 1 });
loop('wipers', { len: 7, start: 1, period: [0.9, 3.2], xf: 0.06 });
loop('radioMusic', { len: 19, start: 0.3, xf: 1.2, adj: 0 });
loop('siren', { len: 10, start: 0.8, period: [1.2, 6], xf: 0.3, adj: -2 });
loop('static', { len: 4, start: 0.6, xf: 0.4 });
loop('phoneRing', { len: 4.5, start: 0, period: [2.5, 6], xf: 0.05, adj: 0 });
loop('elevatorMotor', { from: 'eleStart', len: 1.8, start: 1.3, sr: LO, xf: 0.5 });
loop('vcr', { len: 5, start: 0.6, sr: LO, xf: 0.6 });
loop('cableScrape', { len: 3, start: 0.7, xf: 0.5 });
loop('metalCreak', { len: 4.6, start: 0.3, xf: 0.6, adj: 0 });
loop('breathLow', { len: 9, start: 1, xf: 1, adj: 2 });        // played behind the player: must be heard
loop('lullaby', { len: 30, start: 0.2, xf: 2, adj: -2 });

// ---- one-shots (trimmed to the event) ----
one('bedCreak', { maxLen: 1.8 }); one('breaker', { maxLen: 0.8 }); one('bulbPop', { maxLen: 1.0 }); one('carDoor', { maxLen: 0.9 });
one('cassetteInsert', { maxLen: 1.2, pick: 'first' }); one('chairFall', { maxLen: 2.0, pick: 'loudest', pre: 0.15 });
one('chime', { maxLen: 3.0, pick: 'first' }); one('clang', { maxLen: 1.8 }); one('click', { maxLen: 0.25 });
one('concrete', { maxLen: 4.0, pick: 'loudest', pre: 0.3 }); one('curtain', { maxLen: 1.2 }); one('denied', { maxLen: 0.9 });
one('doorClose', { maxLen: 1.4 }); one('doorLocked', { maxLen: 1.0 }); one('doorOpenLatch', { maxLen: 0.9, pick: 'first' });
one('drawer', { maxLen: 1.2 }); one('eleDing', { maxLen: 1.8, tailDb: -55 }); one('eleDoor', { maxLen: 3.6 }); one('eleStart', { maxLen: 3.0 });
one('eleStop', { maxLen: 2.2 }); one('electric', { maxLen: 1.8 }); one('engineOff', { maxLen: 2.5 }); one('engineStart', { maxLen: 4.0 });
one('flashlightClick', { maxLen: 0.3 }); one('gateClang', { maxLen: 3.5 }); one('glassCrack', { maxLen: 1.6 });
one('glassShatter', { maxLen: 3.0 }); one('heartbeat', { maxLen: 0.62, pick: 'loudest', pre: 0.02, gap: 0.35, tailDb: -40, fadeOut: 0.1 });
one('keycard', { maxLen: 0.9 }); one('lampBuzz', { maxLen: 1.6, adj: -6 }); one('leverClunk', { maxLen: 0.8 }); one('lightsOut', { maxLen: 1.4, adj: -3 });
one('metalGate', { maxLen: 1.2 }); one('paper', { maxLen: 0.9 }); one('phoneDead', { maxLen: 1.6 }); one('phoneHangup', { maxLen: 0.6 });
one('phonePickup', { maxLen: 0.6 }); one('pipeKnock', { maxLen: 3.0 }); one('powerDown', { maxLen: 2.2 }); one('powerUp', { maxLen: 4.0, adj: -1 });
one('pulse', { maxLen: 2.4, adj: -1 }); one('rattle', { maxLen: 1.4, pick: 'loudest', pre: 0.05 }); one('scream', { maxLen: 2.0, adj: -1 });
one('screamLow', { maxLen: 3.0 }); one('screamMany', { maxLen: 6.0, adj: -1 }); one('seatbelt', { maxLen: 1.4 });
one('stinger', { maxLen: 3.0 }); one('switch', { maxLen: 0.35 }); one('tapePlay', { maxLen: 0.7, pick: 'first' }); one('tapeStop', { maxLen: 0.5 });
one('throwHit', { maxLen: 1.2 }); one('thunder', { maxLen: 9.0, tailDb: -50 }); one('thunderFar', { maxLen: 7.0, tailDb: -50, adj: -2 });
one('wheelchair', { maxLen: 3.4 }); one('whisperEcho', { maxLen: 3.6 }); one('voiceMurmur', { maxLen: 2.2, from: 6, adj: 6 });
one('glassCrunch', { maxLen: 0.55, pick: 'loudest', pre: 0.01, gap: 0.2 }); one('footRunExtra', { maxLen: 0.25, pick: 'loudest', gap: 0.15, adj: 2 });
one('gasp_0', { maxLen: 1.2 }); one('gasp_1', { src: 'gasp_0', maxLen: 1.2, rate: 0.9 }); one('gasp_2', { src: 'gasp_0', maxLen: 1.1, rate: 1.1 });
one('doorCreak_0', { maxLen: 2.6 }); one('doorCreak_1', { src: 'doorCreak_0', maxLen: 2.6, rate: 0.88 }); one('doorCreak_2', { src: 'doorCreak_0', maxLen: 2.4, rate: 1.12 });
// sounds nobody found: made from the nearest recording
one('clangLow', { src: 'clang', maxLen: 2.4, rate: 0.62, lp: 3500 });                 // a heavier, lower clang
one('scrapeStone', { src: 'cableScrape', maxLen: 2.5, rate: 0.7, lp: 2600 });          // stone grinding
one('sparkle', { src: 'electric', maxLen: 1.4, hp: 1500 });                            // thin electric crackle
one('staticBurst', { src: 'static', maxLen: 0.5, from: 1.2, adj: 0 });                 // a short burst of static
one('stingerSoft', { src: 'stinger', maxLen: 1.8, lp: 1400, adj: 0 });                 // a softer accent

// random scare sounds (owner's recordings, src/audio/scares.js): absolute loudness targets (abs, gated RMS dBFS) so they sit
// under the player's own footsteps and doors; how loud each is heard is then set by its vol / distance in scares.js
one('scareRat', { maxLen: 3.0, abs: -23, fadeOut: 0.6 });
one('scareRatSqueak', { maxLen: 2.2, abs: -23 });
one('scarePipeGroan', { maxLen: 5.4, abs: -21, fadeOut: 0.8 });
one('scareDrip', { maxLen: 7.0, abs: -22, fadeOut: 1.5 });
one('scareTray', { maxLen: 5.0, abs: -21, fadeOut: 1.0 });
one('scareBottle', { maxLen: 4.6, abs: -22, fadeOut: 0.6 });
one('scareChairScrape', { maxLen: 3.6, abs: -22, fadeOut: 0.4 });
one('scareTypewriter', { maxLen: 1.6, abs: -22 });
one('scareFan', { maxLen: 7.5, abs: -23, fadeOut: 2.0 });
one('scareBall', { maxLen: 4.0, abs: -22, fadeOut: 1.2 });
one('scareDrag', { maxLen: 2.0, abs: -21 });
one('scareKnock3', { maxLen: 1.4, abs: -21 });
one('scareMetalDoor', { maxLen: 1.2, abs: -19 });
one('scareSteps', { maxLen: 2.5, abs: -22 });

// ---- room scares (story/roomscares.js) and two more random sounds: loud on purpose ----
one('bookFall_0', { src: 'bookFall', maxLen: 1.4, abs: -19, pick: 'loudest', pre: 0.05 }); one('bookFall_1', { src: 'bookFall', maxLen: 1.4, abs: -19, rate: 0.9, pick: 'loudest', pre: 0.05 }); one('bookFall_2', { src: 'bookFall', maxLen: 1.4, abs: -19, rate: 1.1, pick: 'loudest', pre: 0.05 });
one('booksTumble', { maxLen: 3.2, abs: -19, fadeOut: 0.6 });
one('doorSlam_0', { src: 'doorSlam', maxLen: 2.0, abs: -16, pick: 'loudest', pre: 0.05, fadeOut: 0.5 }); one('doorSlam_1', { src: 'doorSlam', maxLen: 2.0, abs: -16, rate: 0.92, pick: 'loudest', pre: 0.05, fadeOut: 0.5 });
one('fallMetal_0', { src: 'fallMetal', maxLen: 2.4, abs: -19, fadeOut: 0.6 }); one('fallMetal_1', { src: 'fallMetal', maxLen: 2.4, abs: -19, rate: 1.08, fadeOut: 0.6 });
one('fallGlass', { maxLen: 2.2, abs: -19, fadeOut: 0.5 });
one('fallBox_0', { src: 'fallBox', maxLen: 2.6, abs: -19, fadeOut: 0.6 }); one('fallBox_1', { src: 'fallBox', maxLen: 2.6, abs: -19, rate: 0.93, fadeOut: 0.6 });
one('canRoll', { maxLen: 3.6, abs: -21, fadeOut: 0.8 });
one('screamHall_0', { maxLen: 3.2, abs: -18, fadeOut: 0.4 }); one('screamHall_1', { maxLen: 3.2, abs: -18, fadeOut: 0.4 });
one('cabinetCreak', { maxLen: 4.0, abs: -21, fadeOut: 0.6 });
one('childGiggle', { maxLen: 2.2, abs: -22, fadeOut: 0.4 });

// ---- variants sliced from long takes ----
for (const s of ['concrete', 'tile', 'metal', 'wood', 'mud', 'carpet', 'grass']) slice('step_' + s, { n: 4, len: s === 'metal' ? 0.45 : 0.36, gap: 0.18, thr: 0.18 });
slice('stairs', { src: 'step_concrete_0', n: 1, len: 0.4, gap: 0.18, thr: 0.18, rate: 0.9, adj: 1, keys: ['stairs'] });
segs('breathRun', { n: 3, len: 2.0, from: 0.2, adj: 0 });
segs('breathScared', { n: 3, len: 1.2, from: 0.1, adj: 0 });

const only = process.argv.slice(2);
const syn = JSON.parse(fs.readFileSync('data/sfxstats.json', 'utf8')).syn;
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(); p.on('framenavigated', (f) => { if (f === p.mainFrame()) console.log('NAVIGATED', f.url()); }); p.on('crash', () => console.log('CRASH'));
await p.goto(LAB); await p.waitForFunction(() => window.ready2);
fs.mkdirSync(OUT, { recursive: true });
const report = [];
for (const spec of S) {
  const keys = spec.keys || (spec.type === 'slice' || spec.type === 'segments' ? [...Array(spec.n)].map((_, i) => `${spec.key}_${i}`) : [spec.key]);
  if (only.length && !keys.some((k) => only.includes(k) || only.includes(spec.key))) continue;
  if (!spec.src) { console.log('NO SOURCE', spec.key); continue; }
  const synK = syn[keys[0]] || syn[spec.key] || syn[keys[0].replace(/_\d+$/, '')];
  spec.target = spec.abs ?? (synK ? synK.rmsDb : -20) + (spec.adj ?? 0);
  try {
    let res; try { res = await p.evaluate((s) => window.process(s), spec); }
    catch (e) { console.log('retry', spec.key, e.message.split('\n')[0]); await p.goto(LAB); await p.waitForFunction(() => window.ready2); res = await p.evaluate((s) => window.process(s), spec); }
    for (const r of res) { fs.writeFileSync(outFile(r.key), Buffer.from(r.b64, 'base64')); delete r.b64; report.push({ ...r, src: spec.src, target: +spec.target.toFixed(1) });
      console.log(r.key.padEnd(16), String(r.dur).padStart(6) + 's', 'rms', String(r.before).padStart(6), '->', String(r.after).padStart(6), 'target', spec.target.toFixed(1), r.limited ? 'LIMITED' : '', r.period ? 'period ' + r.period : '', r.at !== undefined ? '@' + r.at : ''); }
  } catch (e) { console.log('FAIL', spec.key, e.message.split('\n')[0]); }
}
fs.writeFileSync('shots/sfxbuild.json', JSON.stringify(report, null, 1));
// what limiting kept a file from reaching its level is added back at playback (src/data/sfx-gain.json, read by AudioEngine.play)
{ const GF = '../../src/data/sfx-gain.json'; const gain = fs.existsSync(GF) ? JSON.parse(fs.readFileSync(GF, 'utf8')) : {};
  for (const r of report) { const d = r.target - r.after; if (d > 1.5) gain[r.key] = +Math.pow(10, Math.min(d, 9) / 20).toFixed(2); else delete gain[r.key]; }
  if (report.length) fs.writeFileSync(GF, JSON.stringify(gain)); }
await b.close(); srv.close();
