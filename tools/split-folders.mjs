// Keeps every folder of the project at or under 25 MB of files directly inside it (the owner's rule):
//  - voices and sound effects are sorted into themed subfolders of at most 20 MB (the game finds a sound by its name,
//    whatever subfolder it is in; a new file dropped straight into voice/ or sfx/ works too, and is sorted in next time);
//  - a raw recording bigger than that is stored as complete WAV parts, each in its own folder (tools/raw-audio.mjs joins them);
//  - old test screenshots are moved into archive folders.
// The double-click audio pack is split by tools/make-audio-pack.mjs itself. node_modules is not touched (npm makes it).
// Safe to run again. Usage: node tools/split-folders.mjs [--check]   (--check only lists folders over the limit)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitWav, joinWav } from './raw-audio.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIMIT = 25e6, CAP = 20e6; // the rule, and the fill level of a new folder (room for later additions)
const AUDIO = /\.(wav|mp3|ogg)$/i;
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

// ---------- groups ----------
const voiceGroup = (n) => (/^NAR_/.test(n) ? 'narrator' : /^X[A-Z]\d/.test(n) ? 'extra-tapes' : 'story');
const AMB = new Set(['rain', 'rainSoft', 'wind', 'forest', 'birds', 'crickets', 'roomtone', 'hum', 'machine', 'ventilation', 'drone', 'droneHigh', 'siren', 'radioMusic', 'lullaby', 'clockTick', 'tapeHiss', 'tapeMotor', 'crtWhine', 'engineIdle', 'wipers', 'lampBuzz', 'electric', 'heartbeat', 'thunder', 'thunderFar', 'voiceMurmur', 'whisperEcho', 'elevatorMotor', 'pulse']);
const SCARE = /^(scare|fall|book|doorSlam|screamHall|scream|childGiggle|canRoll|cabinetCreak|stinger|glassShatter|lockerBang|wallPound|ceilingCrash|ventScream|fireDoorSlam|steamBurst|tubeExplode|trayCrash|arcFlash|radioBlast|glassSlam|shelfCollapse|cableSnap|womanShriek|cabinetShove|sledgeBang)/;
const sfxGroup = (n) => { const k = n.replace(AUDIO, '').replace(/_\d+$/, ''); return AMB.has(k) ? 'ambience' : /^(step_|breath|gasp|footRun|stairs)/.test(k) ? 'body' : SCARE.test(k) ? 'scares' : 'objects'; };

function filesUnder(dir, test) { const out = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (test(e.name)) out.push(p); } }; if (fs.existsSync(dir)) walk(dir); return out; }
function pruneEmpty(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) { const p = path.join(dir, e.name); pruneEmpty(p); if (!fs.readdirSync(p).length) fs.rmdirSync(p); } }
let moved = 0, warned = 0;
function move(from, to) {
  if (path.resolve(from) === path.resolve(to)) return;
  if (fs.existsSync(to)) { console.warn(`  ! ${rel(to)} already exists: left ${rel(from)} where it is`); warned++; return; }
  fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(from, to); moved++;
}

// sorts the audio files of dir (at any depth) into <group>[-n] subfolders of at most CAP, filled in name order
function sortAudio(dir, groupOf) {
  if (!fs.existsSync(dir)) return;
  const by = {};
  for (const f of filesUnder(dir, (n) => AUDIO.test(n) && !/\.part\d+\.wav$/i.test(n))) (by[groupOf(path.basename(f))] ||= []).push(f);
  for (const [g, list] of Object.entries(by)) {
    list.sort((a, b) => path.basename(a).localeCompare(path.basename(b)) || a.length - b.length);
    const bins = [[]]; let size = 0;
    for (const f of list) { const s = fs.statSync(f).size; if (size + s > CAP && bins[bins.length - 1].length) { bins.push([]); size = 0; } bins[bins.length - 1].push(f); size += s; }
    bins.forEach((bin, i) => { const name = bins.length > 1 ? `${g}-${i + 1}` : g; for (const f of bin) move(f, path.join(dir, name, path.basename(f))); });
  }
  pruneEmpty(dir);
}

// a raw WAV recording bigger than CAP becomes <key>/partN/<key>.partN.wav (lossless; the original is removed once the parts check out)
function splitBigWavs(dir) {
  for (const f of filesUnder(dir, (n) => /\.wav$/i.test(n) && !/\.part\d+\.wav$/i.test(n))) {
    if (fs.statSync(f).size <= CAP) continue;
    const parts = splitWav(f, CAP), key = path.basename(f).replace(/\.wav$/i, ''), base = path.join(path.dirname(f), key);
    const outs = parts.map((p, i) => { const out = path.join(base, `part${i + 1}`, p.name); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, p.buf); return out; });
    // the original goes only if the parts, joined again, hold exactly its sample data
    const dataOf = (b) => { let o = 12; while (o + 8 <= b.length) { const id = b.toString('ascii', o, o + 4), len = b.readUInt32LE(o + 4); if (id === 'data') return b.subarray(o + 8, o + 8 + len); o += 8 + len + (len & 1); } return null; };
    if (!dataOf(joinWav(outs)).equals(dataOf(fs.readFileSync(f)))) { console.warn(`  ! parts of ${rel(f)} do not match it: kept the original`); warned++; continue; }
    console.log(`  ${rel(f)} -> ${parts.length} parts in ${rel(base)}/ (checked: joined parts = original samples)`);
    fs.rmSync(f); moved++;
  }
}

// files directly in dir go into dir/archive/NN/ folders of at most CAP, oldest first; later runs add to the last one
function archiveFlat(dir) {
  if (!fs.existsSync(dir)) return;
  const top = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(dir, e.name)).sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
  if (!top.length) return;
  const arch = path.join(dir, 'archive'); fs.mkdirSync(arch, { recursive: true });
  const nums = fs.readdirSync(arch).filter((n) => /^\d+$/.test(n)).map(Number).sort((a, b) => a - b);
  let n = nums.length ? nums[nums.length - 1] : 1, size = folderOwn(path.join(arch, String(n).padStart(2, '0')));
  for (const f of top) { const s = fs.statSync(f).size; if (size + s > CAP && size > 0) { n++; size = 0; } move(f, path.join(arch, String(n).padStart(2, '0'), path.basename(f))); size += s; }
}

function folderOwn(d) { if (!fs.existsSync(d)) return 0; let s = 0; for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isFile()) s += fs.statSync(path.join(d, e.name)).size; return s; }
function check() {
  const over = [], skipped = [];
  const walk = (d) => { const own = folderOwn(d); if (own > LIMIT) (/node_modules/.test(d) ? skipped : over).push([own, rel(d) || '.']); for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) walk(path.join(d, e.name)); };
  walk(ROOT);
  for (const [s, d] of over) console.log(`  OVER ${(s / 1e6).toFixed(1)} MB  ${d}`);
  for (const [s, d] of skipped) console.log(`  (npm) ${(s / 1e6).toFixed(1)} MB  ${d}  — made by npm install, not part of the game`);
  return over.length;
}

if (!process.argv.includes('--check')) {
  sortAudio(path.join(ROOT, 'public/assets/audio/voice'), voiceGroup);
  sortAudio(path.join(ROOT, 'public/assets/audio/sfx'), sfxGroup);
  sortAudio(path.join(ROOT, 'assets-src/voice-split-v2'), voiceGroup);
  splitBigWavs(path.join(ROOT, 'assets-src/sfx-raw'));
  sortAudio(path.join(ROOT, 'assets-src/sfx-raw'), sfxGroup);
  archiveFlat(path.join(ROOT, 'tools/e2e/shots'));
  console.log(`moved ${moved} file(s)${warned ? `, ${warned} left in place (name taken)` : ''}`);
}
const n = check();
console.log(n ? `${n} folder(s) still over 25 MB` : 'every folder holds at most 25 MB of its own files (node_modules aside)');
process.exitCode = n ? 1 : 0;
