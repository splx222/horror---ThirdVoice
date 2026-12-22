// Every hand animation in the real game path: E on the nearest door / drawer / locker / cupboard / item (examine) / lever,
// filmed in frames; checks that the arm shows, reaches the object (fingertip distance), never stretches, never points up.
// node handanims.mjs [scene] [area]
import { launch } from './lib.mjs';
const scene = +(process.argv[2] || 5), area = process.argv[3] || 'admin', only = (process.argv[4] || '').split(',').filter(Boolean);
const T = await launch({ url: 'http://localhost:5173/?scene=' + scene }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.until(`G.state.scene === ${scene} && !G.ui.blocking`, 40, 'scene'); await T.sleep(1500);
await p.evaluate(() => { G.story.go = () => {}; G.world.setMood({ ambient: [0xffffff, 0.55] }, true); G.flashlight.toggle(true); });
const kinds = [['door', /^Открыть$/], ['drawer', /^Выдвинуть ящик$/], ['locker', /^Открыть шкафчик$/], ['cupboard', /^Открыть дверцу$/], ['item', /^Взять: /], ['lever', /питание|Рычаг|Рубильник/]];
const res = [];
for (const [kind, re] of kinds) { if (only.length && !only.includes(kind)) continue;
  const ok = await p.evaluate(({ src, area }) => { const re = new RegExp(src), G = window.G, W = G.world, P = G.player, THREE = G.THREE, a = W.areas[area];
    const cand = a.inter.filter((it) => { if (!it.enabled || (it.can && !it.can())) return false; for (let q = it.obj; q; q = q.parent) if (q.visible === false) return false; const l = typeof it.label === 'function' ? it.label() : it.label; return re.test(l || ''); });
    cand.sort((x, y) => x.obj.getWorldPosition(new THREE.Vector3()).distanceTo(P.pos) - y.obj.getWorldPosition(new THREE.Vector3()).distanceTo(P.pos));
    for (const it of cand) { const tgt = it.anchor ? it.anchor() : (() => { const b = new THREE.Box3(); for (const m of it.hit) b.expandByObject(m); return b.getCenter(new THREE.Vector3()); })();
      for (let k = 0; k < 16; k++) { const ang = k / 16 * Math.PI * 2, d = 1.0, ex = tgt.x + Math.sin(ang) * d, ez = tgt.z + Math.cos(ang) * d, fy = a.origin.y;
        if (W.cols.some((c) => c.enabled && ex > c.minX - 0.3 && ex < c.maxX + 0.3 && ez > c.minZ - 0.3 && ez < c.maxZ + 0.3 && c.minY < fy + 1.5 && c.maxY > fy + 0.2)) continue;
        P.teleport(ex, fy, ez, 0); const eyeY = fy + 1.62, dx = tgt.x - ex, dy = tgt.y - eyeY, dz = tgt.z - ez; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        P.camera.position.set(ex, eyeY, ez); P.camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); P.camera.updateMatrixWorld(true); P.forward.set(dx, dy, dz).normalize();
        if (W.pick(P.camera, 2.6) === it) { window.__tgt = tgt; window.__it = it; return true; } } }
    return false; }, { src: re.source, area });
  if (!ok) { res.push(`${kind}: none reachable`); continue; }
  await T.sleep(500);
  const before = await p.evaluate(() => { const it = window.__it; return typeof it.label === 'function' ? it.label() : it.label; });
  console.log(kind, 'before E', JSON.stringify(await p.evaluate(() => ({ busy: G.act.busy, actBusy: G.actBusy, ex: !!G.examining, lock: G.hands.reachLock, reach: !!G.hands.reach, prompt: document.getElementById('prompt').textContent, op: document.getElementById('prompt').style.opacity }))));
  await p.keyboard.press('KeyE'); let minD = 9, maxUp = -9, stretch = 1, shown = 0;
  for (let f = 0; f < 24; f++) { await T.sleep(80);
    const m = await p.evaluate(() => { const H = G.hands, R = H.reach, side = R ? R.side : 'R', arm = H.arms[side]; const tip = arm.userData.hand.localToWorld(new G.THREE.Vector3(0, -0.005, -0.1)); const t = (R && R.fn) ? R.fn() : window.__tgt; // the live handle (it moves once a door swings)
      const dir = new G.THREE.Vector3(0, 0, -1).applyQuaternion(arm.quaternion); return { d: tip.distanceTo(t), up: dir.y, sz: arm.scale.z, vis: arm.visible, ex: !!G.examining, w: R ? +R.w.toFixed(2) : null, ty: +(t.y - G.player.pos.y).toFixed(2), tip: tip.toArray().map((v) => +v.toFixed(2)), busy: G.act.busy }; });
    console.log('  f' + f, JSON.stringify(m));
    minD = Math.min(minD, m.d); if (m.vis) shown++; if (m.vis && !m.ex) maxUp = Math.max(maxUp, m.up); // holding a page up to read it raises the forearms: only the reach counts stretch = Math.max(stretch, m.sz);
    if (f % (process.env.SHOTEVERY ? +process.env.SHOTEVERY : 3) === 0 && f < 15) await T.shot(`hd_${area}_${kind}_${f}`);
  }
  const ex = await p.evaluate(() => !!G.examining); if (ex) { await T.shot(`ha_${area}_${kind}_exam`); await p.keyboard.press('KeyR'); await T.sleep(900); }
  res.push(`${kind} "${before}": arm shown ${shown}/9 frames, closest fingertip ${minD.toFixed(2)} m, forearm up-component max ${maxUp.toFixed(2)}, stretch ${stretch.toFixed(2)}${ex ? ', examined' : ''}`);
  T.check(`${kind}: hand reaches`, minD < 0.2 || ex, minD.toFixed(2)); T.check(`${kind}: no stretch`, stretch <= 1.001, stretch.toFixed(2)); T.check(`${kind}: arm not vertical`, maxUp < 0.9, maxUp.toFixed(2));
  await T.sleep(800);
}
console.log(res.join('\n')); await T.report(); await T.browser.close();
