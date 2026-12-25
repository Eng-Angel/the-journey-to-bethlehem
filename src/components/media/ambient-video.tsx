"use client";

import React, { useState } from "react";

interface AmbientVideoProps {
  src?: string;
  poster?: string;
  className?: string;
  /** Whether to show the looping video (false = poster only). */
  video?: boolean;
}

/**
 * AmbientVideo — silent, looping background footage with a poster fallback.
 * Used behind the opening, map, and results screens. Never blocks the UI if
 * the video file is missing or cannot be decoded.
 */
export function AmbientVideo({
  src,
  poster,
  className = "",
  video = true,
}: AmbientVideoProps) {
  const [failed, setFailed] = useState(false);
  const showVideo = video && !!src && !failed;

  return (
    <div
      className={`pointer-events-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {poster ? (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${poster})` }}
        />
      ) : null}
      {showVideo ? (
        <video
          key={src}
          className="absolute inset-0 w-full h-full object-cover"
          src={src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setFailed(true)}
        />
      ) : null}
    </div>
  );
}
