// The lab door (sign readable?) and the stairs down to the archive: what is at the bottom, in scenes 10 and 11.
import { launch } from './lib.mjs';
const sc = +(process.argv[2] || 11), tag = process.argv[3] || 'x';
const T = await launch({ url: `http://localhost:5173/?debug&scene=${sc}` }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.until(() => G.prewarmed, 150);
const views = [
  ['door', -150.6, -39, Math.PI / 2, 0.15],
  ['doorBack', -154.5, -39, -Math.PI / 2, 0.15],
  ['stairsTop', -160.5, -39, Math.PI / 2, -0.45],
  ['stairsMid', -167.5, -39, Math.PI / 2, -0.25],
  ['stairsBottom', -172.6, -39, Math.PI / 2, -0.05],
  ['lookBackUp', -176, -39, -Math.PI / 2, 0.3],
];
for (const [name, x, z, yaw, pitch] of views) {
  const info = await p.evaluate(async ([x, z, yaw, pitch]) => { const med = G.world.areas.medical; G.story.cancel && 0; const d = med.props.labDoor; d.locked = false; d.setOpen(1, { fast: true, silent: true });
    const wx = med.origin.x + x, wz = med.origin.z + z; const gy = G.world.groundAt(wx, wz, med.origin.y + 1.0) ?? med.origin.y; G.player.teleport(wx, gy, wz, yaw); G.player.pitch = pitch; G.flashlight.has = true; G.flashlight.toggle(true); await G.wait(0.8);
    return { gy: +(gy - med.origin.y).toFixed(2), arch: !!G.world.areas.archive && G.world.isActive(G.world.areas.archive), scene: G.state.scene }; }, [x, z, yaw, pitch]);
  console.log(name, JSON.stringify(info)); await T.shot(`stairs_${tag}_${sc}_${name}`);
}
await T.browser.close();
