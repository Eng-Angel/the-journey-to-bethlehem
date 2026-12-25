"use client";

import React, { useState } from "react";

interface TransitionOverlayProps {
  /** WebM VP9 alpha transition clip (muted, plays once, non-blocking). */
  src?: string;
  className?: string;
}

/**
 * Cinematic transition overlay. Sits above the scene video with
 * pointer-events disabled, plays once, and removes itself when finished.
 * A missing or unsupported transition silently disappears.
 */
export function TransitionOverlay({
  src,
  className = "",
}: TransitionOverlayProps) {
  const [finished, setFinished] = useState(false);

  if (!src || finished) return null;

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <video
        key={src}
        className="w-full h-full object-cover"
        src={src}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={() => setFinished(true)}
        onError={() => setFinished(true)}
      />
    </div>
  );
}
