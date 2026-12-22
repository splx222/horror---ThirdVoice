// Inside lockers, drawers and cupboards: open a few of each in one area and photograph them; no console errors.
import { launch } from './lib.mjs';
const sc = +(process.argv[2] || 5), area = process.argv[3] || 'admin', N = +(process.argv[4] || 3);
const T = await launch({ url: `http://localhost:5173/?debug&scene=${sc}` }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.until(() => G.prewarmed, 180);
const info = await p.evaluate((area) => { const a = G.world.ensure(area); G.world.addVisible(area); const S = window.__S = { lockers: [], drawers: [], cup: [] };
  a.group.traverse((o) => { if (o.name === 'clutter') { let q = o.parent; while (q && !q.userData.isDrawer && !q.userData.hinge && q.parent !== a.group && q !== a.group) q = q.parent; } });
  for (const o of a._live || []) { if (o.userData.isDrawer && o.children.some((c) => c.name === 'clutter')) S.drawers.push(o); }
  a.group.traverse((o) => { if (o.userData.cupboard && o.userData.cupboard !== 'clothes') S.cup.push(o); });
  const lk = []; a.group.traverse((o) => { if (o.name === 'clutter' && o.parent && o.parent.parent === a.group && !o.parent.userData.isDrawer) lk.push(o.parent); }); S.lockers = lk;
  let tris = 0; a.group.traverse((o) => { if (o.name === 'clutter') o.traverse((m) => { if (m.isMesh) tris += m.geometry.attributes.position.count / 3; }); });
  return { drawers: S.drawers.length, lockers: S.lockers.length, cup: S.cup.length, tris }; }, area);
console.log(JSON.stringify(info));
const look = async (kind, i, low) => p.evaluate(async ([kind, i, low]) => { const S = window.__S, o = S[kind][i]; if (!o) return null; const P = G.player;
  const st = o.userData.drawer || o.userData.hingeSt; let root = o;
  if (kind === 'lockers') { const door = o.children.find((c) => c.isGroup && c.name !== 'clutter' && c.children.length > 3); if (door) door.rotation.y = -1.9; }
  else if (kind === 'cup') { for (const lf of o.userData.doors || []) { if (lf.userData.hingeSt) lf.userData.hingeSt.set(1); else lf.rotation.y -= lf.userData.hinge.side * 1.6; } }
  else if (st) st.set(1);
  root.updateMatrixWorld(true); const wp = root.getWorldPosition(new G.THREE.Vector3()), q = root.getWorldQuaternion(new G.THREE.Quaternion()); const fwd = new G.THREE.Vector3(0, 0, 1).applyQuaternion(q); fwd.y = 0; fwd.normalize();
  const base = G.world.groundAt(wp.x + fwd.x, wp.z + fwd.z, wp.y + 1.2) ?? wp.y;
  let ty, dist; if (kind === 'lockers') { ty = base + (low ? 0.35 : 1.35); dist = low ? 0.62 : 0.72; } else if (kind === 'drawers') { ty = wp.y; dist = 0.42; } else { ty = base + 0.9; dist = 1.0; }
  const tgt = new G.THREE.Vector3(wp.x + fwd.x * (kind === 'drawers' ? 0.2 : 0), ty, wp.z + fwd.z * (kind === 'drawers' ? 0.2 : 0));
  const x = tgt.x + fwd.x * dist, z = tgt.z + fwd.z * dist; P.crouching = !!low || kind === 'drawers' && wp.y - base < 0.5; P.teleport(x, base, z, Math.atan2(fwd.x, fwd.z));
  await G.wait(0.45); const eye = P.camera.position.y; P.pitch = Math.atan2(ty - eye, Math.hypot(P.camera.position.x - tgt.x, P.camera.position.z - tgt.z)); G.flashlight.has = true; G.flashlight.toggle(true); await G.wait(0.35); return true; }, [kind, i, low]);
for (const kind of ['lockers', 'drawers', 'cup']) for (let i = 0; i < N; i++) { for (const low of kind === 'lockers' ? [false, true] : [false]) { const ok = await look(kind, i * 3 + 1, low); if (!ok) break; await T.sleep(250); await T.shot(`clutter_${area}_${kind}_${i}${low ? 'L' : ''}`); } }
const fps = await p.evaluate(async () => { const t0 = performance.now(); let n = 0; await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }); return n / 2; });
console.log('fps', fps); await T.report(); await T.browser.close();
