import { launch } from '../lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?debug' });
await T.go();
const p = T.page;
// ---- start screen ----
T.check('title visible', await p.locator('text=ТРЕТИЙ ГОЛОС').first().isVisible());
T.check('Start button visible', await p.locator('#btnStart').isVisible());
T.check('Continue disabled on a clean profile', await p.locator('#btnContinue').isDisabled());
// volume slider moves the number (real mouse drag)
const sl = p.locator('#m_master'); const bb = await sl.boundingBox();
for (const f of [0.2, 0.5, 0.9, 0.0, 1.0]) {
  await p.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * f, bb.y + bb.height / 2, { steps: 4 }); await p.mouse.up();
  const val = await sl.inputValue(); const num = await p.locator('#m_master_v').textContent(); const vol = await p.evaluate(() => Math.round(G.audio.vol.master * 100));
  T.check(`slider ${f}: value=number=audio`, val === num && +val === vol && Math.abs(+val - f * 100) <= 3, `val ${val} num ${num} audio ${vol}`);
}
await sl.focus(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
T.check('slider keyboard arrows update number', (await sl.inputValue()) === (await p.locator('#m_master_v').textContent()), await sl.inputValue());
await p.evaluate(() => { const s = document.getElementById('m_master'); s.value = 80; s.dispatchEvent(new Event('input', { bubbles: true })); });
await T.shot('t1-start');
// ---- start the game (real click) ----
await p.locator('#btnStart').click();
T.check('menu hidden after Start', await T.until(() => document.getElementById('menu') ? getComputedStyle(document.getElementById('menu')).display === 'none' || document.getElementById('menu').classList.contains('hidden') : true, 10, 'menu hide'));
T.check('game started', await p.evaluate(() => G.started === true));
T.check('intro running (scene 0)', await p.evaluate(() => G.state.scene === 0));
{ const h = await p.evaluate(() => { const e = document.getElementById('howto'); return { vis: getComputedStyle(e).display !== 'none', txt: e.innerText }; });
  T.check('how-to-play screen shown before the story', h.vis && /ФОНАРИК/.test(h.txt) && /Tab/.test(h.txt) && /инвентаря нет/.test(h.txt)); await T.shot('t1-howto');
  await T.sleep(800); await p.keyboard.press('KeyE'); await T.sleep(400);
  T.check('E closes it and the title cards start', await p.evaluate(() => getComputedStyle(document.getElementById('howto')).display === 'none' && G.ui.cardsOpen)); }
await T.sleep(2500); await T.shot('t1-intro');
// ---- skip intro cards with Space, expect the phone call, then car ----
for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await T.sleep(500); }
const reachedCar = await T.until(() => G.state.scene >= 1, 90, 'scene 1');
T.check('intro leads into scene 1 (car) within 90 s', reachedCar);
// ---- pause menu ----
await T.sleep(3000);
await p.evaluate(() => document.exitPointerLock()); await T.sleep(500); // Esc in a real browser releases the pointer lock; synthetic keys cannot, so release it directly
const paused = await p.evaluate(() => G.ui.paused === true);
T.check('Esc pauses', paused); await T.shot('t1-pause');
if (paused) {
  for (const id of ['p_master', 'p_music', 'p_voice', 'p_sfx']) {
    const s = p.locator('#' + id); const b = await s.boundingBox(); await p.mouse.click(b.x + b.width * 0.25, b.y + b.height / 2);
    const v = await s.inputValue(); const num = await s.evaluate((e) => e.parentElement.querySelector('.v').textContent);
    T.check(`pause slider ${id} number follows`, v === num && +v > 10 && +v < 40, `val ${v} num ${num}`);
  }
  const subs = p.locator('#p_subs'); const was = await subs.isChecked(); await subs.click(); T.check('subtitle toggle flips', (await subs.isChecked()) !== was && (await p.evaluate(() => G.ui.subsOn)) === !was); await subs.click();
  { const got = {}; for (const r of ['270', '540', '360']) { await p.selectOption('#p_res', { value: r }); await T.sleep(300); got[r] = await p.evaluate(() => [G.renderer.rh, G.renderer.scaleK, innerHeight * devicePixelRatio]); }
    // the low-res height is snapped so each texel is a whole number of screen pixels: close to the option, never fractional
    for (const r of ['270', '540', '360']) { const [rh, k, H] = got[r]; T.check('resolution ' + r + ': integer scale, near the option', Number.isInteger(k) && rh * k >= H && rh * k - H < k && Math.abs(rh - +r) / +r < 0.36, `rh ${rh} k ${k}`); }
    T.check('resolution options ordered', got['270'][0] <= got['360'][0] && got['360'][0] <= got['540'][0], JSON.stringify(got)); }
  // brightness slider: changes gamma, shows its number, is remembered
  { const g0 = await p.evaluate(() => G.renderer.params.gamma); await p.locator('#p_bright').fill('150'); await T.sleep(200);
    const r = await p.evaluate(() => ({ g: G.renderer.params.gamma, v: document.querySelector('#p_bright').parentElement.querySelector('.v').textContent, ls: localStorage.getItem('tv_bright') }));
    T.check('brightness slider', r.g > g0 && r.v === '150' && r.ls === '150', JSON.stringify(r)); await p.locator('#p_bright').fill('100'); await T.sleep(100); }
  await p.locator('#btnResume').click(); await T.sleep(500);
  T.check('Resume unpauses', await p.evaluate(() => G.ui.paused === false));
}
await T.sleep(1500);
const fps = await T.fps(2500); T.check('fps in car >= 40 (headless software GL)', fps >= 40, fps.toFixed(0) + ' fps');
process.exitCode = (await T.report()) ? 0 : 1;
