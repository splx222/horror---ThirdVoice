// Top-down plan of an area (orthographic, cut just under the ceiling): node topdown.mjs area [cutY] [pxPerM]
import fs from 'fs';
import { launch } from './lib.mjs';
const [area, cutY = '2.4', ppm = '18'] = process.argv.slice(2);
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(4000);
const url = await p.evaluate(({ area, cutY, ppm }) => {
  G.story.go = () => {}; G.token++; const THREE = G.THREE, W = G.world; for (const a of [...W.active]) W.hide(a.name); W.ensure(area); W.show(area);
  const a = W.areas[area] || W.areas.get?.(area); const g = a.group; const bb = new THREE.Box3().setFromObject(g); const y0 = a.origin.y;
  const w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z; const cw = Math.min(4000, Math.ceil(w * ppm)), ch = Math.min(4000, Math.ceil(d * ppm));
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0.01, cutY + 5); cam.position.set((bb.min.x + bb.max.x) / 2, y0 + cutY, (bb.min.z + bb.max.z) / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, y0 - 10, cam.position.z);
  const sc = G.scene; const oldFog = sc.fog; sc.fog = null; const amb = new THREE.AmbientLight(0xffffff, 1.6); sc.add(amb); const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.0); sc.add(hemi);
  const gl = G.renderer.gl; const rt = new THREE.WebGLRenderTarget(cw, ch); gl.setRenderTarget(rt); gl.render(sc, cam); const px = new Uint8Array(cw * ch * 4); gl.readRenderTargetPixels(rt, 0, 0, cw, ch, px); gl.setRenderTarget(null);
  sc.remove(amb); sc.remove(hemi); sc.fog = oldFog;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'); const id = x.createImageData(cw, ch);
  for (let r = 0; r < ch; r++) id.data.set(px.subarray((ch - 1 - r) * cw * 4, (ch - r) * cw * 4), r * cw * 4); x.putImageData(id, 0, 0);
  x.fillStyle = '#ff0'; x.font = '11px monospace'; // 5 m grid labels in area-local coords
  for (let gx = Math.ceil((bb.min.x - a.origin.x) / 5) * 5; gx + a.origin.x < bb.max.x; gx += 5) { const X = (gx + a.origin.x - bb.min.x) * ppm; x.fillRect(X, 0, 1, 8); x.fillText(String(gx), X + 2, 10); }
  for (let gz = Math.ceil((bb.min.z - a.origin.z) / 5) * 5; gz + a.origin.z < bb.max.z; gz += 5) { const Y = (gz + a.origin.z - bb.min.z) * ppm; x.fillRect(0, Y, 8, 1); x.fillText(String(gz), 10, Y + 4); }
  return c.toDataURL('image/png');
}, { area, cutY: +cutY, ppm: +ppm });
fs.writeFileSync(`shots/top-${area}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log('ok', area);
await T.browser.close();
