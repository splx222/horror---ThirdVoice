# CLAUDE.md — «Третий голос» / THE THIRD VOICE

> «Некоторым голосам лучше не отвечать.»

This file is the complete brief for this project. Claude Code reads it at the start of every session. It contains every part of the owner's plan (two Russian design documents and two reference screenshots), the owner's answers to the clarifying questions, and the technical decisions that follow from them.

- **The original documents and screenshots** are in `docs/` for reference: `docs/plan-ru.md` (main plan), `docs/interactivity-ru.md` (interactivity document), `docs/reference-1.png`, `docs/reference-2.png`. Everything in them is already in this file; read them only to check intent.
- **Where this file and the docs differ, this file wins.** The differences are always the owner's later decisions (free assets only, US setting, English signs, the name choice, the catch screamer, no setbacks).
- **All story text, dialogue and documents below are copied verbatim from the plan.** Do not rewrite them. Lines marked `[ДОБАВЛЕНО]` are additions that the owner's decisions require (the name choice, staff voices the plan casts but never gives lines to); those may be adjusted if they don't fit.

Your job: build this game. Everything described here is in scope. There are no phases and no milestones. Work on the whole game until it is playable from the car at the gate to every ending, then keep improving quality across all of it.

---

## 1. The owner's decisions (these override anything in the docs)

| Topic | Decision |
|---|---|
| Purpose | Personal game. It will never be distributed or published. |
| Expectations | It does not have to be perfect. The goal is to see what can be made in a day or two. A complete, playable game beats one perfect room. |
| Where it lives | A project folder on the owner's Windows PC. This CLAUDE.md sits at the folder's root. |
| How it is built | In Claude Code on that PC, with **Blender MCP** and **Sculpt MCP** (the owner calls it "Sculta") connected for making and editing 3D assets. |
| Assets | **Free assets only. No paid assets.** You have permission to find, download and use any free assets the game needs. Before downloading a pack, open its page: download it only if it can be had for $0 (free, or pay-what-you-want with a $0 option). If it costs money, skip it and use a free counterpart (listed in each asset section below) or make it yourself in Blender. |
| Voices | The owner has an ElevenLabs account. Voices are generated there (see section 13). |
| Setting | The station is in the **United States**. The reference screenshots only show how the graphics should look, not the country. |
| Language | All story text, dialogue, subtitles, documents' readable text and interface text are in **Russian**. **In-world signs and labels are in English** (see section 5). |
| Name choice | Elizabeth's warning «не говори ему своего имени» becomes a **real player choice** that shapes the endings (section 9). The owner agreed to this. |
| Getting caught | If the Echo catches the player, a short animation/screamer plays, then play continues where the player was. **Nothing is lost, nothing is reset, the player is never sent back.** (section 10) |
| Pixel level | Slightly pixelated, low poly, PSX style. The player must always be able to tell items and objects apart. |
| Ending logic | The final panel's options depend on what the player did, so behavior and choices shape the ending, as the interactivity document asks. |
| Target hardware | The owner plays on a laptop with an **NVIDIA RTX 3050 Ti (laptop)**. Target **60 FPS in the browser** on that machine. |

---

## 2. How to work

- **Breadth before polish.** Every chapter, scene, ending and system in this file must exist and be playable. Never leave part of the story unbuilt while polishing another part. Then raise quality everywhere, guided by the priorities in section 17.
- **Keep the game runnable at all times.** After each change, it should still start with `npm run dev` and play from the start.
- **Story text is fixed.** Use the Russian lines exactly as written here, for subtitles and for the voice script.
- **Readability over effect.** If any retro effect makes objects hard to tell apart, reduce it. The plan says: «Ретроэффекты должны усиливать атмосферу, а не мешать игре.»
- **Performance budget.** Measure FPS regularly. If the game drops below 60 FPS on the target class of hardware, lower costs (shadow map size, light count, fog quality, mirror resolution) before cutting content.
- **Assets.** Record every downloaded asset in `ASSET_CREDITS.md`: name, source page, license as shown on the page, what it is used for. Convert all models to GLB/glTF.
- **Never pay for anything and never create accounts.** If a free source needs a sign-in (for example Mixamo needs an Adobe account), ask the owner to sign in themselves.
- **ElevenLabs credits are the owner's.** Prepare the voice script and file names. Ask the owner before generating audio through their account or API, since it uses their credits.
- **Playtest yourself.** Walk the whole game, check every trigger fires once and in order, check every ending is reachable, check the total length (target 25–30 minutes, maximum 30).
- **Decisions log.** When you have to decide something this file doesn't settle, write it in `docs/decisions.md` in one line.

---

## 3. Technical decisions (adjustable if they hurt readability or performance)

| Area | Decision |
|---|---|
| Engine | **Three.js** (latest stable), plain JavaScript or TypeScript, built with **Vite**. |
| Running | `npm install` once, then `npm run dev` starts a local server; the game opens in Chrome or Edge at the local address. `npm run build` makes a static build in `dist/`. Commands must work in Windows PowerShell. |
| Rendering | Render the 3D scene to a low-resolution render target, about **640×360** internal (16:9), then upscale to the window with **nearest-neighbor** filtering for sharp pixels. Offer a setting with 480×270 / 640×360 / 960×540 so readability can be tuned. The reference photos look closer to ~320×240, but the owner wants "slightly pixelated, objects readable", so 640×360 is the default. |
| Post-processing | One full-screen pass after the upscale: ordered dithering (Bayer 4×4) with reduced color depth, film grain, slight analog distortion (subtle chromatic bleed, gentle vignette), optional CRT/VHS for monitors and tapes only. All strengths configurable. |
| Textures | `NearestFilter` for magnification, no anisotropy, sizes 128×128 / 256×256, some 512×512. Downscale realistic free textures (Poly Haven, ambientCG) to these sizes. |
| Vertex jitter | Very light vertex snapping in the vertex shader (snap clip-space positions to the internal resolution grid). Keep it subtle. |
| Lighting | Dynamic: the flashlight is a shadow-casting spotlight (shadow map 512–1024). Flickering fluorescent lamps are dynamic lights without shadows. Static ambient light and AO baked in Blender where it helps performance. Strong contrast, dark corners. |
| Fog | Three.js fog plus cheap volumetric look (light shafts as additive cones, dust particles in the flashlight beam). Heavier fog in the forest. |
| Mirrors | Low-resolution render target reflections. The reflection uses the Daniel body model so the "mirror anomaly" can make it move independently. |
| Audio | Web Audio API: `PannerNode` with `panningModel = 'HRTF'` for every 3D source, distance attenuation, `ConvolverNode` reverb per zone, `BiquadFilterNode` low-pass for occlusion (walls, closed doors), `DynamicsCompressorNode` on the master bus for peak control. Separate gain buses: music, voices, effects. |
| No loading screens | Load the next area in the background while the player is in the current one. The car, the elevator ride and long corridors hide streaming. Chapters flow into each other without any loading screen. |
| Saving | Save progress silently to `localStorage` at each scene start and on each name choice, so closing the tab can resume. Never used as a punishment. |
| Controls | Mouse look (pointer lock), WASD move, Shift run, Ctrl crouch, E interact / pick up / examine, F flashlight, R or right mouse to put an examined item down, Esc pause menu with volume sliders (music / voices / effects), subtitles toggle, resolution option. |

---

## 4. Project folder structure

```
third-voice/
  CLAUDE.md
  ASSET_CREDITS.md
  docs/                 original plan, interactivity doc, reference images, decisions.md
  index.html
  package.json
  vite.config.js
  src/
    main.js
    engine/             renderer, low-res target, post-processing, input, player controller
    interaction/        doors, drawers, switches, pick-up/examine, phone, tape recorder, breakers
    world/              areas, streaming, environment morphing, decals, lights
    audio/              audio engine, zones, occlusion, footsteps by surface, voice playback
    story/              game state, scene scripts, triggers, subtitles, name choice, endings
    echo/               Echo behavior, perception, chase, catch animation
    ui/                 minimal UI: subtitles, interaction prompt, pause menu, choice prompt
    data/               voice script (voice-lines.json), subtitles, document texts
  public/assets/
    models/             GLB/glTF only
    textures/
    audio/voice/        one file per voice line, named by its ID (section 13)
    audio/sfx/
    audio/ambience/
    audio/ir/           impulse responses for reverb zones
  assets-src/           .blend files, raw downloads, source audio (not loaded by the game)
```

---

## 5. Language and text rules

- **Spoken lines, subtitles, interface prompts, pause menu, choice prompts, document reading text:** Russian.
- **In-world signs, labels, logos, panels, tape labels, calendar, documents' printed surface:** English, because the station is in the US. Examples:
  - The gate sign: `STATION 09` / `UNAUTHORIZED ACCESS PROHIBITED` (the plan's «НЕСАНКЦИОНИРОВАННЫЙ ДОСТУП ЗАПРЕЩЁН»).
  - The guard post calendar: `NOVEMBER 1986`.
  - Tape labels: `SEP 3, 1986`, `NOV 19`.
  - Final panel: `EMERGENCY DESTRUCT`, `EMERGENCY EXIT`, `OPEN CHAMBER`.
- **Documents:** the paper itself is printed in English. When the player examines it, the readable text appears on screen in Russian, exactly as written in this file (for the medical card 09-D, the Russian text in Scene 11).
- **Clock:** the dashboard clock shows `23:47`.
- **Subtitles:** on by default, Russian, small, bottom of screen, with the speaker's name where it helps («Элизабет:», «Голос из динамика:», «Эхо:»).

---

## 6. Visual style

From the plan: the PSX / PS1 Psychological Horror style combined with the look of abandoned buildings from the 1980s–1990s. The key is not just low-poly graphics but **realistic object proportions, dirty textures, good lighting and the feeling of a real abandoned space.**

| Component | Requirement |
|---|---|
| Graphics | 3D, slightly pixelated |
| Textures | 128×128, 256×256, in places 512×512 |
| Lighting | Dynamic, realistic, high contrast |
| Architecture | Concrete, old paint, metal, tile |
| Color palette | Dirty green, gray, brown, beige |
| Atmosphere | Dampness, decay, isolation |
| Effects | Dithering, film grain, fog, dust, light analog distortion |
| Animation | Smooth and natural, regardless of the pixelation |
| Interface | Minimal, almost absent |
| Performance | Target 60 FPS in the browser |

The graphics must not be so pixelated that the player can no longer tell details of the environment apart. Retro effects should strengthen the atmosphere, not get in the way of the game.

**What to take from the reference screenshots** (`docs/reference-1.png`, `docs/reference-2.png`): a stairwell with peeling dirty-green paint over gray plaster, dark wooden doors and boards, rusty metal railing, white-framed windows, a radiator, a checkerboard tile floor. Visible ordered-dither grain over everything, chunky texture pixels, muted desaturated colors with warm brown and cold green-blue, soft dark vignette. Even at this resolution every object (door, railing, window, radiator, tiles) is readable. That readability is the bar. Apply this look to an **American** 1980s government research facility (US-style doors and handles, exit signs, wall phones, outlets, English signage).

---

## 7. Player, interaction and physical feel

- First-person perspective. Single player. No combat mechanics of any kind.
- The player sees Daniel's hands and arms. Interactions are animated with the hands: opening doors by hand smoothly, picking up and examining items, switching on the flashlight, using the tape recorder, answering the phone, hands trembling from fear (section 15, animations).
- **Everything important is interactive.** Doors open by hand (partially or fully), drawers pull out, objects can be moved, electrical breakers and switches flip, old equipment (monitors, tape recorders, phones, the elevator, distribution panels, the final panel) is operated by the player.
- **Examine mode:** E picks an item up and brings it close; mouse rotates it; documents show their Russian reading text; R/right mouse puts it back.
- **Footsteps** change by surface: concrete, tile, metal, wood, mud (separate sound sets, random variation).
- **Running** is loud (the Echo hears it). **Crouching** is quiet. **Flashlight** can be turned off.
- **Hiding:** the player can hide in suitable places (lockers, under beds/desks, behind doors), close doors, switch the flashlight off, distract the Echo with sounds (throwing a small object, switching on a radio/tape recorder), and choose an escape route.
- **Hints on long inactivity** (the plan requires them to keep the game under 30 minutes): diegetic only. A sound in the direction of the goal, a lamp flickering near it, the flashlight beam catching the needed object, or Daniel's heavier breathing. No arrows or markers.
- **Short tasks only.** No long puzzles. Each task is a few minutes at most.

---

## 8. Interactivity as the main source of fear (the whole second document)

The game must not feel like an interactive movie where the player just walks down corridors, listens to recordings and waits for the next screamer. Fear must come directly from the player's actions, decisions and interaction with the world.

The player should trigger frightening events themselves, often without suspecting it. Every door opened, light switched on, document examined, phone used or power restored can potentially have unpredictable consequences.

**Examples of interactive horror (implement all of them):**

- **Reaction to player behavior.** The Echo reacts to running, noise, staying in one place for a long time, flashlight use and the direction of the player's gaze.
- **Changing environment.** The player returns to a room already explored and notices the furniture has moved, a new door has appeared or the exit has disappeared.
- **Unreliable mechanics.** Surveillance cameras show events the player doesn't see with their own eyes. Reflections stop repeating the player's movements.
- **Physical interaction.** The player opens doors, pulls out drawers, moves objects, flips electrical breakers and operates old equipment themselves.
- **Unpredictable consequences.** Restoring power can open the needed passage but at the same time activate equipment that attracts the Echo.
- **Overcoming fear.** The player hears breathing inside a dark room, yet that is exactly where the item needed to go on is.
- **Watching the player.** The creature can hide behind doors, watch through windows, move outside the field of view and change its behavior depending on the player's actions.
- **Deception through sound.** Voices give contradictory instructions, and footsteps can deliberately lure the player in the wrong direction.
- **Interactive chase.** The player can hide, close doors, switch off the flashlight, distract the creature with sounds and choose a route of retreat.
- **Unpredictability.** Some frightening situations must have several possible outcomes, so that even a second playthrough doesn't let the player predict every event. (Implement as 2–3 variants per selected event, chosen at random at the start of a playthrough.)
- **Consequences of decisions.** The player's actions must affect the Echo's behavior, individual story events and the final ending (section 9).

**Main principle.** The player must not be afraid only of what the game shows them. They must be afraid of what can happen as a result of their own actions.

Even simply pressing a switch should cause doubt. Opening a door should take courage. Having to turn around after hearing a whisper should become a psychological test.

Screamers are only an additional tool. The basis of fear must be anticipation, uncertainty, vulnerability, interaction with the environment and the feeling of the presence of an intelligent being that watches the player and gradually studies their behavior.

At the same time, interactivity must not turn into endless puzzles or artificial padding. All mechanics must fit the story organically and keep the game within 30 minutes.

The player must not just watch the nightmare. They must be its direct participant.

### 8.1 The Echo's model of the player

Keep a small set of counters the Echo "learns" from, and use them to change its behavior and the scripted events:

- `runs` (time spent running), `noise` (loud actions), `idleTime` (standing still), `flashlightOnTime`, `lookedBehindCount` (turned around after a sound), `hidingSpotsUsed` (which spots, how often), `nameSpoken` (section 9).
- Examples of use: a player who runs a lot hears footsteps that run too; a player who keeps the flashlight on finds the Echo appears at the edge of the beam; a player who stands still long hears breathing close behind; a player who reuses a hiding spot finds the Echo checks that spot next time; a player who always turns around at sounds gets a sound with nothing there, then something there when they don't turn.

---

## 9. The name choice

Elizabeth's warning in the opening call, «И Даниэль… что бы ни случилось, не говори ему своего имени», is the hook of the game. It is a real choice.

**Three moments ask for the name.** At each, a minimal prompt appears in Russian with two options. Staying silent is the default: if the player does nothing for about 6 seconds, Daniel stays silent. Speaking needs an action.

| # | Where | Who asks | Prompt options |
|---|---|---|---|
| N1 | Scene 6, the phone, right after «Даниэль, это ты?» | First voice of Elizabeth | «Да. Это я, Даниэль.» [ДОБАВЛЕНО] / *промолчать* |
| N2 | Scene 11, the archive, right after reading the medical card 09-D | A whisper behind the player in Elizabeth's voice with wrong pauses: «Это ведь не ты… правда? Скажи мне, как тебя зовут.» [ДОБАВЛЕНО] | «Меня зовут Даниэль.» [ДОБАВЛЕНО] / *промолчать* |
| N3 | Scene 15, at the glass, after «Я больше никогда тебя не оставлю.» | The woman behind the glass: «Скажи мне своё имя, мой мальчик. Скажи его вслух.» [ДОБАВЛЕНО] | «Даниэль.» [ДОБАВЛЕНО] / *промолчать* |

If the player answers at N2, nothing is behind them when they turn. If they stay silent at N3, she keeps smiling and the scene continues as written.

**Effects (`nameSpoken` = 0 to 3):**

- Each spoken name makes the Echo better at being Daniel: from then on, more of its lines in the chase are layered with Daniel's own voice, and it hears the player from slightly farther away.
- **Final panel (Scene 17):**
  - `nameSpoken` 0 or 1: the panel offers all three: `EMERGENCY DESTRUCT` (Ending A), `EMERGENCY EXIT` (Ending B), `OPEN CHAMBER` (Ending C).
  - `nameSpoken` 2 or 3: `EMERGENCY DESTRUCT` is locked. The panel screen shows `VOICE OVERRIDE — WARD, DANIEL`, and the Echo says in Daniel's voice: «Ты сам сказал мне, кто ты.» [ДОБАВЛЕНО]. Only B and C remain.
- Ending C can also be reached earlier: if the player walks into the open reconstruction chamber in Scene 15 (trusting the imitation), Ending C plays at once.
- `nameSpoken` 0: in Ending A, Elizabeth's last lines play in full with no distortion at all (the "clean" version). With 1, a faint second voice is under her first line.

**"Look her in the eyes."** The tape in Scene 13 says «Посмотри ей в глаза.» In Scene 15, if the player holds their gaze on the woman's eyes for about 3 seconds, her crying stops and her face freezes at that moment (earlier than the script's default timing), and the speaker voice begins. Otherwise it happens at the scripted moment.

---

## 10. The Echo: presence, chase and getting caught

- The Echo is shown rarely and every appearance is directed (section 17). The player must not see the monster constantly.
- Two forms: **first form** (tall silhouette with almost human proportions, arms a little too long, head tilted, wrong posture) and **final form** (a distorted human figure visually tied to acoustic anomalies). See section 15.
- Outside the chase, the Echo is a watcher: behind doors, in windows, outside the field of view, on surveillance monitors, in reflections.
- **It can catch the player** in the Scene 17 chase and in any short stalking moments you build in Chapters III–V.
- **Getting caught:** a short animation/screamer (the Echo's face fills the view, distorted voices, the screen tears with VHS distortion), about 1.5–2 seconds, then fade back in **where the player stood** (or a few meters back along the path they came, if the Echo would otherwise catch them again at once). The Echo withdraws for a short time. **Nothing is lost, no progress is reset, the player is never sent back.**
- The plan allows no more than 3–4 truly sharp screamers in the whole game. The first catch is a full screamer and counts toward that budget. Later catches use a shorter, quieter version (a flash of the face, a cut of sound) so the budget holds.

---

## 11. Game state

Keep a single state object, saved to `localStorage`: current chapter and scene, items held (flashlight, tape recorder, pass, mother's photo, plan of the station), scene triggers fired (each fires once), power restored flags (guard post, distributor 1, distributor 2), random event variants chosen for this playthrough, the Echo's model of the player (8.1), `nameSpoken` and which of N1–N3 were answered, whether the player looked Elizabeth in the eyes, ending reached. A small hidden "new game" option in the pause menu clears it.

---

## 12. Full story and script (Russian, verbatim)

Everything in Russian below is the plan's text, unchanged, except lines marked `[ДОБАВЛЕНО]`. "Build notes" under each scene are instructions to you, in English: triggers, sounds and assets for that scene. The chapter time ranges are the plan's pacing targets for a 25–30 minute playthrough.

### Overview

ТРЕТИЙ ГОЛОС

THE THIRD VOICE

Некоторым голосам лучше не отвечать.

| Характеристика | Описание |
|---|---|
| Жанр | Психологический и сверхъестественный хоррор |
| Режим | Одиночная игра |
| Платформа | Браузер |
| Перспектива | От первого лица |
| Продолжительность | 25–30 минут |
| Год событий | 1998 |
| Место действия | Заброшенная подземная исследовательская станция (in the United States) |
| Боевые механики | Отсутствуют |
| Количество глав | 5 |
| Количество концовок | 3 |
| Основные приоритеты | Сюжет, звук, графика, атмосфера |

### Предыстория

В 1986 году на секретной подземной исследовательской станции под кодовым названием Station 09 проводились эксперименты по изучению человеческого сознания посредством акустических частот.

Учёные обнаружили, что определённые звуковые колебания способны сохранять фрагменты человеческой памяти, эмоциональные реакции и даже отдельные элементы личности.

Изначально это открытие считалось величайшим научным прорывом в истории человечества.

Однако спустя несколько месяцев исследователи начали замечать странности.

Аппаратура воспроизводила разговоры, которые никогда не записывались. Из отключённых динамиков доносились голоса. Некоторые сотрудники слышали собственные голоса из соседних помещений.

Вскоре исследователи поняли, что обнаруженный феномен не просто сохраняет информацию.

Он учится.

Он наблюдает.

Он пытается понять, что значит быть человеком.

Феномен получил название «Эхо».

19 ноября 1986 года связь со станцией была окончательно потеряна.

Сорок семь сотрудников исчезли.

Правительство засекретило произошедшее, а станцию навсегда закрыли.

Среди пропавших числилась доктор Элизабет Уорд — мать главного героя.

Прошло двенадцать лет.

В ночь на 19 ноября 1998 года двадцатилетний Даниэль Уорд просыпается от телефонного звонка.

Подняв трубку, он слышит слабое дыхание.

Затем раздаётся голос, который он не слышал с детства.

Элизабет:

— Даниэль?.. Ты меня слышишь?

— Я всё ещё здесь. Здесь так темно.

— Пожалуйста, забери меня отсюда.

После нескольких секунд тишины она продолжает:

— И Даниэль… что бы ни случилось, не говори ему своего имени.

Связь обрывается.

Даниэль отправляется на поиски матери.

**Build notes (opening):** the game opens on black: the title «ТРЕТИЙ ГОЛОС», «THE THIRD VOICE» and the tagline «Некоторым голосам лучше не отвечать.» Then the backstory paragraphs above appear as short text cards in Russian over black, a few lines each, with a faint room tone; the player can skip them with a key. Then, still on black, a phone rings, is picked up, faint breathing, and Elizabeth's four lines play with subtitles (voice lines `PRO_01`–`PRO_04`), then the line goes dead. Fade straight into Scene 1 with no loading screen. The same backstory facts also appear later in documents (the emergency protocol, staff diaries, the station plan) so a player who skipped the cards still learns them.

---

### Глава I — Прибытие

Продолжительность: 0–5 минут.

#### Сцена 1. Автомобиль

Игра начинается внутри автомобиля.

За окном идёт сильный дождь. Капли стекают по лобовому стеклу. Дворники медленно двигаются из стороны в сторону.

Фары освещают старые металлические ворота.

На приборной панели отображается время:

23:47

Игрок может осмотреть салон автомобиля.

На пассажирском сиденье лежат фонарик, кассетный магнитофон, старый пропуск и фотография матери.

Из радиоприёмника доносится едва различимая музыка.

Даниэль выключает двигатель.

На несколько секунд остаётся только шум дождя.

Затем он выходит из машины.

**Build notes:** the car is a 1990s American car with full interior (free "Retro Car With Interior" or a free counterpart). Rain on the windshield (droplets running down, wipers moving slowly), headlights on old metal gates, dashboard clock `23:47`. The player can look around and pick up/examine the flashlight, cassette recorder, old pass and the photo of the mother; all four are then carried. Barely audible music from the radio (instrumental, free). When the player has taken the items (or after a short time), Daniel turns off the engine: wipers stop, engine and radio cut, a few seconds of rain only, then he gets out. Sounds: rain, thunder, wipers, engine, wind, radio.

#### Сцена 2. Вход на территорию

Игрок движется по старой дороге к главному зданию станции.

Вокруг густой лес, покосившийся забор, бетонные сооружения и заржавевшие металлические конструкции.

На стене здания висит табличка:

STATION 09

НЕСАНКЦИОНИРОВАННЫЙ ДОСТУП ЗАПРЕЩЁН

Вдалеке слышится металлический скрип.

При попытке осмотреть его источник игрок ничего не обнаруживает.

Никаких монстров. Никаких резких звуков.

Только ощущение, что кто-то наблюдает.

**Build notes:** the sign is in English: `STATION 09` / `UNAUTHORIZED ACCESS PROHIBITED`. Dense forest with fog, a leaning fence, concrete structures, rusted metal. The gate opens with a creak. A distant metallic creak plays from a fixed spot; when the player goes to look, there is nothing. No monster, no sharp sound. The feeling of being watched: a very faint second set of footsteps that stops when the player stops, only once. Sounds: rain, wind, gate, mud footsteps, forest.

#### Сцена 3. Пост охраны

Внутри здания находятся перевёрнутые стулья, разбитое стекло, старые мониторы и документы.

На стене висит календарь за ноябрь 1986 года.

Игрок восстанавливает питание поста охраны.

Один из мониторов включается.

На экране отображается автомобиль Даниэля.

На пассажирском сиденье неподвижно сидит человеческая фигура.

Если игрок подходит к окну и смотрит на автомобиль, он оказывается пустым.

При повторном взгляде на монитор фигура исчезает.

**Build notes:** calendar `NOVEMBER 1986` (English). The player restores power with a breaker or switch box (physical lever). One CRT monitor turns on (CRT shader, static) showing a camera view of Daniel's car with a still human figure in the passenger seat. Looking through the window at the real car: empty. Looking back at the monitor: the figure is gone. Use gaze checks (the figure disappears from the feed only after the player has looked at the real car). Sounds: electrical hum, CRT whine, glass underfoot, switches, static. Documents here can include a guard's notes (section 13, guard voice/diary).

#### Сцена 4. Лифт

Игрок активирует старый грузовой лифт и входит внутрь.

Двери медленно закрываются.

Лифт начинает спускаться.

Слышен гул двигателя, вибрация металлических конструкций и скрежет тросов.

Внезапно из аварийного динамика раздаётся тихое женское пение.

Это колыбельная, которую мать пела Даниэлю в детстве.

Лифт останавливается.

Двери открываются.

Пение продолжается ещё несколько секунд, после чего резко обрывается.

**Build notes:** an old freight elevator with a lever or button panel (English labels). Doors close slowly; descent with motor hum, metal vibration (slight camera shake), cable scraping. Quiet female singing from the emergency speaker: Elizabeth's lullaby (`ELZ_LULLABY`, hummed, see section 13), spatialized from the speaker. The elevator stops, doors open, the singing continues a few seconds then cuts off abruptly. The descent hides streaming of Chapter II.

---

### Глава II — Запись

Продолжительность: 5–10 минут.

#### Сцена 5. Административное крыло

Игрок попадает в длинный бетонный коридор.

Стены покрыты старой зелёной краской. На полу лежат обрывки документов. Некоторые двери забаррикадированы изнутри.

Лампы периодически мерцают.

Все телефоны отключены.

Зеркала накрыты тканью.

Игрок постепенно обнаруживает аудиозаписи Элизабет.

**Аудиозапись №1**

3 сентября 1986 года.

Элизабет:

— Сегодня нам впервые удалось воспроизвести эмоциональную реакцию субъекта спустя сорок восемь часов после завершения эксперимента.

— Если результаты подтвердятся, мы сможем сохранять воспоминания людей даже после их смерти.

— Возможно, смерть больше не будет означать окончательную потерю человека.

**Аудиозапись №2**

27 октября 1986 года.

Элизабет:

— Сегодня установка воспроизвела разговор, которого не было в нашем архиве.

— Голос принадлежал мне.

— Я совершенно точно помню, что никогда не произносила этих слов.

— Директор утверждает, что произошёл технический сбой.

— Я больше не уверена.

**Аудиозапись №3**

16 ноября 1986 года.

Элизабет, шёпотом:

— Оно знает вещи, которых знать не должно.

— Вчера оно спросило меня о моём сыне.

— Я никогда не рассказывала ему о Даниэле.

— Господи… откуда оно знает его имя?

**Build notes:** a long concrete corridor, old green paint, scraps of documents on the floor, some doors barricaded from inside, lamps flickering naturally, all phones disconnected (cords visibly cut), mirrors covered with cloth. Three cassettes found in logical places (an office desk, a filing cabinet drawer, a lab coat in a locker), labeled in English (`SEP 3, 1986`, `OCT 27, 1986`, `NOV 16, 1986`). The player plays each in their own cassette recorder (hand animation); the date shows as a Russian subtitle caption. Voice lines `LOG1_*`, `LOG2_*`, `LOG3_*` (log 3 whispered). Other items here: personal diaries of staff, the station plan (navigation and story hints), director's memos (section 13 for added staff lines). Sounds: ventilation, water drops, lamps, paper, doors, tape recorders.

#### Сцена 6. Телефон

После завершения записи рядом с игроком начинает звонить старый телефон.

Его провод оборван.

Игрок может ответить на звонок.

Первый голос Элизабет:

— Даниэль, это ты?

— Я внизу. Пожалуйста, поторопись.

Внезапно появляется второй, совершенно идентичный голос.

Второй голос Элизабет:

— Даниэль, положи трубку.

Первый голос:

— Не слушай её!

Второй голос:

— Она не настоящая! Положи трубку!

Первый голос начинает кричать.

Связь обрывается.

Лампа над игроком гаснет.

С этого момента окружение начинает незаметно изменяться.

Коридоры становятся длиннее. Предметы перемещаются. Некоторые двери исчезают.

Игрок не получает никакого объяснения происходящему.

**Build notes:** when log 3 ends, an old phone near the player rings; its cord is torn. The player can answer (hand animation, receiver to ear; audio becomes a mono telephone-band filtered voice). After «Даниэль, это ты?» comes **name moment N1** (section 9). Then the call continues as written. The two voices are the same Elizabeth voice; the second is slightly closer to the mic. The first voice screams, the line cuts, the lamp above the player goes out. From here, the environment changes subtly whenever the player is not looking: corridors get longer (swap corridor segments out of view), objects move, some doors disappear. No explanation. If the player does not answer, the phone keeps ringing for a while, then stops, and the lamp still goes out. Sounds: ring, static, breathing, voices, scream, line going dead.

---

### Глава III — Имитация

Продолжительность: 10–16 минут.

#### Сцена 7. Медицинское крыло

Игрок спускается в медицинское отделение станции.

Пустые больничные кровати, медицинские инструменты, старые шкафы, инвалидные коляски и наблюдательные комнаты.

За одним из стёкол на мгновение появляется человеческий силуэт.

Он стоит совершенно неподвижно.

Если игрок подходит ближе, освещение внутри комнаты отключается.

Когда свет возвращается, помещение пусто.

**Build notes:** stairs down into the medical wing: empty hospital beds, instruments, old cabinets, wheelchairs, observation rooms behind glass. Behind one glass a human silhouette appears for a moment, completely still. If the player approaches, the room's light goes off; when it returns, the room is empty. Different look from Chapter II: colder tile, white-green, hospital fluorescents. Sounds: wheels, metal instruments, footsteps, bed creaks, echo.

#### Сцена 8. Эксперимент №34

Игрок обнаруживает архивную запись разговора Элизабет с неизвестным субъектом.

Элизабет:

— Ты понимаешь, где находишься?

Субъект:

— На станции.

Элизабет:

— Ты помнишь, как сюда попал?

Субъект:

— Ты привела меня.

После небольшой паузы Элизабет собирается задать следующий вопрос.

Однако субъект отвечает раньше.

Субъект:

— Нет. Я не чувствую боли.

Элизабет:

— Я ещё не задала вопрос.

Субъект:

— Но ты собиралась.

Наступает продолжительная тишина.

Элизабет:

— Ты понимаешь, кто ты?

Субъект начинает говорить её собственным голосом.

Субъект:

— А ты?

Запись заканчивается звуком падающего стула.

**Build notes:** an archive recording (reel or cassette, label `EXPERIMENT 34`) in an observation room. The subject's voice is calm and slightly flat (the Echo's base voice without layering); its last line «А ты?» is spoken in Elizabeth's own voice. Keep the long silence. Ends with the sound of a chair falling, which also plays faintly from the empty room next door. Voice lines `EXP34_*`.

#### Сцена 9. Восстановление питания

Чтобы попасть в нижние лаборатории, игрок должен восстановить питание двух аварийных распределителей.

Во время выполнения задачи происходят различные события:

* Игрок слышит шаги, продолжающиеся после его остановки.
* За стеклом проходит тень.
* Закрытая дверь медленно открывается самостоятельно.
* Из пустой комнаты доносится дыхание Даниэля.
* Кто-то тихо стучит по трубам над потолком.
* Инвалидная коляска начинает двигаться без посторонней помощи.
* Из помещения позади игрока раздаётся звук его собственных шагов.

Каждое событие имеет определённый триггер и не должно повторяться бесконечно.

**Build notes:** two emergency power distributors in different rooms (breaker levers, a fuse to find, short tasks). Restoring each opens part of the way but also starts machinery that draws the Echo's attention (interactive consequence, section 8). Each of the seven events has its own trigger (a trigger volume, a gaze check, standing still, or restoring a distributor) and fires once; pick 2–3 variants for some of them per playthrough. One distributor is in a dark room where breathing is heard: the player must go in anyway (overcoming fear). Daniel's breathing from the empty room uses `DAN_BREATH_*`. The player's own footsteps from the room behind them use the player's current surface sounds, spatialized behind.

#### Сцена 10. Первое появление Эха

Игрок возвращается в главный коридор.

В дальнем конце стоит высокая человеческая фигура.

Её пропорции почти нормальны.

Руки немного длиннее человеческих. Голова наклонена в сторону. Поза выглядит неправильно.

Несколько секунд существо неподвижно наблюдает за игроком.

Затем медленно поднимает руку и машет.

В наступившей тишине оно произносит голосом самого Даниэля:

— Мама?

Все лампы одновременно гаснут.

Слышны несколько быстрых шагов.

Когда аварийное освещение возвращается, фигуры больше нет.

**Build notes:** the Echo's first form at the far end of the main corridor. Background noise fades out completely before it speaks (the "disappearance of background noise" cue). It watches for a few seconds, slowly raises its arm and waves (the "Echo imitates human gestures" animation, critical priority), says «Мама?» in Daniel's voice (`ECHO_MAMA`), all lamps go out at once, a few fast footsteps, emergency lights come back, it is gone. Sounds: background noise vanishing, low hum, fast footsteps, distorted voice.

---

### Глава IV — Ты никогда не покидал это место

Продолжительность: 16–22 минуты.

#### Сцена 11. Архив

Игрок добирается до закрытого архивного отдела.

Здесь находятся сотни документов, медицинских заключений, фотографий и записей экспериментов.

Среди них Даниэль обнаруживает собственную фотографию.

На медицинской карте написано:

STATION 09 — СЕКРЕТНО

СУБЪЕКТ 09-D

Имя: Даниэль Уорд

Возраст: 8 лет

Дата: 19 ноября 1986 года

Статус: ПОГИБ

Программа: Акустическая реконструкция сознания

Руководитель: Доктор Элизабет Уорд

Доступ разрешён исключительно сотрудникам четвёртого уровня.

Игрок обнаруживает, что в ночь катастрофы Даниэль находился на станции вместе с матерью.

Он погиб во время аварии.

Элизабет, не способная принять смерть сына, использовала экспериментальную установку для восстановления его сознания.

Эксперимент оказался успешным.

По крайней мере, так она считала.

**Build notes:** a locked archive section (the player's pass or a found key card opens it). Hundreds of documents, medical reports, photos, experiment records; drawers to pull, boxes to open. Among them, Daniel's own photo and the medical file 09-D. The card is printed in English:

```
STATION 09 — CLASSIFIED
SUBJECT 09-D
Name: Daniel Ward
Age: 8
Date: November 19, 1986
Status: DECEASED
Program: Acoustic Reconstruction of Consciousness
Supervisor: Dr. Elizabeth Ward
Access restricted to Level 4 personnel only.
```

When examined, the Russian text above («STATION 09 — СЕКРЕТНО … четвёртого уровня.») is shown as the reading text. The revelation paragraphs (he was at the station with his mother, died in the accident, she used the installation to restore his consciousness, it worked, or so she thought) are delivered through further documents in this room (incident report, her notes, the emergency protocol about the 1986 catastrophe) with the plan's sentences as their reading text. Right after the card: **name moment N2** (section 9). Sounds: paper, drawers, cassettes, archive recordings, old clocks (a clock stopped at 23:47).

#### Сцена 12. Предыдущие попытки

В соседнем помещении находятся кассеты с записями предыдущих реконструкций.

На каждой кассете указана дата:

19 ноября.

На видеозаписях Даниэль видит самого себя.

Он входит в здание, спускается на лифте, исследует коридоры и пытается найти мать.

Всё происходит точно так же, как происходило несколько минут назад.

Однако каждая попытка заканчивается по-разному.

Некоторые версии Даниэля погибают.

Некоторые исчезают.

Некоторые добровольно возвращаются в установку.

Игрок начинает понимать, что его воспоминания о двенадцати годах жизни за пределами станции могут быть искусственными.

Возможно, он никогда не покидал это место.

**Аудиозапись Элизабет**

— Первая реконструкция помнила своё имя.

— Вторая помнила меня.

— Третья помнила наш дом.

— Но каждый раз, когда я возвращаю его… вместе с ним возвращается что-то ещё.

Слышен плач.

— Я просто хотела вернуть своего сына.

— Господи, что я сделала?

**Build notes:** a room with a stack of video cassettes, every label `NOV 19`, and a TV with a VCR. The player inserts tapes (2–4 tapes). Each plays a short low-res clip with VHS distortion: replay the player's own path through earlier scenes (rendered in-engine from a fixed camera: entering the building, the elevator, the corridors), each ending differently: one Daniel dies (cut to static), one disappears (frame with him, then without), one walks back into the installation by himself. If you can, record the player's actual route in this playthrough and reuse it, so it looks exactly like "a few minutes ago". Then Elizabeth's audio recording (`LOG4_*`, crying between lines). Archive videos may also include short clips of little Daniel (section 13, `LDAN_*`).

#### Сцена 13. Детская комната

Позади игрока открывается дверь.

За ней находится детская комната Даниэля.

Она выглядит совершенно нетронутой.

Кровать, игрушки, фотографии, старые обои, письменный стол.

Из окна проникает тёплый солнечный свет.

Хотя игрок находится глубоко под землёй.

Впервые за всю игру исчезает ощущение непосредственной опасности.

На столе стоит небольшой кассетный магнитофон.

После его включения раздаётся голос взрослого Даниэля:

— Если ты это слышишь, значит, ты зашёл дальше меня.

— Не верь своим воспоминаниям.

— И когда увидишь маму…

Долгая пауза.

— Посмотри ей в глаза.

Запись заканчивается.

Солнечный свет за окном медленно исчезает.

Из-под кровати доносится тихое дыхание.

Дверь комнаты открывается обратно в лабораторию.

**Build notes:** a door opens behind the player onto Daniel's childhood bedroom, untouched: bed, toys, photos, old wallpaper, a desk, warm sunlight from the window (deep underground). Completely different palette and sound: warm, birdsong, quiet lullaby, a ticking clock. No danger. A small cassette recorder on the desk plays adult Daniel's voice (`DTAPE_*`). Then the sunlight slowly fades, quiet breathing from under the bed, and the room's door opens back onto the lab. (Ending A returns to this room.)

---

### Глава V — Мама

Продолжительность: 22–27 минут.

#### Сцена 14. Разрушение реальности

Станция начинает изменяться на глазах игрока.

Бетонные стены превращаются в стены его детского дома.

Коридоры соединяются с помещениями, которых раньше не существовало.

Аварийные сирены постепенно искажаются, превращаясь в человеческие голоса.

В некоторых комнатах стоят неподвижные фигуры.

Эхо больше не пытается скрывать своё присутствие.

Из динамиков звучат фрагменты разговоров, записанных за двенадцать лет.

Детский смех.

Плач.

Мольбы о помощи.

На фоне всего этого иногда слышится колыбельная матери.

**Build notes:** environment morphing in view: concrete walls blend into the childhood home's wallpaper (shader blend or swapped meshes with a short distortion), corridors connect to rooms that didn't exist. Emergency sirens slowly morph into human voices (unique sound). Motionless figures stand in some rooms (staff models, never moving while looked at). Speakers play fragments of conversations recorded over twelve years (re-use earlier lines from this playthrough, plus `FRAG_*` in section 13), children's laughter, crying, pleas for help, and sometimes the lullaby.

#### Сцена 15. Камера реконструкции

Игрок достигает центрального экспериментального зала.

За толстым наблюдательным стеклом стоит Элизабет.

Она совершенно не изменилась с 1986 года.

Увидев Даниэля, она начинает плакать.

Элизабет:

— Даниэль…

— Мой мальчик.

— Ты наконец вернулся.

Она подходит к стеклу и прикладывает к нему ладонь.

— Теперь всё будет хорошо. Просто зайди внутрь.

— Я больше никогда тебя не оставлю.

Внезапно из старого настенного динамика раздаётся другой голос Элизабет.

Он слабый, надломленный и измученный.

Голос из динамика:

— Даниэль… не подходи.

— Это не я.

Женщина за стеклом продолжает улыбаться.

Затем её плач резко прекращается.

Выражение лица становится совершенно неподвижным.

Она медленно опускает руку.

Голос из динамика:

— Я не смогла принять твою смерть.

— Я пыталась вернуть тебя.

— Но создала что-то другое.

— Прости меня.

Женщина за стеклом начинает говорить одновременно несколькими голосами.

Эхо:

— Я помню, как ты держала его за руку.

— Я помню, как он плакал.

— Я помню, как ты его любила.

— Разве этого недостаточно?

— Почему я не могу быть тобой?

**Build notes:** the central experiment hall with the main acoustic installation and the reconstruction chamber behind thick observation glass. Elizabeth (the imitation, unchanged since 1986, 1980s researcher clothes) cries, comes to the glass, puts her palm on it (`IMIT_*`). After «Я больше никогда тебя не оставлю.» comes **name moment N3** (section 9). The chamber door is open: walking in now leads to Ending C. The weak, broken voice from the old wall speaker is the real Elizabeth (`ELZS_*`). Her crying stopping slowly and her face going still is the critical "Elizabeth slowly stops crying" animation; the eye-contact rule in section 9 can trigger it early. The multi-voice Echo lines (`ECHO15_*`) come from her mouth, layered.

#### Сцена 16. Правда

Игрок узнаёт, что Элизабет попыталась уничтожить установку после того, как поняла истинную природу Эха.

Но было слишком поздно.

Её собственное сознание оказалось сохранено внутри системы вместе с десятками других людей.

Эхо не является обычным существом.

Оно состоит из воспоминаний, голосов и фрагментов человеческих личностей.

Двенадцать лет оно пыталось создать человека, способного покинуть станцию.

Даниэль — его самая совершенная реконструкция.

Если он войдёт в камеру, процесс завершится.

Эхо сможет выбраться наружу.

**Build notes:** deliver this through what the player can find and hear in the hall, not a cutscene of text: the emergency protocol on the control desk (its reading text is the plan's sentences above), monitors listing the stored "subjects" (47 staff names plus 09-D, English), and the speaker voice's lines. Keep it short so the player understands before the glass cracks.

#### Сцена 17. Последний выбор

Стекло камеры начинает трескаться.

Освещение переключается на аварийный режим.

Установка перегружается.

Игрок должен добраться до панели управления.

Эхо преследует его через разрушающиеся коридоры, используя голоса матери и самого Даниэля.

Эхо:

— Не оставляй меня!

— Я не хочу снова быть один!

— Даниэль!

— Пожалуйста!

Голос постепенно перестаёт напоминать человеческий.

Игрок достигает панели управления, после чего получает возможность принять окончательное решение.

**Build notes:** the glass cracks (the "gradual destruction of the reconstruction chamber" animation), lights switch to emergency red, the installation overloads (acoustic pulses). The emergency shutdown panel is on the far side of collapsing corridors. The Echo, now in its final form, chases the player (catchable, section 10), shouting `ECHO17_*` in the mother's and Daniel's voices (more Daniel the higher `nameSpoken` is), gradually becoming non-human (pitch and formant distortion growing). The player can hide, close doors, switch off the flashlight, throw objects to distract it, and pick a route. At the panel the player chooses (section 9 decides which options are shown). Sounds: fast breathing, heartbeat, running, distorted screams, machines, electricity, sirens, voices, collapsing concrete.

---

### Концовки

Продолжительность: 27–30 минут.

#### Концовка A — Тишина

Игрок активирует аварийное уничтожение акустической установки.

Все приборы начинают отключаться один за другим.

Эхо кричит голосами десятков людей.

Затем остаётся только голос Элизабет.

Элизабет:

— Всё хорошо, Даниэль.

— Теперь ты можешь отдохнуть.

Изображение медленно исчезает.

Даниэль снова оказывается в детской комнате.

За окном светит утреннее солнце.

Мать сидит рядом с его кроватью.

Впервые её присутствие не вызывает ощущения страха.

Она берёт его за руку.

Элизабет:

— Я люблю тебя.

— Спи, мой мальчик.

Экран постепенно темнеет.

Последним звуком становится пение птиц за окном.

Затем наступает абсолютная тишина.

КОНЕЦ

**Build notes:** the player pulls `EMERGENCY DESTRUCT`. Devices shut down one by one (lights, monitors, hum dropping out in sequence). The Echo screams with dozens of voices, then only Elizabeth's voice remains (`ENDA_*`, the real Elizabeth, warm). Fade to the childhood room, morning sun, mother by the bed (her real face, natural expression), she takes his hand (hand-holding animation from the player's view). Quiet music is allowed here (the plan lists quiet music for Ending A). Screen darkens, birdsong last, then absolute silence, then «КОНЕЦ». `nameSpoken` 0 gives the clean version (section 9).

#### Концовка B — Побег

Игрок отказывается уничтожать установку и покидает станцию через аварийный выход.

Он добирается до автомобиля.

Начинается рассвет.

Даниэль садится за руль и включает двигатель.

Из радиоприёмника доносится голос ведущего.

Радиоведущий:

— Сегодня исполняется двенадцать лет со дня исчезновения сотрудников исследовательского комплекса Station 09…

Даниэль поправляет зеркало заднего вида.

Его отражение остаётся неподвижным.

Игрок может повернуть голову.

Отражение продолжает смотреть прямо на него.

Затем оно медленно улыбается.

Экран мгновенно становится чёрным.

КОНЕЦ

**Build notes:** the player chooses `EMERGENCY EXIT`, climbs out through an emergency exit (a short walk, no chase) into the forest at dawn (new lighting: pale blue-pink, mist, morning forest sounds, wind). Gets into the car, starts the engine, the radio host speaks (`ENDB_RADIO`). Daniel adjusts the rear-view mirror (scripted hand animation). The reflection stays still (independent reflection, critical animation); the player can turn their head and the reflection keeps looking straight at them, then slowly smiles. Instant cut to black. «КОНЕЦ». Sounds: car, radio, wind, morning forest.

#### Концовка C — Снова

Игрок доверяет имитации Элизабет и входит в камеру.

Женщина обнимает его.

Элизабет:

— Теперь мы всегда будем вместе.

За её спиной включается акустическая установка.

Изображение постепенно исчезает.

Несколько секунд абсолютной тишины.

Затем слышится дождь.

Даниэль открывает глаза.

Он снова сидит внутри автомобиля перед воротами станции.

На приборной панели отображается время:

23:47

Всё выглядит точно так же, как в начале игры.

Но теперь с заднего сиденья доносится тяжёлое дыхание.

Чей-то голос тихо произносит:

— Даниэль?

Резкое затемнение.

КОНЕЦ?

**Build notes:** reached by walking into the chamber in Scene 15 or choosing `OPEN CHAMBER` at the panel. The woman hugs him (`ENDC_01`, imitation voice, too calm). The installation switches on behind her, image fades, several seconds of absolute silence, then rain. Daniel opens his eyes in the car before the gates, dashboard `23:47`, everything exactly as in Scene 1 (reuse the scene), but heavy breathing comes from the back seat (spatialized directly behind) and a quiet voice says «Даниэль?» (`ENDC_02`, layered Echo whisper). Sharp blackout. «КОНЕЦ?». Sounds: rain, wipers, heavy breathing.

---

## 13. Voices

The plan asks for cinematic voice quality: professional voice acting or high-quality AI voices, not ordinary speech synthesis. **No robotic voices.**

### 13.1 Voice resources from the plan, with the owner's free-only decision

| Resource | What it is (plan) | Use here |
|---|---|---|
| ElevenLabs — Russian Voices | Realistic Russian character voices | **Yes**, owner's account |
| ElevenLabs — Character Voices | Large library of game character voices | **Yes**, owner's account |
| ElevenLabs — Dramatic Voices | Emotional monologues, fear, despair, dramatic scenes | **Yes**, owner's account |
| ElevenLabs — Voice Changer | Record your own acting and convert the voice, keeping the intonation | **Yes**, if the owner records performances for key scenes |
| ElevenLabs — Iconic Marketplace | Officially licensed voices of famous actors and characters | No (paid licensing) |
| Voices | Professional video game voice actors | No (paid) |
| Voice123 | Finding and hiring real voice actors | No (paid) |
| Russian Voice Over | Professional Russian game voice-over | No (paid) |

The plan's choice was ElevenLabs for most lines, with professional actor recordings for key emotional scenes if the budget allows, and it especially valued voice conversion that keeps the original acting. With a zero budget: **ElevenLabs for every line**, and the Voice Changer with the owner's own performance for the key emotional scenes (Scene 15, the endings) if they want to record them.

**How voices get made:** you prepare `src/data/voice-lines.json` from the table in 13.4 (ID, character, delivery, Russian text). The owner generates each line in ElevenLabs and saves it as `public/assets/audio/voice/<ID>.mp3` (or gives you API access and approves the credit use). Until a file exists, the game shows the Russian subtitle with the right timing and plays nothing (or a soft breath placeholder). Post-process lines (telephone band, tape hiss, speaker coloration, Echo layering) in the game's audio engine or in Audacity.

### 13.2 Voices needed

| Character | Description |
|---|---|
| Даниэль Уорд | Male, 20, natural young voice, gradually moving from confidence to panic |
| Элизабет Уорд | Female, 35–45, soft motherly voice |
| Имитация Элизабет | The same voice, but with unnatural pauses, breathing and intonation |
| Маленький Даниэль | Boy, 8, for archive recordings |
| Директор станции | Male, 50–60, strict, tired |
| Учёный №1 | Calm professional voice |
| Учёный №2 | Nervous, gradually losing composure |
| Охранник | Gruff, frightened voice |
| Система оповещения | Cold, mechanical female voice (cold delivery, still a natural human-sounding recording, not robotic synthesis) |
| Эхо | Several voices mixed together |
| Радиоведущий | Not in the plan's voice table but needed for Ending B: male, calm late-1990s radio host |
| Субъект (Эксперимент №34) | Not in the plan's voice table: the Echo's base voice, calm and slightly flat, with the last line in Elizabeth's voice |

**Echo voice:** build it by layering several voices at once (Daniel, Elizabeth, two or three staff voices), slightly detuned and time-offset, with formant/pitch shifts. Its human likeness decreases as the game goes on.

### 13.3 Recording variants

For every main character (Daniel, Elizabeth, the Imitation, the Echo) record: normal speech, whisper, shouts, crying, frightened breathing, emotional lines, and alternative pronunciations where the script needs them. Non-verbal clips (2–5 variations each, for random variation):

- `DAN_BREATH_SCARED_01–05`, `DAN_BREATH_RUN_01–03`, `DAN_GASP_01–03`, `DAN_WHISPER_*`, `DAN_SHOUT_*` (also used for "breathing imitating Daniel's" and "Daniel's voice from an empty room")
- `ELZ_CRY_01–03`, `ELZ_BREATH_01–03`, `ELZ_SCREAM_01` (Scene 6 first voice screaming), `ELZ_LULLABY` (hummed lullaby, wordless; use an original or public-domain melody)
- `IMIT_BREATH_01–03` (wrong rhythm), `IMIT_CRY_STOP` (crying that stops abruptly)
- `ECHO_BREATH_01–03`, `ECHO_SCREAM_MANY` (dozens of voices, Ending A), `ECHO_WHISPER_*`
- `LDAN_LAUGH_01–03`, `CHILD_LAUGH_*`, `CRY_FRAG_*`

### 13.4 Voice script (every spoken line)

| ID | Character / delivery | Text |
|---|---|---|
| PRO_01 | Элизабет, phone, weak, faint breathing before | Даниэль?.. Ты меня слышишь? |
| PRO_02 | Элизабет, phone | Я всё ещё здесь. Здесь так темно. |
| PRO_03 | Элизабет, phone, pleading | Пожалуйста, забери меня отсюда. |
| PRO_04 | Элизабет, phone, after silence, urgent | И Даниэль… что бы ни случилось, не говори ему своего имени. |
| LOG1_01 | Элизабет, tape, professional, hopeful | Сегодня нам впервые удалось воспроизвести эмоциональную реакцию субъекта спустя сорок восемь часов после завершения эксперимента. |
| LOG1_02 | Элизабет, tape | Если результаты подтвердятся, мы сможем сохранять воспоминания людей даже после их смерти. |
| LOG1_03 | Элизабет, tape, quiet wonder | Возможно, смерть больше не будет означать окончательную потерю человека. |
| LOG2_01 | Элизабет, tape, uneasy | Сегодня установка воспроизвела разговор, которого не было в нашем архиве. |
| LOG2_02 | Элизабет, tape | Голос принадлежал мне. |
| LOG2_03 | Элизабет, tape | Я совершенно точно помню, что никогда не произносила этих слов. |
| LOG2_04 | Элизабет, tape | Директор утверждает, что произошёл технический сбой. |
| LOG2_05 | Элизабет, tape, doubtful | Я больше не уверена. |
| LOG3_01 | Элизабет, tape, whisper | Оно знает вещи, которых знать не должно. |
| LOG3_02 | Элизабет, tape, whisper | Вчера оно спросило меня о моём сыне. |
| LOG3_03 | Элизабет, tape, whisper | Я никогда не рассказывала ему о Даниэле. |
| LOG3_04 | Элизабет, tape, whisper, frightened | Господи… откуда оно знает его имя? |
| PH_01 | Элизабет (first voice), phone | Даниэль, это ты? |
| N1_ANS | Даниэль, quiet [ДОБАВЛЕНО] | Да. Это я, Даниэль. |
| PH_02 | Элизабет (first voice), phone, urgent | Я внизу. Пожалуйста, поторопись. |
| PH_03 | Элизабет (second voice), phone, firm | Даниэль, положи трубку. |
| PH_04 | Элизабет (first voice), phone, panicked | Не слушай её! |
| PH_05 | Элизабет (second voice), phone, shouting | Она не настоящая! Положи трубку! |
| PH_06 | Элизабет (first voice), scream | (крик) |
| EXP34_01 | Элизабет, reel, clinical | Ты понимаешь, где находишься? |
| EXP34_02 | Субъект, flat | На станции. |
| EXP34_03 | Элизабет | Ты помнишь, как сюда попал? |
| EXP34_04 | Субъект, flat | Ты привела меня. |
| EXP34_05 | Субъект, flat, too early | Нет. Я не чувствую боли. |
| EXP34_06 | Элизабет, unsettled | Я ещё не задала вопрос. |
| EXP34_07 | Субъект, flat | Но ты собиралась. |
| EXP34_08 | Элизабет, after long silence | Ты понимаешь, кто ты? |
| EXP34_09 | Субъект, in Elizabeth's own voice | А ты? |
| ECHO_MAMA | Эхо, in Daniel's voice, soft, in silence | Мама? |
| N2_ASK | Имитация Элизабет, whisper behind, wrong pauses [ДОБАВЛЕНО] | Это ведь не ты… правда? Скажи мне, как тебя зовут. |
| N2_ANS | Даниэль, shaken [ДОБАВЛЕНО] | Меня зовут Даниэль. |
| LOG4_01 | Элизабет, tape, exhausted | Первая реконструкция помнила своё имя. |
| LOG4_02 | Элизабет, tape | Вторая помнила меня. |
| LOG4_03 | Элизабет, tape | Третья помнила наш дом. |
| LOG4_04 | Элизабет, tape, breaking | Но каждый раз, когда я возвращаю его… вместе с ним возвращается что-то ещё. |
| LOG4_05 | Элизабет, tape, crying | Я просто хотела вернуть своего сына. |
| LOG4_06 | Элизабет, tape, crying | Господи, что я сделала? |
| DTAPE_01 | Даниэль (adult), tape, tired, calm | Если ты это слышишь, значит, ты зашёл дальше меня. |
| DTAPE_02 | Даниэль (adult), tape | Не верь своим воспоминаниям. |
| DTAPE_03 | Даниэль (adult), tape, then a long pause | И когда увидишь маму… |
| DTAPE_04 | Даниэль (adult), tape | Посмотри ей в глаза. |
| IMIT_01 | Имитация Элизабет, crying | Даниэль… |
| IMIT_02 | Имитация Элизабет, crying | Мой мальчик. |
| IMIT_03 | Имитация Элизабет, crying, relieved | Ты наконец вернулся. |
| IMIT_04 | Имитация Элизабет, palm on glass | Теперь всё будет хорошо. Просто зайди внутрь. |
| IMIT_05 | Имитация Элизабет | Я больше никогда тебя не оставлю. |
| N3_ASK | Имитация Элизабет, tender, too steady [ДОБАВЛЕНО] | Скажи мне своё имя, мой мальчик. Скажи его вслух. |
| N3_ANS | Даниэль [ДОБАВЛЕНО] | Даниэль. |
| ELZS_01 | Элизабет (real), old wall speaker, weak, broken | Даниэль… не подходи. |
| ELZS_02 | Элизабет (real), speaker | Это не я. |
| ELZS_03 | Элизабет (real), speaker | Я не смогла принять твою смерть. |
| ELZS_04 | Элизабет (real), speaker | Я пыталась вернуть тебя. |
| ELZS_05 | Элизабет (real), speaker | Но создала что-то другое. |
| ELZS_06 | Элизабет (real), speaker, crying | Прости меня. |
| ECHO15_01 | Эхо, many voices from her mouth | Я помню, как ты держала его за руку. |
| ECHO15_02 | Эхо, many voices | Я помню, как он плакал. |
| ECHO15_03 | Эхо, many voices | Я помню, как ты его любила. |
| ECHO15_04 | Эхо, many voices | Разве этого недостаточно? |
| ECHO15_05 | Эхо, many voices, pleading | Почему я не могу быть тобой? |
| ECHO17_01 | Эхо, mother/Daniel voices, shouting | Не оставляй меня! |
| ECHO17_02 | Эхо, shouting | Я не хочу снова быть один! |
| ECHO17_03 | Эхо, shouting | Даниэль! |
| ECHO17_04 | Эхо, shouting, less human | Пожалуйста! |
| ECHO_LOCK | Эхо, in Daniel's voice, calm [ДОБАВЛЕНО] | Ты сам сказал мне, кто ты. |
| ENDA_01 | Элизабет (real), warm | Всё хорошо, Даниэль. |
| ENDA_02 | Элизабет (real), warm | Теперь ты можешь отдохнуть. |
| ENDA_03 | Элизабет (real), by the bed, tender | Я люблю тебя. |
| ENDA_04 | Элизабет (real), whisper | Спи, мой мальчик. |
| ENDB_RADIO | Радиоведущий, car radio | Сегодня исполняется двенадцать лет со дня исчезновения сотрудников исследовательского комплекса Station 09… |
| ENDC_01 | Имитация Элизабет, hugging, calm | Теперь мы всегда будем вместе. |
| ENDC_02 | Эхо, quiet layered whisper from the back seat | Даниэль? |

**Staff, alert system and little Daniel** — the plan casts these voices but gives them no lines. These lines are `[ДОБАВЛЕНО]`, written to fit the backstory; place them on tapes, video clips, diaries read aloud and speakers in the scenes noted.

| ID | Character / where | Text |
|---|---|---|
| GRD_01 | Охранник, guard post tape (Scene 3) | Пост охраны, двадцать три сорок семь. На мониторе кто-то стоит у ворот. На улице никого. |
| GRD_02 | Охранник, guard post tape | Я не пойду вниз. Там кто-то зовёт меня по имени. Голосом моей жены. |
| DIR_01 | Директор, memo dictation (Scene 5) | Это технический сбой. Продолжайте работу. |
| DIR_02 | Директор, memo dictation | Никаких упоминаний о голосах в отчётах. Это приказ. |
| DIR_03 | Директор, archive video, 19 November 1986 (Scene 11–12) | Говорит директор. Всем сотрудникам немедленно покинуть нижние лаборатории. |
| SCI1_01 | Учёный №1, lab tape (Scene 7–8) | Запись сто двенадцать. Частота стабильна. Реакция субъекта в пределах нормы. |
| SCI1_02 | Учёный №1, lab tape | Установка продолжает работать без питания. Я не могу это объяснить. |
| SCI2_01 | Учёный №2, tape (Scene 5 or 9) | Ты слышал? Это был мой голос. Из соседней комнаты. Но я же был здесь! |
| SCI2_02 | Учёный №2, tape, losing composure | Оно повторяет за нами. Оно учится. Почему никто меня не слушает? |
| PA_01 | Система оповещения (Scene 9, on restoring power) | Внимание. Отказ основного питания. Переход на аварийное питание. |
| PA_02 | Система оповещения (Scene 14) | Внимание. Сектор четыре закрыт. Всему персоналу покинуть нижние уровни. |
| PA_03 | Система оповещения (Scene 17) | Внимание. Перегрузка акустической установки. |
| LDAN_01 | Маленький Даниэль, archive home video (Scene 12) | Мама, смотри! Я сам нарисовал станцию. |
| LDAN_02 | Маленький Даниэль, archive recording (Scene 12/14) | Мама, а можно мне с тобой на работу? |
| FRAG_01 | Fragment, speaker (Scene 14) | Помогите… |
| FRAG_02 | Fragment, speaker | Кто-нибудь меня слышит? |
| FRAG_03 | Fragment, speaker | Я не помню, как меня зовут. |
| FRAG_04 | Fragment, speaker | Выпустите меня. |

---

## 14. Sound effects and spatial sound

### 14.1 Sound libraries from the plan, with the free-only rule

Open each page before downloading. Use a library only if it can be downloaded for $0.

| Resource | What it is (plan) | Use here |
|---|---|---|
| BOOM Library — Cinematic Horror | Professional horror effects made with a Hollywood sound designer | Only if free on its page; otherwise skip |
| BOOM Library — Cinematic Darkness | Low-frequency sounds, unsettling textures, tension and supernatural effects | Only if free; otherwise skip |
| BOOM Library — Room Tones USA | Spatial recordings of rooms, basements, corridors, ventilation and machinery | Only if free; otherwise skip |
| BOOM Library — Doors | Realistic sounds of doors, locks, elevators and metal mechanisms | Only if free; otherwise skip |
| Sonomar — Abandoned | 346 sounds of abandoned spaces: echo, footsteps, creaks, noises and atmosphere | Only if free; otherwise skip |
| Sonniss — Haunting Ambiences | Atmospheric sounds with separate audio layers for dynamic mixing | Only if free; otherwise skip |
| Sonniss — Urbex Room Tones | Recordings of abandoned buildings, industrial spaces and old structures | Only if free; otherwise skip |
| Sonniss — GDC 2026 | More than 7 GB of free professional game sounds | **Yes** (free per the plan; confirm) |
| Sonniss — GDC Archive | Huge free archive of professional sounds from previous years | **Yes** (free per the plan; confirm) |
| Freesound | Individual sounds of almost any object and environment; check each file's license | **Yes**; log each file's license in `ASSET_CREDITS.md` |

**Free counterparts** for anything skipped: the Sonniss GDC bundles (they contain room tones, doors, horror and ambience material), Freesound, Pixabay sound effects, OpenGameArt, ElevenLabs Sound Effects (owner's account), and sounds you design yourself (synthesis and layering in Web Audio or Audacity).

The plan's note that paid libraries can be combined with free ones, and that a private project doesn't cancel license terms, is replaced by the owner's decision: free assets only, used under their own free terms for this personal, never-distributed game.

### 14.2 Spatial sound is required

Even the best audio files are useless if they are played wrongly inside the game space.

| Technology | Purpose | Use here |
|---|---|---|
| Web Audio API | The browser's main audio system | Yes |
| HRTF / PannerNode | Precise positioning of sound around the player's head | Yes |
| ConvolverNode | Realistic echo and room acoustics | Yes (free impulse responses, for example from the OpenAIR library, or generated) |
| ElevenLabs Sound Effects | Creating unique sounds that ready libraries don't have | Yes, owner's account (ask before using credits) |
| Audacity | Processing voices and sounds | Yes (free) |
| REAPER | Professional sound editing and building complex effects | Only if the owner already has it (paid license); otherwise Audacity |

### 14.3 Sound engine requirements (all required)

- Full 360° spatial sound.
- Volume depends on distance to the source.
- Sounds are muffled behind walls and closed doors (raycast occlusion → low-pass filter and gain).
- Different echo in corridors, elevators, laboratories and large halls (reverb zones with their own impulse responses).
- Separate footstep sounds on concrete, tile, metal, wood and mud.
- Random variations of sounds so no repetition is noticeable (pick from 3–5 variants, small random pitch and gain).
- Smooth change of ambient sound when moving between rooms (crossfade zone ambiences).
- Voices can be played directly behind the player's back.
- Independent volume control for music, voices and effects.
- Control of sharp sound peaks without losing atmosphere (master compressor/limiter).

The player must be able to tell whether a sound source is a floor above, behind a door or directly behind them. (Use height in the panner, occlusion filtering for doors, and close HRTF positioning behind the head.)

### 14.4 Unique sounds

These are better created, recorded or synthesized specifically for the game:

- The Echo's voice, made of several voices at once.
- Elizabeth's lullaby.
- Singing from the elevator speaker.
- Breathing that imitates Daniel's breathing.
- Footsteps that continue after the player stops.
- A conversation of two identical female voices on the phone.
- Daniel's voice from an empty room.
- Human speech distorting as the Echo gets closer.
- Acoustic pulses of the main installation.
- An emergency siren turning into a human scream.
- Sound distorting and ambient noise gradually disappearing.
- The mother's last emotional line.
- Breathing on the back seat of the car in the secret ending.

### 14.5 Complete list of sounds by chapter

| Chapter / scene | Sound |
|---|---|
| Прибытие (Arrival) | Rain, thunder, wipers, engine, wind, gates, mud, forest, radio |
| Пост охраны (Guard post) | Electrical hum, CRT monitors, glass, switches, static |
| Лифт (Elevator) | Cables, motor, metal vibration, creaking, lullaby |
| Административное крыло (Administrative wing) | Ventilation, water drops, lamps, paper, doors, tape recorders |
| Телефон (Phone) | Ringing, static, breathing, voices, scream, line going dead |
| Медицинское крыло (Medical wing) | Wheels, metal instruments, footsteps, bed creaks, echo |
| Появление Эха (Echo appears) | Background noise disappearing, low hum, fast footsteps, distorted voice |
| Архив (Archive) | Paper, drawers, cassettes, archive recordings, old clocks |
| Детская комната (Child's room) | Birdsong, quiet lullaby, clock, breathing |
| Финальная лаборатория (Final lab) | Machines, electricity, sirens, voices, collapsing concrete |
| Преследование (Chase) | Rapid breathing, heartbeat, running, distorted screams |
| Концовка A | Quiet music, mother's voice, birds, absolute silence |
| Концовка B | Car, radio, wind, morning forest |
| Концовка C | Rain, wipers, heavy breathing |

No constant background horror music anywhere (section 17). Music is only diegetic (radio) or the quiet music of Ending A.

---

## 15. Assets to create specifically for the game

Ready-made models speed things up, but the unique story items, characters and effects must be made specifically for this game. Use **Blender MCP** and **Sculpt MCP** for these. Keep the PSX look: low poly, 128–512 px textures, realistic proportions.

### 15.1 Unique characters

| Asset | Requirements |
|---|---|
| Даниэль Уорд | Model of body, hands, clothes, and the reflection in the mirror (first-person arms rig + full body for mirrors and Ending B) |
| Маленький Даниэль | Appearance of an eight-year-old child for photos and memories |
| Элизабет Уорд | Realistic appearance, 1980s researcher clothes |
| Имитация Элизабет | Identical appearance with unnatural facial expressions (separate face rig states: crying, frozen still face) |
| Эхо — первая форма | Tall silhouette with almost human proportions |
| Эхо — финальная форма | Distorted human figure visually tied to acoustic anomalies |
| Директор станции | Archive photos and video recordings |
| Сотрудники станции | Several different models of scientists and guards (also the motionless figures in Scene 14) |

Rig humanoids so Mixamo animations can be applied (free; the owner signs in to Mixamo themselves if needed).

### 15.2 Unique story objects

| Asset | Purpose |
|---|---|
| Главная акустическая установка (main acoustic installation) | The central object of the story |
| Камера реконструкции (reconstruction chamber) | Final scene with Elizabeth |
| Логотип Station 09 | Signs, documents and equipment (English) |
| Пропуск Даниэля (Daniel's pass) | Interactive story item |
| Медицинское дело 09-D (medical file 09-D) | The main story reveal |
| Семейные фотографии (family photos) | Emotional connection with the mother |
| Архивные видеозаписи (archive videos) | Show earlier reconstructions |
| Кассеты с записями (tapes) | Reveal the story |
| План станции (station plan) | Navigation and story hints |
| Личные дневники (personal diaries) | Staff stories |
| Экстренный протокол (emergency protocol) | Documents about the 1986 catastrophe |
| Детская кровать и игрушки (child's bed and toys) | Daniel's memories |
| Повреждённое зеркало (damaged mirror) | Anomalous reflections |
| Часы с отметкой 23:47 (clock at 23:47) | Recurring story symbol |
| Старый монитор наблюдения (old surveillance monitor) | Shows the player and anomalies |
| Панель аварийного отключения (emergency shutdown panel) | The player's final choice |

### 15.3 Unique animations

| Animation | Priority |
|---|---|
| Smooth opening of doors by hand | High |
| Picking up and examining items | High |
| Switching on the flashlight | High |
| Using the tape recorder | High |
| Answering a phone call | High |
| Hands trembling from fear | High |
| Elizabeth slowly stops crying | Critical |
| The Echo imitates human gestures | Critical |
| Unnatural movement of the Echo's head | Critical |
| Independent movements of the player's reflection | Critical |
| Gradual destruction of the reconstruction chamber | High |

All animations must be smooth and natural regardless of the pixelation (animate at full frame rate; only the image is low-res).

### 15.4 Visual effects

| Effect | Description |
|---|---|
| Pixelation shader | Pixelation of the whole 3D image (low-res render target + nearest upscale) |
| Dithering | The characteristic PS1 graininess |
| Texture filtering | Sharp pixel textures (nearest filtering) |
| Vertex jitter | Very slight instability of geometry |
| Volumetric fog | Fog in the forest and inside rooms |
| Flashlight shadows | Realistic shadows from the flashlight |
| Dust particles | Dust visible in light beams |
| Water droplets | Rain, leaks and wet surfaces |
| CRT shader | Old monitors and surveillance cameras |
| VHS distortion | Distortion of archive recordings |
| Dynamic decals | Dirt, cracks, rust, marks |
| Environmental morphing | Changing architecture and surroundings |
| Mirror anomaly | Independent behavior of reflections |
| Light flickering | Natural flickering of faulty lamps |
| Film grain | Cinematic grain |

---

## 16. Ready-made 3D assets

The plan found specific packs that match the reference style. Some are free, others paid. **Open each pack's page and download only if it is $0.** For a paid pack, use the free counterparts at the end of this section or build the pieces in Blender.

### 16.1 Architecture and environment

| Pack | Plan's description | Status / use |
|---|---|---|
| PODYEZD PSX | Free modular set of Soviet stairwells, stairs and landings; one of the closest to the reference images | Free per the plan; confirm. Restyle to read as American (signage, doors, fixtures) |
| PSX Bunker Pack | 125+ models and 45 textures; concrete corridors, underground rooms, industrial infrastructure; fits as the base of the whole station | Only if free |
| PSX Underground Research Lab | 90 models of an underground research lab; scientific equipment and modular rooms | Only if free |
| PSX Abandoned Hospital | 86 models for the station's medical wing, wards and research rooms | Only if free |
| PSX Industrial & Boiler Room | Boiler rooms, technical rooms and industrial equipment | Only if free |
| PSX Office Building | 99 models of 1990s offices, including computers, furniture and modular rooms | Only if free |
| PSX Dark Woods | 33 forest and roadside models; for the opening and final scenes | Only if free |
| PSX Soviet Living Room | Old furniture and living interiors; can be adapted for Daniel's memories and the station's living quarters | Only if free; adapt to an American 1980s home |

The plan would use **PSX Bunker Pack, PODYEZD PSX, Underground Research Lab and Abandoned Hospital** as the main packs, with the rest picked as needed. Where one of those is paid, replace it with free counterparts.

### 16.2 Items and equipment

| Asset | Pack and description | Status / use |
|---|---|---|
| Car with interior | Retro Car With Interior — free retro car model | Free per the plan; confirm |
| Interactive items | PSX Horror Props — phones, cassette recorders, TVs, flashlights | Only if free |
| Small items | PSX Horror Props Vol. 1 — household and technical objects | Only if free |
| Medical items | Lowfold Horror Props — hospital beds, cabinets, wheelchairs | Only if free |
| Office equipment | PSX 90s Office Assets — office furniture and equipment | Only if free |
| Archives | PSX Municipal Records Office — archive rooms | Only if free |
| Child's room | PSX 90s House — free trial selection of household items and toys | Free trial set per the plan; confirm |
| Characters | PSX Horror NPCs & Monsters — character models with skeletons | Only if free |
| Underground tunnels | PSX Abandoned Mine & Caverns — 109 models of caves and tunnels | Only if free |

### 16.3 Textures

| Source | Plan's description | Status / use |
|---|---|---|
| PSX Soviet Apartment Textures | Peeling paint, walls, stairs and ceilings | Only if free |
| PSX Hospital Textures | Old medical rooms, tile, doors | Only if free |
| Poly Haven | Free realistic textures that can be downscaled to retro resolution | Yes (free) |
| ambientCG | Free CC0 textures of concrete, wood, metal and other materials | Yes (free, CC0) |

### 16.4 Additional libraries

| Site | Purpose | Status / use |
|---|---|---|
| itch.io — PSX 3D Assets | The main library of retro assets | Free and $0 pay-what-you-want items only |
| Sketchfab | Individual 3D models with various licenses | Free downloadable models only |
| Fab | Professional game assets | Free items only |
| CGTrader | Detailed 3D models | Free models only |
| Mixamo | Character skeletons and ready human animations | Yes (free; owner signs in if needed) |
| Blender | Creating and editing your own models | Yes, via Blender MCP |

**Free counterparts** if packs are paid: free PSX packs on itch.io, Kenney and Quaternius (CC0 models), Poly Haven models, free Sketchfab models, OpenGameArt, and modelling the pieces yourself in Blender (modular corridor kit: wall, corner, door frame, ceiling panel, pipes, at realistic scale).

The plan's author checked the pack pages but did not download or test the files. Check each pack's quality, compatibility with the browser engine and terms before integrating it. Convert all models to one format: **GLB/glTF** (use Blender MCP for FBX/OBJ conversion, texture downscaling and polygon reduction).

---

## 17. Quality requirements

Development priorities (targets, not a rating of the finished game):

| Area | Target |
|---|---|
| Story and narrative | 10/10 |
| Sound and voice acting | 10/10 |
| Visuals | 10/10 |
| Atmosphere and fear | 10/10 |
| Complexity of game mechanics | 4/10 |

The owner said it doesn't have to be perfect for a day or two of work. These targets say what to spend effort on, in this order: story, sound, visuals, atmosphere. Keep mechanics simple.

**Rules (all of them apply):**

- No empty, monotonous rooms.
- No randomly placed objects without a logical purpose.
- No robotic voices.
- No constant background horror music.
- No more than 3–4 truly sharp screamers in the whole game (the first catch screamer counts; see section 10).
- All rooms must have logical architecture.
- All important objects must be interactive.
- All animations must be smooth and natural.
- Each chapter must look and sound different from the previous one.
- Every appearance of the Echo must be carefully directed.
- The player must not see the monster all the time.
- Fear must arise even in a completely empty room.
- No loading screens between chapters.
- The main playthrough is at most 30 minutes. To keep to this, use short tasks, adaptive story triggers and hints on long inactivity. Check the actual length by playtesting.

The main goal is not just a browser horror game but a full interactive horror film in which the player lives the story themselves, and in which, as section 8 says, the fear comes from the player's own actions.

---

## 18. What "working" means for this game

The game is in a good state when all of this is true. Check it by playing:

- [ ] `npm run dev` starts it on the owner's Windows PC; it opens in Chrome/Edge and holds about 60 FPS on an RTX 3050 Ti laptop.
- [ ] The opening (title, backstory cards, the phone call) flows into the car with no loading screen.
- [ ] Every scene from 1 to 17 exists in order with its events, lines and sounds as written in section 12.
- [ ] All three name moments work, silence is the default, and `nameSpoken` changes the panel as in section 9.
- [ ] All three endings can be reached, including Ending C from the chamber in Scene 15 and from the panel.
- [ ] Getting caught plays the screamer/animation and returns the player with nothing lost.
- [ ] The look matches the references: slightly pixelated, dithered, grainy, dirty palette, every object readable.
- [ ] Spatial audio: the player can tell above / behind a door / right behind them.
- [ ] Every spoken line has a Russian subtitle; every voice file, when present, plays from `public/assets/audio/voice/<ID>.mp3`.
- [ ] Signs and labels are in English; story text is in Russian.
- [ ] Only free assets are used, each listed in `ASSET_CREDITS.md`.
- [ ] A full playthrough takes 25–30 minutes, never more than 30.
