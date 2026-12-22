import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click(); await T.sleep(6000);
await T.until('G.state.scene === 5 && !G.ui.blocking', 30, 's5');
await ev(() => { G.player.teleport(-1.5, -30, -44.9, 0); });
const aimAt = (src) => ev((src) => { const t = eval(src); const P = G.player, e = P.camera.position; const dx = t.x - e.x, dy = t.y - e.y, dz = t.z - e.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }, src);
await T.sleep(500); await aimAt('G.world.areas.admin.props.deskDrawer.it.anchor()'); await T.sleep(400);
await p.keyboard.down('KeyE'); await T.sleep(60); await p.keyboard.up('KeyE'); await T.sleep(2500);
const st = () => ev(() => ({ pos: G.player.pos.toArray().map((v) => +v.toFixed(2)), actLock: G.player.actLock, auto: G.player.auto, move: G.player.moveLocked, inLock: G.inputLocked, locked: G.input.locked, block: G.ui.blocking, crouch: G.player.crouching, vel: G.player.vel.toArray().map((v) => +v.toFixed(2)) }));
console.log('before walk', await st());
await ev(() => { G.player.yaw = Math.atan2(0.5, -3.5); G.player.pitch = 0; }); // toward (-2,-41.6)
await p.keyboard.down('KeyW'); for (let i = 0; i < 6; i++) { await T.sleep(300); console.log(await st()); } await p.keyboard.up('KeyW');
const inside = await ev(() => { const P = G.player; return G.world.cols.filter((c) => c.enabled && P.pos.x > c.minX - 0.4 && P.pos.x < c.maxX + 0.4 && P.pos.z > c.minZ - 0.4 && P.pos.z < c.maxZ + 0.4 && c.maxY > P.pos.y && c.minY < P.pos.y + 1.7).map((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.minY, c.maxY, c.tag].map((v) => typeof v === 'number' ? +v.toFixed(2) : v)); });
console.log('nearby cols', JSON.stringify(inside)); console.log(T.errors.join('\n'));
await T.browser.close();
