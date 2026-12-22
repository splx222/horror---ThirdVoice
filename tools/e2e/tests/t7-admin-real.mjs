// Chapter II with real keys: walk with W (a path planner picks the way around furniture, like a player would), aim like the
// mouse would (yaw/pitch only), press E / C / digits through the keyboard. Opens each door on the way, pulls the drawer /
// opens the locker, takes and plays each tape, answers the phone, crouches, walks the long corridor and takes the stairs.
// Fails where a player would get stuck. Layout-independent: routes come from the area's Layout (rooms + doors).
import { launch } from '../lib.mjs';
const T = await launch(); const p = T.page;
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click(); await T.sleep(6000);
const ev = (fn, arg) => p.evaluate(fn, arg);
const A = 'G.world.areas.admin';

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
    const a = W.areas.admin, L = a.layout, P = G.player, from = a.rectAt(P.pos), to = a.rectAt(new V(tx, P.pos.y, tz)); if (!from || !to) return { err: 'no rect ' + (from && from.id) + ' ' + (to && to.id) };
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

// ---- crouch ----
await T.until('G.state.scene === 5 && G.player && !G.ui.blocking', 30, 'scene 5');
await press('KeyC'); await T.sleep(700);
T.check('C crouches (tap)', await ev(() => G.player.crouching && G.player.eye < 1.3), String(await ev(() => G.player.eye.toFixed(2))));
await press('KeyC'); await T.sleep(700);
T.check('C again stands up', await ev(() => !G.player.crouching && G.player.eye > 1.5));
// ---- the three tapes: office desk drawer, records cabinet drawer, the coat locker ----
await tape('log1', `${A}.props.deskDrawer.it`, 'Выдвинуть ящик', `${A}.props.deskDrawer.open`, 'office');
await tape('log2', ancestorUse('log2'), 'Выдвинуть ящик', `(() => { const it = ${ancestorUse('log2')}; return it && it.obj.userData.drawer && it.obj.userData.drawer.k > 0.45; })()`, 'records');
await tape('log3', `${A}.props.lockerCoat.it`, 'Открыть шкафчик', `${A}.props.lockerCoat.open`, 'lockers');
// ---- the phone ----
{ const t6 = Date.now(); const ok6 = await T.until('G.state.scene === 6', 60, 'scene 6'); T.check('scene 6 (phone) starts', ok6, ((Date.now() - t6) / 1000).toFixed(1) + ' s after the third tape, scene ' + (await ev(() => G.state.scene))); }
// the power fails for four seconds, then the phone stands ringing at Daniel's feet (he is turned toward it)
T.check('blackout: screen goes dark', await T.until(`G.flashlight.forceOff === true`, 20, 'blackout'));
T.check('floor phone rings after the blackout', await T.until(`!!(${A}.props.floorPhone && ${A}.props.floorPhone.ringing)`, 30, 'ringing'));
const PH = `${A}.props.floorPhone.mesh.getWorldPosition(new G.THREE.Vector3())`;
T.check('floor phone is within reach', await ev(`(() => { const p = ${PH}, q = G.player.pos; return Math.hypot(p.x - q.x, p.z - q.z) < 1.6; })()`));
await useAt(PH, 'Ответить', 'ringing phone');
T.check('choice N1 appears', await T.until('G.ui.choiceOpen', 25, 'choice')); await T.sleep(800); await press('Digit1');
T.check('call ends (lamp out)', await T.until("G.fired('phoneDone')", 60, 'phoneDone'));
// ---- the corridor grows (the staff passage opens while unseen); the stairs ----
await T.sleep(1500);
T.check('extension revealed', await T.until(`${A}.props.ext.visible`, 60, 'ext'));
T.check('walk to the stairs through the new passage', await goTo(-79.0, -39.0, 'stairs'));
await p.keyboard.down('KeyW'); await ev(() => { G.player.yaw = Math.PI / 2; G.player.pitch = 0; });
T.check('stairs lead to the medical wing (scene 7)', await T.until('G.state.scene >= 7', 30, 'scene 7')); await p.keyboard.up('KeyW');
await T.report();
