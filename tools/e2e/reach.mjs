// Reach sweep: for every enabled interactable in every area, stand the player ~1 m away (8 directions, skipping spots inside
// colliders), aim at the object and ask the game's own pick(). Lists objects that no standing spot can select, or that
// another object steals. Usage: node reach.mjs [area...]
import { launch } from './lib.mjs';
const OPEN = process.argv.includes('--open'); const only = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(4000);
await p.evaluate(() => { G.story.go = () => {}; G.token++; G.lockControls(false); G.player.setSeat(null); G.ui.fadeInstant(0); });
const res = await p.evaluate(async ([only, OPEN]) => {
  const G = window.G, THREE = G.THREE, W = G.world, P = G.player, out = [];
  const names = only.length ? only : ['ground', 'admin', 'medical', 'archive', 'child', 'hall'];
  for (const n of names) {
    for (const a of [...W.active]) W.hide(a.name); W.ensure(n); W.show(n); W.refresh && W.refresh();
    const a = W.areas[n];
    if (OPEN) { const act = G.act; G.act = null; for (const it of a.inter) { const l = typeof it.label === 'function' ? it.label() : ''; if (it.enabled && (l === 'Выдвинуть ящик' || l === 'Открыть шкафчик') && it.onUse) { try { it.onUse(it); } catch (e) {} } } await new Promise((r) => setTimeout(r, 1500)); G.act = act; }
    a.group.updateMatrixWorld(true);
    let ok = 0, bad = 0;
    for (const it of a.inter) {
      if (!it.enabled || (it.can && !it.can()) || !it.obj.visible) continue;
      let vis = true; for (let q = it.obj; q; q = q.parent) if (q.visible === false) vis = false; if (!vis) continue;
      const tgt = it.anchor ? it.anchor() : (() => { const b = new THREE.Box3(); for (const m of it.hit) b.expandByObject(m); return b.getCenter(new THREE.Vector3()); })();
      let found = false, stolen = null;
      for (const dist of [0.9, 1.4]) for (let k = 0; k < 8 && !found; k++) {
        const ang = k / 8 * Math.PI * 2, ex = tgt.x + Math.sin(ang) * dist, ez = tgt.z + Math.cos(ang) * dist;
        const floorY = a.origin.y; const eyeY = floorY + 1.62;
        if (W.cols.some((c) => c.enabled && ex > c.minX - 0.25 && ex < c.maxX + 0.25 && ez > c.minZ - 0.25 && ez < c.maxZ + 0.25 && c.minY < floorY + 1.5 && c.maxY > floorY + 0.2)) continue;
        P.teleport(ex, floorY, ez, 0); P.pos.y = floorY; P.camera.position.set(ex, eyeY, ez);
        const dx = tgt.x - ex, dy = tgt.y - eyeY, dz = tgt.z - ez; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        P.camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); P.camera.updateMatrixWorld(true);
        P.forward.set(dx, dy, dz).normalize();
        const got = W.pick(P.camera, 2.6);
        if (got === it) found = true; else if (got && !stolen) stolen = got;
      }
      if (found) ok++; else { bad++; const lab = typeof it.label === 'function' ? it.label() : it.label; const sl = stolen ? (typeof stolen.label === 'function' ? stolen.label() : stolen.label) : '-'; const q = a.origin; out.push(`${n.padEnd(8)} NOT REACHABLE "${lab}" at ${(tgt.x - q.x).toFixed(2)},${(tgt.y - q.y).toFixed(2)},${(tgt.z - q.z).toFixed(2)}  (picked instead: ${sl})`); }
    }
    out.push(`${n}: ${ok} ok, ${bad} unreachable`);
  }
  return out;
}, [only, OPEN]);
console.log(res.join('\n'));
await T.browser.close();
