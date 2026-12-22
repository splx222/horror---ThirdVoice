// Playtest bot (dev only): drives the game through real scene scripts; walking is teleport + virtual time.
const G = window.G;
const BOT = window.BOT = { log: [], virtual: 0, t0: performance.now(), walkSpeed: 2.9 };
const now = () => (performance.now() - BOT.t0) / 1000;
BOT.say = (m) => { BOT.log.push(`${now().toFixed(1)}s (+${BOT.virtual.toFixed(0)} walk) sc${G.state.scene}: ${m}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
BOT.sleep = sleep;
BOT.key = async (code, ms = 120) => { window.dispatchEvent(new KeyboardEvent('keydown', { code })); await sleep(ms); window.dispatchEvent(new KeyboardEvent('keyup', { code })); };
BOT.until = async (fn, timeout = 60, what = '') => { const t = now(); while (now() - t < timeout) { if (fn()) return true; await sleep(100); } BOT.say('TIMEOUT waiting for ' + what); return false; };
const lab = (it) => (typeof it.label === 'function' ? it.label(it) : it.label) || '';
BOT.labels = () => G.world.inter.filter((it) => it.enabled && (!it.can || it.can()) && it.area.group.visible).map((it) => { const p = G.act.anchorOf(it)(); return `${lab(it)} @${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)}`; });
BOT.find = (re) => { const P = G.player.pos; return G.world.inter.filter((it) => it.enabled && !it.extra && (!it.can || it.can()) && it.area.group.visible && re.test(lab(it))).sort((a, b) => G.act.anchorOf(a)().distanceTo(P) - G.act.anchorOf(b)().distanceTo(P)); };
BOT.tp = (x, z, yaw, y) => { const P = G.player, d = Math.hypot(P.pos.x - x, P.pos.z - z); BOT.virtual += d / BOT.walkSpeed; const g = G.world.groundAt(x, z, y ?? P.pos.y + 0.5); P.teleport(x, g ?? y ?? P.pos.y, z, yaw); };
BOT.nearPoint = (p) => {
  const THREE_V = p.constructor; const P = G.player;
  for (const r of [1.5, 1.1, 0.85]) for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; const g = G.world.groundAt(x, z, p.y);
    if (g === null || Math.abs(g - (p.y - 1.0)) > 1.6) continue;
    const t = new THREE_V(x, g, z), c = t.clone(); G.world.resolve(c, 0.32, 1.6); if (c.distanceTo(t) > 0.02) continue;
    const eye = new THREE_V(x, g + 1.6, z); const pt = p.clone().lerp(eye, 0.12); if (G.world.rayBlocked && G.world.rayBlocked(eye, pt)) continue; // the anchor can sit inside a wall/door panel
    return { x, z, yaw: Math.atan2(-(p.x - x), -(p.z - z)) };
  }
  return null;
};
BOT.use = async (re, o = {}) => {
  const its = BOT.find(re); if (!its.length) { BOT.say('NOT FOUND ' + re); return false; }
  const it = its[o.i || 0]; const p = G.act.anchorOf(it)(); const n = BOT.nearPoint(p);
  if (n && !o.stay) BOT.tp(n.x, n.z, n.yaw); else if (!n) BOT.say('no near point for ' + lab(it));
  await sleep(250); BOT.say('use: ' + lab(it)); it.onUse(it);
  await sleep(300); await BOT.until(() => !G.actBusy, 25, 'act end');
  return true;
};
BOT.examineDone = async (readSec = 5) => { if (G.examining) { await sleep(readSec * 1000); BOT.virtual += 0; await BOT.key('KeyR'); await sleep(900); } };
BOT.scene = () => G.state.scene;
BOT.mark = (m) => BOT.say(m);
console.log('bot ready');
