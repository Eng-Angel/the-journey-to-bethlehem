/**
 * Centralized media manifest for The Journey to Bethlehem.
 *
 * All media paths are defined here so components never reference
 * media paths randomly throughout the codebase. Assets are organized
 * by scene and event type.
 *
 * Per 06_AUDIO_VIDEO_EXPERIENCE.md:
 * - Videos: H.264 MP4, 1920x1080, 25fps, silent (site controls audio)
 * - Audio: MP3, 48 kHz
 * - Transitions: WebM VP9 alpha channel
 * - All assets generated for this project — no third-party rights
 *
 * The files under `public/media/` are the flattened copies of
 * `The_Journey_to_Bethlehem_Assets_v1 (2).zip`. Every path below is
 * verified to exist by `src/lib/media/__tests__/media-manifest.test.ts`.
 */

export type SceneId =
  | "opening"
  | "annunciation"
  | "journey"
  | "no_room"
  | "nativity"
  | "shepherds"
  | "wise_men"
  | "finale"
  | "loop"
  | "challenge"
  | "results";

export type MediaCategory = "video" | "audio" | "image";

export type AudioCategory = "music" | "narration" | "sfx" | "ambience";

export interface MediaAsset {
  id: string;
  type: MediaCategory;
  path: string;
  poster?: string;
  durationSeconds?: number;
  scene?: SceneId;
  category?: string;
  /** Whether this asset loops seamlessly. */
  loop?: boolean;
}

export interface SceneMediaConfig {
  video?: string;
  poster?: string;
  narration?: string;
  music?: string;
  musicLoop?: boolean;
  ambientSfx?: string;
  ambientLoop?: boolean;
}

/**
 * Scene-to-media mapping.
 * Each scene defines its intro video, poster, narration, and scene music.
 */
export const SCENE_MEDIA: Record<SceneId, SceneMediaConfig> = {
  opening: {
    video: "/media/video/intro/opening.mp4",
    poster: "/media/images/posters/v01_opening.jpg",
    narration: "/media/audio/narration/vo_01_opening.mp3",
    music: "/media/audio/music/intro/main_christmas_theme.mp3",
    musicLoop: false,
    ambientSfx: "/media/audio/sfx/winter/sfx_winter_village_ambience.mp3",
    ambientLoop: true,
  },
  annunciation: {
    video: "/media/video/scenes/annunciation.mp4",
    poster: "/media/images/posters/v02_annunciation.jpg",
    narration: "/media/audio/narration/vo_02_annunciation.mp3",
    music: "/media/audio/music/scenes/annunciation_theme.mp3",
    musicLoop: false,
    ambientSfx: "/media/audio/sfx/biblical/sfx_ancient_city_ambience.mp3",
    ambientLoop: true,
  },
  journey: {
    video: "/media/video/scenes/journey.mp4",
    poster: "/media/images/posters/v03_journey.jpg",
    narration: "/media/audio/narration/vo_03_journey.mp3",
    music: "/media/audio/music/scenes/journey_theme.mp3",
    musicLoop: false,
    ambientSfx: "/media/audio/sfx/biblical/sfx_desert_wind.mp3",
    ambientLoop: true,
  },
  no_room: {
    video: "/media/video/scenes/no_room.mp4",
    poster: "/media/images/posters/v04_no_room.jpg",
    narration: "/media/audio/narration/vo_04_no_room.mp3",
    music: "/media/audio/music/loops/winter_village_ambient.mp3",
    musicLoop: true,
    ambientSfx: "/media/audio/sfx/biblical/sfx_door_wood_open.mp3",
    ambientLoop: false,
  },
  nativity: {
    video: "/media/video/scenes/nativity.mp4",
    poster: "/media/images/posters/v05_nativity.jpg",
    narration: "/media/audio/narration/vo_05_nativity.mp3",
    music: "/media/audio/music/scenes/nativity_theme.mp3",
    musicLoop: true,
    ambientSfx: "/media/audio/sfx/winter/sfx_fireplace_crackle.mp3",
    ambientLoop: true,
  },
  shepherds: {
    video: "/media/video/scenes/shepherds.mp4",
    poster: "/media/images/posters/v06_shepherds.jpg",
    narration: "/media/audio/narration/vo_06_shepherds.mp3",
    music: "/media/audio/music/scenes/shepherds_theme.mp3",
    musicLoop: false,
    ambientSfx: "/media/audio/sfx/biblical/sfx_night_field_ambience.mp3",
    ambientLoop: true,
  },
  wise_men: {
    video: "/media/video/scenes/wise_men.mp4",
    poster: "/media/images/posters/v07_wise_men.jpg",
    narration: "/media/audio/narration/vo_07_wise_men.mp3",
    music: "/media/audio/music/scenes/wise_men_theme.mp3",
    musicLoop: false,
    ambientSfx: "/media/audio/sfx/transitions/sfx_transition_star_chime.mp3",
    ambientLoop: false,
  },
  finale: {
    video: "/media/video/intro/finale.mp4",
    poster: "/media/images/posters/v08_finale.jpg",
    narration: "/media/audio/narration/vo_08_final.mp3",
    music: "/media/audio/music/intro/main_christmas_theme.mp3",
    musicLoop: false,
    ambientSfx: undefined,
  },
  loop: {
    video: "/media/video/loops/winter_world_loop.mp4",
    poster: "/media/images/posters/v09_winter.jpg",
    narration: undefined,
    music: "/media/audio/music/loops/winter_village_ambient.mp3",
    musicLoop: true,
    ambientSfx: "/media/audio/sfx/winter/sfx_winter_village_ambience.mp3",
    ambientLoop: true,
  },
  challenge: {
    video: undefined,
    poster: undefined,
    narration: undefined,
    music: "/media/audio/music/gameplay/quiz_tension_loop.mp3",
    musicLoop: true,
    ambientSfx: undefined,
  },
  results: {
    video: undefined,
    poster: undefined,
    narration: undefined,
    music: "/media/audio/music/intro/victory_theme.mp3",
    musicLoop: false,
    ambientSfx: "/media/audio/sfx/winter/sfx_christmas_bells_soft.mp3",
    ambientLoop: false,
  },
};

/**
 * Arabic labels for each scene, used by organizer media controls.
 */
export const SCENE_LABELS: Record<SceneId, string> = {
  opening: "الافتتاحية",
  annunciation: "البشارة",
  journey: "الرحلة إلى بيت لحم",
  no_room: "لا موضع لهما",
  nativity: "الميلاد",
  shepherds: "الرعاة",
  wise_men: "المجوس",
  finale: "الختام",
  loop: "خلفية الشتاء",
  challenge: "التحدي",
  results: "النتائج",
};

/** Ordered list of scenes for selectors. */
export const SCENE_ORDER: SceneId[] = [
  "opening",
  "annunciation",
  "journey",
  "no_room",
  "nativity",
  "shepherds",
  "wise_men",
  "finale",
  "challenge",
  "results",
  "loop",
];

/**
 * Maps game stage IDs (`stages.ts`) to manifest scene IDs.
 * The stage IDs are unchanged so existing game state / persistence stays valid.
 */
export const STAGE_SCENE_MAP: Record<string, SceneId> = {
  annunciation: "annunciation",
  journey: "journey",
  "no-room": "no_room",
  nativity: "nativity",
  shepherds: "shepherds",
  "wise-men": "wise_men",
  "final-star": "finale",
};

export function getSceneIdForStage(stageId?: string | null): SceneId | null {
  if (!stageId) return null;
  return STAGE_SCENE_MAP[stageId] ?? null;
}

/**
 * Gameplay sound effects mapped to game events.
 */
export const GAME_SFX: Record<string, string> = {
  question_reveal: "/media/audio/sfx/gameplay/sfx_question_reveal.mp3",
  correct_answer: "/media/audio/sfx/gameplay/sfx_correct_answer.mp3",
  wrong_answer: "/media/audio/sfx/gameplay/sfx_wrong_answer_soft.mp3",
  points_awarded: "/media/audio/sfx/gameplay/sfx_points_awarded.mp3",
  stage_unlock: "/media/audio/sfx/gameplay/sfx_stage_unlock.mp3",
  stage_title_glow: "/media/audio/sfx/transitions/sfx_stage_title_glow.mp3",
  button_click: "/media/audio/sfx/gameplay/sfx_button_click_soft.mp3",
  team_turn: "/media/audio/sfx/gameplay/sfx_team_turn.mp3",
  countdown_tick: "/media/audio/sfx/gameplay/sfx_countdown_tick.mp3",
  countdown_final: "/media/audio/sfx/gameplay/sfx_countdown_final.mp3",
  double_points: "/media/audio/sfx/gameplay/sfx_double_points.mp3",
  mystery_box_open: "/media/audio/sfx/gameplay/sfx_mystery_box_open.mp3",
  final_reveal: "/media/audio/sfx/gameplay/sfx_final_reveal.mp3",
  victory_fanfare: "/media/audio/sfx/gameplay/sfx_victory_fanfare.mp3",
};

/**
 * Atmospheric / ambience beds and one-shot environmental effects.
 */
export const AMBIENT_SFX: Record<string, string> = {
  ancient_city: "/media/audio/sfx/biblical/sfx_ancient_city_ambience.mp3",
  desert_wind: "/media/audio/sfx/biblical/sfx_desert_wind.mp3",
  night_field: "/media/audio/sfx/biblical/sfx_night_field_ambience.mp3",
  winter_village: "/media/audio/sfx/winter/sfx_winter_village_ambience.mp3",
  fireplace_crackle: "/media/audio/sfx/winter/sfx_fireplace_crackle.mp3",
  snow_wind: "/media/audio/sfx/winter/sfx_snow_wind_soft.mp3",
  wind_gust: "/media/audio/sfx/winter/sfx_wind_gust.mp3",
  donkey_steps: "/media/audio/sfx/biblical/sfx_donkey_steps.mp3",
  footsteps_stone: "/media/audio/sfx/biblical/sfx_footsteps_stone.mp3",
  sheep_soft: "/media/audio/sfx/biblical/sfx_sheep_soft.mp3",
  door_wood_open: "/media/audio/sfx/biblical/sfx_door_wood_open.mp3",
};

/**
 * Transition / accent effects used between scenes and for stage title moments.
 */
export const TRANSITION_SFX: Record<string, string> = {
  transition_whoosh: "/media/audio/sfx/transitions/sfx_transition_whoosh.mp3",
  transition_golden_sweep:
    "/media/audio/sfx/transitions/sfx_transition_golden_sweep.mp3",
  transition_soft_fade:
    "/media/audio/sfx/transitions/sfx_transition_soft_fade.mp3",
  transition_star_chime:
    "/media/audio/sfx/transitions/sfx_transition_star_chime.mp3",
  christmas_bells: "/media/audio/sfx/winter/sfx_christmas_bells_soft.mp3",
  ice_crystal: "/media/audio/sfx/winter/sfx_ice_crystal.mp3",
  snow_sparkle: "/media/audio/sfx/winter/sfx_snow_magic_sparkle.mp3",
  soft_transition_sting: "/media/audio/music/gameplay/soft_transition_sting.mp3",
};

/** All playable sound effects, addressable by id from the audio manager. */
export const ALL_SFX: Record<string, string> = {
  ...GAME_SFX,
  ...AMBIENT_SFX,
  ...TRANSITION_SFX,
};

export type SfxId = keyof typeof GAME_SFX;

/**
 * Resolve an SFX id (or an explicit `/media/...` path) to a playable URL.
 * Returns null for unknown ids so callers can fail silently.
 */
export function resolveSfxSrc(idOrPath: string): string | null {
  if (!idOrPath) return null;
  if (idOrPath.startsWith("/media/")) return idOrPath;
  return ALL_SFX[idOrPath] ?? null;
}

/**
 * Background / scene music tracks (documented inventory).
 */
export const MUSIC_TRACKS: Record<string, string> = {
  main_christmas_theme: "/media/audio/music/intro/main_christmas_theme.mp3",
  victory_theme: "/media/audio/music/intro/victory_theme.mp3",
  winter_village_ambient:
    "/media/audio/music/loops/winter_village_ambient.mp3",
  annunciation_theme: "/media/audio/music/scenes/annunciation_theme.mp3",
  journey_theme: "/media/audio/music/scenes/journey_theme.mp3",
  nativity_theme: "/media/audio/music/scenes/nativity_theme.mp3",
  shepherds_theme: "/media/audio/music/scenes/shepherds_theme.mp3",
  wise_men_theme: "/media/audio/music/scenes/wise_men_theme.mp3",
  quiz_tension_loop: "/media/audio/music/gameplay/quiz_tension_loop.mp3",
  soft_transition_sting:
    "/media/audio/music/gameplay/soft_transition_sting.mp3",
};

/**
 * Transition videos (WebM VP9 alpha channel).
 */
export const TRANSITION_VIDEO: Record<string, string> = {
  star_glint: "/media/video/transitions/star_glint.webm",
  snow_drift: "/media/video/transitions/snow_drift.webm",
  golden_sweep: "/media/video/transitions/golden_sweep.webm",
  fade_to_black: "/media/video/transitions/fade_to_black.webm",
  star_trail: "/media/video/transitions/star_trail.webm",
  light_gate: "/media/video/transitions/light_gate.webm",
  stage_title_glow: "/media/video/transitions/stage_title_glow.webm",
};

/**
 * Themed transition overlay for each scene, chosen to match its atmosphere.
 * Rendered once at the start of a scene intro (alpha WebM, muted, non-blocking).
 */
export const SCENE_TRANSITION_VIDEO: Partial<Record<SceneId, string>> = {
  opening: TRANSITION_VIDEO.snow_drift,
  annunciation: TRANSITION_VIDEO.stage_title_glow,
  journey: TRANSITION_VIDEO.star_trail,
  no_room: TRANSITION_VIDEO.fade_to_black,
  nativity: TRANSITION_VIDEO.light_gate,
  shepherds: TRANSITION_VIDEO.star_glint,
  wise_men: TRANSITION_VIDEO.star_trail,
  finale: TRANSITION_VIDEO.golden_sweep,
  results: TRANSITION_VIDEO.golden_sweep,
};

/**
 * Default fallback poster used when a scene poster is missing.
 */
export const FALLBACK_POSTER = "/media/images/posters/v01_opening.jpg";

/**
 * Get media config for a scene. Returns fallback-safe values.
 */
export function getSceneMedia(sceneId: string): SceneMediaConfig {
  return (
    SCENE_MEDIA[sceneId as SceneId] ?? SCENE_MEDIA.opening
  );
}
