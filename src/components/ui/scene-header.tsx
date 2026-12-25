import React from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icons";

function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 32"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2 16h78" opacity="0.55" />
      <path d="M80 16c8-10 18-12 26-6 5 4 2 11-4 10-5-1-5-8 1-11 7-3 14 0 18 7" />
      <path d="m92 6 4 4-4 4-4-4 4-4Z" fill="currentColor" stroke="none" />
      <circle cx="128" cy="16" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

interface SceneHeaderProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: {
    title: "text-xl md:text-2xl",
    pad: "px-6 py-2",
    sub: "text-[9px] tracking-[0.24em] mt-0.5",
  },
  md: {
    title: "text-2xl md:text-3xl",
    pad: "px-8 py-2.5",
    sub: "text-[10px] tracking-[0.28em] mt-0.5",
  },
  lg: {
    title: "text-3xl md:text-5xl",
    pad: "px-10 py-3.5",
    sub: "text-xs tracking-[0.3em] mt-1",
  },
};

/**
 * Ornate dark-wood title plaque with gold trim and side flourishes.
 * Used as the signature heading across every screen.
 */
export function SceneHeader({
  title,
  subtitle,
  icon,
  size = "md",
  className,
}: SceneHeaderProps) {
  const s = SIZES[size];
  return (
    <div className={cn("flex items-center justify-center gap-2 md:gap-4", className)}>
      <Ornament className="hidden sm:block h-7 w-20 md:w-28 shrink-0 text-warm-gold/70" />
      <div
        className={cn(
          "relative rounded-2xl border-2 border-warm-gold/70 bg-[linear-gradient(180deg,#33241a,#190f0a)] shadow-[0_10px_30px_rgba(0,0,0,0.55),inset_0_0_0_1px_rgba(255,225,170,0.12)]",
          s.pad
        )}
      >
        <div
          className="pointer-events-none absolute inset-1 rounded-xl border border-warm-gold/25"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-center gap-2.5">
          {icon ? (
            <Icon name={icon} className="w-5 h-5 md:w-6 md:h-6 shrink-0 text-warm-gold" />
          ) : null}
          <h1
            className={cn(
              "font-display font-extrabold leading-tight text-gold-gradient whitespace-nowrap",
              s.title
            )}
          >
            {title}
          </h1>
        </div>
        {subtitle ? (
          <div
            className={cn(
              "relative text-center font-display uppercase text-candlelight/60",
              s.sub
            )}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
      <Ornament className="hidden sm:block h-7 w-20 md:w-28 shrink-0 scale-x-[-1] text-warm-gold/70" />
    </div>
  );
}
