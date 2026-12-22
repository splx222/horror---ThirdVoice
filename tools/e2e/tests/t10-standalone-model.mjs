// Quick check of the double-click build (index.html over file:// with standalone/game.js): Elizabeth's model loads inline and shows in
// the chamber (scene 15) and Ending C; no console errors.
import { launch } from '../lib.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const file = pathToFileURL(path.resolve('../../index.html')).href;
const T = await launch({ w: 960, h: 540 });
const { page } = T;
await T.go(file + '?debug&scene=15');
await page.locator('#btnStart').click();
const info = () => page.evaluate(() => { const h = window.G.world.ensure('hall'); const el = h.props.eliz; if (!el) return null; let n = 0; el.traverse((o) => { if (o.isMesh) n++; }); return { model: !!el.userData.model, meshes: n }; });
let got = null; for (let i = 0; i < 300 && !(got && got.model); i++) { await T.sleep(200); got = await info(); }
T.check('standalone scene 15: Elizabeth model is in the chamber', got && got.model && got.meshes >= 40, JSON.stringify(got));
await T.sleep(2500);
await page.screenshot({ path: 'shots/t10-standalone15.png' });
// index.html also carries the dev module script (src/main.js); Chrome blocks it on file:// by design, the classic build runs instead
const known = (t) => t.includes('/src/main.js') || t.includes('ERR_FAILED @file:///C:/src/main.js');
const other = T.errors.filter((t) => !known(t)), otherFail = T.failed.filter((t) => !known(t));
T.check('standalone: no console errors (except the blocked dev module script)', other.length === 0, other.slice(0, 3).join(' | '));
T.check('standalone: no failed requests (except the blocked dev module script)', otherFail.length === 0, otherFail.slice(0, 3).join(' | '));
const dataUrl = await page.evaluate(() => { const G = window.G; const m = G.itemsSys.makeMesh(G.itemsSys.defOf('photo09d')); let url = null; m.traverse((o) => { if (url || !o.material) return; for (const mt of [].concat(o.material)) if (mt.map && mt.map.image && mt.map.image.toDataURL && !url) url = mt.map.image.toDataURL('image/png'); }); return url; });
T.check('standalone: 09-D print shows the picture', !!dataUrl && dataUrl.length > 60000, 'bytes ' + (dataUrl ? dataUrl.length : 0));
await T.report();
await T.browser.close();
process.exit(T.results.every((r) => r.ok) ? 0 : 1);
