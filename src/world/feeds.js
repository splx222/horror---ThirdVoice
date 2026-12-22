// Canvas feeds for CRT monitors / TVs: static, surveillance camera of the car, VHS replay frames.
import * as THREE from 'three';
import F_GATE from './film/tape-gate.webp?inline';
import F_LIFT from './film/tape-lift.webp?inline';
import F_CHAMBER from './film/tape-chamber.webp?inline';
import F_HOME from './film/tape-home.webp?inline';
import F_DIR from './film/tape-director.webp?inline';
import F_CAM from './film/gate-camera.webp?inline';

// ---------- filmed pictures: the story's own figures, filmed in the game's rooms by tools/film.js ----------
// a sheet of 160x120 frames, 12 a second, 12 across. Decoded ahead of time and off the main thread, so no tape stutters.
const FW = 160, FH = 120, FFPS = 12, SHEET = { gate: F_GATE, lift: F_LIFT, chamber: F_CHAMBER, home: F_HOME, director: F_DIR, cam: F_CAM }, film = {};
const decode = (k) => (film[k] ||= (async () => { const im = new Image(); im.src = SHEET[k]; await im.decode(); const b = await createImageBitmap(im); film[k].bmp = b; })().catch((e) => { console.error('film', k, e); }));
export const filmsReady = (...names) => Promise.all(names.map(decode)); // 'cam' before the guard post, the tapes before Scene 12
export function dropFilms(...names) { for (const k of names) { const f = film[k]; if (f && f.bmp) { f.bmp.close(); delete film[k]; } } }
function frame(ctx, k, i, w, h) { const b = film[k] && film[k].bmp; if (!b) { decode(k); ctx.fillStyle = '#0a0e0c'; ctx.fillRect(0, 0, w, h); return; } const n = Math.floor(b.width / FW); ctx.drawImage(b, (i % n) * FW, Math.floor(i / n) * FH, FW, FH, 0, 0, w, h); }
const COUNT = { gate: 110, lift: 101, chamber: 127, home: 132, director: 96 };
const roll = (ctx, k, t, w, h) => frame(ctx, k, Math.min(COUNT[k] - 1, Math.max(0, Math.floor(t * FFPS))), w, h);


export function drawStatic(ctx, w = 128, h = 96, amt = 1) {
  w = ctx.canvas.width; h = ctx.canvas.height;
  const id = ctx.createImageData(w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 200 * amt + 20) | 0; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255; }
  ctx.putImageData(id, 0, 0);
  const y = (Math.random() * h) | 0; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, y, w, 2);
}
function grain(ctx, w, h, n = 220, a = 0.12) { for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * a})`; ctx.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1); } }
function scan(ctx, w, h) { ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 2) ctx.fillRect(0, y, w, 1); }

// the gate camera: Daniel's car in the rain, with or without someone sitting quite still in the passenger seat
export function drawCarFeed(ctx, t, figure) {
  const w = ctx.canvas.width, h = ctx.canvas.height; frame(ctx, 'cam', figure ? 0 : 1, w, h);
  // the picture is alive: headlights breathe, rain, a slow roll of brightness
  const fl = 0.05 + 0.03 * Math.sin(t * 9) + 0.02 * Math.sin(t * 23); ctx.fillStyle = `rgba(255,250,225,${fl})`; for (const x of [0.41, 0.86]) { ctx.beginPath(); ctx.ellipse(w * x, h * 0.795, w * 0.12, h * 0.09, 0, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(190,210,220,.3)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 26; i++) { const x = (Math.random() * w) | 0, y = (Math.random() * h) | 0; ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 8); } ctx.stroke();
  const ry = ((t * 19) % (h + 40)) - 20; ctx.fillStyle = 'rgba(200,230,220,.05)'; ctx.fillRect(0, ry, w, 18);
  grain(ctx, w, h, 260); scan(ctx, w, h);
  ctx.fillStyle = 'rgba(200,255,200,.85)'; ctx.font = '9px monospace'; ctx.fillText('CAM 02  GATE', 5, 12); ctx.fillText('11/19/98 23:47', 5, h - 5);
  if (((t * 2) | 0) % 2 === 0) { ctx.fillStyle = '#e03020'; ctx.fillRect(w - 11, 6, 5, 5); }
}
export function drawBlank(ctx, w = 128, h = 96, text = '') { ctx.fillStyle = '#04100a'; ctx.fillRect(0, 0, w, h); if (text) { ctx.fillStyle = 'rgba(120,255,160,.85)'; ctx.font = '9px monospace'; ctx.fillText(text, 6, 14); } grain(ctx, w, h, 80, 0.1); scan(ctx, w, h); }
export function drawText(ctx, lines, w = 128, h = 96, color = 'rgba(120,255,160,.9)') {
  ctx.fillStyle = '#04100a'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = color; ctx.font = '8px monospace';
  lines.forEach((l, i) => ctx.fillText(l, 5, 12 + i * 9)); grain(ctx, w, h, 80, 0.1); scan(ctx, w, h);
}
export function crtOn(mon, on = true) { const sm = mon.userData.screenMat; if (sm) sm.color.set(on ? 0xffffff : 0x000000); mon.userData.on = on; }
// run a per-frame painter on a monitor; returns stop()
export function runFeed(G, mon, painter, fps = 14, res = null) {
  const ctx = mon.userData.ctx, tx = mon.userData.tex; if (res && ctx.canvas.width !== res[0]) { ctx.canvas.width = res[0]; ctx.canvas.height = res[1]; tx.dispose(); } // a finer picture for filmed feeds
   let acc = 0, t = 0; crtOn(mon, true);
  const stop = G.addTicker((dt) => { t += dt; acc += dt; if (acc < 1 / fps) return; acc = 0; if (!mon.parent || !mon.visible) return; painter(ctx, t); tx.needsUpdate = true; });
  return () => { stop(); };
}

// ---------- VHS replay clips (archive video room): 0 dies, 1 disappears, 2 walks back into the installation, 3 home video, 4 director ----------
export const CLIP_LEN = [10.5, 9.5, 11, 11, 9];
function vhsFx(ctx, w, h, t, stamp) {
  // a band of lost tracking drifts through, single lines jump, dropouts, scan lines
  const y = ((t * 23) % (h + 30)) - 15; ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fillRect(0, y, w, 4);
  if (y > 0 && y < h - 6) ctx.drawImage(ctx.canvas, 0, y, w, 5, 2 + Math.sin(t * 31) * 3, y, w, 5);
  for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.16})`; ctx.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 2 + ((Math.random() * 7) | 0), 1); }
  if (Math.sin(t * 3.1) > 0.93) { const ty = (Math.random() * (h - 8)) | 0; ctx.drawImage(ctx.canvas, 0, ty, w, 6, 5 + ((Math.random() * 12) | 0), ty, w, 6); }
  ctx.fillStyle = 'rgba(20,10,60,.12)'; ctx.fillRect(0, h - 9, w, 9); // head-switching noise at the bottom edge
  ctx.fillStyle = 'rgba(0,0,0,.17)'; for (let yy = 0; yy < h; yy += 2) ctx.fillRect(0, yy, w, 1);
  ctx.fillStyle = 'rgba(235,255,235,.88)'; ctx.font = '9px monospace'; ctx.fillText('PLAY \u25b6', 6, 12); ctx.fillText(stamp, 6, h - 6);
}
export const FILM_RES = [FW, FH];
export function drawClip(ctx, t, idx) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  if (idx === 0) { roll(ctx, 'gate', t, w, h); if (t > 9) drawStatic(ctx, w, h, 1); vhsFx(ctx, w, h, t, 'NOV 19 23:51'); return; }                            // walks from the car to the gate, stops, drops dead
  if (idx === 1) { roll(ctx, 'lift', t, w, h); if ((t > 4.95 && t < 5.45) || (t > 5.75 && t < 6.15)) { ctx.fillStyle = 'rgba(0,0,0,.82)'; ctx.fillRect(0, 0, w, h); } if (t > 8.6) drawStatic(ctx, w, h, 1); vhsFx(ctx, w, h, t, 'NOV 19 23:53'); return; } // the elevator: the light dips, he is gone
  if (idx === 2) { roll(ctx, 'chamber', t, w, h); vhsFx(ctx, w, h, t, 'NOV 19 23:58'); ctx.fillText('INSTALLATION', w - 70, 12); if (t > 9.4 && ((t * 3) | 0) % 2 === 0) { ctx.fillStyle = '#f0ead0'; ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText('SUBJECT RETURNED', w / 2, h / 2); ctx.textAlign = 'left'; } return; } // walks into the chamber by himself
  if (idx === 3) { roll(ctx, 'home', t, w, h); vhsFx(ctx, w, h, t, 'HOME 11/02/86'); return; }                                                               // home video: the boy and his drawing
  roll(ctx, 'director', t, w, h); if (t > 8) drawStatic(ctx, w, h, 1); vhsFx(ctx, w, h, t, 'NOV 19 23:30');                                                  // the director; something comes to stand in the doorway
}
