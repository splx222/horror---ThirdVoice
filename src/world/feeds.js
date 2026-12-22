// Canvas feeds for CRT monitors / TVs: static, surveillance camera of the car, VHS replay frames.
import * as THREE from 'three';

export function drawStatic(ctx, w = 128, h = 96, amt = 1) {
  const id = ctx.createImageData(w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 200 * amt + 20) | 0; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255; }
  ctx.putImageData(id, 0, 0);
  const y = (Math.random() * h) | 0; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, y, w, 2);
}
function grain(ctx, w, h, n = 220, a = 0.12) { for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * a})`; ctx.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1); } }
function scan(ctx, w, h) { ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 2) ctx.fillRect(0, y, w, 1); }

// gate camera looking at Daniel's car (seen from the front/side): headlights on, rain, optional figure in passenger seat
export function drawCarFeed(ctx, t, figure, w = 128, h = 96) {
  ctx.fillStyle = '#1a2622'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a4a46'); g.addColorStop(1, '#4a5650'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a3228'; ctx.fillRect(0, 60, w, 36); // road
  // car body (front view)
  ctx.fillStyle = '#5a6e78'; ctx.fillRect(34, 48, 60, 22); ctx.fillStyle = '#44565e'; ctx.fillRect(42, 32, 44, 18);
  ctx.fillStyle = '#10181c'; ctx.fillRect(45, 35, 38, 13); // windshield
  ctx.fillStyle = '#10181c'; ctx.fillRect(30, 66, 68, 4); ctx.fillStyle = '#050505'; ctx.fillRect(38, 68, 8, 7); ctx.fillRect(82, 68, 8, 7);
  // headlights glow
  const fl = 0.85 + Math.sin(t * 9) * 0.05; ctx.fillStyle = `rgba(255,244,204,${fl})`; ctx.fillRect(37, 54, 9, 5); ctx.fillRect(82, 54, 9, 5);
  const gl = ctx.createRadialGradient(41, 57, 1, 41, 57, 22); gl.addColorStop(0, 'rgba(255,244,204,.35)'); gl.addColorStop(1, 'rgba(255,244,204,0)'); ctx.fillStyle = gl; ctx.fillRect(10, 36, 60, 44);
  const gr = ctx.createRadialGradient(87, 57, 1, 87, 57, 22); gr.addColorStop(0, 'rgba(255,244,204,.35)'); gr.addColorStop(1, 'rgba(255,244,204,0)'); ctx.fillStyle = gr; ctx.fillRect(58, 36, 60, 44);
  if (figure) { // passenger side (right of the frame, left from the camera's view of the driver) — a still, upright shape
    ctx.fillStyle = '#05080a'; ctx.fillRect(68, 41, 9, 7); ctx.fillRect(70, 35, 6, 7); ctx.fillStyle = '#c8d4cc'; ctx.fillRect(71, 38, 1, 1); ctx.fillRect(74, 38, 1, 1);
  }
  // rain
  ctx.strokeStyle = 'rgba(190,210,220,.35)'; ctx.lineWidth = 1; for (let i = 0; i < 26; i++) { const x = (Math.random() * w) | 0, y = (Math.random() * h) | 0; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 7); ctx.stroke(); }
  grain(ctx, w, h); scan(ctx, w, h);
  ctx.fillStyle = 'rgba(200,255,200,.8)'; ctx.font = '8px monospace'; ctx.fillText('CAM 02  GATE', 4, 10); ctx.fillText('11/19/98 23:47', 4, h - 4);
  if (((t * 2) | 0) % 2 === 0) { ctx.fillStyle = '#e03020'; ctx.fillRect(w - 10, 5, 4, 4); }
}
export function drawBlank(ctx, w = 128, h = 96, text = '') { ctx.fillStyle = '#04100a'; ctx.fillRect(0, 0, w, h); if (text) { ctx.fillStyle = 'rgba(120,255,160,.85)'; ctx.font = '9px monospace'; ctx.fillText(text, 6, 14); } grain(ctx, w, h, 80, 0.1); scan(ctx, w, h); }
export function drawText(ctx, lines, w = 128, h = 96, color = 'rgba(120,255,160,.9)') {
  ctx.fillStyle = '#04100a'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = color; ctx.font = '8px monospace';
  lines.forEach((l, i) => ctx.fillText(l, 5, 12 + i * 9)); grain(ctx, w, h, 80, 0.1); scan(ctx, w, h);
}
export function crtOn(mon, on = true) { const sm = mon.userData.screenMat; if (sm) sm.color.set(on ? 0xffffff : 0x000000); mon.userData.on = on; }
// run a per-frame painter on a monitor; returns stop()
export function runFeed(G, mon, painter, fps = 14) {
  const ctx = mon.userData.ctx, tx = mon.userData.tex; let acc = 0, t = 0; crtOn(mon, true);
  const stop = G.addTicker((dt) => { t += dt; acc += dt; if (acc < 1 / fps) return; acc = 0; if (!mon.parent || !mon.visible) return; painter(ctx, t); tx.needsUpdate = true; });
  return () => { stop(); };
}

// ---------- VHS replay clips (archive video room): 0 dies, 1 disappears, 2 walks back into the installation, 3 home video, 4 director ----------
export const CLIP_LEN = [10.5, 9.5, 11, 11, 9];
function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); }
function fig(ctx, x, y, s, c = '#0a0c0c', walk = 0, lie = false, face = '#b8c4bc') {
  if (lie) { px(ctx, x - 8 * s, y - 2 * s, 12 * s, 3 * s, c); px(ctx, x + 4 * s, y - 3 * s, 4 * s, 4 * s, c); return; }
  const b = Math.abs(Math.sin(walk)) * s;
  px(ctx, x - 2 * s, y - 16 * s - b, 4 * s, 4 * s, c); px(ctx, x - 3 * s, y - 12 * s - b, 6 * s, 7 * s, c);
  const l = Math.sin(walk) * 2 * s; px(ctx, x - 3 * s + l, y - 5 * s, 2 * s, 5 * s, c); px(ctx, x + 1 * s - l, y - 5 * s, 2 * s, 5 * s, c);
  px(ctx, x - 1 * s, y - 15 * s - b, s, s, face);
}
function vhsFx(ctx, w, h, t, stamp) {
  const y = ((t * 23) % (h + 20)) - 10; ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(0, y, w, 3);
  for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.15})`; ctx.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 2 + (Math.random() * 6 | 0), 1); }
  if (Math.sin(t * 3.1) > 0.93) { const ty = (Math.random() * h) | 0; const img = ctx.getImageData(0, ty, w, 4); ctx.putImageData(img, 4 + (Math.random() * 10 | 0), ty); }
  ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let yy = 0; yy < h; yy += 2) ctx.fillRect(0, yy, w, 1);
  ctx.fillStyle = 'rgba(230,255,230,.85)'; ctx.font = '8px monospace'; ctx.fillText('PLAY \u25b6', 5, 10); ctx.fillText(stamp, 5, h - 5);
}
export function drawClip(ctx, t, idx, w = 128, h = 96) {
  if (idx === 0) { // gate -> figure walks from the car, stops, falls
    px(ctx, 0, 0, w, h, '#1c2624'); px(ctx, 0, 60, w, 36, '#2a3028'); px(ctx, 96, 22, 4, 40, '#3a3a38'); px(ctx, 118, 22, 4, 40, '#3a3a38'); px(ctx, 100, 22, 18, 3, '#3a3a38');
    px(ctx, 6, 48, 28, 14, '#4a5a64'); px(ctx, 10, 40, 18, 9, '#3a4850'); px(ctx, 33, 52, 5, 4, '#fff4cc'); const g = ctx.createRadialGradient(40, 54, 1, 40, 54, 30); g.addColorStop(0, 'rgba(255,244,204,.35)'); g.addColorStop(1, 'rgba(255,244,204,0)'); ctx.fillStyle = g; ctx.fillRect(30, 30, 70, 50);
    const k = Math.min(1, t / 6.2), x = 38 + 56 * k; if (t < 7.2) fig(ctx, x, 70, 1.4, '#080a0a', t * 5); else fig(ctx, x, 70, 1.4, '#080a0a', 0, true);
    ctx.strokeStyle = 'rgba(190,210,220,.3)'; for (let i = 0; i < 20; i++) { const rx = (Math.random() * w) | 0, ry = (Math.random() * h) | 0; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 2, ry + 6); ctx.stroke(); }
    if (t > 9) drawStatic(ctx, w, h, 1); vhsFx(ctx, w, h, t, 'NOV 19 23:51'); return; }
  if (idx === 1) { // elevator cabin: the figure is there, the light dips, the figure is gone
    px(ctx, 0, 0, w, h, '#3a403c'); px(ctx, 14, 8, 100, 80, '#4a504a'); px(ctx, 62, 8, 4, 80, '#2a2e2a'); px(ctx, 14, 80, 100, 8, '#2a2a28'); px(ctx, 56, 4, 16, 4, '#d8c070');
    const dark = (t > 5.0 && t < 5.5) || (t > 5.8 && t < 6.1); if (t < 5.9) fig(ctx, 64, 80, 2.2, '#0a0c0c', 0); if (t > 6.1 && t < 7) { px(ctx, 62, 20, 4, 6, '#ffffff'); }
    if (dark) { ctx.fillStyle = 'rgba(0,0,0,.85)'; ctx.fillRect(0, 0, w, h); }
    vhsFx(ctx, w, h, t, 'NOV 19 23:53'); if (t > 8.6) drawStatic(ctx, w, h, 1); return; }
  if (idx === 2) { // corridor: walks away, enters the door marked INSTALLATION by himself
    px(ctx, 0, 0, w, h, '#1c2420'); ctx.fillStyle = '#2c342e'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(48, 34); ctx.lineTo(48, 66); ctx.lineTo(0, h); ctx.fill(); ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(80, 34); ctx.lineTo(80, 66); ctx.lineTo(w, h); ctx.fill();
    px(ctx, 48, 34, 32, 32, '#0e1210'); px(ctx, 54, 40, 20, 26, t > 7.4 ? '#f0e4b0' : '#3a3a30'); ctx.fillStyle = '#c8c8b0'; ctx.font = '5px monospace'; ctx.fillText('INSTALLATION', 50, 38);
    const k = Math.min(1, t / 7); const s = 3.0 - 2.0 * k, y = 96 - 30 * k - 0; if (t < 8.6) fig(ctx, 64 - (t > 7.4 ? 0 : 0), y, s * (t > 7.6 ? Math.max(0.3, 1 - (t - 7.6)) : 1), '#060808', t * 4);
    ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(0, 0, w, h); vhsFx(ctx, w, h, t, 'NOV 19 23:58'); if (t > 9.2 && ((t * 3) | 0) % 2 === 0) { ctx.fillStyle = '#e8e0c0'; ctx.font = '8px monospace'; ctx.fillText('SUBJECT RETURNED', 22, 50); } return; }
  if (idx === 3) { // home video: a boy shows a drawing
    px(ctx, 0, 0, w, h, '#6a5238'); px(ctx, 0, 62, w, 34, '#5a4026'); px(ctx, 10, 12, 30, 22, '#88a8c8'); px(ctx, 12, 14, 12, 18, '#a8c8e8');
    const bob = Math.sin(t * 3) * 1.5; px(ctx, 48, 40 + bob, 34, 56, '#c0402c'); px(ctx, 54, 20 + bob, 22, 22, '#d8a880'); px(ctx, 58, 28 + bob, 3, 3, '#2a1a10'); px(ctx, 68, 28 + bob, 3, 3, '#2a1a10'); px(ctx, 60, 35 + bob, 8, 2, '#8a3a30'); px(ctx, 54, 16 + bob, 22, 7, '#4a2c18');
    px(ctx, 82, 44 + bob, 26, 20, '#f0ece0'); px(ctx, 86, 48 + bob, 4, 6, '#3a3a38'); px(ctx, 94, 50 + bob, 10, 2, '#3a3a38'); px(ctx, 90, 56 + bob, 14, 2, '#c04030');
    ctx.fillStyle = 'rgba(255,200,120,.12)'; ctx.fillRect(0, 0, w, h); vhsFx(ctx, w, h, t, 'HOME 11/02/86'); return; }
  // 4: director's address; something stands in the doorway behind him
  px(ctx, 0, 0, w, h, '#4a4c46'); px(ctx, 84, 12, 28, 60, '#2a2a28'); px(ctx, 0, 70, w, 26, '#3a3630'); px(ctx, 20, 60, 70, 8, '#5a4a38');
  const mo = Math.abs(Math.sin(t * 9)) * (t > 0.8 && t < 6 ? 1 : 0); px(ctx, 40, 24, 22, 22, '#c8a890'); px(ctx, 36, 46, 30, 18, '#2a3038'); px(ctx, 47, 38 + mo * 2, 8, 1 + mo * 2, '#5a2a20'); px(ctx, 44, 30, 3, 2, '#2a1a10'); px(ctx, 54, 30, 3, 2, '#2a1a10'); px(ctx, 38, 18, 24, 7, '#6a6a68');
  if (t > 6.2) { const d = Math.min(1, (t - 6.2) / 1.2); ctx.globalAlpha = d; fig(ctx, 98, 72, 2.0, '#050606', 0, false, '#000'); px(ctx, 94, 30, 8, 3, '#050606'); ctx.globalAlpha = 1; }
  vhsFx(ctx, w, h, t, 'NOV 19 23:30'); if (t > 8) drawStatic(ctx, w, h, 1);
}
