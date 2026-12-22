// The raw sound recordings in assets-src/sfx-raw live in subfolders (ambience/, effects/, steps/ ...), and a recording too
// large for one folder is stored as WAV parts (rain/part1/rain.part1.wav, rain/part2/rain.part2.wav ...), so that no folder
// holds more than 25 MB (tools/split-folders.mjs). These helpers find a recording by its key and join split ones again.
import fs from 'node:fs';
import path from 'node:path';

const PART = /^(.+)\.part(\d+)\.wav$/i;

// key -> path relative to the raw folder ('effects/doorSlam.mp3'), or '@join/<key>.wav' for a recording stored in parts
export function rawMap(rawDir) {
  const out = {}, parts = {};
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!/\.(mp3|wav|ogg)$/i.test(e.name)) continue;
      const m = e.name.match(PART); if (m) { (parts[m[1]] ||= []).push(p); continue; }
      const k = e.name.replace(/\.(mp3|wav|ogg)$/i, ''), rel = path.relative(rawDir, p).split(path.sep).join('/');
      if (!out[k] || rel.split('/').length < out[k].split('/').length) out[k] = rel; // a file at the top wins over a sorted one
    }
  };
  walk(rawDir);
  for (const k of Object.keys(parts)) if (!out[k]) out[k] = `@join/${k}.wav`;
  return out;
}

// the parts of a split recording, in order
export function partsOf(rawDir, key) {
  const list = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { const m = e.name.match(PART); if (m && m[1] === key) list.push([+m[2], p]); } } };
  walk(rawDir); return list.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

function chunks(buf) {
  const out = {}; let off = 12;
  while (off + 8 <= buf.length) { const id = buf.toString('ascii', off, off + 4), len = buf.readUInt32LE(off + 4); out[id] ||= { off: off + 8, len: Math.min(len, buf.length - off - 8) }; off += 8 + len + (len & 1); }
  return out;
}

// one WAV made of all the parts' sample data (the same bytes as the original recording's data chunk)
export function joinWav(files) {
  const bufs = files.map((f) => fs.readFileSync(f)), c0 = chunks(bufs[0]), fmt = bufs[0].subarray(c0['fmt '].off, c0['fmt '].off + c0['fmt '].len);
  const datas = bufs.map((b) => { const c = chunks(b).data; return b.subarray(c.off, c.off + c.len); }), n = datas.reduce((s, d) => s + d.length, 0);
  const head = Buffer.alloc(12 + 8 + fmt.length + 8);
  head.write('RIFF', 0); head.writeUInt32LE(4 + 8 + fmt.length + 8 + n, 4); head.write('WAVE', 8);
  head.write('fmt ', 12); head.writeUInt32LE(fmt.length, 16); fmt.copy(head, 20);
  head.write('data', 20 + fmt.length); head.writeUInt32LE(n, 24 + fmt.length);
  return Buffer.concat([head, ...datas]);
}

// cuts a PCM WAV into parts of at most maxBytes, each a complete WAV with the original format; returns [{ name, buf }]
export function splitWav(file, maxBytes) {
  const b = fs.readFileSync(file), c = chunks(b), fmt = b.subarray(c['fmt '].off, c['fmt '].off + c['fmt '].len), align = fmt.readUInt16LE(12);
  const data = b.subarray(c.data.off, c.data.off + c.data.len), per = Math.floor((maxBytes - 64) / align) * align, key = path.basename(file).replace(/\.wav$/i, ''), out = [];
  for (let i = 0, o = 0; o < data.length; i++, o += per) {
    const d = data.subarray(o, Math.min(data.length, o + per)), head = Buffer.alloc(20 + fmt.length + 8);
    head.write('RIFF', 0); head.writeUInt32LE(4 + 8 + fmt.length + 8 + d.length, 4); head.write('WAVE', 8);
    head.write('fmt ', 12); head.writeUInt32LE(fmt.length, 16); fmt.copy(head, 20);
    head.write('data', 20 + fmt.length); head.writeUInt32LE(d.length, 24 + fmt.length);
    out.push({ name: `${key}.part${i + 1}.wav`, buf: Buffer.concat([head, d]) });
  }
  return out;
}
