import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Renderer } from '@game/engine/renderer.js';

const CH = [
  { id: 'elizabeth', name: 'Elizabeth', where: 'Reconstruction chamber, Endings A and C', exp: ['cry', 'frozen', 'smile', 'scream', 'talk'], pose: ['lean'] },
  { id: 'echo-first-form', name: 'The Echo: first form', where: 'Medical wing corridor', exp: ['smile', 'scream', 'talk'], pose: ['tilt', 'wave'], sway: 1 },
  { id: 'echo-final-form', name: 'The Echo: final form', where: 'The chase', exp: [], pose: ['reach', 'tilt'], ripple: 1 },
  { id: 'scientist', name: 'Scientist', where: 'Living room, white coat', exp: ['frozen', 'smile', 'blink'], pose: ['sink', 'tilt'] },
  { id: 'guard', name: 'Security guard', where: 'Living room, blue-grey uniform', exp: ['frozen', 'smile', 'blink'], pose: ['sink', 'tilt'] },
  { id: 'director', name: 'Station director', where: 'Kitchen, by the sink', exp: ['frozen', 'smile', 'blink'], pose: ['sink', 'tilt'] },
  { id: 'little-daniel', name: 'Little Daniel, 8', where: 'Playroom', exp: ['cry', 'frozen', 'smile', 'blink'], pose: ['sink', 'tilt'] },
  { id: 'daniel', name: 'Daniel, 20', where: 'Extra: the mirror in Ending B', exp: ['frozen', 'smile', 'scream', 'blink'], pose: ['tilt'] },
];
// ---- poses: rotations about the figure's own axes at a bone, as degrees (x: nod, y: tilt sideways, z: turn), Blender axes ----
const X = [1, 0, 0], Y = [0, 0, -1], Z = [0, 1, 0];
const T = (b, ...r) => [b, r];
const POSES = {
  tilt: [T('neck03', [Y, 7]), T('head', [Y, 15], [X, -4])],
  wave: [T('neck03', [Y, 7]), T('head', [Y, 15], [X, -4]), T('clavicle.R', [Y, 8]), T('upperarm01.R', [Y, 40], [X, -16]), T('lowerarm01.R', [Y, 112], [X, -10]), T('wrist.R', [Z, -55], [Y, -16])],
  reach: [T('spine02', [X, 14]), T('neck01', [X, -6]), T('head', [X, -10], [Y, 8]), T('upperarm01.L', [X, -58], [Z, -10]), T('lowerarm01.L', [X, -18]), T('wrist.L', [X, 14]), T('upperarm01.R', [X, -46], [Z, 10]), T('lowerarm01.R', [X, -34]), T('wrist.R', [X, 14])],
  lean: [T('spine03', [X, 10]), T('spine01', [X, 8]), T('neck03', [X, -6]), T('head', [X, -12], [Y, 10])],
  sink: [T('neck01', [X, 10]), T('head', [X, 9])],
};
const BASE = 7;
const canvas = document.getElementById('c'); const R = new Renderer(canvas); const gl = R.gl;
const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 60); const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.minDistance = 0.35; ctl.maxDistance = 9;
R.onResize = (a) => { cam.aspect = a; cam.updateProjectionMatrix(); }; cam.aspect = R.aspect; cam.updateProjectionMatrix();
// studio light
const pm = new THREE.PMREMGenerator(gl); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
const studio = new THREE.Group(); { const k = new THREE.DirectionalLight(0xfff0e2, 2.0); k.position.set(-2.9, 3.4, 2.6); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -1.6, right: 1.6, top: 2.4, bottom: -1.2, near: 0.5, far: 9 }); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.012; const r = new THREE.DirectionalLight(0xcfe0ff, .9); r.position.set(2, 2.4, -3); const f = new THREE.DirectionalLight(0xdce8ff, .22); f.position.set(3, 1.4, 2.5); studio.add(k, k.target, r, f); k.target.position.set(0, 1, 0); }
const disc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.35 })); disc.receiveShadow = true; studio.add(disc); scene.add(studio);
// the game's dark: a tiled corridor lit by the flashlight
const dark = new THREE.Group(); { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const S = (s) => { let x = Math.sin(s * 127.1) * 43758.5; return x - Math.floor(x); };
  const tex = (f, rx, ry) => { const c = document.createElement('canvas'); c.width = c.height = 128; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.repeat.set(rx, ry); return t; };
  const fl = tex((g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 70 + S(x * 7 + y * 31) * 30 + ((x + y) & 1 ? 34 : 0); g.fillStyle = `rgb(${v},${v * 1.03},${v * 0.95})`; g.fillRect(x * 16, y * 16, 15, 15); } }, 5, 8);
  const wl = tex((g) => { g.fillStyle = '#8a938a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4c5d50'; g.fillRect(0, 70, 128, 58); for (let i = 0; i < 700; i++) { const v = S(i) * 60; g.fillStyle = `rgba(${40 + v},${44 + v},${38 + v},.35)`; g.fillRect(S(i + 900) * 128, S(i + 1900) * 128, 1 + S(i + 5) * 5, 1 + S(i + 6) * 7); } }, 4, 1);
  const L = (t) => new THREE.MeshLambertMaterial({ map: t }); const flo = new THREE.Mesh(new THREE.PlaneGeometry(4, 12).rotateX(-Math.PI / 2), L(fl)); flo.receiveShadow = true; dark.add(flo);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 3).rotateY(-s * Math.PI / 2), L(wl)); w.position.set(s * 1.9, 1.5, 0); w.receiveShadow = true; dark.add(w); }
  const b = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), L(wl)); b.position.set(0, 1.5, -2.6); b.receiveShadow = true; dark.add(b);
  dark.add(new THREE.AmbientLight(0x7f8c94, 0.35)); }
const spot = new THREE.SpotLight(0xfff0d0, BASE, 22, 0.52, 0.55, 1.15); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.002; dark.add(spot, spot.target); scene.add(dark);
// ---- models ----
const cache = {}; let cur = null, game = false, expr = null, pose = null, t0 = 0, spin = false; window.GLB = window.GLB || {};
const bytes = (s) => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; };
const script = (id) => new Promise((ok, no) => { if (window.GLB[id]) return ok(); const s = document.createElement('script'); s.src = `${id}/${id}.js`; s.onload = ok; s.onerror = no; document.head.append(s); });
function small(map, n) { const im = map.image, c = document.createElement('canvas'); const k = Math.min(1, n / Math.max(im.width, im.height)); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = map.colorSpace; t.flipY = map.flipY; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.channel = map.channel; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapNearestFilter; return t; }
async function load(d) {
  if (cache[d.id]) return cache[d.id]; await script(d.id);
  const g = await new Promise((ok, no) => new GLTFLoader().parse(bytes(window.GLB[d.id]), '', ok, no)); delete window.GLB[d.id];
  const m = { d, root: g.scene, meshes: [], bones: {}, rest: {}, tris: 0 }; g.scene.traverse((o) => { if (o.isBone) { m.bones[o.name] = o; m.rest[o.name] = o.quaternion.clone(); } if (o.isMesh) { m.meshes.push(o); o.frustumCulled = false; m.tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  for (const o of m.meshes) { const a = o.material; o.castShadow = !/lens|tears/.test(a.name); o.receiveShadow = !/hair|lash|lens|tears|eye/.test(a.name); if (a.map) a.map.anisotropy = 8; a.envMapIntensity = 0.30; if (/hair/.test(a.name)) { a.envMapIntensity = 0.22; a.roughness = 0.62; a.alphaToCoverage = true; }
    o.userData.std = a; o.userData.lam = new THREE.MeshLambertMaterial({ color: a.color, map: a.map ? small(a.map, /skin|hair/.test(a.name) ? 512 : 256) : null, side: a.side, transparent: a.transparent, opacity: a.opacity, alphaTest: a.alphaTest, emissive: /tears/.test(a.name) ? 0x99a2a8 : 0 }); }
  const bb = new THREE.Box3(); m.bones.head && m.root.updateMatrixWorld(true); m.head = m.bones['eyeL'] || m.bones['eye.L'] || m.bones.head; const p = new THREE.Vector3(); m.head.getWorldPosition(p); m.eye = p; return (cache[d.id] = m);
}
const bone = (m, b) => m.bones[b] || m.bones[b.replace('.', '')];
const _p = new THREE.Quaternion(), _w = new THREE.Quaternion(), _r = new THREE.Quaternion(), _v = new THREE.Vector3();
function turn(m, b, rots, k = 1) { const o = bone(m, b); if (!o) return; o.parent.updateWorldMatrix(true, false); o.updateWorldMatrix(false, false); o.getWorldQuaternion(_w); o.parent.getWorldQuaternion(_p).invert(); for (const [ax, dg] of rots) { _r.setFromAxisAngle(_v.fromArray(ax), dg * k * Math.PI / 180); _w.premultiply(_r); } o.quaternion.copy(_p.multiply(_w)); }
let ek = 0, pk = 0, shownE = null, shownP = null;
function animate(m, t, dt) {
  for (const n in m.rest) m.bones[n].quaternion.copy(m.rest[n]);
  const ease = (a, on) => a + ((on ? 1 : 0) - a) * Math.min(1, dt * 4.5);
  if (expr !== shownE) { ek = ease(ek, false); if (ek < 0.04) { shownE = expr; ek = 0; } } else ek = ease(ek, !!expr);
  if (pose !== shownP) { pk = ease(pk, false); if (pk < 0.04) { shownP = pose; pk = 0; } } else pk = ease(pk, !!pose);
  if (shownP) for (const [b, r] of POSES[shownP]) turn(m, b, r, pk);
  if (shownP === 'wave') turn(m, 'lowerarm01.R', [[Y, Math.sin(t * 2.3) * 9 * pk]]);
  const br = Math.sin(t * 1.35); if (!m.d.still) { turn(m, 'spine01', [[X, br * 0.35]]); turn(m, 'clavicle.L', [[Y, -br * 0.5]]); turn(m, 'clavicle.R', [[Y, br * 0.5]]); }
  if (m.d.sway) turn(m, 'head', [[Y, Math.sin(t * 0.43) * 2.2]]);
  if (m.d.ripple) { const j = Math.sin(t * 31) * Math.max(0, Math.sin(t * 1.7) - 0.86) * 26; turn(m, 'head', [[Y, j], [X, j * 0.4]]); }
  const blink = Math.max(0, 1 - Math.abs(((t * 0.24) % 1) - 0.5) * 60);
  for (const o of m.meshes) { const dic = o.morphTargetDictionary; if (/tears/.test(o.userData.std.name)) { o.visible = shownE === 'cry' && ek > 0.1; } if (!dic) continue; for (const k in dic) o.morphTargetInfluences[dic[k]] = k === shownE ? ek : k === 'blink' && !m.d.ripple && shownE !== 'frozen' && !m.d.sway ? blink : 0; if ('waveA' in dic) { o.morphTargetInfluences[dic.waveA] = Math.cos(t * 7) * 0.9; o.morphTargetInfluences[dic.waveB] = Math.sin(t * 7) * 0.9; } }
}
const view = { face: (m) => [[0.02, m.eye.y - 0.02, m.eye.z + (game ? 1.45 : 1.0)], [0, m.eye.y - 0.035, m.eye.z * 0.5]], body: (m) => [[0.5, m.eye.y * 0.68, 4.2], [0, m.eye.y * 0.53, 0]], top: (m) => [[0.1, m.eye.y + 0.95, m.eye.z + 0.75], [0, m.eye.y + 0.03, 0]], back: (m) => [[-0.8, m.eye.y * 0.85, -3.9], [0, m.eye.y * 0.55, 0]] };
let vw = 'body'; function look(v) { vw = v; const [a, b] = view[v](cur); cam.position.fromArray(a); ctl.target.fromArray(b); ctl.update(); marks(); }
function mats() { studio.visible = !game; dark.visible = game; scene.environment = game ? null : env; scene.background = new THREE.Color(game ? 0x000000 : 0x565b5e); scene.fog = game ? new THREE.Fog(0x050706, 3, 11) : null; if (cur) for (const o of cur.meshes) o.material = game ? o.userData.lam : o.userData.std; }
const $ = (q) => document.querySelector(q), el = (t, x, f) => { const b = document.createElement('button'); b.textContent = t; b.dataset.k = x; b.onclick = f; return b; };
const cap = (s) => ({ cry: 'Crying', frozen: 'Frozen stare', smile: 'Smile', scream: 'Scream', talk: 'Speaking', blink: 'Eyes closed', tilt: 'Head tilt', wave: 'Waving', reach: 'Reaching', lean: 'Leaning in', sink: 'Head down' }[s]);
function marks() { document.querySelectorAll('#list button').forEach((b) => b.setAttribute('aria-pressed', cur && b.dataset.k === cur.d.id)); document.querySelectorAll('#exp button').forEach((b) => b.setAttribute('aria-pressed', (expr || '') === b.dataset.k)); document.querySelectorAll('#pose button').forEach((b) => b.setAttribute('aria-pressed', (pose || '') === b.dataset.k)); document.querySelectorAll('#view button').forEach((b) => b.setAttribute('aria-pressed', vw === b.dataset.k)); $('#look').setAttribute('aria-pressed', game); }
let want = 0; async function show(id) {
  const d = CH.find((c) => c.id === id), n = ++want; $('#where').textContent = 'Loading…'; let m; try { m = await load(d); } catch (e) { console.error(e); $('#where').textContent = 'This model did not load. Keep the viewer inside its folder, next to the model folders.'; return; } if (n !== want) return;
  if (cur) scene.remove(cur.root); cur = m; scene.add(m.root); expr = pose = shownE = shownP = null; ek = pk = 0; $('#name').textContent = d.name; $('#where').textContent = d.where; $('#info').textContent = `${Math.round(m.tris / 1000)}k triangles · ${Object.keys(m.bones).length} bones · ${m.eye.y.toFixed(2)} m eye height`;
  $('#exp').replaceChildren(...(d.exp.length ? ['', ...d.exp].map((e) => el(e ? cap(e) : 'Neutral', e, () => { expr = e || null; marks(); })) : [])); $('#expH').hidden = !d.exp.length; $('#pose').replaceChildren(...['', ...d.pose].map((e) => el(e ? cap(e) : 'Standing', e, () => { pose = e || null; marks(); }))); mats(); look(vw === 'back' ? 'body' : vw);
}
$('#list').append(...CH.map((c) => el(c.name, c.id, () => show(c.id)))); $('#view').append(el('Whole body', 'body', () => look('body')), el('Face', 'face', () => look('face')), el('Top of the head', 'top', () => look('top')), el('Back', 'back', () => look('back'))); $('#look').onclick = () => { game = !game; mats(); marks(); }; $('#spin').onclick = (e) => { spin = !spin; e.target.setAttribute('aria-pressed', spin); };
// studio picture: 8x anti-aliased, then tone-mapped to the screen
const sz = new THREE.Vector2(); let ms = null; const out = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' });
const os = new THREE.Scene(); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), out); q.frustumCulled = false; os.add(q); } const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function studioRender() { gl.getDrawingBufferSize(sz); if (!ms || ms.width !== sz.x || ms.height !== sz.y) { ms && ms.dispose(); ms = new THREE.WebGLRenderTarget(sz.x, sz.y, { samples: 8, type: THREE.HalfFloatType }); } gl.setRenderTarget(ms); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); out.uniforms.t.value = ms.texture; gl.render(os, oc); }
gl.toneMappingExposure = 0.82; let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000; ctl.autoRotate = spin; ctl.autoRotateSpeed = 2.2; ctl.update(); if (!cur) return; animate(cur, t, dt); if (game) { gl.toneMapping = THREE.NoToneMapping; spot.position.copy(cam.position).add(_v.set(0.18, -0.22, 0).applyQuaternion(cam.quaternion)); spot.target.position.copy(ctl.target); R.render(scene, cam, t); } else { gl.toneMapping = THREE.NeutralToneMapping; studioRender(); } }
window.V = { cur: () => cur, show, look, set: (o) => { if ('game' in o) { game = o.game; mats(); } if ('expr' in o) expr = o.expr; if ('pose' in o) pose = o.pose; marks(); }, get ready() { return cur && cur.d.id; }, CH };
const h = (location.hash || '#elizabeth').slice(1); show(CH.some((c) => c.id === h) ? h : 'elizabeth'); requestAnimationFrame(frame);
