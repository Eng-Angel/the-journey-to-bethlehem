"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

interface VideoPlayerProps {
  src: string;
  poster?: string;
  playing: boolean;
  loop?: boolean;
  onEnded?: () => void;
  onError?: () => void;
  onSkip?: () => void;
  onReplay?: () => void;
  /** Show the built-in skip button on the poster/loading state. */
  showSkipButton?: boolean;
  /** Show the replay/continue overlay when the video ends (disabled for loops). */
  showEndedOverlay?: boolean;
  className?: string;
}

type PlaybackStatus = "loading" | "ready" | "error" | "ended";

/**
 * VideoPlayer — fullscreen-capable video with poster, loading indicator,
 * error fallback, skip, replay, and ended callback. Per
 * 06_AUDIO_VIDEO_EXPERIENCE.md: never lets a media failure disable the game.
 * Videos are silent; the central AudioManager owns all sound.
 */
export function VideoPlayer({
  src,
  poster,
  playing,
  loop = false,
  onEnded,
  onError,
  onSkip,
  onReplay,
  showSkipButton = false,
  showEndedOverlay = true,
  className = "",
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<PlaybackStatus>("loading");
  const [previousSrc, setPreviousSrc] = useState(src);

  // Reset state whenever the source changes (e.g. replay / next scene).
  // Adjusting state during render is the React-recommended pattern here and
  // avoids an extra effect-driven render cycle.
  if (previousSrc !== src) {
    setPreviousSrc(src);
    setStatus("loading");
  }

  const handleLoaded = useCallback(() => {
    setStatus((prev) => (prev === "error" ? prev : "ready"));
  }, []);

  const handleError = useCallback(() => {
    setStatus("error");
    onError?.();
  }, [onError]);

  const handleEnded = useCallback(() => {
    if (loop) return;
    setStatus("ended");
    onEnded?.();
  }, [loop, onEnded]);

  // Play / pause control
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (playing && status !== "error") {
      try {
        const result = video.play();
        if (result && typeof result.catch === "function") {
          result.catch(() => {
            // Autoplay blocked: the poster stays visible and skip still works.
          });
        }
      } catch {
        // ignore
      }
    } else {
      try {
        video.pause();
      } catch {
        // ignore
      }
    }
  }, [playing, status, src]);

  const handleRetry = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setStatus("loading");
    try {
      video.load();
      const result = video.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch {
      setStatus("error");
    }
  }, []);

  const handleReplay = useCallback(() => {
    const video = videoRef.current;
    setStatus("ready");
    if (video) {
      try {
        video.currentTime = 0;
        const result = video.play();
        if (result && typeof result.catch === "function") result.catch(() => {});
      } catch {
        // ignore
      }
    }
    onReplay?.();
  }, [onReplay]);

  const showPoster = status === "loading" || status === "ended";

  return (
    <div
      className={`relative w-full h-full bg-midnight-navy overflow-hidden ${className}`}
    >
      {/* Poster behind the video while loading / after ending */}
      {showPoster && poster ? (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${poster})` }}
          aria-hidden="true"
        />
      ) : null}

      {/* Loading indicator */}
      {status === "loading" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-midnight-navy/60">
          <div
            className="w-12 h-12 rounded-full border-2 border-warm-gold/30 border-t-warm-gold animate-spin"
            aria-hidden="true"
          />
          <p className="mt-4 text-candlelight text-sm">جاري تحميل المشهد...</p>
          {showSkipButton && onSkip && (
            <button
              onClick={onSkip}
              className="mt-6 bg-warm-gold/90 text-midnight-navy px-6 py-2.5 rounded-full font-bold hover:bg-warm-gold transition"
              aria-label="تخطي المقدمة"
            >
              تخطي
            </button>
          )}
        </div>
      )}

      {/* Error fallback — poster + continue button, game stays playable */}
      {status === "error" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-snow-white bg-midnight-navy px-6">
          <div className="text-warm-gold text-4xl mb-4" aria-hidden="true">
            ⚠
          </div>
          <p className="text-lg mb-6 text-center max-w-md">
            تعذر تشغيل هذا المشهد. يمكن متابعة المسابقة دون الفيديو.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={handleRetry}
              className="bg-deep-blue border border-snow-white/30 text-snow-white px-6 py-3 rounded-full font-bold hover:bg-deep-blue/80 transition"
              aria-label="إعادة المحاولة"
            >
              إعادة المحاولة
            </button>
            <button
              onClick={onSkip}
              className="bg-warm-gold text-midnight-navy px-8 py-3 rounded-full font-bold hover:bg-warm-gold/90 transition"
              aria-label="متابعة بدون فيديو"
            >
              متابعة بدون فيديو
            </button>
          </div>
        </div>
      )}

      {/* Video element — muted/silent, correct 16:9 aspect is preserved */}
      <video
        key={src}
        ref={videoRef}
        src={src}
        className="relative z-[1] w-full h-full object-contain bg-midnight-navy"
        poster={poster}
        preload="metadata"
        muted
        playsInline
        loop={loop}
        onLoadedData={handleLoaded}
        onCanPlay={handleLoaded}
        onError={handleError}
        onEnded={handleEnded}
        aria-label="فيديو المرحلة"
      />

      {/* Ended state — show replay + continue (skipped for looping video) */}
      {status === "ended" && !loop && showEndedOverlay && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-midnight-navy/80 backdrop-blur-sm">
          <div className="text-warm-gold text-4xl mb-4" aria-hidden="true">
            ✦
          </div>
          <p className="text-snow-white text-lg mb-6">انتهى المشهد</p>
          <div className="flex gap-4">
            <button
              onClick={handleReplay}
              className="bg-deep-blue text-snow-white px-6 py-3 rounded-full font-bold hover:bg-deep-blue/80 transition"
              aria-label="إعادة التشغيل"
            >
              إعادة التشغيل
            </button>
            <button
              onClick={onSkip}
              className="bg-warm-gold text-midnight-navy px-8 py-3 rounded-full font-bold hover:bg-warm-gold/90 transition"
              aria-label="متابعة للمرحلة التالية"
            >
              متابعة ←
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
