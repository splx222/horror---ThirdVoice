// Screenshots of given spots: node lookat.mjs '[["name","area",x,y,z,dist?,yawDeg?,pitchDeg?], ...]'
// The camera stands `dist` m away (default 1.6) at direction yaw (0 = looking -z) and looks at the point. Bright debug lighting.
import { launch } from './lib.mjs';
const list = JSON.parse(process.argv[2]);
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(4000);
await p.evaluate(() => { G.story.go = () => {}; G.token++; G.lockControls(false); G.player.setSeat(null); G.ui.setHudVisible(true); G.ui.fadeInstant(0); G.hands.setVisible(false); });
for (const [name, area, x, y, z, dist = 1.6, yawDeg = 0, pitchDeg = null, bright = 1, local = 0] of list) {
  await p.evaluate(({ area, x, y, z, dist, yawDeg, pitchDeg, bright, local }) => {
    const W = G.world; for (const a of [...W.active]) W.hide(a.name); W.ensure(area); W.show(area);
    if (local) { const o = W.areas[area].origin; x += o.x; y += o.y; z += o.z; } // 10th arg: coordinates are area-local
    const yaw = yawDeg * Math.PI / 180, P = G.player;
    const ex = x + Math.sin(yaw) * dist, ez = z + Math.cos(yaw) * dist; // stand "behind" the point along +yaw direction
    P.teleport(ex, y - 1.55, ez, yaw); P.pos.y = y - 1.55;
    const dy = y - (P.pos.y + 1.55); P.pitch = pitchDeg !== null ? pitchDeg * Math.PI / 180 : Math.atan2(dy, dist);
    P.moveLocked = true; P.lookLocked = true;
    W.zoneLock = null; if (bright) { G.world.setMood({ ambient: [0xffffff, 0.9 * bright], hemi: [0xffffff, 0x666666, 0.6 * bright], fog: [0x000000, 0.01] }, true); }
  }, { area, x, y, z, dist, yawDeg, pitchDeg, bright, local });
  if (process.env.PRE) await p.evaluate(process.env.PRE);
  await T.sleep(700); await T.shot('look-' + name);
}
await T.browser.close();
