import React from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./icons";

interface CountdownTimerProps {
  seconds: number;
  expired?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/** Ornate timer pill: clock motif + tabular mm:ss. */
export function CountdownTimer({
  seconds,
  expired = false,
  size = "md",
  className,
}: CountdownTimerProps) {
  const minutes = Math.floor(Math.max(0, seconds) / 60);
  const secs = Math.max(0, seconds) % 60;
  const display = `${minutes.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
  const urgent = seconds > 0 && seconds <= 5;

  const sizeClass =
    size === "lg"
      ? "gap-2.5 px-5 py-2.5 text-3xl md:text-4xl"
      : size === "sm"
      ? "gap-1.5 px-3 py-1.5 text-lg"
      : "gap-2 px-4 py-2 text-2xl";

  const iconClass =
    size === "lg" ? "h-7 w-7" : size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-2xl border-2 bg-[linear-gradient(180deg,#2c1f16,#150f0b)] font-mono font-bold tabular-nums shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,225,170,0.1)]",
        sizeClass,
        expired
          ? "border-burgundy/80"
          : urgent
          ? "border-burgundy/70"
          : "border-warm-gold/70",
        className
      )}
    >
      <Icon
        name="clock"
        className={cn(
          "shrink-0",
          iconClass,
          expired || urgent ? "text-[#e9a3ad]" : "text-warm-gold"
        )}
      />
      <span
        dir="ltr"
        className={cn(
          expired || urgent
            ? "text-[#f3b4bd]"
            : "text-gold-gradient"
        )}
      >
        {display}
      </span>
    </div>
  );
}
