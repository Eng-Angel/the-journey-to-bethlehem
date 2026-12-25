"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AudioManagerProvider,
  useAudio,
} from "@/components/media/audio-manager";
import { TransitionOverlay } from "@/components/media/transition-overlay";
import { SCENE_TRANSITION_VIDEO } from "@/lib/media/manifest";
import { useGameState } from "@/features/game/hooks/use-game-state";
import { CinematicBackground } from "@/components/ui/cinematic-background";
import { SceneHeader } from "@/components/ui/scene-header";
import { StarMotif } from "@/components/ui/star-motif";
import { ResultsPodium } from "@/components/ui/results-podium";
import {
  ButtonLink,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/buttons";

export default function ResultsPage() {
  return (
    <AudioManagerProvider>
      <ResultsContent />
    </AudioManagerProvider>
  );
}

function ResultsContent() {
  const router = useRouter();
  const { session, leaderboard, reset } = useGameState({});
  const { playSceneAudio, playSfx } = useAudio();
  const [replayKey, setReplayKey] = useState(0);

  // Victory theme + fanfare. Queued until the first gesture if autoplay is blocked.
  useEffect(() => {
    playSceneAudio("results", { fadeMs: 500, restartMusic: true });
    playSfx("victory_fanfare");
  }, [replayKey, playSceneAudio, playSfx]);

  const handleReplay = () => {
    playSfx("button_click");
    setReplayKey((k) => k + 1);
  };

  const handleNewGame = () => {
    if (
      !confirm("هل أنت متأكد من بدء لعبة جديدة؟ سيُفقد كل التقدم الحالي.")
    ) {
      return;
    }
    playSfx("button_click");
    reset();
    router.push("/organizer");
  };

  if (!session) {
    return (
      <div className="relative flex h-screen w-full items-center justify-center bg-midnight text-snow-white">
        <div className="flex flex-col items-center gap-3">
          <StarMotif className="h-12 w-12" />
          <p className="font-display text-lg text-candlelight/80">
            جاري تحميل النتائج...
          </p>
        </div>
      </div>
    );
  }

  return (
    <CinematicBackground
      variant="results"
      overlay="medium"
      snowCount={36}
      className="min-h-screen"
    >
      <TransitionOverlay
        key={`results-transition-${replayKey}`}
        src={SCENE_TRANSITION_VIDEO.results}
        className="z-[5]"
      />

      <div className="relative z-10 flex min-h-screen w-full flex-col px-5 py-5 md:px-10 md:py-6">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <ButtonLink
            href="/"
            variant="ghost"
            size="sm"
            icon="back"
            className="rounded-full!"
          >
            الرئيسية
          </ButtonLink>
          <ButtonLink
            href="/organizer"
            variant="ghost"
            size="sm"
            icon="home"
            className="rounded-full!"
          >
            لوحة المنظم
          </ButtonLink>
        </header>

        <div className="mt-3 flex shrink-0 justify-center">
          <SceneHeader
            title="الرحلة اكتملت"
            subtitle="The Journey Is Complete"
            icon="trophy"
            size="lg"
          />
        </div>

        <main className="flex flex-1 flex-col items-center justify-center py-6">
          <ResultsPodium teams={leaderboard} variant="page" className="w-full" />
        </main>

        <footer className="flex shrink-0 flex-wrap items-center justify-center gap-3 pb-2">
          <SecondaryButton icon="refresh" onClick={handleReplay}>
            إعادة عرض النتائج
          </SecondaryButton>
          <PrimaryButton icon="play" onClick={handleNewGame}>
            لعبة جديدة
          </PrimaryButton>
        </footer>
      </div>
    </CinematicBackground>
  );
}
