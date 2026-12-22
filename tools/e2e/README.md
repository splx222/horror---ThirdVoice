# End-to-end tests (Playwright, system Chrome)

Run the game first (`npm run dev:quiet`), then from this folder:

- `node tests/t1-menu.mjs` — start screen, volume slider, pause menu, resolution, intro → car
- `node tests/t2-full.mjs A` — full playthrough from the real menu to Ending A (≈12 min), fps / scene timeline
- `node tests/t3-endings.mjs CATCH|A|B|C|LOCK` — chase, catch (nothing lost), panel, endings, name lock
- `node tests/t4-misc.mjs save|names|abuse|walk` — save/continue, name choice with real keys, pause mid-action, key mashing, resize, real walking
- `node tests/t5-voicepause.mjs` — a voice line survives a pause (resumes, subtitle stays)
- `node tests/scenes.mjs "[3,7,9]"` — screenshot + mean brightness of the listed scenes (shots/scene-N.png)
- `node poselab.mjs [scene]` — keeps a game page open; each change to `poselab-cmd.js` is run in the page and `shots/lab.png` is updated (write `EXIT` to stop)
- `node resplit.mjs` — re-split the ElevenLabs takes (assets-src/voice-raw) with `tools/analyze.html` into assets-src/voice-split-v2 + report; `node viewcuts.mjs <file>` draws the cut points

Do not edit `src/` while a test runs (Vite reloads the page). The Playwright CLI skill is installed in `.claude/skills/playwright-cli`.
