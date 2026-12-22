# Random scare sounds (Station 09)

These 20 sounds play at random inside the station: one every 30–70 seconds, with a different gap each time. They are placed somewhere around the player: above the ceiling, behind a wall in the next room, behind them, close by, or far down the corridor. None repeats until all 20 have played. They never play over a voice line, a tape, a document being read, outdoors, in the car, in the elevator, in the child's room, at the glass or in the endings.

The game already has a **synthesized placeholder** for each one, so they all work now. To replace one with a real recording, save it as `public/assets/audio/sfx/<file name>.wav` (or `.mp3`). The game uses the recording instead automatically, with no code change.

Tips for generating them (for example in ElevenLabs Sound Effects):
- Make them **dry and mono**: no reverb, no music. The game adds the room echo and the 3D position.
- Keep them short (the length column).
- Leave a little silence at the start and end.

| # | File name | What it is | Where it plays | Length | Prompt idea |
|---|---|---|---|---|---|
| 1 | `scareRat.wav` | A rat skitters across a concrete floor and squeaks twice | close by | 1.5–2 s | "rat claws skittering fast across concrete floor, two short squeaks, dry, close mic" |
| 2 | `scareRatSqueak.wav` | Several rats squeaking and scratching inside a wall | next room | 1.5 s | "rats squeaking and scratching inside a hollow wall, muffled" |
| 3 | `pipeKnock.wav` *(already have one)* | Three knocks on a metal pipe overhead | above | 1.5 s | "three slow knocks on an old iron water pipe" |
| 4 | `scarePipeGroan.wav` | Water hammer: an old pipe groans, shudders and bangs | above | 2.5 s | "old metal water pipe groaning and shuddering, ends with a loud bang, water hammer" |
| 5 | `scareDrip.wav` | Water starts dripping into a metal bucket, drops getting faster | close by | 3 s | "water drops falling into an empty metal bucket, slowly then faster, dry" |
| 6 | `scareTray.wav` | A tray of surgical instruments crashes to a tile floor | next room (medical wing, hall, archive) | 1.5–2 s | "metal tray of surgical instruments falling onto tile floor, scattering clatter" |
| 7 | `scareBottle.wav` | A glass bottle rolls slowly across the floor, then clinks against something | far | 3 s | "empty glass bottle rolling slowly across concrete floor, stops with a clink" |
| 8 | `scareChairScrape.wav` | A metal chair dragged a short way across the floor | next room | 1.5 s | "metal office chair scraping across concrete floor, short drag, then a thud" |
| 9 | `scareTypewriter.wav` | A few keys struck on an old typewriter, irregular | next room (admin wing, archive) | 2 s | "five slow irregular keystrokes on an old mechanical typewriter, no bell" |
| 10 | `scareFan.wav` | A ventilation fan spins up, rattles and winds down | above | 4–5 s | "old industrial ventilation fan starting up, rattling blades, then winding down to a stop" |
| 11 | `scareBall.wav` | A child's rubber ball bouncing to a stop | far | 3 s | "small rubber ball bouncing on a hard floor, bounces getting faster and smaller until it stops" |
| 12 | `scareDrag.wav` | Something heavy dragged across the floor in jerks | next room | 2.5 s | "heavy sack or body being dragged across concrete floor in slow jerks" |
| 13 | `scareKnock3.wav` | Three slow knocks on a wooden door | next room | 2.5 s | "three slow heavy knocks on a wooden door, dry" |
| 14 | `scareMetalDoor.wav` | A heavy metal door slams far away | far | 3 s | "heavy steel fire door slamming shut, deep boom with metallic ring" |
| 15 | `scareRelay.wav` | A relay clunks, a machine hums up for a second and dies | far | 3 s | "electrical relay clunk, old machine humming up then cutting off with a second clunk" |
| 16 | `doorCreak_0/1/2.wav` *(already have them)* | A door slowly creaks open behind the player | behind | 1.5–2.5 s | "old wooden door creaking open very slowly" |
| 17 | `bulbPop.wav` *(already have one)* | A fluorescent tube pops somewhere down the hall | far | 0.5 s | "fluorescent light tube popping and breaking, small glass tinkle" |
| 18 | footsteps *(uses your step sounds)* | A few footsteps in the next room, then nothing | next room | — | (no file needed: the game uses the floor's own step sounds) |
| 19 | `footRunExtra.wav` *(already have one)* | Someone running, far away | far | 2 s | "footsteps of someone running away down a long concrete corridor" |
| 20 | `phoneRing.wav` *(already have one)* | A phone rings once and is cut off | next room | 0.7 s | (no new file: the game cuts your phone ring short) |

**Status:** 19 of 20 are now real recordings. Numbers 1, 2, 4–14 and 18 are the owner's recordings (raw files in `assets-src/sfx-raw/`, game files `public/assets/audio/sfx/scare*.wav` made by `tools/e2e/sfxbuild.mjs`; number 18 is `scareSteps`). Numbers 3, 16, 17, 19 and 20 were already recordings. Only number 15 (`scareRelay`) is still synthesized.

**Timing:** one every 30–70 s of station time; never in the first 15 s of a scene, within 8 s after a light flicker/blackout, during the chase or while the Echo is visible.

**Loudness:** each sound's volume (`vol` in `src/audio/scares.js`) was set by measuring it in the game at its real position (`node tools/e2e/scarevol.mjs`): heard about 12–16 dB quieter than the player's own footsteps and doors, at roughly the level of the room's background hum. To add a new recording, put the raw file in `assets-src/sfx-raw/<key>.mp3`, add a line to `tools/e2e/sfxbuild.mjs`, run `node tools/e2e/sfxbuild.mjs <key>`, then `node tools/e2e/scarevol.mjs` and copy its suggested `vol`.
