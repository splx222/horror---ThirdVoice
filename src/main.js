// Entry: builds the Game, defines areas, registers scenes, wires the menu.
import { runSeed } from './world/clutter.js';
import { Game } from './game.js';
import { Items } from './interaction/items.js';
import { Actions } from './interaction/actions.js';
import { Echo } from './echo/echo.js';
import { RandomScares } from './audio/scares.js';
import { ExtraTapes } from './interaction/extratapes.js';
import { RoomScares } from './story/roomscares.js';
import { ObjectScares } from './audio/objscares.js';
import { Story } from './story/story.js';
import { buildGround } from './world/areas/ground.js';
import { buildAdmin } from './world/areas/admin.js';
import { buildMedical } from './world/areas/medical.js';
import { buildArchive, buildChild } from './world/areas/archive.js';
import { buildHall } from './world/areas/hall.js';
import { register as ch1 } from './story/ch1.js';

const $ = (id) => document.getElementById(id);
const G = new Game(); window.G = G;
G.itemsSys = new Items(G);
new Actions(G);
G.echo = new Echo(G);
G.scares = new RandomScares(G);
G.extras = new ExtraTapes(G);
G.roomScares = new RoomScares(G);
G.objScares = new ObjectScares(G);
const S = new Story(G);
G.world.define('ground', buildGround);
G.world.define('admin', buildAdmin);
G.world.define('medical', buildMedical);
G.world.define('archive', buildArchive);
G.world.define('child', buildChild);
G.world.define('hall', buildHall);
ch1(S);
const mods = import.meta.glob(['./story/ch[2-5].js', './story/endings.js'], { eager: true });
for (const m of Object.values(mods)) m.register(S);
G.start();

const q = new URLSearchParams(location.search);
$('btnContinue').disabled = !G.hasSave();
// fullscreen with keyboard lock (stops Ctrl+W from closing the tab); a checkbox on the start screen, remembered
const fsBox = $('m_fs'); if (fsBox) { fsBox.checked = localStorage.getItem('tv_fs') !== '0'; fsBox.addEventListener('change', () => localStorage.setItem('tv_fs', fsBox.checked ? '1' : '0')); }
// leaving the page by accident (Ctrl+W, Backspace-navigation, closing the window) asks first while a game is running
window.addEventListener('beforeunload', (e) => { if (G.started && !G.allowUnload) { e.preventDefault(); e.returnValue = ''; } });
// build every area the story still needs and compile its shaders in the background (the opening is a black screen),
// so no part of the station is built or compiled in the middle of play
function prewarm(n) {
  runSeed.v = G.state.cseed || (G.state.cseed = 1 + Math.floor(Math.random() * 1e6)); // drawer and locker contents (world/clutter.js)
  const names = ['ground', n <= 7 && 'admin', n <= 11 && 'medical', 'archive', 'child', 'hall'].filter(Boolean);
  setTimeout(() => { if (G.audio.warmReverbs) G.audio.warmReverbs().catch((e) => console.warn(e)); }, 150);
  setTimeout(() => G.world.prewarm(names).then(() => G.world.prewarmFigures()).then(() => G.world.prewarmMaterials()).then(() => { G.prewarmed = true; return G.audio.warmSynth && G.audio.warmSynth(); }).then(() => { G.synthWarm = true; }).catch((e) => console.warn(e)), 300);
}
async function begin(mode) {
  G.input.lock(); // inside the click: Chrome allows the mouse lock only within ~5 s of a click, and decoding the sounds below can take longer
  if (fsBox && fsBox.checked) G.input.enterFullscreen(); // must start inside the click
  await G.audio.start();
  // real recordings dropped into public/assets/audio/sfx replace synthesized sounds: let them decode before the first loops start
  await Promise.race([G.audio.samplesReady, new Promise((r) => setTimeout(r, 6000))]);
  G.ui.showMenu(false); if (!G.input.locked) G.input.lock();
  if (mode === 'continue' && G.loadSave()) { const n = G.state.scene; G.started = true; S.prep(n);
    if (n > 17) G.ui.fadeInstant(0); else if (n > 1) G.ui.fade(0, 1.4); // the page starts black; only the opening lifts that by itself
    S.go(Math.max(1, n)); prewarm(n); return; }
  G.newGame(); G.started = true; G.rollVariants();
  const n = q.has('scene') ? +q.get('scene') : 0;
  if (q.has('seed')) { /* reserved */ }
  if (n > 0) { S.prep(n); if (n > 1) G.ui.fadeInstant(0); }
  S.go(n); prewarm(n);
}
$('btnStart').addEventListener('click', () => begin('new'));
$('btnContinue').addEventListener('click', () => begin('continue'));
$('btnResume').addEventListener('click', () => G.resume());
$('btnHowto').addEventListener('click', async () => { $('pause').style.display = 'none'; await G.ui.howTo('НАЖМИТЕ E ИЛИ ПРОБЕЛ, ЧТОБЫ ВЕРНУТЬСЯ'); if (G.ui.paused) $('pause').style.display = 'flex'; });
$('btnNew').addEventListener('click', () => { G.newGame(); G.allowUnload = true; location.reload(); });
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || !G.started) return;
  if (G.ui.paused) G.resume();
  else if (G.input.kbLocked && !G.ui.readingOpen && !G.ui.cardsOpen && !G.ui.choiceOpen && !G.noPause) G.pause(true); // with Keyboard Lock a short Esc reaches the page instead of releasing the mouse
});
if (q.has('auto')) begin('new');
