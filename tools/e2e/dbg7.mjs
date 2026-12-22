import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click(); await T.sleep(6000);
await T.until('G.state.scene === 5 && !G.ui.blocking', 30, 's5');
const flags = () => ev(() => ({ paused: G.ui.paused, exam: G.examining, act: G.actBusy, inLock: G.inputLocked, move: G.player.moveLocked, actLock: G.player.actLock, block: G.ui.blocking, locked: G.input.locked, pos: G.player.pos.toArray().map((v) => +v.toFixed(2)) }));
await ev(() => { const P = G.player; P.teleport(-1.5, -30, -44.9, 0); });
const A = G => 0;
await ev(() => { G.world.areas.admin.props.doors.office.remove && 0; });
// open drawer directly through its onUse (with the reach animation)
const aimAt = (src) => ev((src) => { const t = eval(src); const P = G.player, e = P.camera.position; const dx = t.x - e.x, dy = t.y - e.y, dz = t.z - e.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }, src);
await T.sleep(500);
await aimAt('G.world.areas.admin.props.deskDrawer.it.anchor()'); await T.sleep(400);
console.log('aim drawer prompt:', await ev(() => document.getElementById('prompt').textContent), await flags());
await p.keyboard.down('KeyE'); await T.sleep(60); await p.keyboard.up('KeyE');
for (let i = 0; i < 14; i++) { await T.sleep(250); console.log((i*0.25+0.25).toFixed(2), await ev(() => { const d = G.world.areas.admin.props.deskDrawer; return { open: d.open, busy: d.busy, z: +d.it.obj.position.z.toFixed(2), act: G.actBusy, pr: document.getElementById('prompt').style.opacity + ' ' + document.getElementById('prompt').textContent, pick: (() => { try { const it = G.world.pick(G.player.camera, 2.6); return it ? (typeof it.label === 'function' ? it.label() : it.label) : null; } catch (e) { return 'ERR ' + e.message; } })(), look: G.lookInter ? 'yes' : 'no' }; })); }
console.log('after E:', await flags(), 'open', await ev(() => G.world.areas.admin.props.deskDrawer.open));
console.log('NOAIM', await ev(() => { const W = G.world, P = G.player; const r = new G.THREE.Raycaster(P.camera.position, P.forward, 0, 2.6); const a = W.areas.admin; const ms = []; for (const it of W.inter) if (it.area === a) for (const m of it.hit) ms.push(m); const hs = r.intersectObjects(ms, false); return [P.camera.position.toArray().map((v)=>+v.toFixed(2)), P.forward.toArray().map((v)=>+v.toFixed(2)), hs.slice(0,6).map((h) => { const it = h.object.userData.inter; return (typeof it.label === 'function' ? it.label() : it.label) + ' d=' + h.distance.toFixed(2) + ' blocked=' + W.rayBlocked(P.camera.position, h.point.clone().addScaledVector(P.forward, -0.05), true, h.point); })]; }));
await aimAt('G.world.areas.admin.props.log1.obj.getWorldPosition(new G.THREE.Vector3())'); await T.sleep(400);
console.log('aim tape prompt:', await ev(() => document.getElementById('prompt').textContent));
console.log(await ev(() => { const W = G.world, P = G.player; const r = new G.THREE.Raycaster(P.camera.position, P.forward, 0, 2.6); const a = W.areas.admin; const ms = []; for (const it of W.inter) if (it.area === a) for (const m of it.hit) ms.push(m);
  return r.intersectObjects(ms, false).slice(0, 8).map((h) => { const it = h.object.userData.inter; return (typeof it.label === 'function' ? it.label() : it.label) + ' d=' + h.distance.toFixed(2) + ' vis=' + h.object.visible + ' en=' + it.enabled + ' can=' + (it.can ? it.can() : '-'); }); }));
console.log('cam', await ev(() => [G.player.camera.position.toArray().map((v) => +v.toFixed(2)), G.player.forward.toArray().map((v) => +v.toFixed(2)), G.player.pitch.toFixed(2)]));
console.log('tape world', await ev(() => G.world.areas.admin.props.log1.obj.getWorldPosition(new G.THREE.Vector3()).toArray().map((v) => +v.toFixed(2))));
console.log(T.errors.join('\n')); await T.browser.close();
