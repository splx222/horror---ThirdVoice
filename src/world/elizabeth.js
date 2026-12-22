// Elizabeth's 3D figure (the reconstruction chamber, the imitation, Endings A and C): the owner's full-body model
// (world/models/elizabeth.glb, shrunk with tools/shrink-glb.py). The model is static, so it is rigged by hand: its meshes
// are grouped under pivots at the hip, neck, shoulders, elbows and hips. poseFigure() therefore works on it as on the
// old box figure, except the sitting pose (she stands; no sitting rig) and the painted face states (the face is the model's).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import ELIZ_URL from './models/elizabeth.glb?inline';
import { humanoid } from './props.js';

let template = null;
// the model is inlined as a data URL: decode it directly (no request, so it also works from the double-clicked index.html)
function dataBytes(url) {
  const bin = atob(url.slice(url.indexOf(',') + 1)); const out = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) out[k] = bin.charCodeAt(k);
  return out.buffer;
}
// decode the model as soon as the game loads (it is ready long before the chamber)
try {
  new GLTFLoader().parse(dataBytes(ELIZ_URL), '', (gltf) => { template = build(gltf.scene); }, (e) => console.error('Elizabeth model', e));
} catch (e) { console.error('Elizabeth model', e); }

// joint positions in model space (metres, feet at y = 0), measured from the model's bounding boxes
const J = {
  hip: [0, 0.9, 0], neck: [0, 1.37, 0], shL: [0.2, 1.33, 0], shR: [-0.2, 1.33, 0], elL: [0.2, 1.1, 0], elR: [-0.2, 1.1, 0],
  hpL: [0.092, 0.9, 0], hpR: [-0.092, 0.9, 0], knL: [0.092, 0.49, 0], knR: [-0.092, 0.49, 0],
};
const TORSO = ['Jacket_Body', 'Jacket_Collar', 'Jacket_Button_Left', 'Jacket_Button_Right', 'Jacket_Pocket_Left', 'Jacket_Pocket_Right', 'Turtleneck_Torso', 'Turtleneck_Collar'];
const HEAD = ['Head_Neck', 'Ear_Left', 'Ear_Right', 'Eye_Left', 'Eye_Right', 'Eyebrow_Left', 'Eyebrow_Right', 'Eyelash_Left', 'Eyelash_Right', 'LowerLid_Left', 'LowerLid_Right', 'UpperLid_Left', 'UpperLid_Right', 'Hair_Scalp_Volume', 'Hair_Wavy_Locks'];
const arm = (s) => [`Jacket_Sleeve_${s}`, `Hand_Palm_${s}`, `Thumb_${s}`, ...[0, 1, 2, 3].map((i) => `Finger_${s}_${i}`)];
const leg = (s) => [`Trousers_Leg_${s}`, `Boot_Upper_${s}`, `Boot_Sole_${s}`];

function pivot(tag, abs, parentAbs) { const g = new THREE.Group(); g.position.set(abs[0] - parentAbs[0], abs[1] - parentAbs[1], abs[2] - parentAbs[2]); g.userData.part = tag; g.userData.abs = abs; return g; }

// the rigged template: a root at the origin, pivots as Groups, the model's own meshes re-parented under them (attach keeps their place)
function build(scene) {
  scene.updateMatrixWorld(true);
  const fig = new THREE.Group();
  const hip = pivot('hip', J.hip, [0, 0, 0]); fig.add(hip);
  const torso = pivot('torso', J.hip, J.hip); hip.add(torso);
  const head = pivot('head', J.neck, J.hip); torso.add(head);
  const shL = pivot('armL.sh', J.shL, J.hip); torso.add(shL); const elL = pivot('armL.el', J.elL, J.shL); shL.add(elL);
  const shR = pivot('armR.sh', J.shR, J.hip); torso.add(shR); const elR = pivot('armR.el', J.elR, J.shR); shR.add(elR);
  const hpL = pivot('legL.hp', J.hpL, J.hip); hip.add(hpL); const knL = pivot('legL.kn', J.knL, J.hpL); hpL.add(knL);
  const hpR = pivot('legR.hp', J.hpR, J.hip); hip.add(hpR); const knR = pivot('legR.kn', J.knR, J.hpR); hpR.add(knR);
  // look the meshes up first: attach() moves them out of the scene
  const byName = {}; scene.traverse((o) => { if (o.name && o.isMesh) byName[o.name] = o; });
  const put = (names, into) => { for (const n of names) if (byName[n]) into.attach(byName[n]); };
  put(['Trousers_Pelvis'], hip); put(TORSO, torso); put(HEAD, head);
  // the sleeves hang from the shoulder; hands and fingers follow the elbow
  put(['Jacket_Sleeve_Left'], shL); put(['Jacket_Sleeve_Right'], shR);
  put(arm('Left').filter((n) => !n.startsWith('Jacket_Sleeve')), elL); put(arm('Right').filter((n) => !n.startsWith('Jacket_Sleeve')), elR);
  put(leg('Left'), hpL); put(leg('Right'), hpR);
  // the game's look: matte Lambert surfaces with the model's base-colour pictures, nearest-filtered (the PBR extras are dropped)
  const lam = new Map();
  const toLambert = (m) => {
    if (lam.has(m)) return lam.get(m);
    const map = m.map || null; if (map) { map.magFilter = THREE.NearestFilter; map.minFilter = THREE.LinearMipmapNearestFilter; map.anisotropy = 1; }
    const o = new THREE.MeshLambertMaterial({ color: m.color ? m.color.clone() : 0xffffff, map, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest });
    lam.set(m, o); return o;
  };
  fig.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.material = Array.isArray(o.material) ? o.material.map(toLambert) : toLambert(o.material); });
  fig.userData.template = true;
  return fig;
}

// a fresh figure for one scene (shares the model's meshes and textures; the joints are its own)
export function makeElizabeth(o = {}) {
  if (!template) return humanoid({ kind: 'woman', ...o }); // the model is still decoding (it never is by the time a scene calls this)
  const f = template.clone(true); f.userData.template = false;
  const p = {}; f.traverse((g) => { const t = g.userData && g.userData.part; if (!t) return;
    if (t.includes('.')) { const [a, k] = t.split('.'); (p[a] ||= {})[k] = g; } else p[t] = g; });
  f.userData.parts = p; f.userData.S = 1; f.userData.faceMat = null; f.userData.model = true;
  return f;
}
