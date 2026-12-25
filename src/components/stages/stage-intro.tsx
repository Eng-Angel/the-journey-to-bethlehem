"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { VideoPlayer } from "@/components/media/video-player";
import { TransitionOverlay } from "@/components/media/transition-overlay";
import { useAudio } from "@/components/media/audio-manager";
import {
  getSceneMedia,
  SCENE_LABELS,
  SCENE_TRANSITION_VIDEO,
  type SceneId,
} from "@/lib/media/manifest";
import { StarMotif } from "@/components/ui/star-motif";
import type { Stage } from "@/features/game/types";

interface StageIntroProps {
  sceneId: SceneId;
  /** Stage whose title/description is overlaid (optional for non-stage scenes). */
  stage?: Stage;
  onSkip: () => void;
  onComplete: () => void;
  onError?: () => void;
  playing: boolean;
  /** Show the on-screen skip button (hidden on the audience projector). */
  showControls?: boolean;
}

/**
 * Stage Intro — fullscreen cinematic video for a scene, with voice-over
 * narration, scene music and ambience from the central AudioManager.
 * Playback is driven by the display; the organizer controls it remotely
 * through the media control channel (play / replay / skip).
 */
export function StageIntro({
  sceneId,
  stage,
  onSkip,
  onComplete,
  onError,
  playing,
  showControls = true,
}: StageIntroProps) {
  const { playSceneAudio } = useAudio();
  const sceneMedia = getSceneMedia(sceneId);
  const hasVideo = Boolean(sceneMedia.video);

  // Start scene audio whenever the intro appears or is replayed (remounted).
  useEffect(() => {
    if (playing && hasVideo) {
      playSceneAudio(sceneId, { fadeMs: 700 });
    }
  }, [playing, hasVideo, sceneId, playSceneAudio]);

  // No video for this scene (e.g. challenge / results): let the display
  // decide and never leave a blank screen.
  useEffect(() => {
    if (!hasVideo) onError?.();
  }, [hasVideo, onError]);

  const handleVideoEnded = () => {
    if (stage) {
      // Natural end: keep the scene music going, then continue.
      onComplete();
    } else {
      onComplete();
    }
  };

  const title = stage?.titleAr ?? SCENE_LABELS[sceneId];
  const description = stage?.description;
  const reference = stage?.bibleReference;

  return (
    <div className="relative w-full h-screen bg-midnight-navy overflow-hidden">
      {/* Snow layer */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        aria-hidden="true"
      >
        {[...Array(40)].map((_, i) => (
          <div
            key={i}
            className="snowflake snow-animation"
            style={{
              left: `${(i * 17) % 100}%`,
              width: "3px",
              height: "3px",
              animationDuration: `${6 + (i % 10) * 0.5}s`,
              animationDelay: `${(i % 12) * 1}s`,
              opacity: 0.4,
            }}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          key={`stage-intro-${sceneId}`}
          className="absolute inset-0 z-10 flex flex-col"
        >
          {sceneMedia.video ? (
            <VideoPlayer
              src={sceneMedia.video}
              poster={sceneMedia.poster}
              playing={playing}
              loop={sceneId === "loop"}
              showEndedOverlay={false}
              onEnded={handleVideoEnded}
              onError={() => onError?.()}
              onSkip={onSkip}
            />
          ) : (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={
                sceneMedia.poster
                  ? { backgroundImage: `url(${sceneMedia.poster})` }
                  : undefined
              }
            />
          )}

          {/* Themed stage-transition overlay (alpha WebM, plays once) */}
          <TransitionOverlay
            key={`transition-${sceneId}`}
            src={SCENE_TRANSITION_VIDEO[sceneId]}
            className="z-[15]"
          />

          {/* Title overlay — cinematic bottom vignette with gold plaque treatment */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-midnight via-midnight/75 to-transparent px-6 pb-8 pt-28 md:pb-12 md:pt-36">
            <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 text-center">
              <StarMotif className="h-10 w-10 md:h-12 md:w-12" />
              <motion.h2
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6 }}
                className="text-shadow-deep font-display text-4xl font-extrabold leading-tight text-gold-gradient md:text-6xl xl:text-7xl"
              >
                {title}
              </motion.h2>
              <div className="gold-divider w-56 md:w-72" aria-hidden="true" />
              {description ? (
                <motion.p
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="max-w-3xl font-body text-lg font-semibold text-candlelight md:text-2xl"
                >
                  {description}
                </motion.p>
              ) : null}
              {reference ? (
                <motion.span
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="inline-flex items-center rounded-full border border-warm-gold/50 bg-midnight/60 px-4 py-1 font-display text-sm font-bold text-warm-gold"
                >
                  {reference}
                </motion.span>
              ) : null}
            </div>
          </div>

          {/* Optional on-screen skip button */}
          {showControls && (
            <div className="absolute top-8 right-8 z-20 pointer-events-auto">
              <button
                onClick={onSkip}
                className="bg-warm-gold/90 text-midnight-navy px-6 py-3 rounded-full font-bold text-lg hover:bg-warm-gold transition skip-btn"
                aria-label="تخطي المقدمة"
              >
                تخطي
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
