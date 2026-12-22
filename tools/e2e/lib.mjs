// Playwright harness for «Третий голос»: launches system Chrome, collects every console error / page error / failed request.
import { chromium } from 'playwright';
export const URL = 'http://localhost:5173/';
export async function launch({ w = 1280, h = 720, url = URL + '?debug', storage = true } = {}) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--use-fake-ui-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  // Fake mouse lock, fullscreen and keyboard lock inside the test browser. Real ones in Chrome on Windows act on the
  // OS cursor even when the window is headless (the cursor gets clipped to an invisible window and keeps jumping
  // back to its centre), which takes over the owner's mouse while tests run. The game sees the same events either way.
  await ctx.addInitScript(() => {
    let lockEl = null, fsEl = null; const fire = (t) => document.dispatchEvent(new Event(t));
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => lockEl });
    Element.prototype.requestPointerLock = function () { lockEl = this; setTimeout(() => fire('pointerlockchange'), 0); return Promise.resolve(); };
    Document.prototype.exitPointerLock = function () { if (!lockEl) return; lockEl = null; setTimeout(() => fire('pointerlockchange'), 0); };
    Object.defineProperty(Document.prototype, 'fullscreenElement', { configurable: true, get: () => fsEl });
    Element.prototype.requestFullscreen = function () { fsEl = this; setTimeout(() => fire('fullscreenchange'), 0); return Promise.resolve(); };
    Document.prototype.exitFullscreen = function () { if (!fsEl) return Promise.resolve(); fsEl = null; setTimeout(() => fire('fullscreenchange'), 0); return Promise.resolve(); };
    if (navigator.keyboard) { navigator.keyboard.lock = () => Promise.resolve(); navigator.keyboard.unlock = () => {}; }
    // like the real browser: Esc releases the mouse lock
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && lockEl) document.exitPointerLock(); }, true);
  });
  const page = await ctx.newPage();
  const T = { browser, ctx, page, errors: [], warns: [], failed: [], results: [], t0: Date.now() };
  page.on('console', (m) => { const t = m.text(); if (m.type() === 'error') T.errors.push('console.error: ' + t.slice(0, 300) + ' @' + (m.location().url || '').replace(/^https?:\/\/[^/]+/, '')); else if (m.type() === 'warning' && !/GPU stall|ReadPixels|swiftshader|WebGL/i.test(t)) T.warns.push(t.slice(0, 200)); });
  page.on('pageerror', (e) => T.errors.push('PAGEERROR: ' + String(e.message).slice(0, 300)));
  page.on('requestfailed', (r) => T.failed.push('REQFAIL ' + r.url().slice(0, 150)));
  page.on('response', (r) => { if (r.status() >= 400) T.failed.push(`HTTP ${r.status()} ${r.url().slice(0, 150)}`); });
  T.check = (name, ok, info = '') => { T.results.push({ name, ok: !!ok, info }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  — ' + info : '')); return !!ok; };
  T.go = async (u = url) => { await page.goto(u, { waitUntil: 'load' }); await page.waitForFunction(() => window.G && window.G.ui, null, { timeout: 30000 }); };
  T.bot = async () => { await page.evaluate(async () => { if (!window.BOT) await import('/tools/bot.js'); }); await page.evaluate(() => { const G = window.G, S = G.story; if (!S._hk) { S._hk = 1; const og = S.go.bind(S); S.go = (n) => { window.BOT.say('>>> SCENE ' + n); return og(n); }; } }); };
  T.ev = (fn, arg) => page.evaluate(fn, arg);
  T.shot = (n) => page.screenshot({ path: `shots/${n}.png` });
  T.sleep = (ms) => page.waitForTimeout(ms);
  T.until = async (fn, timeout = 60, what = '') => { try { await page.waitForFunction(fn, null, { timeout: timeout * 1000, polling: 100 }); return true; } catch { console.log('   TIMEOUT: ' + what); return false; } };
  T.fps = async (ms = 2000) => page.evaluate((ms) => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else res(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }), ms);
  T.report = async () => { const bad = T.results.filter((r) => !r.ok); console.log(`\n=== ${T.results.length - bad.length}/${T.results.length} checks passed; ${T.errors.length} console errors; ${T.failed.length} failed requests ===`); for (const e of [...new Set(T.errors)].slice(0, 15)) console.log('  ' + e); for (const e of [...new Set(T.failed)].slice(0, 15)) console.log('  ' + e); await browser.close(); return bad.length === 0 && T.errors.length === 0; };
  return T;
}
