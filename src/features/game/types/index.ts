/**
 * Core domain types for The Journey to Bethlehem game.
 * Separated from UI per architecture doc: game rules never live inside UI components.
 */

export type GameStatus = "setup" | "intro" | "in_progress" | "paused" | "finished";
export type ChallengeStatus = "locked" | "ready" | "active" | "revealed" | "completed";

/** Explicit gameplay phases — the single source of truth for the game flow. */
export type GamePhase =
  | "opening"
  | "team_setup"
  | "stage_intro"
  | "question_active"
  | "question_resolved"
  | "stage_completed"
  | "final_results"
  | "paused";

export type QuestionOutcome = "correct" | "wrong" | "timed_out";

export interface QuestionAward {
  teamId: string;
  points: number;
  eventId: string;
}
export type Difficulty = "easy" | "medium" | "hard" | "expert";
export type ChallengeType =
  | "multiple_choice"
  | "who_am_i"
  | "missing_words"
  | "ordering"
  | "mystery_box"
  | "visual_puzzle"
  | "rapid_fire";
export type PowerUpType = "50_50" | "extra_time" | "double_points" | "second_chance";

export interface Team {
  id: string;
  name: string;
  color: string;
  avatar?: string;
  score: number;
  /** Remaining uses per power-up type (per game). */
  powerUpUsages: Record<PowerUpType, number>;
}

export interface Question {
  id: string;
  stageId: string;
  type: ChallengeType;
  difficulty: Difficulty;
  prompt: string;
  options?: { id: string; text: string }[];
  correctOptionId?: string;
  acceptedAnswers?: string[];
  explanation: string;
  bibleReference?: string;
  points: number;
  timeLimitSeconds: number;
  media?: { image?: string; audio?: string; video?: string };
}

export interface Challenge {
  id: string;
  stageId: string;
  type: ChallengeType;
  title: string;
  order: number;
  difficulty: Difficulty;
  points: number;
  timeLimitSeconds: number;
  content: Question;
  status: ChallengeStatus;
}

export interface Stage {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  order: number;
  bibleReference: string;
  introVideo?: string;
  musicTrack?: string;
  challenges: Challenge[];
  isLocked: boolean;
}

export interface GameSettings {
  teamCount: number;
  timePresetSeconds: number;
  easyPoints: number;
  mediumPoints: number;
  hardPoints: number;
  expertPoints: number;
  /** Whether each power-up type is enabled for this session. */
  powerUpsEnabled: Record<PowerUpType, boolean>;
  /** Uses allowed per power-up type per team per game. */
  powerUpUsesPerTeam: number;
}

export interface ScoreEvent {
  id: string;
  sessionId: string;
  teamId: string;
  delta: number;
  reason: string;
  challengeId?: string;
  createdAt: string;
  undoneAt: string | null;
}

export interface PowerUpUsage {
  id: string;
  sessionId: string;
  teamId: string;
  powerUpType: PowerUpType;
  challengeId?: string;
  usedAt: string;
}

export interface MediaAsset {
  id: string;
  type: "video" | "audio" | "image";
  path: string;
  duration?: number;
  mimeType?: string;
  licenseSource?: string;
  metadata?: Record<string, unknown>;
}

export interface GameSession {
  id: string;
  title: string;
  status: GameStatus;
  /** Explicit flow phase; stays in sync with `status` for compatibility. */
  phase: GamePhase;
  currentStageId: string | null;
  currentStageIndex: number;
  /** Index of the active question inside the current stage (-1 when none). */
  currentQuestionIndex: number;
  currentChallengeId: string | null;
  questionOutcome: QuestionOutcome | null;
  selectedTeamId: string | null;
  /** Auto-award created for the current question (used to reverse on re-mark). */
  questionAward: QuestionAward | null;
  resolvedRemainingSeconds: number | null;
  completedStageIds: string[];
  pausedFromPhase: Exclude<GamePhase, "paused"> | null;
  settings: GameSettings;
  teams: Team[];
  stages: Stage[];
  scoreEvents: ScoreEvent[];
  powerUpUsages: PowerUpUsage[];
  timerEndsAt: string | null;
  isPaused: boolean;
  remainingSecondsAtPause: number | null;
  createdAt: string;
  updatedAt: string;
  finishedAt: string | null;
}

export interface CreateSessionInput {
  title?: string;
  teamCount?: number;
  timePresetSeconds?: number;
}

export interface GameSnapshot {
  session: GameSession;
  savedAt: string;
}
