# What to generate for the extra tapes and the room scares

Everything below is optional for the story. Until a file exists, the game still works:

- Each tape line shows its Russian subtitle with the right timing and plays tape hiss.
- Each scare sound uses a synthesized stand-in.

When you drop a file into the folder, the game picks it up by its name. Then run `npm run build`, or ask me to, so the double-click version gets it too.

## 1. Voices: 20 new tapes, 57 lines (about 3,000 spoken characters; 4,100 with the pause tags)

The full Russian text is in the `TAPES_*.txt` files in this folder. Use them the same way as before:

1. Paste the whole `TAPES_<VOICE>.txt` into ElevenLabs Text-to-Speech (Multilingual v2). Each file has the `<break>` pauses already in it.
2. Download the mp3.
3. Open `tools/splitter.html` and drop in the mp3 together with `TAPES_<VOICE>.manifest.json`.
4. Click "Save all" and put the WAV files into `public/assets/audio/voice/`.

`TAPES_<VOICE>.notes.txt` lists every line with how to deliver it.

| File | Voice to pick in ElevenLabs | Lines |
|---|---|---|
| TAPES_GUARD.txt | the same voice you used for GUARD | 8 |
| TAPES_DIRECTOR.txt | the same voice as DIRECTOR | 6 |
| TAPES_SCIENTIST1.txt | the same voice as SCIENTIST1 (calm) | 6 |
| TAPES_SCIENTIST2.txt | the same voice as SCIENTIST2 (nervous) | 6 |
| TAPES_LITTLE_DANIEL.txt | the same voice as LITTLE_DANIEL (boy, 8) | 5 |
| TAPES_ELIZABETH.txt | the same voice as ELIZABETH | 3 |
| TAPES_ECHO.txt | the same voice as ECHO (the game layers it) | 7 |
| TAPES_ALERT.txt | the same voice as ALERT (cold PA voice) | 3 |
| **TAPES_TECH.txt** | **NEW**: man, 45–55, a maintenance worker; plain, a bit hoarse, calm, tense by the end | 6 |
| **TAPES_NURSE.txt** | **NEW**: woman, 30–40, tired night nurse; quiet, held back, fear in the pauses | 8 |

## 2. Sound effects for the room scares (ElevenLabs Sound Effects or any free source)

Save them as `public/assets/audio/sfx/<name>.mp3` (or `.wav`). `_0`, `_1` and `_2` are variations of the same sound. The game picks one at random and changes the pitch a little.

| File name | Prompt / what it should be | Length |
|---|---|---|
| bookFall_0, bookFall_1, bookFall_2 | A single heavy hardcover book falls off a shelf and slaps flat onto a concrete floor, small empty room, close | ~1 s |
| booksTumble | Several books slide off a metal shelf one after another and thud onto a concrete floor, pages flapping | ~2.5 s |
| doorSlam_0, doorSlam_1 | A heavy wooden door slams shut hard in an empty concrete corridor, the latch clacks, short echo | ~1.5 s |
| fallMetal_0, fallMetal_1 | A metal tray / clipboard falls off a desk onto a concrete floor and rattles to a stop | ~1.5 s |
| fallGlass | A small glass bottle falls off a table onto a tiled floor and shatters | ~1.5 s |
| fallBox | A cardboard box full of papers falls off a shelf onto concrete, papers slide out | ~2 s |
| canRoll | An empty tin can falls and rolls slowly across a concrete floor, clinking to a stop | ~3 s |
| screamHall_0 | A woman screams in terror far down a long concrete corridor, distant, echoing, cut off suddenly | ~2.5 s |
| screamHall_1 | A man screams far away down an underground corridor, muffled through walls, echo | ~2.5 s |
| cabinetCreak | A metal cabinet door slowly creaks open by itself in a quiet room | ~3 s |
| childGiggle | A small child giggles once, softly, somewhere in a dark empty hallway | ~1.5 s |

Nothing else is needed from you: the tape texts, the placement, the scares and the fixes are all on my side.
