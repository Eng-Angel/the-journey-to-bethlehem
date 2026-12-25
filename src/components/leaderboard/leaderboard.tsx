"use client";

import React from "react";
import type { Team } from "@/features/game/types";
import { cn } from "@/lib/cn";
import { TeamScoreCard } from "@/components/ui/team-score-card";

interface LeaderboardProps {
  teams: Team[];
  className?: string;
}

/**
 * Leaderboard — compact rail of team score cards, ranked by score.
 * Readable from the projector, highlights the leader without hiding others.
 */
export function Leaderboard({ teams, className }: LeaderboardProps) {
  const sorted = [...teams].sort((a, b) => b.score - a.score);

  if (sorted.length === 0) {
    return (
      <p className={cn("text-center font-display text-candlelight/60", className)}>
        لا توجد فرق بعد
      </p>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-2 text-center font-display text-[10px] font-bold uppercase tracking-[0.32em] text-warm-gold/80">
        الترتيب المباشر
      </div>
      <div
        className="grid grid-cols-2 gap-2.5 md:grid-cols-4"
        aria-label="ترتيب الفرق"
      >
        {sorted.map((team, index) => (
          <TeamScoreCard
            key={team.id}
            team={team}
            rank={index + 1}
            leading={index === 0}
            size="display"
          />
        ))}
      </div>
    </div>
  );
}
