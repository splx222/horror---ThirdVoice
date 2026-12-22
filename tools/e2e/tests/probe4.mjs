import { launch } from '../lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?debug&scene=5' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(5000);
try { console.log(await p.evaluate(() => JSON.stringify({ sc: G.state.scene, z: G.world.zone && G.world.zone.name, calls: G.renderer.gl.info.render.calls, tris: G.renderer.gl.info.render.triangles, tex: G.renderer.gl.info.memory.textures, geo: G.renderer.gl.info.memory.geometries }))); } catch (e) { console.log('ERR', e.message); }
await T.browser.close();
