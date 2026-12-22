// Chapter III with real keys, the way the owner played it: throw BOTH emergency distributors first (fuse from the
// ward A cabinet, lever 1, then lever 2 in the dark room), and only then play the Experiment 34 reel. Then: Scene 9
// must accept the levers already thrown, Scene 10 (the Echo in the corridor) must unlock the lab door, and the player
// walks through it and down the lab stairs into the archive, checking there is floor under him at every step.
import { launch } from '../lib.mjs';
const T = await launch(); const p = T.page;
await T.go('http://localhost:5173/?debug&scene=7'); await p.locator('#btnStart').click(); await T.sleep(6000);
const ev = (fn, arg) => p.evaluate(fn, arg);
const A = 'G.world.areas.medical';

// ---------- page-side helpers: walkability, A* on a 0.25 m grid, room route through the Layout ----------
await ev(() => {
  const V = G.THREE.Vector3, W = G.world;
  const walkable = (x, z, y, r) => { const g = W.groundAt(x, z, y + 0.4); if (g === null || Math.abs(g - y) > 0.5) return false; const c = new V(x, g, z); W.resolve(c, r, 1.6); return Math.hypot(c.x - x, c.z - z) < 0.01; };
  window.__path = (tx, tz) => {
    const P = G.player, y = P.pos.y, r = 0.33, S = 0.25, K = (i, j) => i * 100000 + j;
    const si = Math.round(P.pos.x / S), sj = Math.round(P.pos.z / S), gi = Math.round(tx / S), gj = Math.round(tz / S);
    const memo = new Map(), ok = (i, j) => { const k = K(i, j); if (!memo.has(k)) memo.set(k, walkable(i * S, j * S, y, r)); return memo.get(k); };
    const heap = [], push = (f, i, j) => { heap.push([f, i, j]); let n = heap.length - 1; while (n) { const q = (n - 1) >> 1; if (heap[q][0] <= heap[n][0]) break; [heap[q], heap[n]] = [heap[n], heap[q]]; n = q; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let n = 0; for (;;) { const l = 2 * n + 1, rr = l + 1; let m = n; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr; if (m === n) break; [heap[m], heap[n]] = [heap[n], heap[m]]; n = m; } } return top; };
    const h = (i, j) => { const dx = Math.abs(i - gi), dz = Math.abs(j - gj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const g = new Map([[K(si, sj), 0]]), came = new Map(); push(h(si, sj), si, sj); let n = 0, end = null;
    while (heap.length && n++ < 120000) {
      const [, i, j] = pop(); if (Math.abs(i - gi) <= 1 && Math.abs(j - gj) <= 1) { end = [i, j]; break; }
      const gc = g.get(K(i, j));
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di, nj = j + dj; if (!ok(ni, nj)) continue; if (di && dj && (!ok(i + di, j) || !ok(i, j + dj))) continue;
        const ng = gc + (di && dj ? 1.414 : 1), k = K(ni, nj); if (g.has(k) && g.get(k) <= ng) continue; g.set(k, ng); came.set(k, [i, j]); push(ng + h(ni, nj), ni, nj);
      }
    }
    if (!end) return null;
    const cells = [end]; for (let c = end; came.has(K(c[0], c[1]));) { c = came.get(K(c[0], c[1])); cells.unshift(c); }
    // straighten: keep a cell only where the straight line from the last kept point is no longer clear
    const clear = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) * S, steps = Math.ceil(L / 0.1); for (let s = 1; s < steps; s++) { const t = s / steps; if (!walkable((a[0] + (b[0] - a[0]) * t) * S, (a[1] + (b[1] - a[1]) * t) * S, y, r)) return false; } return true; };
    const out = []; let k0 = 0; while (k0 < cells.length - 1) { let k1 = cells.length - 1; while (k1 > k0 + 1 && !clear(cells[k0], cells[k1])) k1--; out.push([cells[k1][0] * S, cells[k1][1] * S]); k0 = k1; }
    out.push([tx, tz]); return out;
  };
  // the first closed door on the room route from the player to (tx, tz), with the point in front of it on the player's side
  window.__door = (tx, tz) => {
    const a = W.areas.medical, L = a.layout, P = G.player, from = a.rectAt(P.pos), to = a.rectAt(new V(tx, P.pos.y, tz)); if (!from || !to) return { err: 'no rect ' + (from && from.id) + ' ' + (to && to.id) };
    const blocked = (l) => l.kind === 'glass' || !l.B || (l.fillerCol && l.fillerCol.enabled !== false) || (l.doorObj && (l.doorObj.locked || l.doorObj.barricaded || l.doorObj.removed)) || (l.kind === 'open' && l.y0 > 0.3);
    const prev = new Map([[from.id, null]]), q = [from];
    while (q.length) { const r = q.shift(); if (r === to) break; for (const l of L.links) { if (blocked(l)) continue; const o = l.A === r ? l.B : l.B === r ? l.A : null; if (!o || prev.has(o.id)) continue; prev.set(o.id, { l, r }); q.push(o); } }
    if (!prev.has(to.id)) return { err: 'no route ' + from.id + ' -> ' + to.id };
    const chain = []; for (let id = to.id; prev.get(id); id = prev.get(id).r.id) chain.unshift(prev.get(id));
    for (const { l, r } of chain) {
      const d = l.doorObj; if (!d || (d.amount ?? 0) > 0.3) continue;
      const A = l.A, at = l.at ?? (l.lo + l.hi) / 2, side = r === A ? 1 : -1, k = 0.95 * side;
      const near = l.e === 'w' ? [A.x0 + k, at] : l.e === 'e' ? [A.x1 - k, at] : l.e === 'n' ? [at, A.z0 + k] : [at, A.z1 - k];
      return { idx: L.links.indexOf(l), near, name: l.name || (l.A.id + '-' + l.B.id) };
    }
    return { route: chain.map((c) => c.r.id).concat(to.id).join('>') };
  };
});

async function walkTo(x, z, { timeout = 25, tol = 0.35 } = {}) {
  await p.keyboard.down('KeyW'); const t = Date.now(); let last = null, stuck = 0, ok = false;
  while ((Date.now() - t) / 1000 < timeout) {
    const s = await ev(([x, z]) => { const P = G.player; const dx = x - P.pos.x, dz = z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = 0; return [Math.hypot(dx, dz), P.pos.x, P.pos.z]; }, [x, z]);
    if (s[0] < tol) { ok = true; break; }
    if (last && Math.hypot(s[1] - last[0], s[2] - last[1]) < 0.01) stuck++; else stuck = 0; last = [s[1], s[2]];
    if (stuck > 15) break; await T.sleep(60);
  }
  await p.keyboard.up('KeyW');
  if (!ok) console.log('   stuck at', await ev(() => G.player.pos.toArray().map((v) => v.toFixed(2)).join(',')), 'going to', x.toFixed(2), z.toFixed(2));
  return ok;
}
async function follow(tx, tz) { const path = await ev(([x, z]) => window.__path(x, z), [tx, tz]); if (!path) { console.log('   no path to', tx, tz); return false; } for (const [x, z] of path) if (!(await walkTo(x, z))) return false; return true; }
async function aim(src) { return ev((src) => { const t = eval(src); const P = G.player, e = P.camera.position; const dx = t.x - e.x, dy = t.y - e.y, dz = t.z - e.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); return true; }, src); }
const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e && +e.style.opacity > 0.5 ? e.textContent : ''; });
const idle = () => T.until('!G.actBusy && !G.examining && !G.ui.blocking', 10, 'idle');
async function press(k, hold = 60) { await p.keyboard.down(k); await T.sleep(hold); await p.keyboard.up(k); }
async function useAt(src, expect, name) {
  await idle(); await aim(src); await T.sleep(350); const pr = await prompt(); const ok = new RegExp(expect).test(pr);
  T.check(`${name}: prompt "${expect}"`, ok, pr || '(no prompt)'); if (!ok) return false; await press('KeyE'); return true;
}
// walk to (tx, tz), opening every closed door on the way with E
async function goTo(tx, tz, name) {
  for (let k = 0; k < 10; k++) {
    const d = await ev(([x, z]) => window.__door(x, z), [tx, tz]);
    if (d.err) { T.check(`${name}: route`, false, d.err); return false; }
    if (d.idx === undefined) { const ok = await follow(tx, tz); T.check(`${name}: walk there`, ok, d.route); return ok; }
    if (!(await follow(d.near[0], d.near[1]))) { T.check(`${name}: reach door ${d.name}`, false); return false; }
    if (!(await useAt(`${A}.layout.links[${d.idx}].doorObj.it.anchor()`, 'Открыть', `door ${d.name}`))) return false;
    await T.sleep(1500);
  }
  return false;
}
// a spot to stand at to use an interactable (bot.js nearPoint: free floor, clear view)
const standNear = (src) => ev(async (src) => { if (!window.BOT) await import('/tools/bot.js'); const n = BOT.nearPoint(eval(src)); return n && [n.x, n.z]; }, src);
const ancestorUse = (tapeKey) => `${A}.inter.find((q) => { for (let o = ${A}.props.${tapeKey}.obj.parent; o; o = o.parent) if (q.obj === o) return true; return false; })`;
async function tape(key, containerSrc, openRe, openedSrc, name) {
  const st = await standNear(`${containerSrc}.anchor()`); if (!st) { T.check(`${name}: standing spot`, false); return; }
  if (!(await goTo(st[0], st[1], name))) return;
  if (!(await useAt(`${containerSrc}.anchor()`, openRe, `${name}: open`))) return;
  await T.until(openedSrc, 6, 'opened'); await T.sleep(500);
  await useAt(`${A}.props.${key}.obj.getWorldPosition(new G.THREE.Vector3())`, 'кассет', `${name}: tape`);
  if (await T.until('G.examining', 8, 'examine')) { await T.sleep(800); await press('KeyE'); }
  T.check(`${name}: ${key.toUpperCase()} plays`, await T.until(`G.state.tapes.${key.toUpperCase()}`, 90, key + ' played')); await T.sleep(800);
}


const AN = (src) => `G.act.anchorOf(${src})()`;
const owner = (objSrc) => `${A}.inter.find((q) => { for (let o = (${objSrc}).parent; o; o = o.parent) if (q.obj === o) return true; return false; })`;
// stand where a player would: in front of the thing (its local +z), else any clear spot near it; if the prompt does not
// show, shuffle a little closer and look again, like a person does
const frontOf = (itSrc, d) => ev(async ([src, d]) => { const it = eval(src), t = G.act.anchorOf(it)(), V = G.THREE.Vector3; const dir = new V(0, 0, 1).transformDirection(it.obj.matrixWorld).setY(0);
  if (dir.lengthSq() < 1e-4) return null; dir.normalize(); const x = t.x + dir.x * d, z = t.z + dir.z * d, c = new V(x, G.player.pos.y, z); G.world.resolve(c, 0.33, 1.6); return Math.hypot(c.x - x, c.z - z) < 0.01 ? [x, z] : null; }, [itSrc, d]);
async function useThing(itSrc, re, name, hold = 60, front = true) {
  const st = (front && (await frontOf(itSrc, 0.8))) || (await standNear(AN(itSrc))); if (!st) { T.check(`${name}: standing spot`, false); return false; }
  if (!(await goTo(st[0], st[1], name))) return false;
  await idle(); let pr = '', ok = false;
  for (let k = 0; k < 4 && !ok; k++) {
    if (k) { await ev((src) => { const t = eval(src), P = G.player; P.yaw = Math.atan2(-(t.x - P.pos.x), -(t.z - P.pos.z)); }, AN(itSrc)); await p.keyboard.down('KeyW'); await T.sleep(180); await p.keyboard.up('KeyW'); }
    await aim(AN(itSrc)); await T.sleep(350); pr = await prompt(); ok = new RegExp(re).test(pr);
  }
  T.check(`${name}: prompt "${re}"`, ok, pr || '(no prompt)'); if (!ok) return false; await press('KeyE', hold); return true;
}

await T.until('G.state.scene === 7 && G.player && !G.ui.blocking', 60, 'scene 7');
await ev(() => { G.noScares = true; });
// ---- the fuse: ward A, supply cabinet, middle drawer ----
const DR = `${A}.props.fuseIt.obj.parent.userData.drawer.it`; // the middle drawer of the supply cabinet
if (await useThing(DR, 'Выдвинуть', 'ward A drawer')) {
  T.check('the fuse drawer opens', await T.until(`${A}.props.fuseIt.obj.parent.userData.drawer.k > 0.45`, 6, 'drawer open')); await T.sleep(700);
  await idle(); await aim(`${A}.props.fuseIt.obj.getWorldPosition(new G.THREE.Vector3())`); await T.sleep(350);
  const pr = await prompt(); T.check('fuse: prompt "Взять"', /Взять/.test(pr), pr || '(no prompt)');
  if (/Взять/.test(pr)) { await press('KeyE'); if (await T.until('G.examining', 8, 'examine fuse')) { await T.sleep(700); await press('KeyR'); } }
}
T.check('fuse taken', await T.until("G.has('fuse')", 8, 'fuse'));
// ---- distributor 1: the first use puts the fuse in, the second throws the lever ----
await useThing(`${A}.props.d1Lever.it`, 'Рубильник', 'distributor 1 (fuse in)', 200); await T.sleep(1500);
if (!(await ev(() => G.fired('d1')))) { await idle(); await aim(AN(`${A}.props.d1Lever.it`)); await T.sleep(400); await press('KeyE', 200); }
T.check('distributor 1 on BEFORE the reel', await T.until("G.fired('d1') && G.state.scene < 9", 12, 'd1'));
// ---- distributor 2 (the dark room) ----
await useThing(`${A}.props.d2Lever.it`, 'Рубильник', 'distributor 2', 200);
T.check('distributor 2 on BEFORE the reel', await T.until("G.fired('d2') && G.state.scene < 9", 12, 'd2'));
T.check('power is saved', await ev(() => !!(G.state.power && G.state.power.d1 && G.state.power.d2)));
// the lab door says the right thing now
const msg = await ev(() => { let m = null; const o = G.sub; G.sub = (t, ...r) => { m = t; return o.call(G, t, ...r); }; G.world.areas.medical.props.labDoor.onLockedUse(); G.sub = o; return m; });
T.check('lab door no longer asks for power', !/питани|распределител/i.test(msg || ''), msg);
// ---- observation 2: the Experiment 34 reel ----
await useThing(`${A}.props.recIt`, 'ЭКСПЕРИМЕНТ', 'Experiment 34 reel');
T.check('scene 9 starts after the reel', await T.until('G.state.scene === 9', 150, 'scene 9'));
// back out into the main corridor: Scene 9 must finish by itself, the levers are already thrown
T.check('back to the main corridor', await goTo(-137.5, -39.0, 'corridor'));
T.check('scene 10 starts (levers thrown early are accepted)', await T.until('G.state.scene === 10', 60, 'scene 10'));
await ev(() => { const P = G.player; P.yaw = -Math.PI / 2; P.pitch = 0; }); // look down the corridor toward the east
// ---- the Echo: look at it when it appears ----
let sawEcho = false; const t0 = Date.now();
while (Date.now() - t0 < 90000) {
  const s = await ev(() => { const e = G.echo, M = G.world.areas.medical; if (e && e.group.visible) { const P = G.player, p = e.group.position, c = P.camera.position; P.yaw = Math.atan2(-(p.x - c.x), -(p.z - c.z)); P.pitch = Math.atan2(p.y + 1.6 - c.y, Math.hypot(p.x - c.x, p.z - c.z)); } return [!!(e && e.group.visible), M.props.labDoor.locked]; });
  if (s[0]) sawEcho = true; if (!s[1]) break; await T.sleep(150);
}
T.check('the Echo appears at the end of the corridor', sawEcho);
T.check('lab door unlocks after the Echo', await ev(() => !G.world.areas.medical.props.labDoor.locked));
// ---- through the lab door and down the stairs ----
await T.sleep(1500);
T.check('walk to the lab door and through it', await goTo(-157.5, -39.0, 'lab'));
await T.until('G.state.scene === 11', 8, 'scene 11'); // it starts a step past the passage door (x < -158), on the way down
T.check('archive is drawn before the stairs', await ev(() => { const a = G.world.areas.archive; return !!(a && G.world.isActive(a) && a.group.visible); }));
await ev(() => { G.player.yaw = Math.PI / 2; G.player.pitch = -0.25; }); await T.sleep(600); await T.shot('t8-stairs-top');
// walk down: always floor under the feet, never below the bottom landing
const y0 = await ev(() => G.player.pos.y); let minGap = 99, fell = false, bottom = false; await p.keyboard.down('KeyW');
const t1 = Date.now();
while (Date.now() - t1 < 25000) {
  const s = await ev(() => { const P = G.player; P.yaw = Math.PI / 2; P.pitch = -0.2; const g = G.world.groundAt(P.pos.x, P.pos.z, P.pos.y + 0.5); return [P.pos.x, P.pos.y, g === null ? null : P.pos.y - g]; });
  if (s[2] === null) fell = true; else minGap = Math.min(minGap, Math.abs(s[2]));
  if (s[1] < y0 - 6.8) fell = true;
  if (s[0] < -176) { bottom = true; break; } await T.sleep(100);
}
await p.keyboard.up('KeyW');
T.check('floor under the feet all the way down', !fell);
T.check('reached the bottom of the lab stairs', bottom, String(await ev(() => G.player.pos.toArray().map((v) => v.toFixed(1)).join(','))));
T.check('6 m lower than the lab passage', await ev((y0) => G.player.pos.y < y0 - 5, y0));
T.check('scene 11 (archive) has started', await T.until('G.state.scene === 11', 10, 'scene 11'));
await ev(() => { G.player.yaw = Math.PI / 2; G.player.pitch = 0; }); await T.sleep(800); await T.shot('t8-stairs-bottom');
await T.report();
