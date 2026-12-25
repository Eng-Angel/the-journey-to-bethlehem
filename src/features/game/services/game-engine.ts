/**
 * Game Engine — core domain logic for The Journey to Bethlehem.
 * Pure TypeScript, no UI dependencies. Handles state transitions,
 * scoring, timer, power-ups, and validation.
 *
 * Flow: team_setup → stage_intro → question_active → question_resolved
 *       → (next question | stage_completed) → next stage_intro
 *       → … → final_results
 *
 * Per 03_SYSTEM_ARCHITECTURE.md: game rules never live inside UI components.
 * Per 04_GAMEPLAY_AND_RULES.md: scoring, power-ups, timer, tie handling.
 * Per 08_DATA_MODEL_AND_REALTIME.md: timestamp-based timer (timerEndsAt).
 */

import type {
  Challenge,
  ChallengeStatus,
  CreateSessionInput,
  Difficulty,
  GamePhase,
  GameSession,
  GameSettings,
  GameSnapshot,
  GameStatus,
  PowerUpType,
  PowerUpUsage,
  QuestionOutcome,
  ScoreEvent,
  Stage,
  Team,
} from "@/features/game/types";
import { STAGE_IDS, STAGE_BY_ID } from "@/content/stages/stages";
import { QUESTIONS_BY_STAGE } from "@/content/questions/questions";

const DEFAULT_POINTS: Record<Difficulty, number> = {
  easy: 100,
  medium: 200,
  hard: 300,
  expert: 500,
};

const DEFAULT_POWER_UP_ENABLES: Record<PowerUpType, boolean> = {
  "50_50": true,
  extra_time: true,
  double_points: true,
  second_chance: true,
};

const DEFAULT_POWER_UP_USES_PER_TEAM = 1;

/** Every question lasts exactly 30 seconds, reset for each new question. */
export const QUESTION_TIME_SECONDS = 30;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 6;
export const DEFAULT_TEAM_COUNT = 2;

/** Selectable team colours; stored as the existing theme class pairs. */
export const TEAM_COLOR_OPTIONS: Array<{ color: string; label: string }> = [
  { color: "bg-warm-gold text-midnight-navy", label: "ذهبي" },
  { color: "bg-candlelight text-midnight-navy", label: "قشدي" },
  { color: "bg-pine-green text-snow-white", label: "أخضر" },
  { color: "bg-burgundy text-snow-white", label: "عنابي" },
  { color: "bg-deep-blue text-snow-white", label: "أزرق" },
  { color: "bg-muted-slate text-snow-white", label: "رمادي" },
];

const VALID_PHASES: GamePhase[] = [
  "opening",
  "team_setup",
  "stage_intro",
  "question_active",
  "question_resolved",
  "stage_completed",
  "final_results",
  "paused",
];

function emptyPowerUps(uses: number): Record<PowerUpType, number> {
  return {
    "50_50": uses,
    extra_time: uses,
    double_points: uses,
    second_chance: uses,
  };
}

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}

/**
 * Default game settings based on confirmed specifications:
 * 2 teams by default, 6 challenges per stage, 30s per question,
 * one use per power-up type per team per game.
 */
export function defaultSettings(input: CreateSessionInput = {}): GameSettings {
  const requested = input.teamCount ?? DEFAULT_TEAM_COUNT;
  const teamCount = Math.min(MAX_TEAMS, Math.max(MIN_TEAMS, requested));
  return {
    teamCount,
    timePresetSeconds: input.timePresetSeconds ?? QUESTION_TIME_SECONDS,
    easyPoints: DEFAULT_POINTS.easy,
    mediumPoints: DEFAULT_POINTS.medium,
    hardPoints: DEFAULT_POINTS.hard,
    expertPoints: DEFAULT_POINTS.expert,
    powerUpsEnabled: { ...DEFAULT_POWER_UP_ENABLES },
    powerUpUsesPerTeam: DEFAULT_POWER_UP_USES_PER_TEAM,
  };
}

/**
 * Build default teams. Names start empty/unassigned — the organizer fills
 * them in during team setup. Exactly `count` teams are returned.
 */
export function buildDefaultTeams(count: number): Team[] {
  const safeCount = Math.max(0, count);
  return Array.from({ length: safeCount }, (_, i) => ({
    id: generateId(),
    name: "",
    color: TEAM_COLOR_OPTIONS[i % TEAM_COLOR_OPTIONS.length].color,
    score: 0,
    powerUpUsages: emptyPowerUps(DEFAULT_POWER_UP_USES_PER_TEAM),
  }));
}

/**
 * Build stages with challenges assigned from question content, in the
 * predefined stage order. 6 challenges per stage: 2 Easy, 2 Medium,
 * 1 Hard, 1 Special (expert).
 */
export function buildStages(): Stage[] {
  return STAGE_IDS.map((stageId) => {
    const base = STAGE_BY_ID[stageId];
    const questions = (QUESTIONS_BY_STAGE[stageId] || []).slice();

    // Select 6 challenges: 2 easy, 2 medium, 1 hard, 1 expert (special)
    const easy = questions.filter((q) => q.difficulty === "easy").slice(0, 2);
    const medium = questions.filter((q) => q.difficulty === "medium").slice(0, 2);
    const hard = questions.filter((q) => q.difficulty === "hard").slice(0, 1);
    const special = questions.filter((q) => q.difficulty === "expert").slice(0, 1);

    const selected = [...easy, ...medium, ...hard, ...special];
    selected.sort((a, b) => {
      const order: Record<Difficulty, number> = {
        easy: 0,
        medium: 1,
        hard: 2,
        expert: 3,
      };
      return order[a.difficulty] - order[b.difficulty];
    });

    const challenges: Challenge[] = selected.map((q, idx) => ({
      id: q.id,
      stageId: q.stageId,
      type: q.type,
      title: q.prompt,
      order: idx + 1,
      difficulty: q.difficulty,
      points: q.points ?? DEFAULT_POINTS[q.difficulty],
      timeLimitSeconds: QUESTION_TIME_SECONDS,
      content: { ...q, timeLimitSeconds: QUESTION_TIME_SECONDS },
      status: "locked",
    }));

    // First stage unlocked, rest locked
    return {
      ...base,
      challenges,
      isLocked: base.order > 1,
    };
  });
}

/**
 * Create a new game session in team setup with empty, unassigned teams.
 */
export function createSession(input: CreateSessionInput = {}): GameSession {
  const id = generateId();
  const settings = defaultSettings(input);
  const teams = buildDefaultTeams(settings.teamCount);
  const stages = buildStages();
  const now = nowISO();

  return {
    id,
    title: input.title ?? "رحلة إلى بيت لحم",
    status: "setup",
    phase: "team_setup",
    currentStageId: null,
    currentStageIndex: 0,
    currentQuestionIndex: -1,
    currentChallengeId: null,
    questionOutcome: null,
    selectedTeamId: null,
    questionAward: null,
    resolvedRemainingSeconds: null,
    completedStageIds: [],
    pausedFromPhase: null,
    settings,
    teams,
    stages,
    scoreEvents: [],
    powerUpUsages: [],
    timerEndsAt: null,
    isPaused: false,
    remainingSecondsAtPause: null,
    createdAt: now,
    updatedAt: now,
    finishedAt: null,
  };
}

/* ========================================================================
   Team commands
   ======================================================================== */

export function addTeam(session: GameSession, name: string): GameSession {
  if (session.status !== "setup") {
    throw new Error("Cannot add team after game has started");
  }
  if (session.teams.length >= MAX_TEAMS) {
    throw new Error(`Maximum ${MAX_TEAMS} teams allowed`);
  }
  const trimmed = name.trim();
  if (trimmed) {
    const existing = session.teams.find((t) => t.name === trimmed);
    if (existing) {
      throw new Error("Team name already exists");
    }
  }

  const team: Team = {
    id: generateId(),
    name: name,
    color:
      TEAM_COLOR_OPTIONS[session.teams.length % TEAM_COLOR_OPTIONS.length].color,
    score: 0,
    powerUpUsages: emptyPowerUps(session.settings.powerUpUsesPerTeam),
  };

  return {
    ...session,
    teams: [...session.teams, team],
    settings: { ...session.settings, teamCount: session.teams.length + 1 },
    updatedAt: nowISO(),
  };
}

export function removeTeam(session: GameSession, teamId: string): GameSession {
  if (session.status !== "setup") {
    throw new Error("Cannot remove team after game has started");
  }
  const teams = session.teams.filter((t) => t.id !== teamId);
  return {
    ...session,
    teams,
    settings: { ...session.settings, teamCount: teams.length },
    updatedAt: nowISO(),
  };
}

export function updateTeam(
  session: GameSession,
  teamId: string,
  updates: Partial<Pick<Team, "name" | "color">>
): GameSession {
  if (session.status !== "setup") {
    throw new Error("Cannot edit team after game has started");
  }
  const nextName = updates.name?.trim();
  if (nextName) {
    const duplicate = session.teams.find(
      (t) => t.id !== teamId && t.name.trim() === nextName
    );
    if (duplicate) {
      throw new Error("Team name already exists");
    }
  }

  return {
    ...session,
    teams: session.teams.map((t) =>
      t.id === teamId ? { ...t, ...updates } : t
    ),
    updatedAt: nowISO(),
  };
}

/**
 * Set the number of teams during setup (clamped to 2–6). Existing teams are
 * preserved when growing/shrinking from the end; new teams start unassigned.
 */
export function setTeamCount(session: GameSession, count: number): GameSession {
  if (session.status !== "setup") {
    throw new Error("Cannot change team count after game has started");
  }
  const target = Math.min(MAX_TEAMS, Math.max(MIN_TEAMS, Math.floor(count)));
  let teams = [...session.teams];
  while (teams.length < target) {
    teams.push({
      id: generateId(),
      name: "",
      color:
        TEAM_COLOR_OPTIONS[teams.length % TEAM_COLOR_OPTIONS.length].color,
      score: 0,
      powerUpUsages: emptyPowerUps(session.settings.powerUpUsesPerTeam),
    });
  }
  if (teams.length > target) {
    teams = teams.slice(0, target);
  }
  return {
    ...session,
    teams,
    settings: { ...session.settings, teamCount: teams.length },
    updatedAt: nowISO(),
  };
}

/* ========================================================================
   Internal question/stage helpers
   ======================================================================== */

function startQuestionState(
  session: GameSession,
  stageIndex: number,
  questionIndex: number
): GameSession {
  const stage = session.stages[stageIndex];
  const challenge = stage?.challenges[questionIndex];
  if (!stage || !challenge) return session;

  const stages = session.stages.map((s, si) => ({
    ...s,
    isLocked: si > stageIndex ? true : s.isLocked,
    challenges: s.challenges.map((c, ci) => {
      if (si === stageIndex && ci === questionIndex) {
        return { ...c, status: "active" as ChallengeStatus };
      }
      // Only one question may be active at a time.
      if (c.status === "active") {
        const completedBefore =
          si < stageIndex || (si === stageIndex && ci < questionIndex);
        return {
          ...c,
          status: (completedBefore ? "completed" : "ready") as ChallengeStatus,
        };
      }
      return c;
    }),
  }));

  const endsAt = new Date(Date.now() + QUESTION_TIME_SECONDS * 1000).toISOString();

  return {
    ...session,
    status: "in_progress",
    phase: "question_active",
    currentStageId: stage.id,
    currentStageIndex: stageIndex,
    currentQuestionIndex: questionIndex,
    currentChallengeId: challenge.id,
    questionOutcome: null,
    selectedTeamId: null,
    questionAward: null,
    resolvedRemainingSeconds: null,
    timerEndsAt: endsAt,
    isPaused: false,
    remainingSecondsAtPause: null,
    pausedFromPhase: null,
    stages,
    updatedAt: nowISO(),
  };
}

/** Reverse an auto-award for the current question (used when re-marking). */
function reverseQuestionAward(session: GameSession): GameSession {
  const award = session.questionAward;
  if (!award) return session;
  const event = session.scoreEvents.find((e) => e.id === award.eventId);
  if (!event || event.undoneAt) {
    return { ...session, questionAward: null };
  }
  return {
    ...session,
    teams: session.teams.map((t) =>
      t.id === award.teamId ? { ...t, score: t.score - award.points } : t
    ),
    scoreEvents: session.scoreEvents.map((e) =>
      e.id === award.eventId ? { ...e, undoneAt: nowISO() } : e
    ),
    questionAward: null,
  };
}

/* ========================================================================
   Game flow commands
   ======================================================================== */

/**
 * Validate the setup and enter the first stage's cinematic intro.
 * Every team must have a non-empty name.
 */
export function startGame(session: GameSession): GameSession {
  if (session.status !== "setup") {
    throw new Error("Game is not in setup state");
  }
  if (session.teams.length === 0) {
    throw new Error("At least one team is required");
  }
  if (session.teams.some((t) => !t.name.trim())) {
    throw new Error("Each team must have a name");
  }

  const stages = session.stages.map((s, i) => ({
    ...s,
    isLocked: i !== 0,
    challenges: s.challenges.map((c) => ({
      ...c,
      status: (i === 0 ? "ready" : "locked") as ChallengeStatus,
    })),
  }));

  return {
    ...session,
    status: "in_progress",
    phase: "stage_intro",
    currentStageId: stages[0]?.id ?? null,
    currentStageIndex: 0,
    currentQuestionIndex: -1,
    currentChallengeId: null,
    questionOutcome: null,
    selectedTeamId: null,
    questionAward: null,
    resolvedRemainingSeconds: null,
    completedStageIds: [],
    pausedFromPhase: null,
    timerEndsAt: null,
    isPaused: false,
    remainingSecondsAtPause: null,
    finishedAt: null,
    stages,
    updatedAt: nowISO(),
  };
}

/**
 * Finish (or skip) the current stage introduction and automatically open
 * the first question with a fresh 30-second timer. Idempotent: repeated
 * calls (video end + skip, two tabs) never start a second question.
 */
export function completeStageIntro(session: GameSession): GameSession {
  if (session.phase !== "stage_intro") return session;
  const stage = session.stages[session.currentStageIndex];
  if (!stage || stage.challenges.length === 0) {
    // A stage without questions is treated as completed.
    return {
      ...session,
      phase: "stage_completed",
      updatedAt: nowISO(),
    };
  }
  return startQuestionState(session, session.currentStageIndex, 0);
}

/**
 * Mark the active question as timed out. Idempotent — safe to call from
 * timer ticks or multiple tabs; never awards points.
 */
export function markQuestionTimedOut(session: GameSession): GameSession {
  if (session.phase !== "question_active" || session.isPaused) return session;
  if (!session.timerEndsAt) return session;
  if (session.questionOutcome === "timed_out") return session;
  if (computeRemainingSeconds(session) > 0) return session;

  return {
    ...session,
    phase: "question_resolved",
    questionOutcome: "timed_out",
    selectedTeamId: null,
    resolvedRemainingSeconds: 0,
    timerEndsAt: null,
    remainingSecondsAtPause: null,
    updatedAt: nowISO(),
  };
}

/**
 * Organizer records which team answered correctly/wrongly for the active
 * question. Marking correct awards the question's points exactly once;
 * re-marking reverses the previous auto-award first, so duplicate score
 * events are impossible. Timed-out questions can still be marked manually.
 */
export function resolveQuestion(
  session: GameSession,
  teamId: string,
  outcome: Exclude<QuestionOutcome, "timed_out">
): GameSession {
  if (session.phase !== "question_active" && session.phase !== "question_resolved") {
    throw new Error("No active question");
  }
  const team = session.teams.find((t) => t.id === teamId);
  if (!team) {
    throw new Error("Team not found");
  }
  const stage = session.stages[session.currentStageIndex];
  const challenge = stage?.challenges.find(
    (c) => c.id === session.currentChallengeId
  );
  if (!challenge) {
    throw new Error("No active question");
  }

  // Same resolution again → no-op (prevents duplicate awards).
  if (
    session.phase === "question_resolved" &&
    session.questionOutcome === outcome &&
    session.selectedTeamId === teamId
  ) {
    return session;
  }

  const wasActive = session.phase === "question_active";
  let next = session;
  if (next.questionAward) next = reverseQuestionAward(next);

  let award = next.questionAward;
  if (outcome === "correct") {
    const points = challenge.points;
    const eventId = generateId();
    const event: ScoreEvent = {
      id: eventId,
      sessionId: next.id,
      teamId,
      delta: points,
      reason: "إجابة صحيحة",
      challengeId: challenge.id,
      createdAt: nowISO(),
      undoneAt: null,
    };
    next = {
      ...next,
      teams: next.teams.map((t) =>
        t.id === teamId ? { ...t, score: t.score + points } : t
      ),
      scoreEvents: [...next.scoreEvents, event],
    };
    award = { teamId, points, eventId };
  }

  const resolvedRemaining = wasActive
    ? computeRemainingSeconds(next)
    : next.resolvedRemainingSeconds ?? 0;

  return {
    ...next,
    phase: "question_resolved",
    questionOutcome: outcome,
    selectedTeamId: teamId,
    questionAward: award,
    resolvedRemainingSeconds: resolvedRemaining,
    timerEndsAt: null,
    remainingSecondsAtPause: null,
    isPaused: false,
    updatedAt: nowISO(),
  };
}

/**
 * Move from a resolved question to the next question in the same stage, or
 * to `stage_completed` when the last question of the stage is done.
 */
export function advanceQuestion(session: GameSession): GameSession {
  if (session.phase !== "question_resolved") {
    throw new Error("Resolve the current question before moving on");
  }
  const stage = session.stages[session.currentStageIndex];
  if (!stage) {
    throw new Error("No current stage");
  }
  if (!session.currentChallengeId) {
    throw new Error("No active question");
  }

  const stages = session.stages.map((s, si) => {
    if (si !== session.currentStageIndex) return s;
    return {
      ...s,
      challenges: s.challenges.map((c) => {
        if (c.id === session.currentChallengeId) {
          return { ...c, status: "completed" as ChallengeStatus };
        }
        if (c.status === "active") {
          return { ...c, status: "ready" as ChallengeStatus };
        }
        return c;
      }),
    };
  });

  const nextQuestion = session.currentQuestionIndex + 1;
  if (nextQuestion < stage.challenges.length) {
    return startQuestionState(
      {
        ...session,
        stages,
        currentChallengeId: null,
        timerEndsAt: null,
        questionOutcome: null,
        selectedTeamId: null,
        questionAward: null,
        resolvedRemainingSeconds: null,
      },
      session.currentStageIndex,
      nextQuestion
    );
  }

  const completedStageIds = session.completedStageIds.includes(stage.id)
    ? session.completedStageIds
    : [...session.completedStageIds, stage.id];

  return {
    ...session,
    status: "in_progress",
    phase: "stage_completed",
    stages,
    currentChallengeId: null,
    currentQuestionIndex: -1,
    questionOutcome: null,
    selectedTeamId: null,
    questionAward: null,
    resolvedRemainingSeconds: null,
    timerEndsAt: null,
    remainingSecondsAtPause: null,
    isPaused: false,
    completedStageIds,
    updatedAt: nowISO(),
  };
}

/**
 * After a stage completes, prepare the next stage's cinematic intro — or
 * finish the game if the final stage was completed. Never skips a stage.
 */
export function proceedToNextStage(session: GameSession): GameSession {
  if (session.phase !== "stage_completed") return session;

  const nextIndex = session.currentStageIndex + 1;
  if (nextIndex >= session.stages.length) {
    return finishGame(session);
  }

  const stages = session.stages.map((s, i) => ({
    ...s,
    isLocked: i === nextIndex ? false : i > nextIndex ? true : s.isLocked,
    challenges: s.challenges.map((c) =>
      i === nextIndex && c.status === "active"
        ? { ...c, status: "ready" as ChallengeStatus }
        : c
    ),
  }));

  return {
    ...session,
    status: "in_progress",
    phase: "stage_intro",
    currentStageId: stages[nextIndex].id,
    currentStageIndex: nextIndex,
    currentQuestionIndex: -1,
    currentChallengeId: null,
    questionOutcome: null,
    selectedTeamId: null,
    questionAward: null,
    resolvedRemainingSeconds: null,
    timerEndsAt: null,
    isPaused: false,
    remainingSecondsAtPause: null,
    pausedFromPhase: null,
    stages,
    updatedAt: nowISO(),
  };
}

export function pauseGame(session: GameSession): GameSession {
  if (session.status !== "in_progress" || session.phase === "paused") {
    throw new Error("Can only pause an in-progress game");
  }
  let timerEndsAt = session.timerEndsAt;
  let remainingSecondsAtPause = session.remainingSecondsAtPause;
  if (session.phase === "question_active" && timerEndsAt) {
    const endsAt = new Date(timerEndsAt).getTime();
    remainingSecondsAtPause = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    timerEndsAt = null;
  }
  return {
    ...session,
    status: "paused",
    phase: "paused",
    pausedFromPhase: session.phase,
    isPaused: true,
    timerEndsAt,
    remainingSecondsAtPause,
    updatedAt: nowISO(),
  };
}

export function resumeGame(session: GameSession): GameSession {
  if (session.status !== "paused" || session.phase !== "paused") {
    throw new Error("Can only resume a paused game");
  }
  const resumePhase: Exclude<GamePhase, "paused"> =
    session.pausedFromPhase ??
    (session.currentChallengeId ? "question_active" : "stage_intro");
  let timerEndsAt: string | null = null;
  let remainingSecondsAtPause = session.remainingSecondsAtPause;
  if (resumePhase === "question_active" && remainingSecondsAtPause !== null) {
    timerEndsAt = new Date(
      Date.now() + remainingSecondsAtPause * 1000
    ).toISOString();
    remainingSecondsAtPause = null;
  }
  return {
    ...session,
    status: "in_progress",
    phase: resumePhase,
    pausedFromPhase: null,
    isPaused: false,
    timerEndsAt,
    remainingSecondsAtPause,
    updatedAt: nowISO(),
  };
}

export function finishGame(session: GameSession): GameSession {
  return {
    ...session,
    status: "finished",
    phase: "final_results",
    pausedFromPhase: null,
    timerEndsAt: null,
    remainingSecondsAtPause: null,
    isPaused: false,
    finishedAt: nowISO(),
    updatedAt: nowISO(),
  };
}

/** Completely reset: fresh session, 2 empty teams, no scores/progress/timer. */
export function resetGame(session: GameSession): GameSession {
  // The old session is intentionally discarded so no scores, teams or
  // progress can leak into the new game.
  void session;
  return createSession({});
}

/* ========================================================================
   Stage navigation (legacy helpers, kept for compatibility)
   ======================================================================== */

export function nextStage(session: GameSession): GameSession {
  if (!session.currentStageId) {
    throw new Error("No current stage");
  }
  const currentIndex = session.stages.findIndex((s) => s.id === session.currentStageId);
  if (currentIndex < 0 || currentIndex >= session.stages.length - 1) {
    throw new Error("No next stage");
  }

  const next = session.stages[currentIndex + 1];
  const stages = session.stages.map((s, i) => {
    if (i === currentIndex + 1) {
      return { ...s, isLocked: false };
    }
    if (i > currentIndex + 1) {
      return { ...s, isLocked: true };
    }
    return s;
  });

  return {
    ...session,
    currentStageId: next.id,
    currentStageIndex: currentIndex + 1,
    currentQuestionIndex: -1,
    currentChallengeId: null,
    phase: "stage_intro",
    questionOutcome: null,
    selectedTeamId: null,
    questionAward: null,
    resolvedRemainingSeconds: null,
    timerEndsAt: null,
    remainingSecondsAtPause: null,
    isPaused: false,
    stages,
    updatedAt: nowISO(),
  };
}

export function setCurrentChallenge(
  session: GameSession,
  challengeId: string
): GameSession {
  const stage = session.stages.find((s) => s.id === session.currentStageId);
  if (!stage) {
    throw new Error("No current stage");
  }
  const challenge = stage.challenges.find((c) => c.id === challengeId);
  if (!challenge) {
    throw new Error("Challenge not found in current stage");
  }

  const stages = session.stages.map((s) => {
    if (s.id !== session.currentStageId) return s;
    return {
      ...s,
      challenges: s.challenges.map((c) =>
        c.id === challengeId
          ? { ...c, status: "active" as ChallengeStatus }
          : c
      ),
    };
  });

  return {
    ...session,
    stages,
    currentChallengeId: challenge.id,
    updatedAt: nowISO(),
  };
}

/* ========================================================================
   Timer (timestamp-based per 08_DATA_MODEL_AND_REALTIME.md)
   ======================================================================== */

export function startTimer(
  session: GameSession,
  secondsOverride?: number
): GameSession {
  if (session.status !== "in_progress") {
    throw new Error("Timer can only start during an active game");
  }
  const seconds = secondsOverride ?? session.settings.timePresetSeconds;
  return {
    ...session,
    timerEndsAt: new Date(Date.now() + seconds * 1000).toISOString(),
    isPaused: false,
    remainingSecondsAtPause: null,
    updatedAt: nowISO(),
  };
}

export function pauseTimer(session: GameSession): GameSession {
  if (!session.timerEndsAt) {
    throw new Error("No active timer to pause");
  }
  const endsAt = new Date(session.timerEndsAt).getTime();
  const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  return {
    ...session,
    isPaused: true,
    timerEndsAt: null,
    remainingSecondsAtPause: remaining,
    updatedAt: nowISO(),
  };
}

export function resumeTimer(session: GameSession): GameSession {
  if (session.remainingSecondsAtPause === null) {
    throw new Error("No paused timer to resume");
  }
  return {
    ...session,
    isPaused: false,
    timerEndsAt: new Date(
      Date.now() + session.remainingSecondsAtPause * 1000
    ).toISOString(),
    remainingSecondsAtPause: null,
    updatedAt: nowISO(),
  };
}

export function resetTimer(session: GameSession): GameSession {
  return {
    ...session,
    timerEndsAt: null,
    isPaused: false,
    remainingSecondsAtPause: null,
    updatedAt: nowISO(),
  };
}

export function computeRemainingSeconds(session: GameSession): number {
  if (session.isPaused) return session.remainingSecondsAtPause ?? 0;
  if (!session.timerEndsAt) return 0;
  const endsAt = new Date(session.timerEndsAt).getTime();
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

/** Only an actually-running timer can be expired. */
export function isTimerExpired(session: GameSession): boolean {
  if (!session.timerEndsAt || session.isPaused) return false;
  return computeRemainingSeconds(session) <= 0;
}

/* ========================================================================
   Scoring (per 04_GAMEPLAY_AND_RULES.md)
   ======================================================================== */

export function addPoints(
  session: GameSession,
  teamId: string,
  delta: number,
  reason: string,
  challengeId?: string
): GameSession {
  const team = session.teams.find((t) => t.id === teamId);
  if (!team) {
    throw new Error("Team not found");
  }

  const event: ScoreEvent = {
    id: generateId(),
    sessionId: session.id,
    teamId,
    delta,
    reason,
    challengeId,
    createdAt: nowISO(),
    undoneAt: null,
  };

  return {
    ...session,
    teams: session.teams.map((t) =>
      t.id === teamId ? { ...t, score: t.score + delta } : t
    ),
    scoreEvents: [...session.scoreEvents, event],
    updatedAt: nowISO(),
  };
}

export function deductPoints(
  session: GameSession,
  teamId: string,
  delta: number,
  reason: string,
  challengeId?: string
): GameSession {
  return addPoints(session, teamId, -Math.abs(delta), reason, challengeId);
}

export function undoLastScoreEvent(session: GameSession): GameSession {
  const last = session.scoreEvents[session.scoreEvents.length - 1];
  if (!last || last.undoneAt) {
    throw new Error("No score event to undo");
  }

  const team = session.teams.find((t) => t.id === last.teamId);
  if (!team) {
    throw new Error("Team not found for last score event");
  }

  const undone: ScoreEvent = {
    ...last,
    undoneAt: nowISO(),
  };

  const clearedAward =
    session.questionAward?.eventId === last.id ? null : session.questionAward;

  return {
    ...session,
    teams: session.teams.map((t) =>
      t.id === last.teamId ? { ...t, score: team.score - last.delta } : t
    ),
    scoreEvents: session.scoreEvents.map((e) =>
      e.id === last.id ? undone : e
    ),
    questionAward: clearedAward,
    updatedAt: nowISO(),
  };
}

/* ========================================================================
   Power-ups
   ======================================================================== */

export function usePowerUp(
  session: GameSession,
  teamId: string,
  powerUpType: PowerUpType,
  challengeId?: string
): GameSession {
  const team = session.teams.find((t) => t.id === teamId);
  if (!team) {
    throw new Error("Team not found");
  }

  if (!session.settings.powerUpsEnabled[powerUpType]) {
    throw new Error(`${powerUpType} is disabled`);
  }

  const remaining = team.powerUpUsages[powerUpType] ?? 0;
  if (remaining <= 0) {
    throw new Error(`No remaining uses for ${powerUpType}`);
  }

  const usage: PowerUpUsage = {
    id: generateId(),
    sessionId: session.id,
    teamId,
    powerUpType,
    challengeId,
    usedAt: nowISO(),
  };

  return {
    ...session,
    teams: session.teams.map((t) =>
      t.id === teamId
        ? {
            ...t,
            powerUpUsages: {
              ...t.powerUpUsages,
              [powerUpType]: (t.powerUpUsages[powerUpType] ?? 0) - 1,
            },
          }
        : t
    ),
    powerUpUsages: [...session.powerUpUsages, usage],
    updatedAt: nowISO(),
  };
}

/* ========================================================================
   Challenge completion (legacy helper, kept for compatibility)
   ======================================================================== */

export function completeChallenge(session: GameSession): GameSession {
  if (!session.currentChallengeId) {
    throw new Error("No active challenge");
  }

  const stages = session.stages.map((s) => {
    if (s.id !== session.currentStageId) return s;
    return {
      ...s,
      challenges: s.challenges.map((c) =>
        c.id === session.currentChallengeId
          ? { ...c, status: "completed" as ChallengeStatus }
          : c
      ),
    };
  });

  const currentStage = stages.find((s) => s.id === session.currentStageId);
  const stageFinished = Boolean(
    currentStage &&
      currentStage.challenges.length > 0 &&
      currentStage.challenges.every((c) => c.status === "completed")
  );
  const completedStageIds =
    stageFinished && currentStage && !session.completedStageIds.includes(currentStage.id)
      ? [...session.completedStageIds, currentStage.id]
      : session.completedStageIds;

  return {
    ...session,
    stages,
    phase: stageFinished ? "stage_completed" : "question_resolved",
    completedStageIds,
    currentChallengeId: null,
    currentQuestionIndex: -1,
    questionOutcome: null,
    selectedTeamId: null,
    questionAward: null,
    resolvedRemainingSeconds: null,
    timerEndsAt: null,
    remainingSecondsAtPause: null,
    updatedAt: nowISO(),
  };
}

/* ========================================================================
   Settings
   ======================================================================== */

export function updateSettings(
  session: GameSession,
  updates: Partial<GameSettings>
): GameSession {
  if (session.status !== "setup") {
    throw new Error("Settings can only be changed before game starts");
  }
  return {
    ...session,
    settings: { ...session.settings, ...updates },
    updatedAt: nowISO(),
  };
}

/* ========================================================================
   Leaderboard
   ======================================================================== */

export function getLeaderboard(session: GameSession): Team[] {
  return [...session.teams].sort((a, b) => b.score - a.score);
}

export function getTiedTeams(session: GameSession): Team[] {
  const leaderboard = getLeaderboard(session);
  if (leaderboard.length < 2) return [];
  const topScore = leaderboard[0].score;
  const tied = leaderboard.filter((t) => t.score === topScore);
  // Only a tie if 2+ teams share the top score
  return tied.length >= 2 ? tied : [];
}

/* ========================================================================
   Persistence & state normalization
   ======================================================================== */

/**
 * Repair / migrate a stored session so a refresh can never restore an
 * inconsistent intermediate state (missing challenge, skipped stage,
 * duplicate active questions, timer from another phase, etc.).
 */
export function normalizeSession(raw: GameSession): GameSession {
  if (
    !raw ||
    typeof raw !== "object" ||
    !Array.isArray(raw.teams) ||
    !Array.isArray(raw.stages) ||
    raw.stages.length === 0
  ) {
    return createSession();
  }

  const defaults = createSession();
  const stages = raw.stages as Stage[];

  const foundIndex = stages.findIndex((s) => s.id === raw.currentStageId);
  const currentStageIndex =
    typeof raw.currentStageIndex === "number" &&
    raw.currentStageIndex >= 0 &&
    raw.currentStageIndex < stages.length
      ? raw.currentStageIndex
      : foundIndex >= 0
      ? foundIndex
      : 0;
  const currentStage = stages[currentStageIndex];

  let status: GameStatus = raw.status ?? "setup";
  let phase: GamePhase =
    raw.phase && VALID_PHASES.includes(raw.phase)
      ? raw.phase
      : status === "finished"
      ? "final_results"
      : status === "paused"
      ? "paused"
      : status === "setup"
      ? "team_setup"
      : raw.currentChallengeId
      ? "question_active"
      : currentStage.challenges.length > 0 &&
        currentStage.challenges.every((c) => c.status === "completed")
      ? "stage_completed"
      : "stage_intro";

  let currentChallengeId = raw.currentChallengeId ?? null;
  let currentQuestionIndex =
    typeof raw.currentQuestionIndex === "number" ? raw.currentQuestionIndex : -1;

  // Validate the active question against the current stage.
  if (phase === "question_active" || phase === "question_resolved") {
    const idx = currentChallengeId
      ? currentStage.challenges.findIndex((c) => c.id === currentChallengeId)
      : -1;
    if (idx >= 0) {
      currentQuestionIndex = idx;
    } else {
      const fallback = currentStage.challenges.findIndex(
        (c) => c.status !== "completed"
      );
      if (fallback >= 0) {
        currentChallengeId = currentStage.challenges[fallback].id;
        currentQuestionIndex = fallback;
        phase = "question_active";
      } else {
        currentChallengeId = null;
        currentQuestionIndex = -1;
        phase =
          currentStage.challenges.length > 0 &&
          currentStage.challenges.every((c) => c.status === "completed")
            ? "stage_completed"
            : "stage_intro";
      }
    }
  }

  // Keep status and phase consistent.
  if (phase === "team_setup" || phase === "opening") {
    phase = "team_setup";
    status = "setup";
    currentChallengeId = null;
    currentQuestionIndex = -1;
  } else if (phase === "final_results") {
    status = "finished";
  } else if (phase === "paused") {
    status = "paused";
  } else {
    status = "in_progress";
  }

  if (phase === "stage_intro" || phase === "stage_completed") {
    currentChallengeId = null;
    currentQuestionIndex = -1;
  }

  const teams: Team[] = raw.teams.map((t, i) => ({
    id: t.id ?? `${raw.id ?? "team"}-${i}`,
    name: typeof t.name === "string" ? t.name : "",
    color: t.color || TEAM_COLOR_OPTIONS[i % TEAM_COLOR_OPTIONS.length].color,
    avatar: t.avatar,
    score: typeof t.score === "number" ? t.score : 0,
    powerUpUsages: {
      "50_50": t.powerUpUsages?.["50_50"] ?? defaults.settings.powerUpUsesPerTeam,
      extra_time:
        t.powerUpUsages?.extra_time ?? defaults.settings.powerUpUsesPerTeam,
      double_points:
        t.powerUpUsages?.double_points ?? defaults.settings.powerUpUsesPerTeam,
      second_chance:
        t.powerUpUsages?.second_chance ?? defaults.settings.powerUpUsesPerTeam,
    },
  }));

  const normalizedStages: Stage[] = stages.map((s, si) => ({
    ...s,
    challenges: (s.challenges ?? []).map((c) => {
      const isCurrent =
        (phase === "question_active" || phase === "question_resolved") &&
        si === currentStageIndex &&
        c.id === currentChallengeId;
      if (isCurrent) return { ...c, status: "active" as ChallengeStatus };
      return c.status === "active"
        ? { ...c, status: "ready" as ChallengeStatus }
        : c;
    }),
  }));

  const completedStageIds = Array.isArray(raw.completedStageIds)
    ? raw.completedStageIds
    : normalizedStages
        .filter(
          (s) =>
            s.challenges.length > 0 &&
            s.challenges.every((c) => c.status === "completed")
        )
        .map((s) => s.id);

  let timerEndsAt = raw.timerEndsAt ?? null;
  let remainingSecondsAtPause =
    typeof raw.remainingSecondsAtPause === "number"
      ? raw.remainingSecondsAtPause
      : null;
  const isPaused =
    phase === "paused" || Boolean(raw.isPaused && phase === "question_active");

  if (
    phase === "stage_intro" ||
    phase === "stage_completed" ||
    phase === "final_results" ||
    phase === "team_setup"
  ) {
    timerEndsAt = null;
  }
  // Restore a running question timer if it is missing after refresh.
  if (
    phase === "question_active" &&
    !timerEndsAt &&
    remainingSecondsAtPause === null &&
    !isPaused
  ) {
    timerEndsAt = new Date(
      Date.now() + QUESTION_TIME_SECONDS * 1000
    ).toISOString();
  }
  if (phase !== "paused" && phase !== "question_active") {
    remainingSecondsAtPause = null;
  }

  return {
    ...raw,
    id: raw.id ?? defaults.id,
    title: raw.title ?? defaults.title,
    status,
    phase,
    currentStageId: phase === "team_setup" ? null : currentStage.id,
    currentStageIndex,
    currentQuestionIndex,
    currentChallengeId,
    questionOutcome: raw.questionOutcome ?? null,
    selectedTeamId: raw.selectedTeamId ?? null,
    questionAward: raw.questionAward ?? null,
    resolvedRemainingSeconds:
      typeof raw.resolvedRemainingSeconds === "number"
        ? raw.resolvedRemainingSeconds
        : phase === "question_resolved" && raw.questionOutcome === "timed_out"
        ? 0
        : null,
    completedStageIds,
    pausedFromPhase:
      phase === "paused"
        ? raw.pausedFromPhase ??
          (currentChallengeId ? "question_active" : "stage_intro")
        : raw.pausedFromPhase ?? null,
    settings: {
      ...defaults.settings,
      ...(raw.settings ?? {}),
      teamCount: teams.length,
      powerUpsEnabled: {
        ...defaults.settings.powerUpsEnabled,
        ...(raw.settings?.powerUpsEnabled ?? {}),
      },
    },
    teams,
    stages: normalizedStages,
    scoreEvents: Array.isArray(raw.scoreEvents) ? raw.scoreEvents : [],
    powerUpUsages: Array.isArray(raw.powerUpUsages) ? raw.powerUpUsages : [],
    timerEndsAt,
    isPaused,
    remainingSecondsAtPause,
    createdAt: raw.createdAt ?? defaults.createdAt,
    updatedAt: raw.updatedAt ?? defaults.updatedAt,
    finishedAt: raw.finishedAt ?? null,
  };
}

const STORAGE_KEY = "jtb:gameSession";

export function saveSession(session: GameSession): void {
  try {
    const snapshot: GameSnapshot = {
      session,
      savedAt: nowISO(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // localStorage may be unavailable in private mode; fail silently
  }
}

export function loadSession(): GameSession | null {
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

export function clearSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Type helper re-export for callers that need the challenge shape. */
export type { Challenge };
