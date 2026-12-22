// The rear-view mirror of Ending B: a live reflection with a will of its own. A second Daniel (the full model) sits in the
// driver's seat on a layer only the mirror's camera sees. The camera sits in the mirror glass and looks back at him, so the seats,
// the rear window and the dawn behind him are the real ones. He does not repeat what the player does.
import * as THREE from 'three';
import { makeFigure, dropFigure } from './figures.js';
const LAYER = 2, W = 288, H = 72, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
export function reflection(G, car) {
  const mg = car.rearMirrorGroup, glass = car.rearMirror, gl = G.renderer.gl;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false });
  rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.repeat.x = -1; rt.texture.offset.x = 1; // mirrored left to right
  const old = glass.material, m = new THREE.MeshBasicMaterial({ map: rt.texture, fog: false, color: 0xe2e8e6 }); glass.material = m;
  const fig = makeFigure('daniel', { pose: 'sit' }), rig = fig.userData.rig; car.group.add(fig); fig.rotation.y = Math.PI; fig.position.set(-0.4, 0, 0.3); // he faces the windshield (-z)
  fig.traverse((o) => o.layers.set(LAYER));
  // both hands on the wheel; the head turned to the mirror, the eyes straight into the glass
  const cam = new THREE.PerspectiveCamera(11.4, W / H, 0.05, 90); cam.layers.enable(LAYER); G.scene.add(cam);
  // dawn through the windshield on his face: the car's own dome lamp, moved forward (a new light would make every shader recompile)
  const d = car.dome, dome = [d.position.clone(), d.color.getHex(), d.intensity]; d.position.set(-0.16, 1.1, -0.42); d.color.set(0xd4dcf8); d.intensity = 0.42;
  const eyes = (out) => rig.worldOf('head', _a.set(0, 0.055, 0.1), out);
  const api = { fig, rig, k: 0, w: 1,
    // sit him so that his eyes are where the player's are
    seatHim() { fig.updateMatrixWorld(true); eyes(_b); car.group.worldToLocal(_b); const e = car.seatEye; fig.position.x += e.x - _b.x; fig.position.y += e.y - 0.015 - _b.y; fig.position.z += e.z + 0.03 - _b.z; fig.updateMatrixWorld(true);
      // the face three quarters of the way to the glass, the eyes the rest: he looks straight at whoever looks into the mirror
      eyes(_b); _c.set(0, 0, 0.03); mg.localToWorld(_c); fig.worldToLocal(_b); fig.worldToLocal(_c); _c.sub(_b); const yaw = Math.atan2(_c.x, _c.z), pitch = -Math.atan2(_c.y, Math.hypot(_c.x, _c.z));
      rig.head.yaw = yaw * 0.78; rig.head.pitch = pitch * 0.7 - 0.23; rig.eye.yaw = yaw * 0.22; rig.eye.pitch = pitch * 0.3 - 0.07; api.aim = [yaw, pitch];
    },
    // the glass turns from askew (0) to him (1)
    turn(k) { api.k = k; const s = 1 - k; mg.rotation.set(0.11 * k - 0.12 * s, -0.2 * k + 0.16 * s, 0.09 * s); },
    render() {
      if (!mg.visible) return; car.group.updateMatrixWorld(true); eyes(_b); _b.y -= 0.03; // between the eyes and the mouth
      _c.set(0, 0, 0.03); mg.localToWorld(_c); cam.position.copy(_c);
      // knocked askew at first: it shows the roof and the rear window; turning the glass brings his face in
      const s = 1 - api.k; _b.x += s * 0.42; _b.y += s * 0.13; cam.up.set(s * 0.16, 1, 0); cam.lookAt(_b); cam.updateMatrixWorld();
      const hv = G.hands.root.visible, bv = G.hands.body.visible, sm = gl.shadowMap.autoUpdate, was = gl.getRenderTarget(); G.hands.root.visible = G.hands.body.visible = false; gl.shadowMap.autoUpdate = false; mg.visible = false;
      gl.setRenderTarget(rt); gl.clear(); gl.render(G.scene, cam); gl.setRenderTarget(was);
      G.hands.root.visible = hv; G.hands.body.visible = bv; gl.shadowMap.autoUpdate = sm; mg.visible = true;
    },
    drop() { const i = G.renderer.extra.indexOf(api.render); if (i >= 0) G.renderer.extra.splice(i, 1); glass.material = old; m.dispose(); rt.dispose(); d.position.copy(dome[0]); d.color.set(dome[1]); d.intensity = dome[2]; G.scene.remove(cam); dropFigure(fig); } };
  G.renderer.extra.push(api.render); return api;
}
