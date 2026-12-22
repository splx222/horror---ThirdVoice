import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(6500);
await p.evaluate(() => { G.player.yaw = -1.55; G.player.pitch = -0.6; }); await T.sleep(800);
console.log(await p.evaluate(() => { const THREE = G.THREE, cam = G.player.camera, rc = new THREE.Raycaster(); const out = [];
  for (const [px, py] of [[360, 420], [370, 440], [390, 410], [610, 340], [700, 400], [640, 360], [600, 520]]) { rc.setFromCamera(new THREE.Vector2(px / 1280 * 2 - 1, -(py / 720 * 2 - 1)), cam); const h = rc.intersectObjects(G.scene.children, true).filter((q) => { let o = q.object, vis = true; while (o) { if (!o.visible) vis = false; o = o.parent; } return vis && q.object.isMesh && q.distance > 0.3; })[0];
    if (!h) { out.push(px + ',' + py + ' none'); continue; } const o = h.object; const nm = []; let q = o; while (q && nm.length < 4) { nm.push(q.name || q.type); q = q.parent; } out.push(px + ',' + py + ' ' + h.point.toArray().map((v) => v.toFixed(3)) + ' ' + o.geometry.type + ' ' + (o.material.userData?.name || o.material.type) + ' ' + Object.keys(o.userData).join("|") + ' ' + nm.join('<')); }
  return out.join('\n'); }));
await T.browser.close();
