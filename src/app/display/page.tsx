"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGameState } from "@/features/game/hooks/use-game-state";
import {
  AudioManagerProvider,
  useAudio,
} from "@/components/media/audio-manager";
import { StageIntro } from "@/components/stages/stage-intro";
import { ChallengeScreen } from "@/components/challenges/challenge-screen";
import { Leaderboard } from "@/components/leaderboard/leaderboard";
import { CinematicBackground } from "@/components/ui/cinematic-background";
import { SceneHeader } from "@/components/ui/scene-header";
import { StarMotif } from "@/components/ui/star-motif";
import { ResultsPodium } from "@/components/ui/results-podium";
import { Icon } from "@/components/ui/icons";
import {
  getSceneIdForStage,
  getSceneMedia,
  type SceneId,
} from "@/lib/media/manifest";
import {
  loadMediaControl,
  reportMediaStatus,
  subscribeMediaControl,
} from "@/lib/media/control";
import { preloadNextStage } from "@/lib/media/preload";
import type { GameSession, Stage, Question } from "@/features/game/types";

interface IntroState {
  sceneId: SceneId;
  stageId: string | null;
  replayKey: string;
}

/**
 * Display Router — the audience / projector screen.
 * Follows the shared game phase: team setup → stage intro → question →
 * resolved → stage completed → … → final results. Media playback is driven
 * by the phase and the organizer's media commands.
 */
export default function DisplayPage() {
  return (
    <AudioManagerProvider>
      <DisplayContent />
    </AudioManagerProvider>
  );
}

function DisplayContent() {
  const {
    session,
    remainingSeconds,
    timerExpired,
    currentStage,
    currentChallenge,
    leaderboard,
    completeStageIntro,
  } = useGameState({});
  const audio = useAudio();
  const {
    playSceneAudio,
    stopSceneAudio,
    stopAll: stopAllAudio,
    pauseAll,
    resumeAll,
    replayNarration,
    playSfx,
  } = audio;

  // Intro requested explicitly by the organizer (replay / play command).
  const [commandIntro, setCommandIntro] = useState<IntroState | null>(null);
  const commandIntroRef = useRef<IntroState | null>(null);
  useEffect(() => {
    commandIntroRef.current = commandIntro;
  }, [commandIntro]);

  // Bumped when the organizer replays the current stage intro.
  const [introReplay, setIntroReplay] = useState(0);

  const handledCommandRef = useRef(0);
  const handledSfxRef = useRef(0);
  const finishedHandledRef = useRef<string | null>(null);
  const prevPhaseRef = useRef<string | null>(null);
  const prevChallengeRef = useRef<string | null>(null);
  const lastTickRef = useRef<number | null>(null);

  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const completeStageIntroRef = useRef(completeStageIntro);
  useEffect(() => {
    completeStageIntroRef.current = completeStageIntro;
  }, [completeStageIntro]);

  const phase = session?.phase;
  const stageSceneId = getSceneIdForStage(session?.currentStageId);
  const stageHasVideo = Boolean(
    stageSceneId && getSceneMedia(stageSceneId).video
  );

  const stageIntro: IntroState | null =
    session && phase === "stage_intro" && stageSceneId
      ? {
          sceneId: stageSceneId,
          stageId: session.currentStageId,
          replayKey: `stage:${session.id}:${session.currentStageId}:${session.currentStageIndex}`,
        }
      : null;
  const intro = commandIntro ?? (stageIntro && stageHasVideo ? stageIntro : null);

  // A stage without cinematic video must never freeze the game.
  useEffect(() => {
    if (!session || session.phase !== "stage_intro") return;
    if (stageHasVideo) return;
    const timer = setTimeout(() => completeStageIntroRef.current(), 50);
    return () => clearTimeout(timer);
  }, [session, stageHasVideo]);

  const findStageForScene = useCallback(
    (sceneId: SceneId, source: GameSession | null) => {
      return source?.stages.find(
        (s) => getSceneIdForStage(s.id) === sceneId
      );
    },
    []
  );

  /* ------------------------------------------------------------------
     Phase-driven playback: stage intros, challenge music, pause,
     stage transitions and final results. Each stage plays only its
     own media; audio from the previous stage is stopped first.
     ------------------------------------------------------------------ */
  useEffect(() => {
    if (!session) return;
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = session.phase;
    const phaseNow = session.phase;

    // New game / team setup → silence everything.
    if (phaseNow === "team_setup") {
      prevChallengeRef.current = null;
      finishedHandledRef.current = null;
      if (prev && prev !== "team_setup") {
        stopSceneAudio(300);
        reportMediaStatus({ sceneId: null, state: "idle" });
      }
      return;
    }

    // Final results: victory theme + fanfare, once per finish.
    if (phaseNow === "final_results") {
      const finishKey = `${session.id}:${session.finishedAt ?? session.updatedAt}`;
      if (finishedHandledRef.current !== finishKey) {
        finishedHandledRef.current = finishKey;
        prevChallengeRef.current = null;
        stopSceneAudio(250);
        playSceneAudio("results", { fadeMs: 600 });
        playSfx("victory_fanfare");
        reportMediaStatus({ sceneId: "results", state: "playing" });
      }
      return;
    }

    // Paused: hold audio; resume where it left off.
    if (phaseNow === "paused") {
      pauseAll();
      return;
    }
    if (prev === "paused") {
      resumeAll();
    }

    // Stage intro: StageIntro itself starts the stage's narration/music/ambience.
    if (phaseNow === "stage_intro") {
      if (stageSceneId) {
        if (!stageHasVideo) {
          playSceneAudio(stageSceneId, { fadeMs: 500 });
        }
        reportMediaStatus({ sceneId: stageSceneId, state: "playing" });
        if (session.currentStageId) {
          preloadNextStage(
            session.currentStageId,
            session.stages.map((s) => s.id)
          );
        }
      }
      return;
    }

    // Stage completed transition: stop question music, then next intro plays.
    if (phaseNow === "stage_completed") {
      if (prev !== "stage_completed") {
        prevChallengeRef.current = null;
        stopSceneAudio(250);
        reportMediaStatus({ sceneId: null, state: "idle" });
      }
      return;
    }

    // Question active / resolved: gameplay music + reveal cue once per question.
    if (phaseNow === "question_active" || phaseNow === "question_resolved") {
      const challengeId = session.currentChallengeId;
      if (!challengeId) return;
      if (prevChallengeRef.current === challengeId) return;
      prevChallengeRef.current = challengeId;
      stopSceneAudio(200);
      playSceneAudio("challenge", { narration: false, fadeMs: 400 });
      playSfx("question_reveal");
      reportMediaStatus({ sceneId: "challenge", state: "playing" });
    }
  }, [
    session,
    stageSceneId,
    stageHasVideo,
    pauseAll,
    resumeAll,
    stopSceneAudio,
    playSceneAudio,
    playSfx,
  ]);

  /* ------------------------------------------------------------------
     Organizer → display media commands and one-shot SFX events.
     Handled inside the store subscription callback so playback reacts
     immediately without effect-driven state cascades.
     ------------------------------------------------------------------ */
  useEffect(() => {
    const handleMediaEvent = () => {
      const state = loadMediaControl();
      const command = state.command;

      if (command && command.nonce !== handledCommandRef.current) {
        handledCommandRef.current = command.nonce;
        if (Date.now() - command.at <= 60_000) {
          const currentSession = sessionRef.current;
          const stageScene = getSceneIdForStage(
            currentSession?.currentStageId
          );
          const targetScene: SceneId =
            command.sceneId ??
            commandIntroRef.current?.sceneId ??
            stageScene ??
            "opening";

          switch (command.type) {
            case "play":
            case "replay": {
              // Replaying the current stage intro just restarts it.
              if (
                currentSession?.phase === "stage_intro" &&
                stageScene === targetScene
              ) {
                setIntroReplay((n) => n + 1);
                playSceneAudio(targetScene, { restartMusic: true });
                reportMediaStatus({ sceneId: targetScene, state: "playing" });
                break;
              }
              const scene = getSceneMedia(targetScene);
              if (scene.video) {
                setCommandIntro({
                  sceneId: targetScene,
                  stageId:
                    findStageForScene(targetScene, currentSession)?.id ?? null,
                  replayKey: `cmd:${command.nonce}`,
                });
              } else {
                setCommandIntro(null);
                playSceneAudio(targetScene, { restartMusic: true });
              }
              reportMediaStatus({ sceneId: targetScene, state: "playing" });
              break;
            }
            case "skip": {
              setCommandIntro(null);
              if (currentSession?.phase === "stage_intro") {
                // Skipping the stage intro opens the first question.
                completeStageIntroRef.current();
              } else {
                stopSceneAudio(200);
                reportMediaStatus({ sceneId: null, state: "idle" });
              }
              break;
            }
            case "stop": {
              setCommandIntro(null);
              stopAllAudio();
              reportMediaStatus({ sceneId: null, state: "idle" });
              break;
            }
            case "pause": {
              pauseAll();
              reportMediaStatus({
                sceneId: state.status.sceneId ?? targetScene,
                state: "paused",
              });
              break;
            }
            case "resume": {
              resumeAll();
              reportMediaStatus({
                sceneId: state.status.sceneId ?? targetScene,
                state: "playing",
              });
              break;
            }
            case "replay-narration": {
              replayNarration();
              break;
            }
          }
        }
      }

      const sfx = state.sfx;
      if (sfx && sfx.nonce !== handledSfxRef.current) {
        handledSfxRef.current = sfx.nonce;
        if (Date.now() - sfx.at <= 30_000) playSfx(sfx.id);
      }
    };

    const unsubscribe = subscribeMediaControl(handleMediaEvent);
    // Process a fresh command/sound that may have been sent just before the
    // display tab opened (stale entries are ignored by the age checks above).
    handleMediaEvent();
    return unsubscribe;
  }, [
    findStageForScene,
    playSceneAudio,
    stopSceneAudio,
    stopAllAudio,
    pauseAll,
    resumeAll,
    replayNarration,
    playSfx,
  ]);

  // Countdown ticks for the last 5 seconds, then a final cue.
  useEffect(() => {
    if (
      !session ||
      session.phase !== "question_active" ||
      !session.timerEndsAt ||
      session.isPaused
    ) {
      lastTickRef.current = null;
      return;
    }
    if (remainingSeconds > 0 && remainingSeconds <= 5) {
      if (lastTickRef.current !== remainingSeconds) {
        lastTickRef.current = remainingSeconds;
        playSfx("countdown_tick");
      }
    } else if (remainingSeconds === 0 && lastTickRef.current !== 0) {
      if (lastTickRef.current !== null) {
        lastTickRef.current = 0;
        playSfx("countdown_final");
      }
    }
  }, [remainingSeconds, session, playSfx]);

  const finishIntro = useCallback(() => {
    if (commandIntroRef.current) {
      // Organizer-requested replay finished — return to the current phase.
      setCommandIntro(null);
      playSfx("soft_transition_sting");
      return;
    }
    const current = sessionRef.current;
    if (current?.phase === "stage_intro") {
      completeStageIntroRef.current();
    }
  }, [playSfx]);

  const handleIntroComplete = useCallback(() => {
    finishIntro();
  }, [finishIntro]);

  const handleIntroSkip = useCallback(() => {
    finishIntro();
  }, [finishIntro]);

  const handleIntroError = useCallback(() => {
    // A failed video must never block the game.
    if (commandIntroRef.current) {
      setCommandIntro(null);
      stopSceneAudio(200);
      reportMediaStatus({ sceneId: null, state: "idle" });
      return;
    }
    const current = sessionRef.current;
    if (current?.phase === "stage_intro") {
      completeStageIntroRef.current();
    }
  }, [stopSceneAudio]);

  if (!session) {
    return (
      <div className="relative flex h-screen w-full items-center justify-center bg-midnight text-snow-white">
        <div className="flex flex-col items-center gap-3">
          <StarMotif className="h-12 w-12" />
          <p className="font-display text-lg text-candlelight/80">
            جاري تحميل الرحلة...
          </p>
        </div>
      </div>
    );
  }

  const stage: Stage | undefined = currentStage;
  const question: Question | undefined =
    currentChallenge?.content ??
    (stage?.challenges.find((c) => c.status === "active")?.content as
      | Question
      | undefined);

  /* Fullscreen cinematic intro takes over the whole projector. */
  if (intro) {
    const introStage =
      (intro.stageId
        ? session.stages.find((s) => s.id === intro.stageId)
        : undefined) ??
      session.stages.find(
        (s) => getSceneIdForStage(s.id) === intro.sceneId
      );
    return (
      <div className="relative w-full h-screen overflow-hidden bg-midnight-navy text-snow-white">
        <StageIntro
          key={`${intro.sceneId}-${intro.replayKey}-${introReplay}`}
          sceneId={intro.sceneId}
          stage={introStage}
          onSkip={handleIntroSkip}
          onComplete={handleIntroComplete}
          onError={handleIntroError}
          playing
          showControls={false}
        />
      </div>
    );
  }

  const posterScene =
    stageSceneId ?? getSceneIdForStage(session.currentStageId) ?? "opening";
  const stagePoster =
    getSceneMedia(posterScene).poster ?? getSceneMedia("opening").poster;
  const challengeIndex =
    stage && currentChallenge
      ? stage.challenges.findIndex((c) => c.id === currentChallenge.id) + 1
      : undefined;
  const isResolved = session.phase === "question_resolved";
  const showQuestion =
    (session.phase === "question_active" || session.phase === "question_resolved") &&
    Boolean(currentChallenge && question);
  const displayTimer = isResolved
    ? session.resolvedRemainingSeconds ??
      (session.questionOutcome === "timed_out" ? 0 : remainingSeconds)
    : remainingSeconds;
  const displayExpired = isResolved
    ? session.questionOutcome === "timed_out"
    : timerExpired;
  const revealCorrect = isResolved && session.questionOutcome !== "timed_out";
  const nextStage = session.stages[session.currentStageIndex + 1];

  return (
    <CinematicBackground
      variant="display"
      overlay="heavy"
      snowCount={30}
      className="h-screen overflow-hidden"
    >
      {showQuestion && currentChallenge && question ? (
        <div className="h-screen w-full">
          <ChallengeScreen
            question={question}
            timerSeconds={displayTimer}
            timerExpired={displayExpired}
            teams={leaderboard}
            poster={stagePoster}
            stageTitle={stage?.titleAr}
            stageOrder={stage?.order}
            challengeIndex={challengeIndex}
            challengeCount={stage?.challenges.length}
            teamLabel={
              leaderboard[0] ? `الفريق: ${leaderboard[0].name}` : "الفريق"
            }
            revealed={revealCorrect}
            selectedOptionId={revealCorrect ? question.correctOptionId ?? null : null}
          />
        </div>
      ) : session.phase === "final_results" ? (
        <div className="flex h-screen w-full flex-col overflow-y-auto px-6 py-6 md:px-12">
          <SceneHeader
            title="الرحلة اكتملت"
            subtitle="The Journey Is Complete"
            icon="trophy"
            size="lg"
            className="shrink-0"
          />
          <div className="flex flex-1 flex-col items-center justify-center py-4">
            <ResultsPodium teams={leaderboard} variant="display" className="w-full" />
          </div>
        </div>
      ) : session.phase === "stage_completed" ? (
        <div className="flex h-screen w-full flex-col items-center justify-center px-8 text-center">
          <StarMotif className="mb-4 h-20 w-20" />
          <p className="font-display text-xs font-bold tracking-[0.32em] text-warm-gold/80 md:text-sm">
            STAGE COMPLETE
          </p>
          <h2 className="text-shadow-deep mt-2 font-display text-[clamp(2rem,4vw,4rem)] font-extrabold leading-tight text-gold-gradient">
            اكتملت المرحلة
          </h2>
          <p className="mt-3 font-display text-xl text-candlelight md:text-2xl">
            {stage?.titleAr}
          </p>
          <div className="gold-divider my-5 w-64" aria-hidden="true" />
          <p className="text-base text-candlelight/75 md:text-xl">
            {nextStage
              ? `المرحلة التالية: ${nextStage.titleAr}`
              : "الرحلة اكتملت — جاري عرض النتائج..."}
          </p>
        </div>
      ) : (
        <div className="flex h-screen w-full flex-col overflow-hidden">
          <div className="flex shrink-0 justify-center px-6 pt-6 md:pt-8">
            <SceneHeader
              title={
                session.phase === "team_setup"
                  ? "رحلة إلى بيت لحم"
                  : stage?.titleAr ?? "رحلة إلى بيت لحم"
              }
              subtitle={
                session.phase === "team_setup"
                  ? "The Journey to Bethlehem"
                  : stage?.bibleReference
              }
              icon={session.phase === "team_setup" ? "star" : "map"}
              size="lg"
            />
          </div>

          <main className="relative flex min-h-0 flex-1 flex-col items-center justify-center px-8 text-center">
            <StarMotif className="mb-3 h-16 w-16 md:h-20 md:w-20" />
            <h2 className="text-shadow-deep font-display text-[clamp(1.8rem,3.6vw,4rem)] font-extrabold leading-tight text-gold-gradient">
              {session.phase === "paused"
                ? "اللعبة متوقفة مؤقتًا"
                : session.phase === "team_setup"
                ? "بانتظار تجهيز الفرق..."
                : "جاري تجهيز المشهد..."}
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-candlelight/75 md:text-2xl">
              {session.phase === "paused"
                ? "سيستأنف المنظم الرحلة قريبًا"
                : session.phase === "team_setup"
                ? "يقوم المنظم بإعداد الفرق، ثم تبدأ الرحلة تلقائيًا"
                : "استعدوا… تبدأ المقدمة بعد قليل"}
            </p>
            {session.phase === "paused" ? (
              <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-warm-gold/50 bg-walnut/80 px-5 py-1.5 font-display text-sm font-bold text-warm-gold">
                <Icon name="pause" className="h-4 w-4" />
                مؤقتًا
              </span>
            ) : null}
          </main>

          <div className="shrink-0 px-8 pb-6 md:px-14">
            <Leaderboard teams={leaderboard} className="mx-auto max-w-6xl" />
          </div>
        </div>
      )}
    </CinematicBackground>
  );
}
