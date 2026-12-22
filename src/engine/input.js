// Keyboard / mouse (pointer lock) input.
export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.pressedSet = new Set(); this.releasedSet = new Set();
    this.dx = 0; this.dy = 0; this.locked = false; this.enabled = true; this.sens = 0.0022; this.mouseDown = new Set(); this.mousePressed = new Set();
    this.onLockChange = null; this.holdTime = {}; this.kbLocked = false;
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { this.kbLocked = false; try { navigator.keyboard && navigator.keyboard.unlock && navigator.keyboard.unlock(); } catch (e) {} } });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || (e.code.startsWith('F') && e.code !== 'KeyF' && /^F\d+$/.test(e.code) === false)) e.preventDefault();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ControlLeft'].includes(e.code)) e.preventDefault();
      if (e.ctrlKey && ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyT', 'KeyN', 'KeyR'].includes(e.code)) e.preventDefault(); // honoured only under Keyboard Lock
      if (!this.keys.has(e.code)) { this.pressedSet.add(e.code); this.holdTime[e.code] = 0; }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); this.releasedSet.add(e.code); });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseDown.clear(); });
    document.addEventListener('mousemove', (e) => { if (this.locked) { this.dx += e.movementX; this.dy += e.movementY; } });
    window.addEventListener('mousedown', (e) => { this.mouseDown.add(e.button); this.mousePressed.add(e.button); });
    window.addEventListener('mouseup', (e) => { this.mouseDown.delete(e.button); });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; this.onLockChange && this.onLockChange(this.locked); });
  }
  // Fullscreen + Keyboard Lock: the only way a page may receive Ctrl+W / Ctrl+T / Ctrl+N instead of the browser acting on them.
  async enterFullscreen() {
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { return false; }
    try { if (navigator.keyboard && navigator.keyboard.lock) { await navigator.keyboard.lock(); this.kbLocked = true; } } catch (e) { this.kbLocked = false; }
    return true;
  }
  lock() { const p = this.canvas.requestPointerLock && this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); }
  unlock() { if (document.exitPointerLock) document.exitPointerLock(); }
  down(code) { return this.keys.has(code); }
  pressed(code) { return this.pressedSet.has(code); }
  released(code) { return this.releasedSet.has(code); }
  mouse(btn) { return this.mouseDown.has(btn); }
  mouseP(btn) { return this.mousePressed.has(btn); }
  take() { const r = [this.dx, this.dy]; this.dx = 0; this.dy = 0; return r; }
  endFrame(dt) { for (const k of this.keys) this.holdTime[k] = (this.holdTime[k] || 0) + dt; this.pressedSet.clear(); this.releasedSet.clear(); this.mousePressed.clear(); }
  held(code) { return this.keys.has(code) ? this.holdTime[code] || 0 : 0; }
}
