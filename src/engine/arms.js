// Daniel's own arms for the first-person view: the hand and jacket sleeve of the character model (src/world/models/daniel.glb),
// cut out by the asset script with every joint's frame (extras.frames, in the hand's space: fingers -z, back of the hand +y,
// thumb -x for the right hand). One skeleton per arm: upper arm, forearm, cuff, wrist twist, hand, fifteen finger joints.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import ARM from '../world/models/daniel-arm.glb?inline';
import { makeFigure, figureReady } from '../world/figures.js';

let src = null;
function bytes(url) { const b = atob(url.slice(url.indexOf(',') + 1)), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; }
export const armReady = new Promise((res) => new GLTFLoader().parse(bytes(ARM), '', (g) => {
  const parts = []; g.scene.traverse((o) => { if (o.isMesh) parts.push({ geo: o.geometry, m: armMat(o.material) }); });
  src = { parts, x: g.scene.userData }; res(src);
}, (e) => { console.error('arm', e); res(null); }));

// the flashlight on the arms: its lamp sits right next to them, where the tiniest sway would flip their shading between lit and black, so they
// take its light from this steady value (Hands.update) instead of the spot light
export const BEAM = { value: 0 };
// a Lambert skin like the figures', but it never blows out under the flashlight: highlights above mid-grey are compressed in the
// linear output (the lamp is an arm's length away) and a trace of its own light keeps the hand readable in the dark
function armMat(m0) {
  const skin = /skin/.test(m0.name), m = new THREE.MeshLambertMaterial({ map: m0.map, normalMap: m0.normalMap, side: m0.side, fog: false, color: skin ? 0xe6d4cc : 0xffffff, emissive: skin ? 0x140b08 : 0x0a0907 });
  if (m0.normalMap) m.normalScale.set(skin ? 1.1 : 0.9, skin ? 1.1 : 0.9); if (m.map) { m.map.magFilter = THREE.LinearFilter; m.map.anisotropy = 1; } m.name = m0.name; m.emissiveMap = m.map; m.emissive.multiplyScalar(4);
  m.onBeforeCompile = (sh) => { sh.uniforms.uBeam = BEAM; sh.fragmentShader = ('uniform float uBeam;\n' + sh.fragmentShader)
    .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', '0'))
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.9, 0.74) * (uBeam * smoothstep(0.12, 0.5, vViewPosition.z) * (0.3 + 0.7 * saturate(dot(normal, vec3(-0.27, 0.6, 0.75)) * 0.7 + 0.3)));`)
    .replace('#include <dithering_fragment>', `#include <dithering_fragment>
    { vec3 c = gl_FragColor.rgb; float mx = max(c.r, max(c.g, c.b)); if (mx > 0.5) gl_FragColor.rgb = c * ((0.5 + (mx - 0.5) * 0.22) / mx); }`); };
  m.customProgramCacheKey = () => 'handcap'; return m;
}
const _D = new THREE.Matrix4().makeScale(-1, 1, 1), X = new THREE.Vector3(1, 0, 0);
function mirrored(geo) { // the left arm: its own mirrored copy (a negative scale on a skeleton would break culling)
  const g = geo.clone(); for (const n of ['position', 'normal']) { const a = g.attributes[n] = geo.attributes[n].clone(); if (a.isInterleavedBufferAttribute) { /* clone() above de-interleaves */ } for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); }
  const ix = g.index = geo.index.clone(); for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); } return g;
}
// build one arm. fore: the forearm group (wrist at z = -wristZ), hand: the hand group on it, root: where the meshes go.
// foreLen: elbow to wrist in the game; the sleeve is stretched to it, the hand keeps its real size
export function buildArm(side, { root, fore, hand, wristZ, foreLen }) {
  const F = {}, L = side === 'L'; for (const k in src.x.frames) { const m = new THREE.Matrix4().fromArray(src.x.frames[k]); F[k] = L ? _D.clone().multiply(m).multiply(_D) : m; }
  const names = src.parts[0].geo.userData.bones || ['upper', 'fore', 'cuff', 'twist', 'hand', ...[1, 2, 3, 4, 5].flatMap((f) => [1, 2, 3].map((j) => `f${f}${j}`))];
  const bone = {}, B = (n, par) => { const b = new THREE.Bone(); b.name = side + n; par.add(b); return (bone[n] = b); };
  B('upper', root); for (const n of ['fore', 'cuff', 'twist']) B(n, fore).position.set(0, 0, -wristZ); bone.hand = hand;
  const inv = {}; for (const n of names) inv[n] = F[n].clone().invert();
  inv.fore.premultiply(new THREE.Matrix4().makeScale(1, 1, foreLen / src.x.fore)); inv.upper.premultiply(new THREE.Matrix4().makeScale(1, 1, 1 / src.x.upper));
  // finger joints: base (the finger straight, with its own splay and roll) and the small rest between joint frames; curl turns about x
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), rel = new THREE.Matrix4(), digits = [];
  for (let f = 1; f <= 5; f++) {
    const js = []; let par = hand, PF = F.hand;
    for (let j = 1; j <= 3; j++) {
      const n = `f${f}${j}`, b = B(n, par); rel.copy(PF).invert().multiply(F[n]); rel.decompose(p, q, s); b.position.copy(p);
      let base = q.clone();
      if (f > 1 || j > 1) { // take the curl out: what is left is the straight finger
        const d = new THREE.Vector3(0, 0, -1).applyQuaternion(q), h = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
        if (j === 1) { const z = new THREE.Vector3(-h.z, 0, h.x).normalize(), y = new THREE.Vector3().crossVectors(z, h).normalize(); base = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(h, y, z)); }
        else { const a = Math.atan2(-d.y, -d.z); base = new THREE.Quaternion().setFromAxisAngle(X, a).multiply(q); }
      }
      b.quaternion.copy(q); js.push({ b, base, bind: q.clone() }); par = b; PF = F[n];
    }
    digits.push(js);
  }
  const skel = new THREE.Skeleton(names.map((n) => bone[n]), names.map((n) => inv[n])), id = new THREE.Matrix4(), meshes = [];
  for (const P of src.parts) { const m = new THREE.SkinnedMesh(L ? (P.left ||= mirrored(P.geo)) : P.geo, P.m); m.bind(skel, id); m.frustumCulled = false; m.renderOrder = 5; m.raycast = () => {}; root.add(m); meshes.push(m); }
  // where the elbow's hinge lies around the forearm in the model's rest pose: the sleeve keeps that relation to the elbow
  const hx = new THREE.Vector3().setFromMatrixColumn(F.upper, 0).transformDirection(F.fore.clone().invert());
  return { bone, digits, meshes, hinge: Math.atan2(hx.y, hx.x) };
}

// his own body in the driver's seat: the full model without what the first-person view replaces (head, hands, sleeves)
export function seatedBody() {
  if (!figureReady('daniel')) return null; const f = makeFigure('daniel', { pose: 'drive' });
  f.traverse((m) => {
    if (!m.isSkinnedMesh) return; const n = m.name + m.material.name; m.castShadow = false; m.frustumCulled = false; if (!/jacket|jeans|shirt|shoe/i.test(n)) { m.visible = false; return; }
    if (/jacket/i.test(n)) { // cut the sleeves off below the shoulder
      const g = m.geometry.clone(), ix = g.index, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, arm = m.skeleton.bones.map((b) => /upperarm|lowerarm|wrist|finger/.test(b.name)), a = (v) => { let k = 0; for (let c = 0; c < 4; c++) if (arm[si.getComponent(v, c)]) k += sw.getComponent(v, c); return k; }, out = [];
      for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (a(t[0]) + a(t[1]) + a(t[2]) < 1.9) out.push(...t); } g.setIndex(out); m.geometry = g;
    }
  });
  return f;
}
