// Prints console / page errors while loading the game.
import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=1' });
try { await T.go(); } catch (e) { console.log('load failed'); }
await T.sleep(1500); console.log(T.errors.join('\n') || 'no errors'); await T.browser.close();
