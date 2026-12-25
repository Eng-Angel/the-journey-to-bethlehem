import React from "react";
import { cn } from "@/lib/cn";

interface StarMotifProps {
  className?: string;
  glow?: boolean;
}

/** The guiding star — the visual focal motif across screens. */
export function StarMotif({ className = "w-16 h-16", glow = true }: StarMotifProps) {
  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      aria-hidden="true"
    >
      {glow ? (
        <span className="absolute inset-[-45%] rounded-full bg-[radial-gradient(circle,rgba(244,217,160,0.55),rgba(214,173,98,0.16)_40%,transparent_70%)] blur-md" />
      ) : null}
      <svg
        viewBox="0 0 64 64"
        className="relative h-full w-full drop-shadow-[0_0_10px_rgba(244,217,160,0.75)]"
      >
        <defs>
          <linearGradient id="jtb-star-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff7dc" />
            <stop offset="0.5" stopColor="#f1cf87" />
            <stop offset="1" stopColor="#c2914a" />
          </linearGradient>
        </defs>
        <path
          d="M32 2 37.5 24.5 60 32 37.5 39.5 32 62 26.5 39.5 4 32 26.5 24.5Z"
          fill="url(#jtb-star-gold)"
          stroke="#ffe9b8"
          strokeWidth="0.8"
        />
        <circle cx="32" cy="32" r="3.2" fill="#fffbe9" />
      </svg>
    </div>
  );
}
