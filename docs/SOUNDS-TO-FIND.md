# Sounds to find (replace the synthesized ones)

Every sound in the game is currently synthesized in code (`src/audio/synth.js`). Any of them can be replaced by a real recording. The game is ready for this:

- Put the file in **`public/assets/audio/sfx/`** with the exact name from the first column, for example `public/assets/audio/sfx/rain.mp3`.
- Formats: `.mp3`, `.ogg` or `.wav`. Mono or stereo. Any sample rate.
- A missing file is fine: the game keeps using the synthesized sound for it.
- After adding files, run `npm run build` once (this also updates the double-click version, `index.html`). Or just give me the files and I'll put them in.
- **Loops** (marked ⟳) must loop seamlessly: no fade at the start or end, at least 10–30 s long.
- **Variants**: footsteps have 4 variants each (`_0` … `_3`). If you find fewer, give what you have; the game reuses them with random pitch.
- Free sources: freesound.org (check each file's license: CC0 or CC-BY are fine; write the author down), pixabay.com/sound-effects (free), Sonniss GDC bundles (free), ElevenLabs Sound Effects (your credits).
- Write each file's source page and license in `ASSET_CREDITS.md`, or send me the links and I'll do it.

Priority: **A** = heard a lot or in key scenes (find these first), **B** = noticeable, **C** = small details.

---

## 1. Ambience loops ⟳ (the background of every place)

| File name | Pri | What it is | Where it plays | Search terms |
|---|---|---|---|---|
| `rain` ⟳ | A | Heavy rain outdoors, steady | Scenes 1–3 (car, forest, gate), Ending C | heavy rain loop, rain forest night |
| `rainSoft` ⟳ | B | Rain heard from inside a building / on a roof | Guard post (scene 3) | rain on roof interior, muffled rain |
| `wind` ⟳ | A | Low wind through trees, gusts | Forest (scene 2), Ending B, emergency exit | wind trees night loop, howling wind soft |
| `forest` ⟳ | B | Night forest bed: leaves, distant creaks, drips | Scene 2, Ending B (dawn) | night forest ambience, forest drips |
| `roomtone` ⟳ | A | Empty concrete room tone, very low hiss/rumble | Almost every indoor room, the intro cards | room tone empty basement, concrete room tone |
| `ventilation` ⟳ | A | Old ventilation duct airflow, low rattle | Admin wing, medical wing, archive | ventilation duct hum, air vent loop |
| `hum` ⟳ | A | Electrical mains hum (60 Hz, US) | Guard post after power, elevator, final hall | electrical hum 60hz, transformer hum |
| `drone` ⟳ | B | Low unsettling sub drone (no melody) | Stairs, archive, chapter V | dark drone low, ominous drone ambience |
| `droneHigh` ⟳ | C | Thin high tone, tinnitus-like | Scene 10 (Echo appears) | tinnitus tone, high pitch ringing |
| `machine` ⟳ | A | Big lab machinery running (pumps, generators) | Scene 9 after power, final hall, Ending A | generator room loop, industrial machine hum |
| `clockTick` ⟳ | B | Old wall clock ticking | Archive, child's room, Ending A | wall clock ticking loop |
| `birds` ⟳ | A | Morning birdsong outside a window | Child's room (scene 13), Ending A, Ending B | morning birds window, birdsong suburban |
| `crickets` ⟳ | C | Night crickets | (spare, outdoors) | crickets night loop |
| `tapeHiss` ⟳ | B | Cassette tape hiss | Under tape playback, VHS room | tape hiss loop, cassette noise |
| `static` ⟳ | A | TV / radio static | CRT monitors, phone line, VCR | tv static loop, white noise crt |
| `crtWhine` ⟳ | C | CRT monitor high whine (~15 kHz) | Guard post monitors | crt whine, old tv high pitch |
| `engineIdle` ⟳ | A | 1990s car engine idling, heard from inside | Scene 1, Ending B | car engine idle interior, sedan idle loop |
| `wipers` ⟳ | A | Windshield wipers, slow, one sweep ≈ 1.5 s, rubber squeak | Scene 1, Ending C | windshield wipers interior |
| `radioMusic` ⟳ | B | Barely audible instrumental music from a car radio (old, warm). Must be free to use. | Scene 1 car radio, chapter V, Ending B | old radio music lo-fi instrumental, public domain jazz radio |
| `elevatorMotor` ⟳ | A | Freight elevator motor running | Scene 4 descent | freight elevator motor, lift machinery loop |
| `cableScrape` ⟳ | B | Steel cables scraping/creaking in a shaft | Scene 4 descent | elevator cable creak, steel cable strain |
| `siren` ⟳ | A | Old industrial emergency siren | Chapter V, chase | industrial siren, air raid siren distant |
| `vcr` ⟳ | C | VCR mechanism running | VHS room (scene 12) | vcr playing mechanism |
| `tapeMotor` ⟳ | C | Small cassette recorder motor running | When a tape plays | cassette player motor |

## 2. Footsteps (4 variants each: `_0`, `_1`, `_2`, `_3`)

Single steps, short (0.2–0.5 s), cut tightly, no reverb (the game adds the room echo). Walking in shoes/boots.

| File names | Pri | Surface | Where |
|---|---|---|---|
| `step_concrete_0` … `_3` | A | Boots on dusty concrete | Most corridors |
| `step_tile_0` … `_3` | A | Boots on hard tile | Medical wing, hall, guard post |
| `step_metal_0` … `_3` | A | Boots on metal plate / grating | Elevator, catwalks |
| `step_wood_0` … `_3` | B | Boots on old wooden floor | Child's room, some offices |
| `step_mud_0` … `_3` | A | Boots in wet mud / puddles | Outdoors scenes 1–2, Ending B |
| `step_carpet_0` … `_3` | C | Soft steps on carpet | Child's room rug |
| `step_grass_0` … `_3` | C | Steps on wet grass | Outdoors |

## 3. Doors, gates, mechanisms

| File name | Pri | What it is | Where | Search terms |
|---|---|---|---|---|
| `doorCreak_0` … `doorCreak_2` | A | Old door creaking open slowly (3 variants) | Every opening door | door creak open slow |
| `doorClose` | A | Heavy door closing, thud | Every closing door, lockers | door close heavy |
| `doorOpenLatch` | A | Door handle turning + latch click | Every opening door | door handle latch |
| `doorLocked` | A | Locked door: handle rattles, won't open | Locked doors | locked door handle rattle |
| `metalGate` | A | Big rusty metal gate swinging open, long creak | Scene 2 gate | rusty gate open creak |
| `gateClang` | B | The gate hitting its stop, metal clang | Scene 2 gate | metal gate clang |
| `metalCreak` | A | Distant metal creak/groan (the "someone is there" sound) | Scene 2, stalking moments | metal creak distant, metal groan |
| `clang` | B | Metal object hit, medium | Chase, admin wing | metal clang |
| `leverClunk` | B | Heavy lever thrown | Elevator call lever, panels | lever pull heavy |
| `breaker` | A | Big electrical breaker switch slam | Guard post, distributors | breaker switch, knife switch |
| `switch` | B | Light switch / toggle | Switches | light switch click |
| `drawer` | A | Metal filing drawer sliding out | Desks, filing cabinets, archive | filing cabinet drawer |
| `keycard` | B | Card reader beep, accepted | Keycard doors | keycard beep accept |
| `denied` | B | Card reader / panel denied buzz | Locked panels | access denied buzz |
| `eleDing` | B | Old elevator bell | Elevator | elevator bell old |
| `eleStart` | B | Elevator lurching into motion | Elevator | elevator start clunk |
| `eleStop` | B | Elevator stopping with a jolt | Elevator | elevator stop clunk |
| `eleDoor` | A | Heavy freight elevator doors sliding | Elevator | freight elevator door |
| `curtain` | C | Cloth sliding/pulled (covered mirrors) | Chapter V | cloth rustle curtain |

## 4. Electricity, lights, machines

| File name | Pri | What it is | Where | Search terms |
|---|---|---|---|---|
| `lampBuzz` | A | Fluorescent tube starting / buzzing flicker | Lights coming on, flickers | fluorescent light flicker buzz |
| `bulbPop` | B | Light bulb popping | Scene 6 lamp dies | light bulb pop |
| `lightsOut` | A | Power cut: everything shuts off at once | Scenes 6, 9, 10, endings | power outage shut down |
| `powerUp` | A | Power coming back: rising hum, relays | Guard post, distributors | power up generator start |
| `powerDown` | B | Machines winding down | Ending A | power down wind down |
| `electric` | B | Electrical arcing / sparks | Final hall, gate | electric spark arc |
| `pulse` | A | Deep acoustic pulse of the installation (boom/whoomp) | Scene 9, final hall | sub boom pulse, deep impact |
| `flashlightClick` | A | Flashlight switch click | Every F press | flashlight click |

## 5. Small objects, paper, tapes, phone

| File name | Pri | What it is | Where | Search terms |
|---|---|---|---|---|
| `paper` | A | Picking up / handling paper | Every document | paper handling rustle |
| `cassetteInsert` | A | Cassette pushed into a recorder, lid closing | Tapes | cassette insert |
| `tapePlay` | A | Recorder PLAY key pressed | Tapes | cassette play button |
| `tapeStop` | A | Recorder STOP key | Tapes | cassette stop button |
| `click` | B | Small UI/mechanical click | Menus, buttons | button click mechanical |
| `phoneRing` | A | Old US wall/desk phone bell ringing (one ring) | Intro, scene 6 | old telephone ring bell |
| `phonePickup` | A | Receiver lifted off the hook | Intro, scene 6 | phone pick up receiver |
| `phoneHangup` | B | Receiver put down | Scene 6 | phone hang up |
| `phoneDead` | B | Line goes dead / disconnect tone | Intro, scene 6 | phone disconnect tone |
| `chairFall` | A | Chair falling over on a hard floor | Scene 8 / 9 | chair fall over |
| `pipeKnock` | B | Knocking on metal pipes above the ceiling (3 knocks) | Scene 9 | pipe knocking metal |
| `wheelchair` | A | Old wheelchair rolling by itself, squeaky wheel | Scene 9 | wheelchair rolling squeak |
| `bedCreak` | C | Hospital bed creak | Medical wing | bed creak metal |
| `throwHit` | B | Small object thrown, hits floor and bounces | Distracting the Echo | object drop bounce metal |
| `rattle` | C | Small metal rattle | Locked drawers | metal rattle small |
| `sparkle` | C | Tiny glassy sparkle | Ending | chime sparkle |
| `chime` | C | Car "key in ignition" chime | Ending B | car door chime |

## 6. Glass, concrete, destruction

| File name | Pri | What it is | Where | Search terms |
|---|---|---|---|---|
| `glassCrack` | A | Thick glass cracking under pressure | Scene 17 chamber glass | glass crack stress |
| `glassShatter` | A | Thick glass shattering | Scene 17 | glass shatter large |
| `glassCrunch` | C | Broken glass under a boot | Guard post | glass crunch step |
| `concrete` | A | Concrete crumbling / debris falling | Chase, collapsing corridors | concrete debris falling |
| `scrapeStone` | C | Stone scraping | (spare) | stone scrape |

## 7. Car

| File name | Pri | What it is | Where | Search terms |
|---|---|---|---|---|
| `engineOff` | A | Car engine switched off, key turn | Scene 1 | car engine turn off |
| `engineStart` | A | Old car engine starting | Ending B | old car engine start |
| `carDoor` | A | Car door open/close (heavy sedan) | Scene 1, Ending B | car door close sedan |
| `seatbelt` | C | Seatbelt unbuckling | (spare) | seatbelt unbuckle |

## 8. Weather

| File name | Pri | What it is | Where | Search terms |
|---|---|---|---|---|
| `thunder` | A | Close thunder crack + roll | Outdoors, lightning flashes | thunder close crack |
| `thunderFar` | A | Distant rolling thunder | Outdoors, scene 1 | distant thunder rumble |

## 9. Body, breathing, voices without words

These are Daniel's/the Echo's non-verbal sounds. You can also make them in ElevenLabs with the same voice (the brief lists them in section 13.3).

| File name | Pri | What it is | Where | Search terms |
|---|---|---|---|---|
| `breathScared_0` … `_2` | A | Young man's frightened breathing (2–3 s) | Fear moments, hiding | scared breathing male |
| `breathRun_0` … `_2` | A | Out-of-breath panting after running | Running | heavy breathing running male |
| `gasp_0` … `_2` | A | Short shocked gasp | Scares | male gasp scared |
| `breathLow` | A | Slow heavy breathing in the dark (someone else's) | Intro phone, dark rooms, under the bed, back seat | heavy breathing creepy |
| `heartbeat` | A | One heartbeat (lub-dub), dry | Fear system (repeated) | heartbeat single |
| `scream` | A | Woman screaming (phone, scene 6) | Scene 6 | woman scream terror |
| `screamLow` | B | Distorted low scream | Getting caught | monster scream low |
| `screamMany` | A | Many voices screaming together | Ending A, catch, final hall | crowd screaming horror |
| `whisperEcho` | A | Unintelligible whispering | Chase, archive, endings | whispers creepy unintelligible |
| `voiceMurmur` | C | Muffled distant talking | Under Echo lines | muffled voices distant |
| `lullaby` | A | A woman humming a lullaby, no words (original or public-domain melody, e.g. Brahms' Lullaby) | Elevator (scene 4), chapter V, Ending A | woman humming lullaby |
| `stinger` | B | Short horror hit (low string/brass hit) | First catch | horror stinger hit |
| `stingerSoft` | B | Soft unsettling rise | Small scares | horror riser soft |
| `footRunExtra` | C | Fast running steps of someone else | Echo running | running footsteps fast |

---

**Total:** about 110 files. With the A rows (≈60) the game will already sound much more real.

**Ending A music:** the brief allows quiet music in Ending A. If you want, find one quiet free piano piece and name it `endingPiano` (I'll wire it in; at the moment a soft synthesized piano plays).
