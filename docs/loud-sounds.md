# Loud sudden sounds: what to generate

The game now has a second layer of random sounds: **loud jolts**. They are rare, sudden and close: one every 100–170 s inside the station, the first 70–110 s after you get down there. They come from the next room, from behind you, from the floor above or from inside the wall.
The system already works with stand-in recordings that are in the game (door slams, falling metal, screams, static, breaking glass). Each new file below replaces its stand-in as soon as it exists. Four of them (`wallPound`, `steamBurst`, `glassSlam`, `cableSnap`) have no stand-in and only play once their file is there.

## How to make them

1. ElevenLabs, **Sound Effects**. Paste the prompt and set the duration shown.
2. Generate 2–3 takes and keep the best one. It must start with the hit right away: no silence and no slow build-up before the bang.
3. Save it as **mp3** with the file name in the first column, then put it in your Downloads folder and tell me. I'll trim each file, level it against the rest of the mix and convert it, the same way as the last batch.

## The list

| File name | What it is | ElevenLabs prompt | Duration |
|---|---|---|---|
| `lockerBang.mp3` | A metal locker slammed in the next room | Metal school locker door slammed shut with full force in an empty concrete room, sharp metallic crash, loose rattle, short echo | 1.5 s |
| `wallPound.mp3` | Fists pounding on the other side of the wall | Three violent heavy fist blows on the other side of a thin plaster wall, dull deep thuds, close, no voice | 2 s |
| `ceilingCrash.mp3` | Something heavy crashes down on the floor above | Heavy object crashing onto a wooden floor upstairs, heard from the room below, loud impact, debris settling, then silence | 2.5 s |
| `ventScream.mp3` | A scream inside the ventilation ducts | Distorted human scream echoing inside narrow metal ventilation ducts, metallic resonance, cut off abruptly | 2 s |
| `fireDoorSlam.mp3` | A heavy steel door slams right behind you | Heavy steel fire door slamming shut in a long concrete corridor, loud boom, latch clank, long reverberant tail | 3 s |
| `steamBurst.mp3` | An old pipe bursts | Old pipe bursting, loud metallic bang followed by violent hissing steam that slowly fades, industrial basement | 3 s |
| `tubeExplode.mp3` | A fluorescent tube explodes close by | Fluorescent light tube exploding close by, sharp loud pop, shattering thin glass tinkling onto a hard floor | 1.5 s |
| `trayCrash.mp3` | Metal trays and instruments crash onto tile | Stack of metal hospital trays and surgical instruments crashing onto a tiled floor, loud clatter, things rolling | 2 s |
| `arcFlash.mp3` | An electrical short circuit | Loud electrical short circuit, violent crackling arc, a sharp bang, then fading buzz of a dying transformer | 2 s |
| `radioBlast.mp3` | A radio switches on at full volume | Old transistor radio suddenly switching on at full volume, harsh loud static with a burst of a distorted voice, then clicks off | 2 s |
| `glassSlam.mp3` | A palm slams against a window | Open palm slamming hard against a window pane, loud thud, glass rattling in its old frame | 1 s |
| `shelfCollapse.mp3` | A metal shelf collapses | Metal storage shelving unit collapsing, loud crash of metal, tin cans and cardboard boxes falling and scattering on concrete | 3 s |
| `cableSnap.mp3` | Elevator cables snap far away | Steel elevator cables snapping far away in a deep shaft, sharp metallic twang, then a heavy crash far below, echoing | 3.5 s |
| `womanShriek.mp3` | A woman's short shriek in the next room | A woman's short piercing shriek of terror from a nearby room behind a wall, cut off suddenly, no words | 1.2 s |
| `cabinetShove.mp3` | A metal cabinet shoved across concrete | Heavy metal filing cabinet violently shoved across a concrete floor, loud screeching scrape, ends with a bang against a wall | 2 s |
| `sledgeBang.mp3` | One deafening bang on metal right behind you | Single deafening bang of a sledgehammer hitting a heavy metal door, very loud and close, metallic ring fading | 1 s |

The 16 jolts are shuffled at the start of a playthrough and none repeats until all have played. A 25–30 minute playthrough hears about 6–9 of them, so a second playthrough gets a different set.
