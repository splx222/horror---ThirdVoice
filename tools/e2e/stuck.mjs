// story can't get stuck: tapes queue, watchdog moves scene 4->5, 5->6 even when the scene script is dead, phone rings
import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click();
await T.until('G.state.scene === 5 && !G.ui.blocking', 30, 's5'); await T.sleep(1500);
// 1) a tape taken while another plays now waits its turn instead of being dropped
await ev(() => { G.give('LOG1'); G.itemsSys.playTape('LOG1'); setTimeout(() => { G.give('LOG2'); G.itemsSys.playTape('LOG2'); }, 2500); });
await T.until('G.state.tapes.LOG1 && G.state.tapes.LOG2', 120, 'both tapes');
T.check('second tape queued and played after the first', await ev(() => G.state.tapes.LOG1 && G.state.tapes.LOG2));
// 2) scene 5 script dead (simulated): hearing LOG3 must still start the phone
await ev(() => { G.cancelScene(); G.give('LOG3'); G.itemsSys.playTape('LOG3'); });
await T.until('G.state.scene === 6', 90, 'watchdog -> 6');
await T.until('G.world.areas.admin.props.phone.ringing', 10, 'ring');
T.check('watchdog started the phone scene and the phone rings', await ev(() => G.state.scene === 6 && G.world.areas.admin.props.phone.ringing));
// 3) a tape that was taken but never heard (old save) plays by itself
await ev(() => { G.story.go(5); }); await T.sleep(500);
await ev(() => { G.cancelScene(); G.state.tapes = {}; G.state.items.LOG3 = true; G.state.scene = 5; });
await T.until('G.state.tapes.LOG3', 90, 'self-heal tape'); T.check('held-but-unheard tape plays by itself', true);
// 4) scene 4 never handed over but the player walked out of the elevator
await ev(() => { G.cancelScene(); G.story.cur = 4; G.state.scene = 4; G.player.teleport(5, -30, -39, Math.PI / 2); });
await T.until('G.state.scene === 5', 20, 'watchdog -> 5'); T.check('watchdog moved elevator scene on to the admin wing', true);
await T.report();
