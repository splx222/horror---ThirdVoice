// Walkability check for Layout areas: flood-fills a 0.2 m grid from a spawn with the player's radius against every enabled
// collider (doors count as passable, since the player opens them), then reports
//  - rooms (layout rectangles) with no reachable cell,
//  - door / opening links whose middle cannot be stood in (blocked by furniture),
//  - the share of each room's floor that is reachable (furniture packed too tight).
// Writes a plan image shots/nav-<area>.png (grey = reachable, red = blocked, black = outside). Usage: node navcheck.mjs admin medical
import fs from 'node:fs';
import { launch } from './lib.mjs';
const names = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(3000);
let bad = 0;
for (const n of names) {
  const r = await p.evaluate((n) => {
    G.story.go = () => {}; G.token++; const W = G.world; const a = W.ensure(n); const L = a.layout; if (!L) return { err: 'no layout' };
    const q = a.origin, R = 0.3, S = 0.2, out = { rooms: [], links: [] };
    const xs = L.R.map((r) => [r.x0, r.x1]).flat(), zs = L.R.map((r) => [r.z0, r.z1]).flat();
    const X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs), NX = Math.ceil((X1 - X0) / S), NZ = Math.ceil((Z1 - Z0) / S);
    const rectOf = (x, z) => L.R.find((r) => !r.stairs && x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
    for (const Lk of L.links) if (Lk.setClosed && Lk.closed) Lk.setClosed(false); // story walls that open later: open them for the check
    const cols = a.cols.filter((c) => c.enabled && c.solid !== false && c.tag !== 'door');
    const free = (x, z, fy) => { const wx = x + q.x, wz = z + q.z, y0 = fy + q.y + 0.35, y1 = fy + q.y + 1.6; for (const c of cols) if (wx > c.minX - R && wx < c.maxX + R && wz > c.minZ - R && wz < c.maxZ + R && c.maxY > y0 && c.minY < y1) return false; return true; };
    const cell = new Int8Array(NX * NZ).fill(-1); // -1 outside, 0 blocked, 1 free, 2 reached
    for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) { const x = X0 + (i + 0.5) * S, z = Z0 + (k + 0.5) * S, r = rectOf(x, z); if (!r) continue; cell[i + k * NX] = free(x, z, r.y) ? 1 : 0; }
    const sp = a.spawns.corridor || a.spawns.landing || Object.values(a.spawns)[0]; let si = Math.floor((sp.x - q.x - X0) / S), sk = Math.floor((sp.z - q.z - Z0) / S);
    // nearest free cell to the spawn
    let best = -1, bd = 1e9; for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) if (cell[i + k * NX] === 1) { const d = (i - si) ** 2 + (k - sk) ** 2; if (d < bd) { bd = d; best = i + k * NX; } }
    const st = [best]; cell[best] = 2; while (st.length) { const c = st.pop(), i = c % NX, k = (c / NX) | 0; for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, kk = k + dk; if (ii < 0 || kk < 0 || ii >= NX || kk >= NZ) continue; const j = ii + kk * NX; if (cell[j] === 1) { cell[j] = 2; st.push(j); } } }
    for (const r of L.R) { if (r.stairs) continue; let tot = 0, reach = 0; for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) { const x = X0 + (i + 0.5) * S, z = Z0 + (k + 0.5) * S; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { tot++; if (cell[i + k * NX] === 2) reach++; } } out.rooms.push({ id: r.id, reach: +(reach / Math.max(1, tot)).toFixed(2) }); }
    for (const Lk of L.links) { if (!Lk.B || Lk.kind === 'glass' || Lk.A.stairs || Lk.B.stairs) continue; const g = Lk.g, s = (Lk.lo + Lk.hi) / 2; let ok = false;
      for (const d of [0.35, 0.55]) for (const sd of [-1, 1]) { const x = g.along === 'x' ? s : g.fixed + sd * d, z = g.along === 'x' ? g.fixed + sd * d : s; const i = Math.floor((x - X0) / S), k = Math.floor((z - Z0) / S); if (cell[i + k * NX] === 2) ok = ok || sd === 1 ? true : ok; }
      // both sides must be reachable
      const side = (sd) => [0.35, 0.55, 0.75].some((d) => { const x = g.along === 'x' ? s : g.fixed + sd * d, z = g.along === 'x' ? g.fixed + sd * d : s; const i = Math.floor((x - X0) / S), k = Math.floor((z - Z0) / S); return cell[i + k * NX] === 2; });
      out.links.push({ a: Lk.A.id, b: Lk.B.id, kind: Lk.kind, at: +s.toFixed(2), ok: side(1) && side(-1), closed: !!Lk.closed });
    }
    // image
    const c = document.createElement('canvas'); c.width = NX * 3; c.height = NZ * 3; const x = c.getContext('2d');
    for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) { const v = cell[i + k * NX]; x.fillStyle = v === -1 ? '#000' : v === 0 ? '#a33' : v === 1 ? '#555' : '#bbb'; x.fillRect(i * 3, k * 3, 3, 3); }
    x.fillStyle = '#ff0'; x.font = '10px monospace'; for (const r of L.R) x.fillText(r.id, ((r.x0 + r.x1) / 2 - X0) / S * 3 - 6, ((r.z0 + r.z1) / 2 - Z0) / S * 3);
    out.png = c.toDataURL('image/png'); return out;
  }, n);
  if (r.err) { console.log(n, r.err); continue; }
  fs.writeFileSync(`shots/nav-${n}.png`, Buffer.from(r.png.split(',')[1], 'base64'));
  const lowRooms = r.rooms.filter((q) => q.reach < 0.35), blocked = r.links.filter((q) => !q.ok && !q.closed);
  console.log(`${n}: rooms ${r.rooms.length}, links ${r.links.length}`);
  for (const q of r.rooms) console.log(`  room ${q.id.padEnd(7)} reachable ${Math.round(q.reach * 100)}%` + (q.reach < 0.35 ? '   <-- LOW' : ''));
  for (const q of blocked) console.log(`  BLOCKED ${q.kind} ${q.a}-${q.b} at ${q.at}`);
  bad += lowRooms.length + blocked.length;
}
console.log('errors:', [...new Set(T.errors)].slice(0, 6).join('\n') || 'none');
await T.browser.close(); process.exit(bad ? 1 : 0);
