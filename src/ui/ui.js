// Minimal DOM interface: black/white menu, subtitles, prompt, name choice, document reading, text cards, fades, end screen.
const $ = (id) => document.getElementById(id);

export class UI {
  constructor(G) {
    this.G = G; this.subsOn = true; this.readingOpen = false; this.choiceOpen = false; this.cardsOpen = false;
    this.subTimer = null; this.cardSkip = false; this.fadeEl = $('fade'); this.paused = false;
    this.subs = $('subs'); this.promptEl = $('prompt');
    // sliders
    const bind = (id, name) => { const el = $(id); el.value = Math.round(G.audio.vol[name] * 100); const v = el.parentElement.querySelector('.v'); if (v) v.textContent = el.value; el.addEventListener('input', () => { G.audio.setVolume(name, el.value / 100); if (v) v.textContent = el.value; if (id === 'p_master') { $('m_master').value = el.value; $('m_master_v').textContent = el.value; } if (id === 'm_master') { $('p_master').value = el.value; } }); };
    $('m_master').value = Math.round(G.audio.vol.master * 100); $('m_master_v').textContent = $('m_master').value;
    $('m_master').addEventListener('input', () => { G.audio.setVolume('master', $('m_master').value / 100); $('m_master_v').textContent = $('m_master').value; $('p_master').value = $('m_master').value; });
    bind('p_master', 'master'); bind('p_music', 'music'); bind('p_voice', 'voice'); bind('p_sfx', 'sfx');
    // the number next to every slider always follows it (input, change, keyboard, drag), independent of the audio code above
    const showVal = (el) => { const v = el.parentElement && el.parentElement.querySelector('.v'); if (v) v.textContent = el.value; };
    for (const ev of ['input', 'change']) document.addEventListener(ev, (e) => { if (e.target && e.target.type === 'range') { showVal(e.target); if (e.target.id === 'm_master' || e.target.id === 'p_master') { const o = $(e.target.id === 'm_master' ? 'p_master' : 'm_master'); o.value = e.target.value; showVal(o); } } }, true);
    $('p_subs').addEventListener('change', () => { this.subsOn = $('p_subs').checked; if (!this.subsOn) this.subs.innerHTML = ''; });
    $('p_res').addEventListener('change', () => G.renderer.setResolution(+$('p_res').value));
    // brightness: lifts the shadows mostly (gamma) and a little of everything (gain); remembered between sessions
    const applyBright = (v) => { const k = v / 100; G.renderer.params.gamma = 2.1 * Math.pow(k, 0.55); G.renderer.params.bright = 1 + (k - 1) * 0.25; try { localStorage.setItem('tv_bright', String(v)); } catch (e) {} };
    { let v0 = 100; try { v0 = +(localStorage.getItem('tv_bright') || 100) || 100; } catch (e) {} $('p_bright').value = v0; showVal($('p_bright')); applyBright(v0); }
    $('p_bright').addEventListener('input', () => applyBright(+$('p_bright').value));
  }
  get blocking() { return this.readingOpen || this.cardsOpen || this.paused; }

  // ---- subtitles ----
  subtitle(text, who, sec = 3) {
    if (!this.subsOn) return;
    clearTimeout(this.subTimer);
    this.subs.innerHTML = (who ? `<span class="who">${who}:</span> ` : '') + text.replace(/\n/g, '<br>');
    this.subLeft = sec; // counted down in game time (tick), so a pause does not eat the subtitle
    this.subTimer = setTimeout(() => { if (!this.paused && this.subLeft > 0) { this.subLeft = 0; this.subs.innerHTML = ''; } }, (sec + 15) * 1000); // safety net if the game loop is not ticking
  }
  tick(dt) { if (this.subLeft > 0) { this.subLeft -= dt; if (this.subLeft <= 0) this.subs.innerHTML = ''; } }
  clearSub() { clearTimeout(this.subTimer); this.subLeft = 0; this.subs.innerHTML = ''; }
  prompt(text) { if (text) { this.promptEl.textContent = text; this.promptEl.style.opacity = 1; } else this.promptEl.style.opacity = 0; }

  // ---- fade ----
  fade(to, sec = 1) {
    return new Promise((res) => {
      const f = this.fadeEl; f.style.transitionDuration = sec + 's'; f.style.transitionTimingFunction = 'linear';
      requestAnimationFrame(() => { f.style.opacity = to; });
      setTimeout(res, sec * 1000 + 30);
    });
  }
  fadeInstant(to) { this.fadeEl.style.transitionDuration = '0s'; this.fadeEl.style.opacity = to; }
  flash(ms = 120) { const e = $('flashdiv'); e.style.transition = 'none'; e.style.opacity = 0.9; requestAnimationFrame(() => { e.style.transition = `opacity ${ms}ms`; e.style.opacity = 0; }); }

  // ---- name choice: resolves 'speak' or 'silent'. default is silence after timeoutSec ----
  choice(question, speakText, timeoutSec = 6) {
    return new Promise((res) => {
      const el = $('choice'); el.style.display = 'block'; $('chq').textContent = question || ''; $('chA').textContent = '2 — ' + speakText; $('chB').textContent = '1 — промолчать';
      const bar = $('chbar'); bar.style.transition = 'none'; bar.style.width = '100%'; requestAnimationFrame(() => { bar.style.transition = `width ${timeoutSec}s linear`; bar.style.width = '0%'; });
      this.choiceOpen = true; let done = false;
      const finish = (v) => { if (done) return; done = true; this.choiceOpen = false; el.style.display = 'none'; window.removeEventListener('keydown', onKey); $('chA').onclick = null; $('chB').onclick = null; clearTimeout(tm); res(v); };
      const onKey = (e) => { if (e.code === 'Digit2' || e.code === 'Numpad2') finish('speak'); else if (e.code === 'Digit1' || e.code === 'Numpad1') finish('silent'); };
      window.addEventListener('keydown', onKey); $('chA').onclick = () => finish('speak'); $('chB').onclick = () => finish('silent');
      const tm = setTimeout(() => finish('silent'), timeoutSec * 1000);
    });
  }

  // ---- document reading ----
  read(title, body, footer = 'R — положить') {
    return new Promise((res) => {
      $('rdT').textContent = title || ''; $('rdB').textContent = body || ''; $('rdF').textContent = footer;
      $('reading').style.display = 'flex'; this.readingOpen = true;
      const close = (code) => { this.readingOpen = false; $('reading').style.display = 'none'; window.removeEventListener('keydown', onKey); window.removeEventListener('mousedown', onMouse); res(code); };
      const onKey = (e) => { if (e.code === 'KeyR' || e.code === 'Escape' || e.code === 'KeyE') close(e.code); };
      const onMouse = (e) => { if (e.button === 2) close('KeyR'); };
      setTimeout(() => { window.addEventListener('keydown', onKey); window.addEventListener('mousedown', onMouse); }, 150);
      this._closeReading = close;
    });
  }
  closeReading() { if (this.readingOpen && this._closeReading) this._closeReading(); }

  // ---- text cards over black (intro) ----
  async cards(list, { skipKey = 'Space' } = {}) {
    const wrap = $('cards'), box = $('cardbox'); wrap.style.display = 'flex'; this.cardsOpen = true; this.cardSkip = false;
    const onKey = (e) => { if (e.code === skipKey || e.code === 'Escape' || e.code === 'Enter') this.cardSkip = true; };
    window.addEventListener('keydown', onKey);
    for (const c of list) {
      if (this.cardSkip) break;
      box.innerHTML = '';
      const lines = Array.isArray(c.t) ? c.t : [c.t];
      const els = lines.map((t) => { const p = document.createElement('p'); p.textContent = t; if (c.cls) p.className = c.cls; box.appendChild(p); return p; });
      await this._sleep(80); els.forEach((p) => (p.style.opacity = 1));
      // narrator: when its recording exists (public/assets/audio/voice/NAR_xx.*), it reads the card; the card stays until it ends
      let vh = null, ms = (c.sec ?? 3.4) * 1000; const A = this.G.audio;
      if (c.nar && A && A.ctx && A.hasVoice(c.nar)) { try { const r = await A.voice(c.nar, { murmur: false, reverb: 0.06 }); vh = r.handle; ms = Math.max(ms, r.duration * 1000 + 450); } catch (e) { /* plays silent */ } }
      await this._waitSkippable(ms);
      if (vh && this.cardSkip) vh.stop(0.2);
      els.forEach((p) => (p.style.opacity = 0)); await this._waitSkippable(900);
    }
    window.removeEventListener('keydown', onKey); wrap.style.display = 'none'; this.cardsOpen = false; box.innerHTML = '';
    const skipped = this.cardSkip; this.cardSkip = false; return skipped;
  }
  // controls / items briefing: before the story (new game) and from the pause menu. Waits for E / Space / Enter / a click.
  howTo(goText = 'НАЖМИТЕ E ИЛИ ПРОБЕЛ, ЧТОБЫ НАЧАТЬ') {
    return new Promise((res) => {
      const el = $('howto'); $('howtoGo').textContent = goText; el.style.display = 'flex'; el.scrollTop = 0; this.cardsOpen = true; this.howtoOpen = true;
      const t0 = performance.now();
      const done = () => { if (performance.now() - t0 < 600) return; window.removeEventListener('keydown', onKey, true); el.removeEventListener('mousedown', onClick); el.style.display = 'none'; this.cardsOpen = false; this.howtoOpen = false; res(); };
      const onKey = (e) => { if (['KeyE', 'Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); done(); } };
      const onClick = () => done();
      window.addEventListener('keydown', onKey, true); el.addEventListener('mousedown', onClick);
    });
  }
  _sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  async _waitSkippable(ms) { const t0 = performance.now(); while (performance.now() - t0 < ms && !this.cardSkip) await this._sleep(40); }

  endScreen(text, sec = 3) { const e = $('end'); e.style.display = 'flex'; const h = $('endtxt'); h.textContent = text; requestAnimationFrame(() => { h.style.opacity = 1; }); }
  hideEnd() { $('end').style.display = 'none'; $('endtxt').style.opacity = 0; }

  showPause(v) { this.paused = v; $('pause').style.display = v ? 'flex' : 'none'; }
  setHudVisible(v) { $('hud').style.display = v ? 'block' : 'none'; }
  showMenu(v) { $('menu').style.display = v ? 'flex' : 'none'; }
}
