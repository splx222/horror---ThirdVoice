import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go();
console.log(await p.evaluate(() => { const c = document.createElement('canvas'); const gl = c.getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
await T.browser.close();
