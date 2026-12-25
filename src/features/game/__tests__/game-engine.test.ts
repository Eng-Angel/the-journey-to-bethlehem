import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  addPoints,
  addTeam,
  advanceQuestion,
  clearSession,
  completeChallenge,
  completeStageIntro,
  computeRemainingSeconds,
  createSession,
  deductPoints,
  finishGame,
  getLeaderboard,
  getTiedTeams,
  isTimerExpired,
  loadSession,
  markQuestionTimedOut,
  nextStage,
  normalizeSession,
  pauseGame,
  pauseTimer,
  proceedToNextStage,
  QUESTION_TIME_SECONDS,
  removeTeam,
  resetGame,
  resetTimer,
  resolveQuestion,
  resumeGame,
  resumeTimer,
  saveSession,
  setCurrentChallenge,
  setTeamCount,
  startGame,
  startTimer,
  undoLastScoreEvent,
  updateSettings,
  updateTeam,
  usePowerUp,
} from "@/features/game/services/game-engine";
import type {
  CreateSessionInput,
  GameSession,
} from "@/features/game/types";

const STAGE_ORDER = [
  "annunciation",
  "journey",
  "no-room",
  "nativity",
  "shepherds",
  "wise-men",
  "final-star",
];

const NAMES = ["فريق أ", "فريق ب", "فريق ج", "فريق د", "فريق هـ", "فريق و"];

function makeSession(input: Partial<CreateSessionInput> = {}): GameSession {
  return createSession({
    title: "Test Session",
    ...input,
  });
}

/** Create a session with `count` teams and give every team a valid name. */
function namedSession(count = 2): GameSession {
  let s = makeSession({ teamCount: count });
  s.teams.forEach((team, i) => {
    s = updateTeam(s, team.id, { name: NAMES[i] ?? `فريق ${i + 1}` });
  });
  return s;
}

/** A game that has been started: phase = stage_intro, stage 1 selected. */
function startedSession(count = 2): GameSession {
  return startGame(namedSession(count));
}

/** A game whose first stage intro is done and first question is active. */
function firstQuestion(count = 2): GameSession {
  return completeStageIntro(startedSession(count));
}

describe("Game session creation & defaults", () => {
  it("creates a session in team setup with exactly 2 unassigned teams", () => {
    const session = makeSession();
    expect(session.status).toBe("setup");
    expect(session.phase).toBe("team_setup");
    expect(session.teams).toHaveLength(2);
    expect(session.teams.map((t) => t.name)).toEqual(["", ""]);
    expect(session.currentStageId).toBeNull();
    expect(session.currentChallengeId).toBeNull();
    expect(session.currentStageIndex).toBe(0);
    expect(session.currentQuestionIndex).toBe(-1);
  });

  it("does not generate predefined team names", () => {
    const session = makeSession();
    for (const team of session.teams) {
      expect(team.name).toBe("");
      expect(team.score).toBe(0);
    }
    // Colours are distinct per team.
    expect(session.teams[0].color).not.toBe(session.teams[1].color);
  });

  it("clamps requested team counts to 2–6", () => {
    expect(makeSession({ teamCount: 1 }).teams).toHaveLength(2);
    expect(makeSession({ teamCount: 9 }).teams).toHaveLength(6);
    expect(makeSession({ teamCount: 4 }).teams).toHaveLength(4);
  });

  it("gives each team one use per power-up", () => {
    const team = makeSession().teams[0];
    expect(team.powerUpUsages["50_50"]).toBe(1);
    expect(team.powerUpUsages.extra_time).toBe(1);
    expect(team.powerUpUsages.double_points).toBe(1);
    expect(team.powerUpUsages.second_chance).toBe(1);
  });

  it("unlocks only the first stage initially", () => {
    const session = makeSession();
    expect(session.stages[0].isLocked).toBe(false);
    expect(session.stages[1].isLocked).toBe(true);
    expect(session.stages[6].isLocked).toBe(true);
  });

  it("keeps the predefined stage order", () => {
    const session = makeSession();
    expect(session.stages.map((s) => s.id)).toEqual(STAGE_ORDER);
    expect(session.stages.map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("assigns 6 ordered challenges per stage, each with a 30s limit", () => {
    const session = makeSession();
    for (const stage of session.stages) {
      expect(stage.challenges).toHaveLength(6);
      expect(stage.challenges.map((c) => c.order)).toEqual([1, 2, 3, 4, 5, 6]);
      for (const c of stage.challenges) {
        expect(c.timeLimitSeconds).toBe(QUESTION_TIME_SECONDS);
        expect(c.status).toBe("locked");
      }
      const easy = stage.challenges.filter((c) => c.difficulty === "easy");
      const medium = stage.challenges.filter((c) => c.difficulty === "medium");
      const hard = stage.challenges.filter((c) => c.difficulty === "hard");
      const expert = stage.challenges.filter((c) => c.difficulty === "expert");
      expect(easy).toHaveLength(2);
      expect(medium).toHaveLength(2);
      expect(hard).toHaveLength(1);
      expect(expert).toHaveLength(1);
    }
  });
});

describe("Team setup commands", () => {
  it("sets team count between 2 and 6, preserving existing teams", () => {
    let session = makeSession();
    session = updateTeam(session, session.teams[0].id, { name: "الأول" });
    const grown = setTeamCount(session, 4);
    expect(grown.teams).toHaveLength(4);
    expect(grown.teams[0].name).toBe("الأول");
    expect(grown.teams[3].name).toBe("");
    expect(grown.settings.teamCount).toBe(4);

    const shrunk = setTeamCount(grown, 3);
    expect(shrunk.teams).toHaveLength(3);
    expect(shrunk.teams[0].name).toBe("الأول");

    // Clamped to the supported range.
    expect(setTeamCount(session, 1).teams).toHaveLength(2);
    expect(setTeamCount(session, 10).teams).toHaveLength(6);
  });

  it("adds a team with an empty name and a fresh colour", () => {
    const session = makeSession();
    const next = addTeam(session, "");
    expect(next.teams).toHaveLength(3);
    expect(next.teams[2].name).toBe("");
  });

  it("rejects duplicate non-empty team names", () => {
    const session = namedSession(2);
    expect(() => addTeam(session, "فريق أ")).toThrow("Team name already exists");
  });

  it("renames a team and allows clearing a name during setup", () => {
    let session = namedSession(2);
    const id = session.teams[0].id;
    session = updateTeam(session, id, { name: "" });
    expect(session.teams[0].name).toBe("");
    session = updateTeam(session, id, { name: "فريق جديد" });
    expect(session.teams[0].name).toBe("فريق جديد");
  });

  it("rejects duplicate name on update", () => {
    const session = namedSession(2);
    expect(() =>
      updateTeam(session, session.teams[1].id, { name: "فريق أ" })
    ).toThrow("Team name already exists");
  });

  it("updates team colour", () => {
    let session = makeSession();
    const id = session.teams[0].id;
    session = updateTeam(session, id, {
      color: "bg-pine-green text-snow-white",
    });
    expect(session.teams[0].color).toBe("bg-pine-green text-snow-white");
  });

  it("removes a team and keeps teamCount in sync", () => {
    const session = namedSession(3);
    const next = removeTeam(session, session.teams[0].id);
    expect(next.teams).toHaveLength(2);
    expect(next.settings.teamCount).toBe(2);
  });

  it("blocks team changes once the game has started", () => {
    const session = startedSession();
    expect(() => addTeam(session, "فريق جديد")).toThrow(
      "Cannot add team after game has started"
    );
    expect(() => removeTeam(session, session.teams[0].id)).toThrow(
      "Cannot remove team after game has started"
    );
    expect(() =>
      updateTeam(session, session.teams[0].id, { name: "X" })
    ).toThrow("Cannot edit team after game has started");
    expect(() => setTeamCount(session, 3)).toThrow(
      "Cannot change team count after game has started"
    );
  });
});

describe("Starting the game", () => {
  it("requires a name for every team", () => {
    const session = makeSession();
    expect(() => startGame(session)).toThrow("Each team must have a name");

    let partial = updateTeam(session, session.teams[0].id, { name: "فريق أ" });
    expect(() => startGame(partial)).toThrow("Each team must have a name");

    partial = updateTeam(partial, session.teams[1].id, { name: "   " });
    expect(() => startGame(partial)).toThrow("Each team must have a name");
  });

  it("throws starting game with no teams", () => {
    let session = createSession({ teamCount: 2 });
    session = {
      ...session,
      teams: [],
      settings: { ...session.settings, teamCount: 0 },
    };
    expect(() => startGame(session)).toThrow("At least one team is required");
  });

  it("enters the first stage intro automatically and preserves named teams", () => {
    const setup = namedSession(3);
    const session = startGame(setup);
    expect(session.status).toBe("in_progress");
    expect(session.phase).toBe("stage_intro");
    expect(session.currentStageId).toBe("annunciation");
    expect(session.currentStageIndex).toBe(0);
    expect(session.currentChallengeId).toBeNull();
    expect(session.currentQuestionIndex).toBe(-1);
    expect(session.timerEndsAt).toBeNull();
    expect(session.teams.map((t) => t.name)).toEqual(["فريق أ", "فريق ب", "فريق ج"]);
    expect(session.teams.map((t) => t.id)).toEqual(setup.teams.map((t) => t.id));
  });

  it("does not start questions before the intro is completed", () => {
    const session = startedSession();
    expect(session.phase).toBe("stage_intro");
    expect(session.currentChallengeId).toBeNull();
    expect(session.stages[0].challenges.every((c) => c.status !== "active")).toBe(
      true
    );
    expect(session.timerEndsAt).toBeNull();
  });
});

describe("Stage intro & question flow", () => {
  it("opens the first question with a fresh 30s timer after the intro", () => {
    const session = firstQuestion();
    const first = session.stages[0].challenges[0];
    expect(session.phase).toBe("question_active");
    expect(session.currentStageIndex).toBe(0);
    expect(session.currentQuestionIndex).toBe(0);
    expect(session.currentChallengeId).toBe(first.id);
    expect(first.status).toBe("active");
    expect(computeRemainingSeconds(session)).toBe(QUESTION_TIME_SECONDS);
    expect(isTimerExpired(session)).toBe(false);
  });

  it("is idempotent: completing/skipping the intro twice never duplicates questions", () => {
    const session = firstQuestion();
    const again = completeStageIntro(session);
    expect(again).toBe(session);
    expect(again.currentChallengeId).toBe(session.currentChallengeId);
    expect(
      again.stages[0].challenges.filter((c) => c.status === "active")
    ).toHaveLength(1);
  });

  it("never reports expired before a timer exists", () => {
    const session = startedSession();
    expect(isTimerExpired(session)).toBe(false);
    expect(computeRemainingSeconds(session)).toBe(0);
  });

  it("throws advancing before the question is resolved", () => {
    const session = firstQuestion();
    expect(() => advanceQuestion(session)).toThrow(
      "Resolve the current question before moving on"
    );
  });

  it("advances to the next question with a reset 30s timer", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
    try {
      let session = firstQuestion();
      vi.advanceTimersByTime(12000);
      session = resolveQuestion(session, session.teams[0].id, "correct");
      session = advanceQuestion(session);
      const second = session.stages[0].challenges[1];
      expect(session.phase).toBe("question_active");
      expect(session.currentQuestionIndex).toBe(1);
      expect(session.currentChallengeId).toBe(second.id);
      expect(session.stages[0].challenges[0].status).toBe("completed");
      expect(second.status).toBe("active");
      expect(session.questionOutcome).toBeNull();
      expect(session.selectedTeamId).toBeNull();
      expect(computeRemainingSeconds(session)).toBe(QUESTION_TIME_SECONDS);
      expect(
        session.stages[0].challenges.filter((c) => c.status === "active")
      ).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("marks the stage completed after the last question and unlocks the next on proceed", () => {
    let session = firstQuestion();
    for (let q = 0; q < 6; q++) {
      session = resolveQuestion(session, session.teams[0].id, "wrong");
      session = advanceQuestion(session);
    }
    expect(session.phase).toBe("stage_completed");
    expect(session.status).toBe("in_progress");
    expect(session.completedStageIds).toEqual(["annunciation"]);
    expect(session.timerEndsAt).toBeNull();
    expect(session.currentChallengeId).toBeNull();
    expect(session.stages[0].challenges.every((c) => c.status === "completed")).toBe(
      true
    );

    const next = proceedToNextStage(session);
    expect(next.phase).toBe("stage_intro");
    expect(next.currentStageId).toBe("journey");
    expect(next.currentStageIndex).toBe(1);
    expect(next.currentChallengeId).toBeNull();
    expect(next.stages[1].isLocked).toBe(false);
    expect(next.stages[2].isLocked).toBe(true);
  });

  it("proceedToNextStage is a no-op outside stage_completed", () => {
    const session = firstQuestion();
    expect(proceedToNextStage(session)).toBe(session);
  });
});

describe("Answer resolution & scoring", () => {
  it("awards question points once when a team is marked correct", () => {
    let session = firstQuestion();
    const [teamA, teamB] = session.teams;
    const points = session.stages[0].challenges[0].points;
    session = resolveQuestion(session, teamA.id, "correct");

    expect(session.phase).toBe("question_resolved");
    expect(session.questionOutcome).toBe("correct");
    expect(session.selectedTeamId).toBe(teamA.id);
    expect(session.teams.find((t) => t.id === teamA.id)!.score).toBe(points);
    expect(session.teams.find((t) => t.id === teamB.id)!.score).toBe(0);
    expect(session.scoreEvents).toHaveLength(1);
    expect(session.timerEndsAt).toBeNull();
  });

  it("never awards duplicates when the same correct team is marked twice", () => {
    let session = firstQuestion();
    const team = session.teams[0];
    const points = session.stages[0].challenges[0].points;
    session = resolveQuestion(session, team.id, "correct");
    const scoreAfter = session.teams.find((t) => t.id === team.id)!.score;

    const again = resolveQuestion(session, team.id, "correct");
    expect(again).toBe(session);
    expect(session.teams.find((t) => t.id === team.id)!.score).toBe(points);
    expect(scoreAfter).toBe(points);
    expect(session.scoreEvents).toHaveLength(1);
  });

  it("re-marking a different team reverses the previous auto-award", () => {
    let session = firstQuestion();
    const [teamA, teamB] = session.teams;
    const points = session.stages[0].challenges[0].points;
    session = resolveQuestion(session, teamA.id, "correct");
    session = resolveQuestion(session, teamB.id, "correct");

    expect(session.teams.find((t) => t.id === teamA.id)!.score).toBe(0);
    expect(session.teams.find((t) => t.id === teamB.id)!.score).toBe(points);
    expect(session.selectedTeamId).toBe(teamB.id);
    const activeEvents = session.scoreEvents.filter((e) => !e.undoneAt);
    expect(activeEvents).toHaveLength(1);
    expect(activeEvents[0].teamId).toBe(teamB.id);
  });

  it("marking wrong resolves without awarding points and can be corrected", () => {
    let session = firstQuestion();
    const [teamA, teamB] = session.teams;
    session = resolveQuestion(session, teamA.id, "wrong");
    expect(session.phase).toBe("question_resolved");
    expect(session.questionOutcome).toBe("wrong");
    expect(session.teams.every((t) => t.score === 0)).toBe(true);
    expect(session.scoreEvents).toHaveLength(0);

    // Organizer changes their mind → award team B.
    session = resolveQuestion(session, teamB.id, "correct");
    const points = session.stages[0].challenges[0].points;
    expect(session.questionOutcome).toBe("correct");
    expect(session.teams.find((t) => t.id === teamB.id)!.score).toBe(points);
    expect(session.scoreEvents).toHaveLength(1);
  });

  it("throws resolving with an unknown team", () => {
    const session = firstQuestion();
    expect(() => resolveQuestion(session, "nope", "correct")).toThrow(
      "Team not found"
    );
  });

  it("manual scoring helpers still work (add, deduct, undo, leaderboard, ties)", () => {
    const session = makeSession();
    const [a, b, c] = [session.teams[0], session.teams[1], session.teams[0]];
    let s = addPoints(session, a.id, 100, "a", "q1");
    s = addPoints(s, session.teams[1].id, 300, "b", "q1");
    s = addPoints(s, session.teams[0].id, 150, "c", "q1");
    expect(getLeaderboard(s)[0].id).toBe(b.id);
    expect(getLeaderboard(s)[0].score).toBe(300);

    s = deductPoints(s, a.id, 50, "penalty", "q1");
    expect(s.teams.find((t) => t.id === a.id)!.score).toBe(200);

    // Undo removes the last event (the deduction) only.
    s = undoLastScoreEvent(s);
    expect(s.teams.find((t) => t.id === a.id)!.score).toBe(250);
    expect(c.id).toBe(a.id);

    // Ties at top score.
    const tied = getTiedTeams(s);
    expect(tied).toHaveLength(0);
    s = addPoints(s, b.id, -50, "tie", "q2");
    const tiedNow = getTiedTeams(s);
    expect(tiedNow).toHaveLength(2);
    expect(tiedNow.map((t) => t.id)).toEqual(expect.arrayContaining([a.id, b.id]));
  });

  it("throws undo when no events exist or event already undone", () => {
    const session = makeSession();
    expect(() => undoLastScoreEvent(session)).toThrow("No score event to undo");
    let s = firstQuestion();
    s = resolveQuestion(s, s.teams[0].id, "correct");
    s = undoLastScoreEvent(s);
    expect(() => undoLastScoreEvent(s)).toThrow("No score event to undo");
  });
});

describe("Timer behaviour", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("every question timer runs for exactly 30 seconds and expires once", () => {
    const session = firstQuestion();
    vi.advanceTimersByTime(29000);
    expect(computeRemainingSeconds(session)).toBe(1);
    expect(isTimerExpired(session)).toBe(false);

    vi.advanceTimersByTime(1000);
    expect(computeRemainingSeconds(session)).toBe(0);
    expect(isTimerExpired(session)).toBe(true);

    const timedOut = markQuestionTimedOut(session);
    expect(timedOut.phase).toBe("question_resolved");
    expect(timedOut.questionOutcome).toBe("timed_out");
    expect(timedOut.selectedTeamId).toBeNull();
    expect(timedOut.resolvedRemainingSeconds).toBe(0);
    expect(timedOut.timerEndsAt).toBeNull();
    expect(timedOut.teams.every((t) => t.score === 0)).toBe(true);
    expect(timedOut.scoreEvents).toHaveLength(0);

    // Duplicate timeout events are ignored (and an expired active question
    // always resolves to the same timed-out state).
    expect(markQuestionTimedOut(timedOut)).toBe(timedOut);
    const firstTimeout = markQuestionTimedOut(session);
    expect(firstTimeout.questionOutcome).toBe("timed_out");
    expect(markQuestionTimedOut(firstTimeout)).toBe(firstTimeout);

    // Organizer can proceed after a timeout.
    const next = advanceQuestion(timedOut);
    expect(next.phase).toBe("question_active");
    expect(next.currentQuestionIndex).toBe(1);
    expect(computeRemainingSeconds(next)).toBe(QUESTION_TIME_SECONDS);
    expect(next.stages[0].challenges[0].status).toBe("completed");
    expect(next.stages[0].challenges[1].status).toBe("active");
  });

  it("does not mark a timed-out question while time remains or when paused", () => {
    let session = firstQuestion();
    vi.advanceTimersByTime(10000);
    expect(markQuestionTimedOut(session)).toBe(session);

    session = pauseGame(session);
    vi.advanceTimersByTime(60000);
    expect(session.phase).toBe("paused");
    expect(markQuestionTimedOut(session)).toBe(session);
    expect(computeRemainingSeconds(session)).toBe(20);
  });

  it("organizer can still award points manually after a timeout", () => {
    let session = firstQuestion();
    vi.advanceTimersByTime(30000);
    session = markQuestionTimedOut(session);
    const team = session.teams[1];
    const points = session.stages[0].challenges[0].points;
    session = resolveQuestion(session, team.id, "correct");
    expect(session.questionOutcome).toBe("correct");
    expect(session.teams.find((t) => t.id === team.id)!.score).toBe(points);
  });

  it("pausing the game pauses the timer and resuming continues from remaining", () => {
    let session = firstQuestion();
    vi.advanceTimersByTime(10000);
    session = pauseGame(session);
    expect(session.status).toBe("paused");
    expect(session.phase).toBe("paused");
    expect(session.isPaused).toBe(true);
    expect(session.timerEndsAt).toBeNull();
    expect(session.remainingSecondsAtPause).toBe(20);

    vi.advanceTimersByTime(15000);
    expect(computeRemainingSeconds(session)).toBe(20);

    session = resumeGame(session);
    expect(session.status).toBe("in_progress");
    expect(session.phase).toBe("question_active");
    expect(session.isPaused).toBe(false);
    expect(computeRemainingSeconds(session)).toBe(20);

    vi.advanceTimersByTime(5000);
    expect(computeRemainingSeconds(session)).toBe(15);
  });

  it("pausing during the stage intro resumes back to the intro", () => {
    let session = startedSession();
    session = pauseGame(session);
    expect(session.phase).toBe("paused");
    session = resumeGame(session);
    expect(session.phase).toBe("stage_intro");
    expect(session.currentChallengeId).toBeNull();
    expect(session.timerEndsAt).toBeNull();
  });

  it("pause/resume reject invalid states", () => {
    const session = firstQuestion();
    expect(() => resumeGame(session)).toThrow("Can only resume a paused game");
    const paused = pauseGame(session);
    expect(() => pauseGame(paused)).toThrow("Can only pause an in-progress game");
  });

  it("low-level timer helpers still start, pause, resume and reset", () => {
    const session = startedSession();
    let next = startTimer(session);
    expect(computeRemainingSeconds(next)).toBe(30);
    vi.advanceTimersByTime(5000);
    expect(computeRemainingSeconds(next)).toBe(25);

    next = pauseTimer(next);
    expect(next.isPaused).toBe(true);
    expect(next.remainingSecondsAtPause).toBe(25);
    vi.advanceTimersByTime(5000);
    expect(computeRemainingSeconds(next)).toBe(25);

    next = resumeTimer(next);
    vi.advanceTimersByTime(5000);
    expect(computeRemainingSeconds(next)).toBe(20);

    next = resetTimer(next);
    expect(next.timerEndsAt).toBeNull();
    expect(next.remainingSecondsAtPause).toBeNull();
  });
});

describe("Full game flow: team setup → all stages → final results", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("plays every stage in order, one question at a time, to final results", () => {
    let session = makeSession();
    expect(session.phase).toBe("team_setup");
    session = updateTeam(session, session.teams[0].id, { name: "فريق النور" });
    session = updateTeam(session, session.teams[1].id, { name: "فريق النجمة" });
    session = startGame(session);

    for (let stageIndex = 0; stageIndex < STAGE_ORDER.length; stageIndex++) {
      // Stage intro is shown first for the correct stage.
      expect(session.phase).toBe("stage_intro");
      expect(session.currentStageId).toBe(STAGE_ORDER[stageIndex]);
      expect(session.currentStageIndex).toBe(stageIndex);
      expect(session.currentChallengeId).toBeNull();

      session = completeStageIntro(session);
      expect(session.phase).toBe("question_active");

      const stage = session.stages[stageIndex];
      expect(stage.id).toBe(STAGE_ORDER[stageIndex]);

      for (let q = 0; q < stage.challenges.length; q++) {
        expect(session.phase).toBe("question_active");
        expect(session.currentQuestionIndex).toBe(q);
        expect(session.currentChallengeId).toBe(stage.challenges[q].id);
        expect(
          new Date(session.timerEndsAt!).getTime() - Date.now()
        ).toBe(QUESTION_TIME_SECONDS * 1000);
        // Exactly one active question at a time, always in the current stage.
        const activeIds = session.stages.flatMap((s) =>
          s.challenges.filter((c) => c.status === "active").map((c) => c.id)
        );
        expect(activeIds).toEqual([stage.challenges[q].id]);

        const team = session.teams[q % 2];
        vi.advanceTimersByTime(5000);
        session = resolveQuestion(session, team.id, "correct");
        expect(session.phase).toBe("question_resolved");
        session = advanceQuestion(session);
      }

      expect(session.phase).toBe("stage_completed");
      expect(session.completedStageIds).toContain(STAGE_ORDER[stageIndex]);
      expect(session.timerEndsAt).toBeNull();
      session = proceedToNextStage(session);
    }

    expect(session.phase).toBe("final_results");
    expect(session.status).toBe("finished");
    expect(session.timerEndsAt).toBeNull();
    expect(session.currentChallengeId).toBeNull();
    expect(session.completedStageIds).toEqual(STAGE_ORDER);
    expect(session.finishedAt).not.toBeNull();

    // Team A answered even-indexed questions, Team B odd-indexed ones.
    const board = getLeaderboard(session);
    expect(board[0].score).toBeGreaterThan(0);
    let expectedA = 0;
    let expectedB = 0;
    for (const stage of session.stages) {
      stage.challenges.forEach((c, idx) => {
        if (idx % 2 === 0) expectedA += c.points;
        else expectedB += c.points;
      });
    }
    expect(board.map((t) => t.score).sort((a, b) => b - a)).toEqual(
      [Math.max(expectedA, expectedB), Math.min(expectedA, expectedB)]
    );
  });

  it("a wrong/resolved stage with no points still advances correctly", () => {
    let session = firstQuestion();
    for (let q = 0; q < 6; q++) {
      session = resolveQuestion(session, session.teams[0].id, "wrong");
      session = advanceQuestion(session);
    }
    expect(session.phase).toBe("stage_completed");
    expect(getLeaderboard(session).every((t) => t.score === 0)).toBe(true);
    session = proceedToNextStage(session);
    expect(session.phase).toBe("stage_intro");
    expect(session.currentStageId).toBe("journey");
  });
});

describe("Reset & new game", () => {
  it("reset completely clears teams, scores, progress and timer", () => {
    let session = firstQuestion();
    const points = session.stages[0].challenges[0].points;
    session = resolveQuestion(session, session.teams[0].id, "correct");
    session = advanceQuestion(session);
    expect(session.teams[0].score).toBe(points);

    const fresh = resetGame(session);
    expect(fresh.id).not.toBe(session.id);
    expect(fresh.phase).toBe("team_setup");
    expect(fresh.status).toBe("setup");
    expect(fresh.teams).toHaveLength(2);
    expect(fresh.teams.every((t) => t.name === "" && t.score === 0)).toBe(true);
    expect(fresh.scoreEvents).toHaveLength(0);
    expect(fresh.completedStageIds).toHaveLength(0);
    expect(fresh.currentStageId).toBeNull();
    expect(fresh.currentStageIndex).toBe(0);
    expect(fresh.currentQuestionIndex).toBe(-1);
    expect(fresh.currentChallengeId).toBeNull();
    expect(fresh.timerEndsAt).toBeNull();
    expect(fresh.stages.every((s) => s.challenges.every((c) => c.status !== "completed"))).toBe(true);
  });

  it("finishGame jumps to final results and stops the timer", () => {
    const session = finishGame(firstQuestion());
    expect(session.status).toBe("finished");
    expect(session.phase).toBe("final_results");
    expect(session.timerEndsAt).toBeNull();
    expect(session.finishedAt).not.toBeNull();
  });
});

describe("Settings & power-ups", () => {
  it("updates settings only in setup state", () => {
    const session = makeSession();
    const next = updateSettings(session, { timePresetSeconds: 45 });
    expect(next.settings.timePresetSeconds).toBe(45);
    expect(() =>
      updateSettings(startedSession(), { timePresetSeconds: 45 })
    ).toThrow("Settings can only be changed before game starts");
  });

  it("uses a power-up, decrements uses and validates", () => {
    let session = namedSession(2);
    const teamId = session.teams[0].id;
    session = usePowerUp(session, teamId, "50_50", "q1");
    expect(session.teams.find((t) => t.id === teamId)!.powerUpUsages["50_50"]).toBe(0);
    expect(session.powerUpUsages).toHaveLength(1);
    expect(() => usePowerUp(session, teamId, "50_50", "q1")).toThrow(
      "No remaining uses for 50_50"
    );

    const disabled = updateSettings(makeSession(), {
      powerUpsEnabled: {
        "50_50": false,
        extra_time: true,
        double_points: true,
        second_chance: true,
      },
    });
    expect(() =>
      usePowerUp(disabled, disabled.teams[0].id, "50_50", "q1")
    ).toThrow("50_50 is disabled");
  });
});

describe("Legacy helpers & compatibility", () => {
  it("nextStage moves forward and unlocks in order, throwing past the final stage", () => {
    let session = startedSession();
    expect(session.currentStageId).toBe("annunciation");
    const next = nextStage(session);
    expect(next.currentStageId).toBe("journey");
    expect(next.stages[1].isLocked).toBe(false);
    for (let i = 0; i < 6; i++) session = nextStage(session);
    expect(session.currentStageId).toBe("final-star");
    expect(() => nextStage(session)).toThrow("No next stage");
  });

  it("setCurrentChallenge activates only a challenge from the current stage", () => {
    const session = startedSession();
    const id = session.stages[0].challenges[0].id;
    expect(setCurrentChallenge(session, id).currentChallengeId).toBe(id);
    expect(() =>
      setCurrentChallenge(session, session.stages[1].challenges[0].id)
    ).toThrow("Challenge not found in current stage");
  });

  it("completeChallenge marks the challenge done and finishes the stage when last", () => {
    let session = setCurrentChallenge(startedSession(), firstQuestion().currentChallengeId!);
    session = completeChallenge(session);
    expect(session.stages[0].challenges[0].status).toBe("completed");
    expect(session.currentChallengeId).toBeNull();
    expect(session.phase).toBe("question_resolved");
    expect(() => completeChallenge(firstQuestion())).not.toThrow();
    expect(() => completeChallenge(startedSession())).toThrow("No active challenge");
  });
});

describe("Persistence & state repair", () => {
  it("saves and loads a consistent session", () => {
    const session = firstQuestion();
    saveSession(session);
    const loaded = loadSession();
    expect(loaded).not.toBeNull();
    expect(loaded?.id).toBe(session.id);
    expect(loaded?.phase).toBe("question_active");
    expect(loaded?.currentChallengeId).toBe(session.currentChallengeId);
    expect(loaded?.teams).toHaveLength(2);
    expect(loaded?.timerEndsAt).toBe(session.timerEndsAt);
    clearSession();
    expect(loadSession()).toBeNull();
  });

  it("migrates a legacy session without phase fields", () => {
    const active = firstQuestion();
    const legacy = {
      ...active,
      phase: undefined,
      currentStageIndex: undefined,
      currentQuestionIndex: undefined,
      questionOutcome: undefined,
      selectedTeamId: undefined,
      questionAward: undefined,
      resolvedRemainingSeconds: undefined,
      completedStageIds: undefined,
      pausedFromPhase: undefined,
    } as unknown as GameSession;
    const normalized = normalizeSession(legacy);
    expect(normalized.phase).toBe("question_active");
    expect(normalized.currentStageIndex).toBe(0);
    expect(normalized.currentQuestionIndex).toBe(0);
    expect(normalized.currentChallengeId).toBe(active.currentChallengeId);
    expect(normalized.settings.teamCount).toBe(2);
  });

  it("repairs an invalid active question reference", () => {
    const active = firstQuestion();
    const broken = {
      ...active,
      currentChallengeId: "does-not-exist",
    } as GameSession;
    const normalized = normalizeSession(broken);
    expect(normalized.phase).toBe("question_active");
    expect(normalized.currentChallengeId).toBe(
      broken.stages[0].challenges[0].id
    );
    expect(
      normalized.stages.flatMap((s) =>
        s.challenges.filter((c) => c.status === "active")
      )
    ).toHaveLength(1);
  });

  it("clears duplicate active questions and repairs skipped-stage states", () => {
    const active = firstQuestion();
    const broken: GameSession = {
      ...active,
      stages: active.stages.map((s) => ({
        ...s,
        challenges: s.challenges.map((c) => ({ ...c, status: "active" as const })),
      })),
    };
    const normalized = normalizeSession(broken);
    expect(
      normalized.stages.flatMap((s) =>
        s.challenges.filter((c) => c.status === "active")
      )
    ).toHaveLength(1);
    expect(normalized.currentChallengeId).toBe(active.currentChallengeId);
  });

  it("restores a stage intro without starting its questions", () => {
    const intro = startedSession();
    const restored = normalizeSession(intro);
    expect(restored.phase).toBe("stage_intro");
    expect(restored.currentChallengeId).toBeNull();
    expect(restored.currentQuestionIndex).toBe(-1);
    expect(restored.timerEndsAt).toBeNull();
    // Then completing it once opens exactly one question.
    const after = completeStageIntro(restored);
    expect(after.phase).toBe("question_active");
    expect(after.currentQuestionIndex).toBe(0);
  });

  it("restores remaining time for an active question, or marks it expired safely", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
    try {
      const active = firstQuestion();
      vi.advanceTimersByTime(10000);
      const restored = normalizeSession(
        JSON.parse(JSON.stringify(active)) as GameSession
      );
      expect(restored.phase).toBe("question_active");
      expect(computeRemainingSeconds(restored)).toBe(20);

      vi.advanceTimersByTime(25000);
      const expired = normalizeSession(
        JSON.parse(JSON.stringify(active)) as GameSession
      );
      expect(expired.phase).toBe("question_active");
      expect(computeRemainingSeconds(expired)).toBe(0);
      expect(isTimerExpired(expired)).toBe(true);
      const after = markQuestionTimedOut(expired);
      expect(after.phase).toBe("question_resolved");
      expect(after.questionOutcome).toBe("timed_out");
    } finally {
      vi.useRealTimers();
    }
  });

  it("derives missing timer for an active question after refresh", () => {
    const active = firstQuestion();
    const broken: GameSession = {
      ...active,
      timerEndsAt: null,
      isPaused: false,
      remainingSecondsAtPause: null,
    };
    const normalized = normalizeSession(broken);
    expect(normalized.phase).toBe("question_active");
    expect(normalized.timerEndsAt).not.toBeNull();
    expect(computeRemainingSeconds(normalized)).toBeGreaterThan(0);
  });

  it("normalizes finished and paused sessions consistently", () => {
    const finished = finishGame(firstQuestion());
    const nf = normalizeSession(finished);
    expect(nf.phase).toBe("final_results");
    expect(nf.status).toBe("finished");
    expect(nf.timerEndsAt).toBeNull();

    const paused = pauseGame(firstQuestion());
    const np = normalizeSession(paused);
    expect(np.phase).toBe("paused");
    expect(np.status).toBe("paused");
    expect(np.isPaused).toBe(true);
    expect(np.pausedFromPhase).toBe("question_active");
  });

  it("falls back to a clean session for corrupt stored data", () => {
    const normalized = normalizeSession({} as GameSession);
    expect(normalized.phase).toBe("team_setup");
    expect(normalized.teams).toHaveLength(2);
  });
});
