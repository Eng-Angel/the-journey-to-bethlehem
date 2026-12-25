"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CreateSessionInput,
  GameSession,
  GameSnapshot,
  PowerUpType,
  Team,
} from "@/features/game/types";
import {
  addPoints,
  addTeam,
  advanceQuestion as engineAdvanceQuestion,
  completeChallenge,
  completeStageIntro as engineCompleteStageIntro,
  computeRemainingSeconds,
  createSession,
  deductPoints,
  finishGame,
  getLeaderboard,
  getTiedTeams,
  isTimerExpired,
  markQuestionTimedOut as engineMarkQuestionTimedOut,
  nextStage,
  normalizeSession,
  pauseGame,
  pauseTimer,
  proceedToNextStage as engineProceedToNextStage,
  removeTeam,
  resetGame,
  resetTimer,
  resolveQuestion as engineResolveQuestion,
  resumeGame,
  resumeTimer,
  setCurrentChallenge,
  setTeamCount as engineSetTeamCount,
  startGame,
  startTimer,
  undoLastScoreEvent,
  updateSettings,
  updateTeam,
  usePowerUp as applyPowerUp,
} from "@/features/game/services/game-engine";

const STORAGE_KEY = "jtb:gameSession";

function loadSessionFromStorage(): GameSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const snapshot: GameSnapshot = JSON.parse(raw);
    if (!snapshot?.session) return null;
    return normalizeSession(snapshot.session);
  } catch {
    return null;
  }
}

function saveSessionToStorage(session: GameSession): void {
  try {
    const snapshot: GameSnapshot = {
      session,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // localStorage may be unavailable; fail silently
  }
}

interface UseGameStateOptions {
  /**
   * The organizer tab drives automatic flow transitions: marking a timed-out
   * question and moving from a completed stage to the next stage intro.
   * Display / map / results only read the shared state.
   */
  autoFlow?: boolean;
}

export function useGameState(
  initialInput?: CreateSessionInput,
  options?: UseGameStateOptions
) {
  const autoFlow = options?.autoFlow ?? false;

  // Start from null on both server and client so hydration always matches;
  // the saved session (or a fresh one) is loaded right after mount.
  const [session, setSession] = useState<GameSession | null>(null);
  const initialInputRef = useRef(initialInput);
  const sessionRef = useRef<GameSession | null>(null);

  // Keep the ref in sync with every state update (including cross-tab sync).
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Restore the saved session so a refresh never loses the game. If there is
  // no saved session, create a fresh default one. Deferred to a task so
  // timestamps/random ids are never evaluated during static prerender, which
  // Next.js cacheComponents forbids, and so the first client render matches
  // the server HTML.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (sessionRef.current) return;
      const stored = loadSessionFromStorage();
      const next = stored ?? createSession(initialInputRef.current ?? {});
      sessionRef.current = next;
      setSession(next);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Apply commands synchronously against the latest session so validation
  // errors (e.g. duplicate team name, missing team names) throw to the caller
  // and can be shown in the UI instead of crashing React's render phase.
  const set = useCallback((updater: (prev: GameSession) => GameSession) => {
    const prev = sessionRef.current;
    if (!prev) return;
    const next = updater(prev);
    if (next === prev) return;
    sessionRef.current = next;
    saveSessionToStorage(next);
    setSession(next);
  }, []);

  // Periodic re-render while a timer is running so countdown displays and
  // countdown sounds stay live (remainingSeconds is derived from timerEndsAt).
  const [, setTimerTick] = useState(0);
  const activeTimerEndsAt = session?.timerEndsAt ?? null;
  useEffect(() => {
    if (!activeTimerEndsAt) return;
    const interval = setInterval(() => setTimerTick((t) => t + 1), 250);
    return () => clearInterval(interval);
  }, [activeTimerEndsAt]);

  // Cross-tab sync: when another tab (organizer/display) writes to localStorage,
  // reload the session so both tabs stay in sync (single-device, multi-tab architecture).
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      try {
        const snapshot: GameSnapshot = JSON.parse(event.newValue ?? "null");
        if (snapshot?.session) {
          const next = normalizeSession(snapshot.session);
          sessionRef.current = next;
          setSession(next);
        }
      } catch {
        // Ignore malformed storage events
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const remainingSeconds = session ? computeRemainingSeconds(session) : 0;

  /* ========================================================================
     Automatic flow transitions (organizer tab only)
     ======================================================================== */

  // Timer reached zero → mark the question timed out once (idempotent).
  useEffect(() => {
    if (!autoFlow || !session) return;
    if (session.phase !== "question_active" || session.isPaused) return;
    if (!session.timerEndsAt) return;
    if (remainingSeconds > 0) return;
    const timer = setTimeout(() => {
      set((prev) => engineMarkQuestionTimedOut(prev));
    }, 0);
    return () => clearTimeout(timer);
  }, [autoFlow, session, remainingSeconds, set]);

  // Stage completed → after a short transition, prepare the next stage
  // automatically (or finish the game after the final stage).
  useEffect(() => {
    if (!autoFlow || !session || session.phase !== "stage_completed") return;
    const timer = setTimeout(() => {
      set((prev) => engineProceedToNextStage(prev));
    }, 1800);
    return () => clearTimeout(timer);
  }, [autoFlow, session, set]);

  /* ========================================================================
     Team commands (team setup)
     ======================================================================== */

  const addNewTeam = useCallback(
    (name: string) => {
      set((prev) => addTeam(prev, name));
    },
    [set]
  );

  const deleteTeam = useCallback(
    (teamId: string) => {
      set((prev) => removeTeam(prev, teamId));
    },
    [set]
  );

  const editTeam = useCallback(
    (teamId: string, updates: Partial<Pick<Team, "name" | "color">>) => {
      set((prev) => updateTeam(prev, teamId, updates));
    },
    [set]
  );

  const changeTeamCount = useCallback(
    (count: number) => {
      set((prev) => engineSetTeamCount(prev, count));
    },
    [set]
  );

  /* ========================================================================
     Game flow
     ======================================================================== */

  const startNewGame = useCallback(() => {
    set((prev) => startGame(prev));
  }, [set]);

  const pause = useCallback(() => {
    set((prev) => pauseGame(prev));
  }, [set]);

  const resume = useCallback(() => {
    set((prev) => resumeGame(prev));
  }, [set]);

  const finish = useCallback(() => {
    set((prev) => finishGame(prev));
  }, [set]);

  const reset = useCallback(() => {
    set((prev) => resetGame(prev));
  }, [set]);

  /* ========================================================================
     Stage / question flow (automatic progression)
     ======================================================================== */

  const completeStageIntro = useCallback(() => {
    set((prev) => engineCompleteStageIntro(prev));
  }, [set]);

  const markQuestionTimedOut = useCallback(() => {
    set((prev) => engineMarkQuestionTimedOut(prev));
  }, [set]);

  const resolveQuestion = useCallback(
    (teamId: string, outcome: "correct" | "wrong") => {
      set((prev) => engineResolveQuestion(prev, teamId, outcome));
    },
    [set]
  );

  const advanceQuestion = useCallback(() => {
    set((prev) => engineAdvanceQuestion(prev));
  }, [set]);

  const proceedToNextStage = useCallback(() => {
    set((prev) => engineProceedToNextStage(prev));
  }, [set]);

  const goToNextStage = useCallback(() => {
    set((prev) => nextStage(prev));
  }, [set]);

  const selectChallenge = useCallback(
    (challengeId: string) => {
      set((prev) => setCurrentChallenge(prev, challengeId));
    },
    [set]
  );

  const finishCurrentChallenge = useCallback(() => {
    set((prev) => completeChallenge(prev));
  }, [set]);

  /* ========================================================================
     Timer
     ======================================================================== */

  const beginTimer = useCallback(
    (secondsOverride?: number) => {
      set((prev) => startTimer(prev, secondsOverride));
    },
    [set]
  );

  const haltTimer = useCallback(() => {
    set((prev) => pauseTimer(prev));
  }, [set]);

  const continueTimer = useCallback(() => {
    set((prev) => resumeTimer(prev));
  }, [set]);

  const clearTimer = useCallback(() => {
    set((prev) => resetTimer(prev));
  }, [set]);

  /* ========================================================================
     Scoring
     ======================================================================== */

  const awardPoints = useCallback(
    (teamId: string, delta: number, reason: string, challengeId?: string) => {
      set((prev) => addPoints(prev, teamId, delta, reason, challengeId));
    },
    [set]
  );

  const removePoints = useCallback(
    (teamId: string, delta: number, reason: string, challengeId?: string) => {
      set((prev) => deductPoints(prev, teamId, delta, reason, challengeId));
    },
    [set]
  );

  const undo = useCallback(() => {
    set((prev) => undoLastScoreEvent(prev));
  }, [set]);

  /* ========================================================================
     Power-ups
     ======================================================================== */

  const activatePowerUp = useCallback(
    (teamId: string, powerUpType: PowerUpType, challengeId?: string) => {
      set((prev) => applyPowerUp(prev, teamId, powerUpType, challengeId));
    },
    [set]
  );

  /* ========================================================================
     Settings
     ======================================================================== */

  const changeSettings = useCallback(
    (updates: Partial<Parameters<typeof updateSettings>[1]>) => {
      set((prev) => updateSettings(prev, updates));
    },
    [set]
  );

  /* ========================================================================
     Derived
     ======================================================================== */

  const timerExpired = session
    ? (session.phase === "question_resolved" &&
        session.questionOutcome === "timed_out") ||
      (session.phase === "question_active" && isTimerExpired(session))
    : false;
  const leaderboard = session ? getLeaderboard(session) : [];
  const tiedTeams = session ? getTiedTeams(session) : [];

  const currentStage = session?.currentStageId
    ? session.stages.find((s) => s.id === session.currentStageId)
    : undefined;
  const currentChallenge = session?.currentChallengeId
    ? currentStage?.challenges.find((c) => c.id === session.currentChallengeId)
    : undefined;

  return {
    session,
    phase: session?.phase ?? "team_setup",
    remainingSeconds,
    timerExpired,
    leaderboard,
    tiedTeams,
    currentStage,
    currentChallenge,
    addNewTeam,
    deleteTeam,
    editTeam,
    changeTeamCount,
    startNewGame,
    pause,
    resume,
    finish,
    reset,
    completeStageIntro,
    markQuestionTimedOut,
    resolveQuestion,
    advanceQuestion,
    proceedToNextStage,
    goToNextStage,
    selectChallenge,
    finishCurrentChallenge,
    beginTimer,
    haltTimer,
    continueTimer,
    clearTimer,
    awardPoints,
    removePoints,
    undo,
    activatePowerUp,
    changeSettings,
  };
}
