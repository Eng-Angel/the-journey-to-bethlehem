/**
 * Media preload service.
 * Per 06_AUDIO_VIDEO_EXPERIENCE.md:
 * - لا تحمّل كل الفيديوهات دفعة واحدة (don't load all videos at once)
 * - حمّل الفيديو التالي مسبقًا عند توفر مساحة ووقت
 * - استخدم poster وpreload مناسبًا
 */

import {
  SCENE_MEDIA,
  getSceneIdForStage,
  getSceneMedia,
  type SceneId,
} from "./manifest";

/** Preload a video element in the background (doesn't keep a reference). */
export function preloadVideo(src?: string): void {
  if (!src || typeof document === "undefined") return;
  try {
    const video = document.createElement("video");
    video.src = src;
    video.preload = "metadata";
    video.muted = true;
    video.load();
  } catch {
    // Video preload failed — non-fatal, game continues
  }
}

/** Preload an audio element in the background. */
export function preloadAudio(src?: string): void {
  if (!src || typeof window === "undefined") return;
  try {
    const audio = new Audio();
    audio.src = src;
    audio.preload = "metadata";
    audio.load();
  } catch {
    // Audio preload failed — non-fatal
  }
}

/** Preload the poster image for a scene. */
export function preloadImage(src?: string): void {
  if (!src || typeof window === "undefined") return;
  try {
    const image = new Image();
    image.src = src;
  } catch {
    // Image preload failed — non-fatal
  }
}

/**
 * Preload the heavy media for a single scene (video + music + narration).
 */
export function preloadSceneMedia(sceneId: SceneId): void {
  const media = SCENE_MEDIA[sceneId];
  if (!media) return;
  preloadImage(media.poster);
  preloadVideo(media.video);
  preloadAudio(media.music);
  preloadAudio(media.narration);
}

/**
 * Preload media for the next stage (not the current one).
 * Called when the organizer navigates to a new stage.
 */
export function preloadNextStage(
  currentStageId: string,
  allStageIds: string[]
): void {
  const currentIndex = allStageIds.indexOf(currentStageId);
  const nextIndex = currentIndex + 1;
  if (currentIndex < 0 || nextIndex >= allStageIds.length) return;

  const nextStageId = allStageIds[nextIndex];
  const sceneId = getSceneIdForStage(nextStageId);
  if (!sceneId) return;
  const media = getSceneMedia(sceneId);

  preloadImage(media.poster);
  preloadVideo(media.video);
  preloadAudio(media.music);
  preloadAudio(media.narration);
}
