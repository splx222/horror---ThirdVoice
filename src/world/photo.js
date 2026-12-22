// Painted family photographs (canvas): a 1980s colour print with a white border, film grain, colour cast, camera date imprint,
// a crease, and a handwritten / stamped back. kind: 'mother' (Elizabeth, the photo from the car) or 'child' (Daniel, 8, file 09-D).
import * as THREE from 'three';
import { labelMat } from '../engine/textures.js';
// the owner's picture of Elizabeth (embedded as a data URL: the file:// build may not read image files into WebGL)
import MOTHER_URL from './img/mother-photo.jpg?inline';
import CHILD_URL from './img/daniel-photo.webp?inline';

const W = 192, H = 240, BORDER = 9;
const cache = {};

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function ell(x, cx, cy, rx, ry, fill, rot = 0) { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); x.fillStyle = fill; x.fill(); }
function radial(x, cx, cy, r0, r1, stops) { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
function linear(x, x0, y0, x1, y1, stops) { const g = x.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }

// soft, curly 1980s hair mass made of many overlapping shaded blobs
function hairMass(x, r, pts, base, light, dark, size) {
  for (const [px, py] of pts) {
    for (let k = 0; k < 3; k++) {
      const cx = px + (r() - 0.5) * size * 0.8, cy = py + (r() - 0.5) * size * 0.8, rr = size * (0.55 + r() * 0.5);
      x.fillStyle = radial(x, cx - rr * 0.3, cy - rr * 0.35, rr * 0.1, rr, [[0, light], [0.55, base], [1, dark]]); x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2); x.fill();
    }
  }
}
function strands(x, r, n, x0, x1, y0, y1, col, w = 1) {
  x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round';
  for (let i = 0; i < n; i++) { const sx = x0 + r() * (x1 - x0), sy = y0 + r() * (y1 - y0), len = 8 + r() * 16, a = -0.6 + r() * 1.2 + Math.PI / 2;
    x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + Math.cos(a) * len * 0.5 + (r() - 0.5) * 6, sy + Math.sin(a) * len * 0.5, sx + Math.cos(a) * len, sy + Math.sin(a) * len); x.stroke(); }
}

// a hair silhouette (path built by `shape`) filled with a lit gradient and textured with fine wavy strands + curl glints
function hair(x, r, shape, o) {
  x.save(); x.beginPath(); shape(x); x.closePath();
  x.fillStyle = linear(x, o.x0 ?? 50, 0, o.x1 ?? 150, 0, [[0, o.light], [0.45, o.mid], [1, o.dark]]); x.fill(); x.clip();
  const b = o.box; // [x0, y0, x1, y1]
  for (let i = 0; i < (o.n ?? 220); i++) {
    const sx = b[0] + r() * (b[2] - b[0]), sy = b[1] + r() * (b[3] - b[1]) - 10, len = (o.len ?? 26) * (0.6 + r() * 0.8), amp = (o.wave ?? 2.2) * (0.5 + r()), ph = r() * 6, lean = (sx - (b[0] + b[2]) / 2) * (o.lean ?? 0.012);
    x.strokeStyle = r() < 0.5 ? `rgba(${o.hl},${0.18 + r() * 0.3})` : `rgba(${o.sh},${0.2 + r() * 0.35})`; x.lineWidth = 0.6 + r() * 0.9; x.beginPath();
    for (let k = 0; k <= 8; k++) { const t = k / 8, yy = sy + t * len, xx = sx + Math.sin(ph + t * 5.5) * amp + lean * t * len; if (k === 0) x.moveTo(xx, yy); else x.lineTo(xx, yy); }
    x.stroke();
  }
  for (let i = 0; i < (o.curls ?? 0); i++) { const cx = b[0] + r() * (b[2] - b[0]), cy = b[1] + r() * (b[3] - b[1]), rr = 2.5 + r() * 3.5; x.strokeStyle = `rgba(${o.hl},${0.25 + r() * 0.3})`; x.lineWidth = 0.9; x.beginPath(); x.arc(cx, cy, rr, r() * 3, r() * 3 + 3.6); x.stroke(); }
  // depth: darker towards the far (right) side and the bottom
  x.fillStyle = linear(x, 0, b[1], 0, b[3], [[0, 'rgba(0,0,0,0)'], [1, 'rgba(20,10,5,0.35)']]); x.fillRect(b[0] - 5, b[1] - 5, b[2] - b[0] + 10, b[3] - b[1] + 10);
  x.restore();
}
function eye(x, cx, cy, look, iris) {
  // socket shadow, white, iris, pupil, catch-light, lid line and lashes
  ell(x, cx, cy + 0.5, 8.5, 5, 'rgba(120,70,50,0.22)');
  x.save(); x.beginPath(); x.moveTo(cx - 6.5, cy); x.quadraticCurveTo(cx, cy - 4.6, cx + 6.5, cy); x.quadraticCurveTo(cx, cy + 3.6, cx - 6.5, cy); x.closePath(); x.fillStyle = '#ece6dc'; x.fill(); x.clip();
  ell(x, cx + look, cy - 0.2, 3.3, 3.3, radial(x, cx + look, cy, 0.5, 3.3, [[0, iris[0]], [0.7, iris[1]], [1, '#2a1a10']]));
  ell(x, cx + look, cy - 0.2, 1.4, 1.4, '#120a06'); ell(x, cx + look - 1.1, cy - 1.3, 0.8, 0.7, 'rgba(255,255,255,0.9)');
  x.fillStyle = 'rgba(90,50,30,0.25)'; x.fillRect(cx - 7, cy - 5, 14, 2.2); x.restore();
  x.strokeStyle = '#2a1810'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx - 7, cy + 0.4); x.quadraticCurveTo(cx, cy - 5.2, cx + 7, cy + 0.2); x.stroke();
  x.strokeStyle = 'rgba(130,80,60,0.5)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(cx - 5, cy - 3.4); x.quadraticCurveTo(cx, cy - 7.2, cx + 5.5, cy - 3.6); x.stroke(); // crease of the lid
}

function filmFinish(x, r, o) {
  const iw = W - BORDER * 2, ih = H - BORDER * 2 - 4;
  // warm colour cast + slight fade (old Kodak print), vignette
  x.save(); x.beginPath(); x.rect(BORDER, BORDER, iw, ih); x.clip();
  x.globalCompositeOperation = 'soft-light'; x.fillStyle = o.cast ?? 'rgba(230,170,90,0.55)'; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(60,50,60,0.16)'; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = radial(x, W / 2, H / 2 - 10, 50, 150, [[0, 'rgba(255,255,255,1)'], [1, o.vig ?? 'rgba(120,100,90,1)']]); x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'source-over';
  // date imprint (orange LED digits, lower right) like a 1980s compact camera
  if (o.date) { x.font = 'bold 9px monospace'; x.textAlign = 'right'; x.fillStyle = 'rgba(255,140,40,0.85)'; x.shadowColor = 'rgba(255,90,0,0.8)'; x.shadowBlur = 3; x.fillText(o.date, BORDER + iw - 6, BORDER + ih - 6); x.shadowBlur = 0; }
  x.restore();
  // border: yellowed paper, a little grime
  x.fillStyle = '#e9e2cc'; x.fillRect(0, 0, W, BORDER); x.fillRect(0, H - BORDER - 4, W, BORDER + 4); x.fillRect(0, 0, BORDER, H); x.fillRect(W - BORDER, 0, BORDER, H);
  x.strokeStyle = 'rgba(80,60,40,0.35)'; x.lineWidth = 1; x.strokeRect(BORDER - 0.5, BORDER - 0.5, iw + 1, ih + 1);
  for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(110,90,60,${0.05 + r() * 0.1})`; const s = 2 + r() * 7; x.beginPath(); x.arc(r() * W, r() < 0.5 ? r() * 9 : H - r() * 12, s, 0, 7); x.fill(); }
  // crease across one corner + worn corners
  x.strokeStyle = 'rgba(255,250,235,0.55)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(W * 0.62, H); x.quadraticCurveTo(W * 0.8, H * 0.86, W, H * 0.7); x.stroke();
  x.strokeStyle = 'rgba(60,40,30,0.25)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(W * 0.62 + 1, H); x.quadraticCurveTo(W * 0.8 + 1, H * 0.86 + 1, W, H * 0.7 + 1.2); x.stroke();
  for (const [cx, cy] of [[0, 0], [W, 0], [0, H], [W, H]]) { x.fillStyle = radial(x, cx, cy, 0, 9, [[0, 'rgba(200,190,160,0.9)'], [1, 'rgba(200,190,160,0)']]); x.fillRect(cx - 9, cy - 9, 18, 18); }
  // grain
  const id = x.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * (o.grain ?? 18); d[i] += n; d[i + 1] += n; d[i + 2] += n * 1.1; }
  x.putImageData(id, 0, 0);
}

function paintMother(x) {
  const r = rng(1986);
  const L = BORDER, T = BORDER, iw = W - BORDER * 2, ih = H - BORDER * 2 - 4;
  x.save(); x.beginPath(); x.rect(L, T, iw, ih); x.clip();
  // kitchen behind her: warm wall, a bright window on the left, cupboards, a hanging plant
  x.fillStyle = linear(x, 0, T, 0, T + ih, [[0, '#9a8466'], [0.6, '#7a6650'], [1, '#4e3e30']]); x.fillRect(L, T, iw, ih);
  x.filter = 'blur(3px)';
  x.fillStyle = '#e8e0c4'; x.fillRect(L - 4, T + 18, 62, 92); x.fillStyle = '#c8d0c8'; x.fillRect(L + 4, T + 26, 22, 34); x.fillRect(L + 30, T + 26, 22, 34); x.fillRect(L + 4, T + 66, 22, 36); x.fillRect(L + 30, T + 66, 22, 36);
  x.fillStyle = '#6a4e34'; x.fillRect(L + 120, T - 4, 70, 58); x.fillStyle = '#5a422c'; x.fillRect(L + 126, T + 2, 26, 46); x.fillRect(L + 156, T + 2, 26, 46);
  x.fillStyle = '#3e5a30'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(L + 70 + r() * 30, T + 10 + r() * 26, 8, 4, r() * 3, 0, 7); x.fill(); }
  x.fillStyle = '#c8b898'; x.fillRect(L, T + 150, iw, 70);
  x.filter = 'none';
  x.fillStyle = radial(x, L + 28, T + 60, 4, 90, [[0, 'rgba(255,245,215,0.85)'], [1, 'rgba(255,240,210,0)']]); x.fillRect(L, T, iw, ih); // window glow
  // hair behind the shoulders
  const MH = { light: '#a2704a', mid: '#5e3a22', dark: '#2a170c', hl: '200,150,100', sh: '25,12,6', curls: 40, wave: 2.6 };
  hair(x, r, (x) => { x.moveTo(97, 60); x.bezierCurveTo(134, 56, 156, 82, 156, 118); x.bezierCurveTo(158, 150, 162, 176, 150, 196); x.bezierCurveTo(140, 204, 126, 200, 122, 190); x.lineTo(72, 190);
    x.bezierCurveTo(68, 200, 52, 204, 44, 196); x.bezierCurveTo(32, 176, 36, 150, 38, 118); x.bezierCurveTo(38, 82, 60, 56, 97, 60); }, { ...MH, box: [34, 56, 162, 204], n: 320 });
  // shoulders: soft blue blouse, a white collar, a thin gold chain
  x.fillStyle = linear(x, 30, 0, 170, 0, [[0, '#9ab0c6'], [0.45, '#b6c8d8'], [1, '#6e8296']]);
  x.beginPath(); x.moveTo(L - 4, T + ih); x.lineTo(L + 6, T + 196); x.quadraticCurveTo(L + 20, T + 170, 70, 176); x.lineTo(122, 176); x.quadraticCurveTo(L + 158, T + 170, L + 168, T + 196); x.lineTo(L + iw + 4, T + ih); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(70,90,110,0.5)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(60, 206); x.quadraticCurveTo(70, 222, 64, 232); x.moveTo(134, 206); x.quadraticCurveTo(124, 222, 130, 232); x.stroke();
  // neck (shaded under the jaw)
  x.fillStyle = linear(x, 80, 0, 114, 0, [[0, '#c8936e'], [0.4, '#dcae8a'], [1, '#a87452']]); x.beginPath(); x.moveTo(82, 150); x.lineTo(80, 184); x.quadraticCurveTo(97, 194, 114, 184); x.lineTo(112, 150); x.closePath(); x.fill();
  x.fillStyle = 'rgba(110,60,40,0.35)'; x.beginPath(); x.ellipse(97, 158, 16, 7, 0, 0, Math.PI); x.fill();
  x.fillStyle = '#f0ece2'; x.beginPath(); x.moveTo(78, 178); x.lineTo(97, 196); x.lineTo(86, 202); x.lineTo(70, 184); x.closePath(); x.fill(); x.beginPath(); x.moveTo(116, 178); x.lineTo(97, 196); x.lineTo(108, 202); x.lineTo(124, 184); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(200,160,60,0.9)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(84, 181); x.quadraticCurveTo(97, 193, 110, 181); x.stroke();
  // face: oval with light from the window (left), cheek and jaw shading on the right
  x.fillStyle = radial(x, 86, 110, 4, 46, [[0, '#f0caa8'], [0.55, '#e0b08c'], [1, '#b87e5a']]);
  x.beginPath(); x.moveTo(97, 74); x.bezierCurveTo(124, 74, 132, 100, 130, 124); x.bezierCurveTo(128, 146, 114, 160, 97, 162); x.bezierCurveTo(80, 160, 66, 146, 64, 124); x.bezierCurveTo(62, 100, 70, 74, 97, 74); x.closePath(); x.fill();
  x.save(); x.clip(); x.fillStyle = linear(x, 96, 0, 134, 0, [[0, 'rgba(120,60,40,0)'], [1, 'rgba(110,55,35,0.45)']]); x.fillRect(96, 70, 40, 100);
  x.fillStyle = radial(x, 80, 132, 1, 12, [[0, 'rgba(225,120,110,0.35)'], [1, 'rgba(225,120,110,0)']]); x.fillRect(60, 115, 40, 35);
  x.fillStyle = radial(x, 115, 132, 1, 11, [[0, 'rgba(215,110,100,0.3)'], [1, 'rgba(215,110,100,0)']]); x.fillRect(98, 115, 35, 35); x.restore();
  // brows, eyes (she looks a little past the camera), nose, smile
  x.strokeStyle = '#4a2c1c'; x.lineCap = 'round'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(74, 103); x.quadraticCurveTo(82, 98, 91, 102); x.stroke(); x.beginPath(); x.moveTo(103, 102); x.quadraticCurveTo(112, 98, 120, 103); x.stroke();
  eye(x, 83, 112, 1.6, ['#7a5434', '#4a2e1a']); eye(x, 111, 112, 1.6, ['#7a5434', '#4a2e1a']);
  x.strokeStyle = 'rgba(130,70,45,0.55)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(99, 112); x.quadraticCurveTo(103, 124, 101, 131); x.stroke();
  ell(x, 96, 132, 6, 3, 'rgba(150,80,55,0.35)'); ell(x, 93, 133, 1.6, 1.1, 'rgba(70,30,20,0.6)'); ell(x, 101, 133, 1.6, 1.1, 'rgba(70,30,20,0.6)'); ell(x, 96, 129, 2.2, 1.6, 'rgba(255,235,215,0.45)');
  x.fillStyle = '#a8544c'; x.beginPath(); x.moveTo(83, 145); x.quadraticCurveTo(90, 141, 97, 143); x.quadraticCurveTo(104, 141, 111, 145); x.quadraticCurveTo(97, 147, 83, 145); x.fill();
  x.fillStyle = '#f4ece0'; x.beginPath(); x.moveTo(85, 145.5); x.quadraticCurveTo(97, 149, 109, 145.5); x.quadraticCurveTo(97, 151, 85, 145.5); x.fill();
  x.fillStyle = '#b8665c'; x.beginPath(); x.moveTo(84, 146); x.quadraticCurveTo(97, 156, 110, 146); x.quadraticCurveTo(97, 151.5, 84, 146); x.fill();
  x.strokeStyle = 'rgba(120,60,40,0.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(81, 143); x.quadraticCurveTo(82, 146, 84, 147); x.moveTo(113, 143); x.quadraticCurveTo(112, 146, 110, 147); x.stroke(); // smile lines
  ell(x, 97, 156, 7, 2, 'rgba(255,230,210,0.25)'); // chin highlight
  // feathered 1980s fringe + volume framing the face, gold studs
  // side locks falling past the cheeks onto the shoulders, then feathered bangs swept to one side (they stop above the brows)
  hair(x, r, (x) => { x.moveTo(66, 84); x.bezierCurveTo(60, 110, 66, 140, 70, 160); x.bezierCurveTo(74, 176, 68, 194, 58, 206); x.bezierCurveTo(46, 200, 40, 180, 44, 150); x.bezierCurveTo(46, 118, 50, 92, 66, 84); }, { ...MH, box: [40, 82, 76, 208], n: 90, curls: 14 });
  hair(x, r, (x) => { x.moveTo(128, 84); x.bezierCurveTo(136, 110, 130, 140, 126, 160); x.bezierCurveTo(122, 176, 128, 194, 138, 206); x.bezierCurveTo(150, 200, 156, 180, 152, 150); x.bezierCurveTo(150, 118, 146, 92, 128, 84); }, { ...MH, box: [120, 82, 158, 208], n: 90, curls: 14 });
  hair(x, r, (x) => { x.moveTo(62, 100); x.bezierCurveTo(60, 74, 84, 62, 100, 64); x.bezierCurveTo(120, 64, 136, 76, 134, 100); x.bezierCurveTo(126, 90, 118, 88, 112, 92); x.bezierCurveTo(104, 86, 92, 84, 84, 92); x.bezierCurveTo(76, 90, 68, 94, 62, 100); },
    { ...MH, box: [58, 60, 138, 102], n: 110, len: 16, lean: -0.03, curls: 10 });
  ell(x, 64, 140, 1.8, 1.8, '#e0b850'); ell(x, 131, 140, 1.8, 1.8, '#c89a40');
  x.restore();
  filmFinish(x, r, { date: "9 14 '86" });
}

function paintBlankPrint(x) { x.fillStyle = '#d9d3c4'; x.fillRect(0, 0, W, H); filmFinish(x, rng(819), { date: "11 2 '86" }); }
// Daniel's print (09-D): the owner's picture, a square render; cropped to the print's shape, keeping the head and shoulders
function paintChildPhoto(x, img) {
  const r = rng(819), iw = W - BORDER * 2, ih = H - BORDER * 2 - 4;
  x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  const sh = img.naturalHeight, sw = Math.min(img.naturalWidth, sh * (iw / ih)), sx = (img.naturalWidth - sw) / 2;
  x.drawImage(img, sx, 0, sw, sh, BORDER, BORDER, iw, ih);
  filmFinish(x, r, { date: "11 2 '86", cast: 'rgba(220,180,110,0.45)' });
}

function paintBack(x, kind) {
  const r = rng(kind === 'mother' ? 77 : 78);
  x.fillStyle = '#e6e0cf'; x.fillRect(0, 0, W, H);
  // photo paper watermark lines
  x.save(); x.translate(W / 2, H / 2); x.rotate(-0.5); x.font = '9px sans-serif'; x.fillStyle = 'rgba(120,120,130,0.18)';
  for (let yy = -200; yy < 200; yy += 22) x.fillText('KODAK PAPER  KODAK PAPER  KODAK PAPER', -170 + ((yy / 22) % 2) * 20, yy); x.restore();
  for (let i = 0; i < 10; i++) { x.fillStyle = `rgba(140,110,70,${0.05 + r() * 0.08})`; x.beginPath(); x.arc(r() * W, r() * H, 3 + r() * 10, 0, 7); x.fill(); }
  if (kind === 'mother') {
    // her handwriting, blue ballpoint
    x.save(); x.translate(26, 96); x.rotate(-0.06); x.fillStyle = '#23367a';
    x.font = 'italic 21px "Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive'; x.fillText('Back by', 4, 0); x.fillText('dinner.', 22, 30);
    x.font = 'italic 15px "Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive'; x.fillText('— Mom, 1986', 26, 66); x.restore();
    x.strokeStyle = 'rgba(35,54,122,0.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(60, 190); x.bezierCurveTo(80, 182, 100, 198, 128, 186); x.stroke(); // a little heart-ish flourish
  } else {
    x.save(); x.translate(W / 2, H / 2); x.rotate(-0.12); x.strokeStyle = 'rgba(150,30,60,0.75)'; x.lineWidth = 3; x.strokeRect(-56, -26, 112, 52);
    x.fillStyle = 'rgba(150,30,60,0.75)'; x.font = 'bold 13px monospace'; x.textAlign = 'center'; x.fillText('STATION 09', 0, -8); x.font = 'bold 22px monospace'; x.fillText('09-D', 0, 18); x.restore();
    x.fillStyle = '#2a2a30'; x.font = 'italic 14px "Segoe Script", cursive'; x.fillText('Danny, 8', 30, 200);
  }
}

// the real photograph of her, printed like the others: white border, a light warm cast, date imprint, crease, grain
function paintMotherPhoto(x, img) {
  const r = rng(1987), iw = W - BORDER * 2, ih = H - BORDER * 2 - 4;
  x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(img, BORDER, BORDER, iw, ih);
  filmFinish(x, r, { date: "6 14 '86", cast: 'rgba(230,180,110,0.28)', vig: 'rgba(200,185,170,1)', grain: 12 });
}
// the decoded picture of each kind (decoded as soon as the game loads, so the print is the photograph from its first frame)
const PICS = { mother: MOTHER_URL, child: CHILD_URL };
const PRINTS = { mother: paintMotherPhoto, child: paintChildPhoto };
const pics = {};
const picFor = (kind) => { if (!pics[kind]) { pics[kind] = new Image(); pics[kind].src = PICS[kind]; } return pics[kind]; };
const decoded = (im) => !!(im && im.complete && im.naturalWidth);
function texFor(kind, side) {
  const key = kind + side; if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  const real = side === 'front' && PICS[kind] != null;
  const im = real ? picFor(kind) : null;
  if (real && decoded(im)) PRINTS[kind](x, im);
  else if (side === 'front') { if (kind === 'child') paintBlankPrint(x); else paintMother(x); } // a stand-in until the picture has decoded (a few ms)
  else paintBack(x, kind);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 1;
  if (real && !decoded(im)) {
    const done = () => { PRINTS[kind](x, im); t.needsUpdate = true; };
    if (im.decode) im.decode().then(done, () => {}); else im.addEventListener('load', done, { once: true });
  }
  return (cache[key] = t);
}
if (typeof Image !== 'undefined') { picFor('mother'); picFor('child'); }

let geoCache = null;
// a 3.5 × 4.5 in print, very slightly curled; front faces +y (like the flat prop it replaces), back shows the other side
export function photoMesh(kind = 'mother') {
  if (!geoCache) {
    const g = new THREE.PlaneGeometry(0.089, 0.114, 8, 2); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const xx = p.getX(i); p.setY(i, 0.0012 + (xx * xx) / (0.0445 * 0.0445) * 0.0026); }
    g.computeVertexNormals(); geoCache = g;
  }
  const grp = new THREE.Group();
  const front = new THREE.Mesh(geoCache, labelMat(texFor(kind, 'front'))); front.castShadow = true; front.receiveShadow = true;
  const bm = labelMat(texFor(kind, 'back')); bm.side = THREE.BackSide; const back = new THREE.Mesh(geoCache, bm); back.scale.x = -1; back.receiveShadow = true;
  grp.add(front, back); return grp;
}
