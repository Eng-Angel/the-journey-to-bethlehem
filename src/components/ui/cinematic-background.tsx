"use client";

import React, { useMemo } from "react";
import { AmbientVideo } from "@/components/media/ambient-video";
import { getSceneMedia, type SceneId } from "@/lib/media/manifest";
import { generateSnowflakes } from "@/lib/snowflakes";
import { cn } from "@/lib/cn";

type BackgroundVariant = "opening" | "map" | "display" | "organizer" | "results";

const SCENE_BY_VARIANT: Record<BackgroundVariant, SceneId> = {
  opening: "opening",
  map: "loop",
  display: "loop",
  organizer: "loop",
  results: "finale",
};

const OPACITY: Record<BackgroundVariant, string> = {
  opening: "opacity-100",
  map: "opacity-40",
  display: "opacity-45",
  organizer: "opacity-25",
  results: "opacity-40",
};

interface CinematicBackgroundProps {
  variant?: BackgroundVariant;
  overlay?: "light" | "medium" | "heavy";
  snow?: boolean;
  snowCount?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Shared cinematic Bethlehem-night environment: local looping footage with a
 * poster fallback, layered navy/gold gradients, vignette and gentle snowfall.
 */
export function CinematicBackground({
  variant = "display",
  overlay = "medium",
  snow = true,
  snowCount = 34,
  className,
  children,
}: CinematicBackgroundProps) {
  const scene = getSceneMedia(SCENE_BY_VARIANT[variant]);
  const flakes = useMemo(() => generateSnowflakes(snowCount), [snowCount]);

  const overlayClass =
    overlay === "light"
      ? "from-midnight/35 via-midnight/15 to-midnight/70"
      : overlay === "heavy"
      ? "from-midnight/95 via-midnight/80 to-[#040a14]/95"
      : "from-midnight/85 via-midnight/45 to-[#040a14]/95";

  return (
    <div
      className={cn(
        "relative w-full min-h-screen overflow-hidden bg-midnight text-snow-white",
        className
      )}
    >
      <AmbientVideo
        src={scene.video}
        poster={scene.poster}
        className={cn("absolute inset-0 z-0", OPACITY[variant])}
      />
      <div
        className={cn("absolute inset-0 z-0 bg-gradient-to-b", overlayClass)}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(214,173,98,0.14),transparent_55%)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,transparent_32%,rgba(3,8,16,0.68)_100%)]"
        aria-hidden="true"
      />
      {snow ? (
        <div
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          {flakes.map((flake) => (
            <div
              key={flake.id}
              className="snowflake snow-animation"
              style={{
                left: flake.left,
                width: flake.width,
                height: flake.height,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
                opacity: flake.opacity,
              }}
            />
          ))}
        </div>
      ) : null}
      <div className="relative z-10 min-h-screen">{children}</div>
    </div>
  );
}
