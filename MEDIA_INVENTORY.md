# Media Inventory & Integration — The Journey to Bethlehem

All assets from `The_Journey_to_Bethlehem_Assets_v1 (2).zip` are extracted under
`public/media/`. Paths are centralized in `src/lib/media/manifest.ts`; a test
(`src/lib/media/__tests__/media-manifest.test.ts`) guarantees that every path
referenced by the manifest exists and that no bundled media file is unreferenced.

## Scene media (videos, posters, narration, music, ambience)

| Scene | Game stage | Video (20s) | Poster | Narration | Music | Ambience |
|---|---|---|---|---|---|---|
| opening | Landing `/` and `/display` setup screen | `video/intro/opening.mp4` | `v01_opening.jpg` | `vo_01_opening.mp3` | `music/intro/main_christmas_theme.mp3` | `sfx_winter_village_ambience.mp3` (loop) |
| annunciation | البشارة | `video/scenes/annunciation.mp4` | `v02_annunciation.jpg` | `vo_02_annunciation.mp3` | `music/scenes/annunciation_theme.mp3` | `sfx_ancient_city_ambience.mp3` (loop) |
| journey | الرحلة | `video/scenes/journey.mp4` | `v03_journey.jpg` | `vo_03_journey.mp3` | `music/scenes/journey_theme.mp3` | `sfx_desert_wind.mp3` (loop) |
| no_room | لا موضع لهما | `video/scenes/no_room.mp4` | `v04_no_room.jpg` | `vo_04_no_room.mp3` | `music/loops/winter_village_ambient.mp3` | `sfx_door_wood_open.mp3` |
| nativity | ليلة الميلاد | `video/scenes/nativity.mp4` | `v05_nativity.jpg` | `vo_05_nativity.mp3` | `music/scenes/nativity_theme.mp3` | `sfx_fireplace_crackle.mp3` (loop) |
| shepherds | الرعاة | `video/scenes/shepherds.mp4` | `v06_shepherds.jpg` | `vo_06_shepherds.mp3` | `music/scenes/shepherds_theme.mp3` | `sfx_night_field_ambience.mp3` (loop) |
| wise_men | المجوس | `video/scenes/wise_men.mp4` | `v07_wise_men.jpg` | `vo_07_wise_men.mp3` | `music/scenes/wise_men_theme.mp3` | `sfx_transition_star_chime.mp3` |
| finale | النجمة الأخيرة / الختام | `video/intro/finale.mp4` | `v08_finale.jpg` | `vo_08_final.mp3` | `music/intro/main_christmas_theme.mp3` | — |
| loop | `/display` waiting, landing backdrop | `video/loops/winter_world_loop.mp4` | `v09_winter.jpg` | — | `music/loops/winter_village_ambient.mp3` | `sfx_winter_village_ambience.mp3` |
| challenge | Every question | — | — | — | `music/gameplay/quiz_tension_loop.mp3` (loop) | — |
| results | Victory / `/results` | — | finale poster/video backdrop | — | `music/intro/victory_theme.mp3` | `sfx_christmas_bells_soft.mp3` |

Where playback happens:

- **Opening / landing (`/`)**: `opening.mp4` backdrop (poster fallback),
  full opening scene audio (narration + main theme + winter ambience) starts
  after the first user gesture with a replay-opening button, sound mute/unmute
  button, click SFX.
- **`/display` setup screen**: automatic fullscreen opening cinematic
  (`opening.mp4` + `vo_01_opening.mp3` + main theme + winter ambience) before
  the organizer starts the game; replay/skip via organizer controls.
- **`/display`**: automatic fullscreen scene intro (video + narration + music +
  ambience) when a stage starts; themed transition overlay; challenge music +
  question reveal cue; countdown ticks for the last 5 seconds and a final cue;
  victory theme + victory fanfare when the game finishes.
- **`/results`**: finale video/poster backdrop, victory theme, victory fanfare,
  replay button restarts both.
- **`/map`**: local journey poster background (no external URLs).

## Sound effects (32 files, all in manifest)

- Gameplay: `correct_answer`, `wrong_answer` (sent from organizer to display),
  `question_reveal`, `countdown_tick`, `countdown_final`, `button_click`
  (organizer/landing clicks), `double_points`, `mystery_box_open`,
  `stage_unlock` (power-up activation), `victory_fanfare`, plus `points_awarded`,
  `team_turn`, `final_reveal`, `stage_title_glow` available in `GAME_SFX`.
- Transitions: `soft_transition_sting` (played when a scene intro ends
  naturally), `transition_whoosh`, `transition_golden_sweep`,
  `transition_soft_fade`, `transition_star_chime`, `christmas_bells`,
  `ice_crystal`, `snow_sparkle`.
- Ambience/environment: `ancient_city`, `desert_wind`, `night_field`,
  `winter_village`, `fireplace_crackle`, `snow_wind`, `wind_gust`,
  `donkey_steps`, `footsteps_stone`, `sheep_soft`, `door_wood_open`.

## Transition videos (7 WebM VP9 alpha files)

All seven are played as muted, one-shot overlays through `TransitionOverlay`
using the scene-to-transition map `SCENE_TRANSITION_VIDEO`:
`opening → snow_drift`, `annunciation → stage_title_glow`,
`journey → star_trail`, `no_room → fade_to_black`, `nativity → light_gate`,
`shepherds → star_glint`, `wise_men → star_trail`, `finale/results → golden_sweep`.
A missing or undecodable clip is silently removed and never blocks the game.

## Additional technical notes

- A fresh launch now creates a default game session in the organizer/display
  tabs, so the app is usable immediately (previously every page stayed on the
  loading text until a session already existed in localStorage).
- Organizer media commands, audio settings and SFX events travel through
  `jtb:mediaControl`; gameplay state stays in `jtb:gameSession`.

## Archive items not shipped under `public/media`

- Voice-over script Markdown files (`02_Voice_Over/Scripts/`) — documentation
  only, not required at runtime.
- `production_manifest.json`, `ASSET_CREDITS.csv`, `CREDITS.md`,
  `MISSING_ASSETS.md` — documentation from the asset pack.
- Lossless WAV masters — not present in the archive (MP3 copies are used, as
  documented by the pack's `MISSING_ASSETS.md`).
