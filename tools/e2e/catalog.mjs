// Every clutter item laid out on a floor in rows, photographed from above in two halves (quality check of the kit).
import { launch } from './lib.mjs';
const T = await launch({ url: `http://localhost:5173/?debug&scene=5&lift=${process.argv[2] || 0}` }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.until(() => G.prewarmed, 180);
const names = await p.evaluate(async () => { const C = await import('/src/world/clutter.js'); const names = Object.keys(C.ITEMS).filter((n) => !C.ITEMS[n].hang); const k = new C.Kit(), r = C.rng(5);
  const P = G.player, ox = P.pos.x, oz = P.pos.z - 1.6, y = P.pos.y + 40 + (+(new URLSearchParams(location.search).get('lift')) || 0); let i = 0;
  const fl = new G.THREE.Mesh(new G.THREE.PlaneGeometry(6, 8), new G.THREE.MeshLambertMaterial({ color: 0x8a8a84 })); fl.rotation.x = -Math.PI / 2; fl.position.set(ox, y, oz - 1.5); G.scene.add(fl);
  const L = new G.THREE.PointLight(0xffffff, 6, 12, 1.2); L.position.set(ox, y + 2.2, oz - 1.0); G.scene.add(L); G.world.update = ((u) => (dt) => { u.call(G.world, dt); })(G.world.update);
  for (const n of names) { const col = i % 8, row = Math.floor(i / 8); C.item(k, r, n, ox - 1.23 + col * 0.35, y + 0.001, oz - row * 0.36, 0); i++; }
  const hang = Object.keys(C.ITEMS).filter((n) => C.ITEMS[n].hang); hang.forEach((n, j) => C.item(k, r, n, ox - 1.2 + j * 0.6, y + 1.3, oz + 0.5, 0));
  const g = k.build(); G.scene.add(g); window.__cat = { names, ox, oz, y: P.pos.y + 40 }; return names; });
console.log(names.length, names.join(' '));
const shot = async (tag, dz, pitch, h) => { await p.evaluate(async ([dz, pitch, h]) => { const c = window.__cat, P = G.player; P.teleport(c.ox, c.y, c.oz + dz, 0); P.pos.y = c.y; G.world.groundAt = () => null; P.pitch = pitch; G.player.moveLocked = true; G.flashlight.has = true; G.flashlight.toggle(true); await G.wait(0.4); }, [dz, pitch, h]); await T.sleep(200); await T.shot('catalog_' + tag); };
const L = +(process.argv[2] || 0); if (L) { for (const [t, dz] of [['z1', -0.0], ['z2', -0.75], ['z3', -1.5], ['z4', -2.2], ['z5', -2.9]]) await shot(t, dz, -1.35); } else { await shot('a', 0.2, -1.2); await shot('b', -1.2, -1.2); await shot('c', -2.6, -1.2); await shot('hang', 1.6, -0.1); }
await T.browser.close();
