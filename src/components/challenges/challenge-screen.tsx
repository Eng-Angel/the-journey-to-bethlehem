"use client";

import React from "react";
import { motion } from "framer-motion";
import type { Question, Team } from "@/features/game/types";
import { cn } from "@/lib/cn";
import {
  AnswerOption,
  optionLetter,
  type AnswerOptionState,
} from "@/components/ui/answer-option";
import { CountdownTimer } from "@/components/ui/countdown-timer";
import { Icon } from "@/components/ui/icons";
import { GoldFrame, ParchmentPanel } from "@/components/ui/panels";
import { SceneHeader } from "@/components/ui/scene-header";
import { TeamScoreCard } from "@/components/ui/team-score-card";
import { FALLBACK_POSTER } from "@/lib/media/manifest";

interface ChallengeScreenProps {
  question: Question;
  timerSeconds: number;
  timerExpired: boolean;
  onSelectOption?: (optionId: string) => void;
  className?: string;
  /** Team scores shown in the side rail (already ranked or raw). */
  teams?: Team[];
  /** Stage illustration when the question has no media of its own. */
  poster?: string;
  stageTitle?: string;
  stageOrder?: number;
  challengeIndex?: number;
  challengeCount?: number;
  /** Label for the top team pill, e.g. "الفريق: النور". */
  teamLabel?: string;
  /** Organizer-approved selection state (answers stay hidden until revealed). */
  selectedOptionId?: string | null;
  revealed?: boolean;
}

/**
 * Audience question screen: top stage/timer bar, team score rail, parchment
 * question with stacked wooden answer bars, and a framed stage illustration.
 * No answer is revealed before the organizer confirms it.
 */
export function ChallengeScreen({
  question,
  timerSeconds,
  timerExpired,
  onSelectOption,
  className = "",
  teams,
  poster,
  stageTitle,
  stageOrder,
  challengeIndex,
  challengeCount,
  teamLabel,
  selectedOptionId = null,
  revealed = false,
}: ChallengeScreenProps) {
  const sortedTeams = teams ? [...teams].sort((a, b) => b.score - a.score) : [];
  const illustration = question.media?.image ?? poster ?? FALLBACK_POSTER;
  const hasOptions = Boolean(question.options && question.options.length > 0);

  const hasStageMeta =
    stageOrder != null && challengeIndex != null && challengeCount != null;
  const headerTitle = hasStageMeta
    ? `المرحلة ${stageOrder} • سؤال ${challengeIndex}/${challengeCount}`
    : stageTitle ?? "التحدي الحالي";
  const headerSubtitle = hasStageMeta ? stageTitle : undefined;

  const stateFor = (optionId: string): AnswerOptionState => {
    if (!revealed) return selectedOptionId === optionId ? "selected" : "idle";
    if (optionId === question.correctOptionId) return "correct";
    if (optionId === selectedOptionId) return "wrong";
    return "idle";
  };

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden text-snow-white",
        className
      )}
    >
      {/* Top bar: team pill • stage/challenge plaque • timer */}
      <div className="flex items-center justify-between gap-3 px-5 pt-4 md:px-8 md:pt-5">
        <div className="inline-flex min-w-0 items-center gap-2 rounded-full border-[1.5px] border-warm-gold/70 bg-[linear-gradient(180deg,#33241a,#190f0a)] px-4 py-2 font-display text-sm font-bold text-candlelight shadow-[0_8px_20px_rgba(0,0,0,0.45)] md:px-5 md:py-2.5 md:text-base">
          <Icon name="trophy" className="h-4.5 w-4.5 shrink-0 text-warm-gold" />
          <span className="truncate">{teamLabel ?? "الفريق"}</span>
        </div>

        <SceneHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          size="sm"
          className="hidden md:flex"
        />

        <CountdownTimer seconds={timerSeconds} expired={timerExpired} size="md" />
      </div>

      {/* Compact plaque for narrow screens */}
      <div className="mt-3 flex justify-center md:hidden">
        <SceneHeader title={headerTitle} subtitle={headerSubtitle} size="sm" />
      </div>

      <div className="flex min-h-0 flex-1 gap-4 px-5 pb-5 pt-4 md:gap-5 md:px-8 md:pb-6">
        {/* Team scores rail (right in RTL, mirroring the mockup) */}
        <aside
          className="hidden w-[clamp(210px,17vw,300px)] shrink-0 flex-col justify-between gap-3 lg:flex"
          aria-label="نتائج الفرق"
        >
          <div className="space-y-2.5">
            {sortedTeams.map((team, index) => (
              <TeamScoreCard
                key={team.id}
                team={team}
                rank={index + 1}
                leading={index === 0}
                size="display"
              />
            ))}
          </div>
          <div
            className="flex items-center justify-center gap-2 rounded-full border-[1.5px] border-warm-gold/70 bg-[linear-gradient(180deg,#33241a,#190f0a)] px-4 py-3 font-display text-base font-bold text-candlelight shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
            aria-hidden="true"
          >
            <Icon name="star" className="h-5 w-5 text-warm-gold" />
            المساعدات
          </div>
        </aside>

        {/* Center: parchment question + stacked answer bars */}
        <div className="flex min-w-0 flex-1 flex-col items-center gap-4 md:gap-5">
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="w-full"
          >
            <ParchmentPanel
              className="w-full"
              innerClassName="px-5 py-5 text-center md:px-9 md:py-7"
            >
              <h2 className="font-display text-[clamp(1.3rem,2.35vw,2.9rem)] font-extrabold leading-[1.5] text-ink">
                {question.prompt}
              </h2>
              {question.bibleReference ? (
                <p className="mt-2 font-display text-xs font-semibold text-ink-soft/75 md:text-sm">
                  {question.bibleReference}
                </p>
              ) : null}
            </ParchmentPanel>
          </motion.div>

          {timerExpired ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-2 rounded-full border border-burgundy/70 bg-burgundy/35 px-5 py-1.5 font-display text-sm font-bold text-[#ffd9df]"
            >
              <Icon name="clock" className="h-4 w-4" />
              انتهى الوقت — في انتظار قرار المنظم
            </motion.div>
          ) : null}

          {hasOptions ? (
            <div className="flex w-full max-w-[880px] flex-col gap-2.5 md:gap-3">
              {question.options!.map((opt, index) => (
                <motion.div
                  key={opt.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: 0.12 + index * 0.05,
                  }}
                >
                  <AnswerOption
                    letter={optionLetter(index)}
                    text={opt.text}
                    state={stateFor(opt.id)}
                    disabled={timerExpired}
                    interactive={Boolean(onSelectOption)}
                    onClick={() => onSelectOption?.(opt.id)}
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="rounded-full border border-warm-gold/30 bg-midnight/50 px-5 py-2 text-center font-display text-sm text-candlelight/80 md:text-base">
              {timerExpired
                ? "انتهى الوقت — المنظم يحدد الإجابة الصحيحة"
                : "يجيب الفريق شفهيًا ويعتمد المنظم الإجابة الصحيحة"}
            </p>
          )}
        </div>

        {/* Framed stage illustration */}
        <aside className="hidden w-[clamp(260px,24vw,430px)] shrink-0 flex-col items-center gap-4 lg:flex">
          <GoldFrame className="min-h-0 w-full flex-1">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${illustration})` }}
              role="img"
              aria-label={stageTitle ? `لوحة مرحلة ${stageTitle}` : "لوحة المشهد"}
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,20,38,0.05),transparent_55%,rgba(8,20,38,0.45))]"
              aria-hidden="true"
            />
          </GoldFrame>
          <div className="flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#f9e8bd] bg-[linear-gradient(180deg,#f6dfa5,#c2924a)] px-6 py-3 font-display text-base font-bold text-[#1b130d] shadow-[0_10px_24px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.55)]">
            <Icon name="check" className="h-5 w-5" />
            {timerExpired ? "انتهى الوقت" : "بانتظار اعتماد المنظم"}
          </div>
        </aside>
      </div>
    </div>
  );
}
