/**
 * Stage definitions — 7 stations of the Nativity story.
 * Per 04_GAMEPLAY_AND_RULES.md and 05_CONTENT_AND_QUESTION_SYSTEM.md.
 * Content is separate from display components for easy editing.
 *
 * Media paths are resolved from the centralized manifest via the stage-to-scene
 * map, so stage definitions never hardcode asset paths.
 */

import type { Stage } from "@/features/game/types";
import {
  getSceneIdForStage,
  getSceneMedia,
} from "@/lib/media/manifest";

function stageMedia(stageId: string): {
  introVideo?: string;
  musicTrack?: string;
} {
  const sceneId = getSceneIdForStage(stageId);
  if (!sceneId) return {};
  const media = getSceneMedia(sceneId);
  return { introVideo: media.video, musicTrack: media.music };
}

export const STAGES: Stage[] = [
  {
    id: "annunciation",
    title: "The Annunciation",
    titleAr: "البشارة",
    description: "بشارة الملاك للعذراء مريم بالمسيح",
    order: 1,
    bibleReference: "لوقا 1: 26–38",
    ...stageMedia("annunciation"),
    challenges: [],
    isLocked: false,
  },
  {
    id: "journey",
    title: "The Journey",
    titleAr: "الرحلة",
    description: "رحلة يوسف ومريم إلى بيت لحم",
    order: 2,
    bibleReference: "لوقا 2: 1–5",
    ...stageMedia("journey"),
    challenges: [],
    isLocked: true,
  },
  {
    id: "no-room",
    title: "No Room",
    titleAr: "لا موضع لهما",
    description: "ظروف الميلاد والمذود",
    order: 3,
    bibleReference: "لوقا 2: 6–7",
    ...stageMedia("no-room"),
    challenges: [],
    isLocked: true,
  },
  {
    id: "nativity",
    title: "The Holy Night",
    titleAr: "ليلة الميلاد",
    description: "ميلاد السيد المسيح",
    order: 4,
    bibleReference: "لوقا 2: 6–7",
    ...stageMedia("nativity"),
    challenges: [],
    isLocked: true,
  },
  {
    id: "shepherds",
    title: "The Shepherds",
    titleAr: "الرعاة",
    description: "بشارة الملاك للرعاة",
    order: 5,
    bibleReference: "لوقا 2: 8–20",
    ...stageMedia("shepherds"),
    challenges: [],
    isLocked: true,
  },
  {
    id: "wise-men",
    title: "The Wise Men",
    titleAr: "المجوس",
    description: "زيارة المجوس",
    order: 6,
    bibleReference: "متى 2: 1–12",
    ...stageMedia("wise-men"),
    challenges: [],
    isLocked: true,
  },
  {
    id: "final-star",
    title: "The Final Star",
    titleAr: "النجمة الأخيرة",
    description: "تحدٍ جامع ومراجعة الرحلة",
    order: 7,
    bibleReference: "أسئلة من كل المراحل",
    ...stageMedia("final-star"),
    challenges: [],
    isLocked: true,
  },
];

export const STAGE_IDS = STAGES.map((s) => s.id);

export const STAGE_BY_ID: Record<string, Stage> = Object.fromEntries(
  STAGES.map((s) => [s.id, s])
);
