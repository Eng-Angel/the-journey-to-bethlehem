"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AudioManagerProvider } from "@/components/media/audio-manager";
import { useGameState } from "@/features/game/hooks/use-game-state";
import { CinematicBackground } from "@/components/ui/cinematic-background";
import { SceneHeader } from "@/components/ui/scene-header";
import { ParchmentPanel } from "@/components/ui/panels";
import { ButtonLink } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icons";
import { StarMotif } from "@/components/ui/star-motif";
import { cn } from "@/lib/cn";
import {
  FALLBACK_POSTER,
  getSceneIdForStage,
  getSceneMedia,
} from "@/lib/media/manifest";
import type { Stage } from "@/features/game/types";

export default function MapPage() {
  return (
    <AudioManagerProvider>
      <MapContent />
    </AudioManagerProvider>
  );
}

type NodeStatus = "completed" | "current" | "locked" | "unlocked";

function getStatus(
  stage: Stage,
  currentStageId: string | null
): NodeStatus {
  const completed =
    stage.challenges.length > 0 &&
    stage.challenges.every((c) => c.status === "completed");
  if (completed) return "completed";
  if (stage.id === currentStageId) return "current";
  return stage.isLocked ? "locked" : "unlocked";
}

function MapContent() {
  const router = useRouter();
  const { session } = useGameState({});
  const stages: Stage[] = session?.stages ?? [];
  const currentStageId = session?.currentStageId ?? stages[0]?.id ?? null;

  const handleBack = () => {
    if (window.history.length > 1) router.back();
    else router.push("/");
  };

  return (
    <CinematicBackground
      variant="map"
      overlay="medium"
      snowCount={26}
      className="h-screen overflow-hidden"
    >
      <div className="flex h-screen flex-col overflow-hidden px-4 py-4 md:px-8 md:py-5">
        {/* Top bar */}
        <div className="flex shrink-0 items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            className="btn-dark inline-flex items-center gap-2 rounded-full px-4 py-2 font-display text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold"
          >
            <Icon name="back" className="h-4 w-4" />
            رجوع
          </button>
          <ButtonLink
            href="/"
            variant="dark"
            size="sm"
            icon="home"
            className="rounded-full! px-3!"
            aria-label="الشاشة الرئيسية"
          />
        </div>

        <div className="relative z-20 -mb-5 mt-2 flex shrink-0 justify-center md:-mb-6 md:mt-3">
          <SceneHeader title="الرحلة إلى بيت لحم" icon="map" size="md" />
        </div>

        {/* Parchment map */}
        <ParchmentPanel
          deckle
          className="mx-auto min-h-0 w-full max-w-6xl flex-1"
          innerClassName="overflow-y-auto px-4 py-7 md:px-10 md:py-8"
        >
          <div className="flex min-h-full flex-col justify-center">
            <div className="mx-auto max-w-3xl text-center">
              <p className="font-display text-base font-bold leading-relaxed text-ink md:text-xl">
                اتبع القصة وأكمل جميع المراحل للوصول إلى النجمة الأخيرة!
              </p>
              <p className="mt-1 text-xs font-semibold text-ink-soft/80 md:text-sm">
                خريطة الرحلة — سبع محطات من قصة الميلاد
              </p>
            </div>

            {stages.length === 0 ? (
              <p className="py-16 text-center font-display text-ink-soft">
                جاري تجهيز خريطة الرحلة...
              </p>
            ) : (
              <div className="relative mx-auto mt-6 w-full max-w-5xl pb-4 md:mt-8">
              {/* Winding dashed path behind the nodes */}
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 1000 500"
                preserveAspectRatio="none"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M 833 105 C 780 70, 560 70, 500 105 C 440 140, 250 70, 167 105 C 80 140, 45 230, 45 300 C 45 360, 120 380, 230 380 L 875 380"
                  stroke="#8C6A38"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray="9 12"
                  opacity="0.8"
                />
              </svg>

              {/* Top row: stages 1–3 (RTL flows right → left, mirroring the mockup) */}
              <div className="relative grid grid-cols-3 place-items-center gap-x-2 gap-y-8 md:gap-y-12">
                {stages.slice(0, 3).map((stage) => (
                  <StageNode
                    key={stage.id}
                    stage={stage}
                    status={getStatus(stage, currentStageId)}
                    finalNode={false}
                  />
                ))}
              </div>

              {/* Bottom row: stages 4–6 + glowing final star */}
              <div className="relative mt-8 grid grid-cols-2 place-items-center gap-x-2 gap-y-8 md:mt-10 md:grid-cols-4 md:gap-y-10">
                {stages.slice(3, 7).map((stage) => (
                  <StageNode
                    key={stage.id}
                    stage={stage}
                    status={getStatus(stage, currentStageId)}
                    finalNode={stage.id === "final-star"}
                  />
                ))}
              </div>
              </div>
            )}
          </div>
        </ParchmentPanel>
      </div>
    </CinematicBackground>
  );
}

function StageNode({
  stage,
  status,
  finalNode,
}: {
  stage: Stage;
  status: NodeStatus;
  finalNode: boolean;
}) {
  const poster =
    getSceneMedia(getSceneIdForStage(stage.id) ?? "opening").poster ??
    FALLBACK_POSTER;
  const earned = status === "completed" ? 3 : status === "current" ? 1 : 0;
  const locked = status === "locked";

  return (
    <div className={cn("flex flex-col items-center", locked && "opacity-85")}>
      <div className="relative">
        {finalNode ? (
          <span
            className="pointer-events-none absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(244,217,160,0.55),rgba(214,173,98,0.18)_50%,transparent_72%)] blur-md"
            aria-hidden="true"
          />
        ) : null}
        <div
          className={cn(
            "relative flex items-center justify-center rounded-full bg-[linear-gradient(145deg,#f4dfaa,#b78a4b_40%,#6e4d26_70%,#e3bf7c)] p-[4px] shadow-[0_10px_24px_rgba(40,25,10,0.45)]",
            finalNode
              ? "h-28 w-28 md:h-40 md:w-40"
              : "h-24 w-24 md:h-32 md:w-32 xl:h-36 xl:w-36",
            (status === "current" || finalNode) && "stage-glow",
            locked && !finalNode && "opacity-70 saturate-50"
          )}
        >
          <div
            className={cn(
              "relative h-full w-full overflow-hidden rounded-full border border-[#2a2118]/60",
              locked && !finalNode && "grayscale"
            )}
          >
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${poster})` }}
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,236,190,0.12),transparent_45%),linear-gradient(180deg,transparent_45%,rgba(8,20,38,0.55))]" />
            {finalNode ? (
              <StarMotif
                glow
                className="absolute left-1/2 top-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2"
              />
            ) : null}
            {locked && !finalNode ? (
              <span className="absolute inset-0 flex items-center justify-center bg-midnight/25 text-candlelight/90">
                <Icon name="lock" className="h-6 w-6" />
              </span>
            ) : null}
          </div>
        </div>

        {status === "completed" ? (
          <span className="absolute -left-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border border-warm-gold bg-pine-green text-candlelight shadow-[0_4px_10px_rgba(0,0,0,0.4)]">
            <Icon name="check" className="h-4 w-4" />
          </span>
        ) : null}
        {status === "current" ? (
          <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border border-[#f9e8bd] bg-[linear-gradient(180deg,#f6dfa5,#c2924a)] text-[#1b130d] shadow-[0_4px_10px_rgba(0,0,0,0.4)]">
            <Icon name="star" className="h-3.5 w-3.5" />
          </span>
        ) : null}
      </div>

      {/* Parchment label plaque */}
      <div className="z-10 -mt-3 min-w-[102px] max-w-[150px] rounded-lg border border-[#7a5a34]/60 bg-[linear-gradient(180deg,#f3e7cd,#dfd0ad)] px-2.5 py-1.5 text-center shadow-[0_8px_16px_rgba(40,25,10,0.35),inset_0_1px_0_rgba(255,255,255,0.5)] md:min-w-[118px] md:max-w-[168px] md:px-3">
        <div className="font-display text-[11px] font-bold leading-tight text-ink md:text-sm">
          {stage.order}. {stage.titleAr}
        </div>
      </div>

      <div className="mt-1.5 flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <Icon
            key={i}
            name="star"
            className={cn(
              "h-4 w-4",
              i < earned
                ? "text-[#b9853f] drop-shadow-[0_1px_1px_rgba(60,35,10,0.4)]"
                : "text-[#7a5a34]/25"
            )}
          />
        ))}
      </div>
      <span className="sr-only">
        {status === "completed"
          ? "مكتملة"
          : status === "current"
          ? "المرحلة الحالية"
          : status === "locked"
          ? "مقفلة"
          : "مفتوحة"}
      </span>
    </div>
  );
}
