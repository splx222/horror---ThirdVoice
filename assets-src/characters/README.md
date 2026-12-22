# Character models

The owner approved these models in December 2026 and they are in the game. The game's own copies, with smaller textures, are in `src/world/models/`; this folder keeps the full-size originals, the viewer and the Blender sources.

- `index.html`: double-click it to turn the models around, see each face and pose, and switch on "Look as in the game".
- `sheets/`: one picture sheet per character, a line-up at true relative height, and the in-game look.
- `<character>/<character>.glb`: the model itself. The `.js` file next to it is the same model packed for the viewer.
- `source/blender/<character>/`: the Blender file (textures packed inside).
- `source/pipeline/`: the Python scripts that build the characters. `source/viewer/`: the viewer's source.

| Folder | Character | Where in the game |
|---|---|---|
| `elizabeth` | Elizabeth Ward and her imitation | Scenes 15 to 17, Endings A and C |
| `echo-first-form` | The Echo, first form, 2.05 m | Scenes 7 and 9 (shadow behind the glass), scene 10 |
| `echo-final-form` | The Echo, final form | Scene 17 (the chase and the catch), Ending A |
| `scientist` | Scientist | Scene 14, living room |
| `guard` | Security guard | Scene 14, living room |
| `director` | Station director | Scene 14, kitchen; the DIRECTOR tape in scene 12 |
| `little-daniel` | Daniel at 8 | Scene 14, playroom; the HOME tape in scene 12 |
| `daniel` | Daniel at 20 | The mirror in Ending B, three tapes in scene 12, the player's own hands, arms and seated body |

Every person and the Echo's first form have six face shapes: cry, smile, frozen, talk, blink, scream. Elizabeth also has a separate `eliz_tears` mesh, to be shown only while she cries. The Echo's final form has two body shapes, waveA and waveB, that send ripples through it.

Every model stands with its feet at y = 0, faces +Z and has the same 57-bone skeleton. Textures are up to 1024 px here and 512 px or less in the game.

To rebuild: the scripts need Blender 5.3 and the free MakeHuman packs listed in `ASSET_CREDITS.md`, unpacked to `dl/<pack>/x/` next to the `pipeline` folder (named `ch` when it was built).

`arm1.py` and `arm2.py` cut the player's first-person arm (`src/world/models/daniel-arm.glb`) out of Daniel's model.
