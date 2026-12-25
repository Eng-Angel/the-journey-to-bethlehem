"use client";

import React from "react";
import { motion } from "framer-motion";
import type { Team } from "@/features/game/types";
import { cn } from "@/lib/cn";
import { Icon } from "./icons";
import { StarMotif } from "./star-motif";
import { getTeamTheme } from "./team-theme";

interface ResultsPodiumProps {
  teams: Team[];
  variant?: "display" | "page";
  className?: string;
}

/**
 * Victory podium: winner receives the gold/star spotlight, remaining teams
 * are listed with rank and score. Respects reduced motion via global CSS.
 */
export function ResultsPodium({
  teams,
  variant = "page",
  className,
}: ResultsPodiumProps) {
  const sorted = [...teams].sort((a, b) => b.score - a.score);
  const isDisplay = variant === "display";

  if (sorted.length === 0) {
    return (
      <div className="panel-dark px-8 py-10 text-center text-candlelight">
        لا توجد نتائج بعد
      </div>
    );
  }

  const winner = sorted[0];
  const rest = sorted.slice(1);

  return (
    <div
      className={cn(
        "flex w-full flex-col items-center",
        isDisplay ? "gap-3 md:gap-4" : "gap-6",
        className
      )}
    >
      {/* Winner spotlight */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative flex flex-col items-center text-center"
      >
        <div
          className="pointer-events-none absolute -top-12 left-1/2 h-[280px] w-[280px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(244,217,160,0.35),rgba(214,173,98,0.12)_45%,transparent_70%)] blur-2xl"
          aria-hidden="true"
        />
        <StarMotif className={isDisplay ? "mb-1 h-14 w-14" : "mb-2 h-20 w-20"} />
        <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-warm-gold/50 bg-walnut/80 px-4 py-1 font-display text-xs font-bold tracking-[0.2em] text-warm-gold">
          <Icon name="crown" className="h-4 w-4" />
          الفائز
        </div>
        <div className="mt-3 rounded-2xl border-2 border-warm-gold/70 bg-[linear-gradient(180deg,rgba(52,36,25,0.95),rgba(24,16,11,0.96))] px-7 py-3 shadow-[0_18px_40px_rgba(0,0,0,0.55),0_0_35px_rgba(214,173,98,0.22)] md:px-10">
          <h2
            className={cn(
              "font-display font-extrabold leading-tight text-gold-gradient",
              isDisplay
                ? "text-3xl md:text-4xl xl:text-5xl"
                : "text-4xl md:text-6xl"
            )}
          >
            {winner.name}
          </h2>
          <div
            className={cn(
              "mt-1 font-mono font-bold text-candlelight",
              isDisplay ? "text-xl md:text-2xl" : "text-3xl"
            )}
          >
            {winner.score.toLocaleString("en-US")}{" "}
            <span className="font-body text-base text-candlelight/70">نقطة</span>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2" aria-hidden="true">
          {[...Array(5)].map((_, i) => (
            <span
              key={i}
              className="sparkle text-lg text-warm-gold"
              style={{ animationDelay: `${i * 0.3}s` }}
            >
              ✦
            </span>
          ))}
        </div>
      </motion.div>

      {/* Remaining teams */}
      {rest.length > 0 ? (
        <div
          className={cn(
            "w-full",
            isDisplay ? "max-w-4xl space-y-2" : "max-w-2xl space-y-3"
          )}
          aria-label="ترتيب بقية الفرق"
        >
          {rest.map((team, idx) => {
            const rank = idx + 2;
            const theme = getTeamTheme(team.color, rank - 1);
            return (
              <motion.div
                key={team.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.15 + idx * 0.08 }}
                className={cn(
                  "flex items-center justify-between gap-4 rounded-2xl border border-warm-gold/25 bg-[linear-gradient(180deg,rgba(30,23,18,0.88),rgba(14,11,10,0.92))] shadow-[0_10px_24px_rgba(0,0,0,0.35)]",
                  isDisplay ? "px-5 py-2.5" : "px-6 py-3.5"
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-warm-gold/45 bg-midnight/70 font-mono text-sm font-bold text-warm-gold">
                    #{rank}
                  </span>
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: theme.dot }}
                  />
                  <span
                    className={cn(
                      "truncate font-display font-bold text-snow-white",
                      isDisplay ? "text-lg md:text-xl" : "text-xl"
                    )}
                  >
                    {team.name}
                  </span>
                </div>
                <span
                  className={cn(
                    "shrink-0 font-mono font-bold text-warm-gold",
                    isDisplay ? "text-xl md:text-2xl" : "text-2xl"
                  )}
                >
                  {team.score.toLocaleString("en-US")}
                </span>
              </motion.div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
