import React from "react";
import type { Team } from "@/features/game/types";
import { cn } from "@/lib/cn";
import { Icon } from "./icons";
import { getTeamTheme } from "./team-theme";

interface TeamScoreCardProps {
  team: Team;
  rank: number;
  leading?: boolean;
  size?: "display" | "organizer";
  showRank?: boolean;
  className?: string;
}

/** Team pill card with a coloured crest, score and leader crown. */
export function TeamScoreCard({
  team,
  rank,
  leading = false,
  size = "organizer",
  showRank = true,
  className,
}: TeamScoreCardProps) {
  const theme = getTeamTheme(team.color, rank - 1);
  const isDisplay = size === "display";
  return (
    <div
      className={cn(
        "relative flex items-center gap-3 rounded-xl border transition-all duration-300",
        isDisplay ? "px-3.5 py-3" : "px-3 py-2.5",
        leading
          ? "border-warm-gold/75 bg-[linear-gradient(180deg,rgba(52,37,26,0.96),rgba(27,19,13,0.96))] shadow-[0_0_22px_rgba(214,173,98,0.24)]"
          : "border-warm-gold/25 bg-[linear-gradient(180deg,rgba(30,23,18,0.86),rgba(16,12,10,0.92))]",
        className
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_10px_rgba(0,0,0,0.4)]",
          isDisplay ? "h-10 w-10" : "h-9 w-9"
        )}
        style={{
          background: `linear-gradient(180deg, ${theme.light}, ${theme.base})`,
        }}
      >
        <Icon name={theme.icon} className="h-5 w-5 text-[#1a120c]" />
      </div>
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "truncate font-display font-bold text-candlelight",
            isDisplay ? "text-base md:text-lg" : "text-sm"
          )}
        >
          {team.name}
        </div>
        <div
          className={cn(
            "font-mono text-candlelight/70",
            isDisplay ? "text-sm" : "text-xs"
          )}
        >
          {team.score.toLocaleString("en-US")}{" "}
          <span className="font-body">نقطة</span>
        </div>
      </div>
      {leading ? (
        <Icon name="crown" className="h-5 w-5 shrink-0 text-warm-gold" />
      ) : showRank ? (
        <span className="shrink-0 font-mono text-xs text-candlelight/40">
          #{rank}
        </span>
      ) : null}
    </div>
  );
}
