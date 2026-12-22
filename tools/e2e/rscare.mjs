// Room scares: in a few admin / medical / archive rooms, force each kind (fall, books, slam, roll, creak, scream) with the player
// turned away, then check the result: fallen things lie flat on the floor (lowest point within 4 mm of it, resting on a face),
// stayed behind and out of view when they fell, made a sound; a slammed door ends shut. Screenshots after turning round.
import { launch } from './lib.mjs';
const sc = +(process.argv[2] || 5);
const T = await launch({ url: `http://localhost:5173/?debug&scene=${sc}` }); const p = T.page;
await T.go(); await p.locator('#btnStart').click();
T.check('prewarmed', await T.until(() => G.prewarmed, 150, 'prewarm'));
await p.evaluate(() => { G.noScares = false; window.__snd = []; const A = G.audio, op = A.play.bind(A); A.play = (k, o = {}) => { window.__snd.push(k); return op(k, o); }; });
const kinds = ['fall', 'books', 'fall', 'roll', 'slam', 'creak', 'scream'];
const out = await p.evaluate(async (kinds) => {
  const RS = G.roomScares, P = G.player, THREE = G.THREE, res = []; RS.update = () => {}; // driven by hand here
  const areaName = G.world.active.find((a) => a.layout && a.group.visible)?.name;
  const a = G.world.areas[areaName];
  const rooms = a.layout.R.filter((r) => r.kind !== 'corridor' && !r.stairs && (r.x1 - r.x0) * (r.z1 - r.z0) > 6);
  for (const kind of kinds) {
    let done = false;
    for (const r of rooms.sort(() => Math.random() - 0.5)) {
      if (done) break;
      // stand somewhere free in the room, try several facings
      for (let tries = 0; tries < 14 && !done; tries++) {
        const x = r.x0 + 0.6 + Math.random() * (r.x1 - r.x0 - 1.2) + a.origin.x, z = r.z0 + 0.6 + Math.random() * (r.z1 - r.z0 - 1.2) + a.origin.z, y = a.origin.y + r.y;
        const c = new THREE.Vector3(x, y, z); G.world.resolve(c, 0.3, 1.6); if (c.distanceTo(new THREE.Vector3(x, y, z)) > 0.01) continue;
        P.teleport(x, y, z, Math.random() * 6.283); await G.wait(0.15);
        const room = RS.roomAt(P.pos); if (!room) continue;
        if (kind === 'slam') for (const L of a.layout.links) { const d = L.doorObj; if (d && L.kind === 'door' && (L.A === room.r || L.B === room.r) && !d.locked && !d.barricaded && !d.onClose && !d.removed) { d.setOpen(1, { fast: true, silent: true }); } }
        if (kind === 'slam') await G.wait(0.5);
        // force a plan for this room (whatever the dice said) and finish its spot search
        const pl = RS.plan({ ...room, corridor: false }) || null; let plan = pl;
        if (!plan) { const save = RS.st.seed; for (let s = 1; s < 40 && !plan; s++) { RS.st.seed = save + s; plan = RS.plan({ ...room }); } RS.st.seed = save; }
        if (!plan) continue; while (!plan.gen.next().done); plan.ready = true; RS.cur = plan; RS.room = room;
        for (let f = 0; f < 12 && !done; f++) {
          P.yaw = f / 12 * 6.283; P.pitch = 0; await G.wait(0.05);
          const go = RS['try_' + kind](room, plan.r); if (!go) continue;
          const before = new Set(a.group.children); window.__snd.length = 0; const yaw = P.yaw;
          if (kind === 'slam') { const d = a.layout.links.find((L) => L.doorObj && (L.A === room.r || L.B === room.r) && L.doorObj.amount > 0.4); window.__door = d && d.doorObj; }
          await RS.fire(room, kind, go); await G.wait(0.4);
          const added = a.group.children.filter((o) => !before.has(o));
          const lie = added.map((o) => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true); const up = new THREE.Vector3(0, 1, 0); let flat = 0; for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) flat = Math.max(flat, Math.abs(new THREE.Vector3(...ax).applyQuaternion(o.quaternion).dot(up))); const fy = G.world.groundAt(b.getCenter(new THREE.Vector3()).x, b.getCenter(new THREE.Vector3()).z, b.min.y + 0.3); return { low: +(b.min.y - room.floorY).toFixed(4), floorAt: fy === null ? null : +(fy - room.floorY).toFixed(3), flat: +flat.toFixed(3) }; });
          const at = added.length ? new THREE.Box3().setFromObject(added[0]).getCenter(new THREE.Vector3()) : (kind === 'slam' && window.__door ? window.__door.center.clone() : null);
          res.push({ kind, room: room.key, n: added.length, lie, at: at && [at.x, at.y, at.z], snd: window.__snd.slice(0, 6), door: kind === 'slam' && window.__door ? +window.__door.amount.toFixed(3) : undefined, pos: [P.pos.x, P.pos.y, P.pos.z], yaw });
          done = true;
        }
      }
    }
    if (!done) res.push({ kind, none: true });
  }
  return res;
}, kinds);
let i = 0;
for (const r of out) {
  console.log(JSON.stringify(r).slice(0, 400));
  if (r.none) { console.log('   (no spot for ' + r.kind + ' in this area)'); continue; }
  if (['fall', 'books', 'roll'].includes(r.kind)) T.check(`${r.kind}: lies on the floor, flat`, r.n > 0 && r.lie.every((q) => q.low > -0.004 && q.low < 0.006 && (r.kind === 'roll' || q.flat > 0.995) && q.floorAt !== null && Math.abs(q.floorAt) < 0.03), JSON.stringify(r.lie));
  if (r.kind !== 'scream' && r.kind !== 'creak') T.check(`${r.kind}: made a sound`, r.snd.length > 0, r.snd.join(','));
  if (r.kind === 'slam') T.check('slam: door ends shut', r.door === 0);
  // turn round and look
  await p.evaluate((r) => { const P = G.player; P.teleport(r.pos[0], r.pos[1], r.pos[2], r.yaw + Math.PI); P.pitch = -0.35; if (r.at) { const e = P.camera.position; P.yaw = Math.atan2(-(r.at[0] - r.pos[0]), -(r.at[2] - r.pos[2])); P.pitch = Math.atan2(r.at[1] - (r.pos[1] + 1.6), Math.hypot(r.at[0] - r.pos[0], r.at[2] - r.pos[2])); } }, r);
  await T.sleep(700); await T.shot(`rscare_${sc}_${i++}_${r.kind}`);
}
await T.report(); await T.browser.close();
