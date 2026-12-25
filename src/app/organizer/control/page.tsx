"use client";

import { OrganizerShell } from "@/components/organizer/organizer-shell";
import { useGameState } from "@/features/game/hooks/use-game-state";
import { useAudio } from "@/components/media/audio-manager";
import { MediaControlGroup } from "@/components/media/media-control-group";
import { sendSfxEvent } from "@/lib/media/control";
import {
  DarkPanel,
  EmptyState,
  PanelHeading,
  ParchmentPanel,
} from "@/components/ui/panels";
import {
  ButtonLink,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/buttons";
import { CountdownTimer } from "@/components/ui/countdown-timer";
import { Icon } from "@/components/ui/icons";
import { StarMotif } from "@/components/ui/star-motif";
import { getTeamTheme } from "@/components/ui/team-theme";
import { cn } from "@/lib/cn";
import type { GamePhase, PowerUpType } from "@/features/game/types";

const PHASE_LABEL: Record<GamePhase, string> = {
  opening: "الافتتاحية",
  team_setup: "إعداد الفرق",
  stage_intro: "مقدمة المرحلة",
  question_active: "سؤال نشط",
  question_resolved: "تم حل السؤال",
  stage_completed: "اكتملت المرحلة",
  final_results: "النتائج النهائية",
  paused: "متوقف مؤقتًا",
};

const DIFFICULTY_LABEL: Record<string, string> = {
  easy: "سهل",
  medium: "متوسط",
  hard: "صعب",
  expert: "خبير",
};

const POWER_UPS: Array<{ id: PowerUpType; label: string }> = [
  { id: "50_50", label: "50/50" },
  { id: "extra_time", label: "وقت إضافي" },
  { id: "double_points", label: "مضاعفة" },
  { id: "second_chance", label: "فرصة ثانية" },
];

export default function OrganizerControlPage() {
  const {
    session,
    currentStage,
    currentChallenge,
    remainingSeconds,
    timerExpired,
    leaderboard,
    tiedTeams,
    completeStageIntro,
    resolveQuestion,
    advanceQuestion,
    proceedToNextStage,
    pause,
    resume,
    undo,
    activatePowerUp,
    awardPoints,
  } = useGameState({}, { autoFlow: true });

  const { playSfx } = useAudio();

  if (!session) {
    return (
      <div className="relative flex h-screen w-full items-center justify-center bg-midnight text-snow-white">
        <p className="font-display text-lg text-candlelight/80">
          جاري تحميل اللعبة...
        </p>
      </div>
    );
  }

  const stage = currentStage;
  const challenge = currentChallenge;
  const questions = stage?.challenges ?? [];
  const questionNumber =
    session.currentQuestionIndex >= 0
      ? session.currentQuestionIndex + 1
      : challenge
      ? questions.findIndex((c) => c.id === challenge.id) + 1
      : 0;
  const isLastQuestion =
    Boolean(challenge) && questionNumber > 0 && questionNumber === questions.length;
  const nextStage = session.stages[session.currentStageIndex + 1];
  const isQuestionPhase =
    session.phase === "question_active" || session.phase === "question_resolved";
  const hasTimer = isQuestionPhase && Boolean(challenge);
  const canResolve = Boolean(challenge) && isQuestionPhase;
  const displayTimer =
    session.phase === "question_resolved"
      ? session.resolvedRemainingSeconds ?? 0
      : remainingSeconds;
  const resolvedTeam = session.selectedTeamId
    ? session.teams.find((t) => t.id === session.selectedTeamId)
    : undefined;

  const handleSkipIntro = () => {
    try {
      playSfx("button_click");
    } catch {}
    try {
      completeStageIntro();
    } catch (e) {
      alert(e instanceof Error ? e.message : "تعذر بدء السؤال");
    }
  };

  const handleMarkCorrect = (teamId: string) => {
    try {
      playSfx("button_click");
    } catch {}
    // The projector tab owns audio playback; play the result sound there.
    sendSfxEvent("correct_answer");
    try {
      resolveQuestion(teamId, "correct");
    } catch (e) {
      alert(e instanceof Error ? e.message : "تعذر اعتماد الإجابة");
    }
  };

  const handleMarkWrong = (teamId: string) => {
    try {
      playSfx("button_click");
    } catch {}
    sendSfxEvent("wrong_answer");
    try {
      resolveQuestion(teamId, "wrong");
    } catch (e) {
      alert(e instanceof Error ? e.message : "تعذر اعتماد الإجابة");
    }
  };

  const handleNextQuestion = () => {
    try {
      playSfx("button_click");
    } catch {}
    try {
      advanceQuestion();
    } catch (e) {
      alert(e instanceof Error ? e.message : "تعذر الانتقال للسؤال التالي");
    }
  };

  const handleProceed = () => {
    try {
      playSfx("button_click");
    } catch {}
    proceedToNextStage();
  };

  const handlePauseToggle = () => {
    try {
      playSfx("button_click");
    } catch {}
    try {
      if (session.status === "paused") resume();
      else pause();
    } catch (e) {
      alert(e instanceof Error ? e.message : "تعذر تغيير حالة الإيقاف");
    }
  };

  return (
    <OrganizerShell
      active="control"
      title="التحكم بالتحدي"
      headerAction={
        <ButtonLink href="/organizer" variant="dark" size="sm" icon="back">
          لوحة التحكم
        </ButtonLink>
      }
    >
      <div className="space-y-3">
        {/* Status row */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <DarkPanel className="p-4">
            <div className="mb-1 text-[11px] font-bold text-candlelight/50">
              المرحلة
            </div>
            <div className="truncate font-display text-lg font-extrabold text-gold-gradient">
              {stage?.titleAr || "—"}
            </div>
          </DarkPanel>
          <DarkPanel className="p-4">
            <div className="mb-1 text-[11px] font-bold text-candlelight/50">
              السؤال
            </div>
            <div className="truncate font-display text-lg font-extrabold text-candlelight">
              {challenge && questionNumber > 0
                ? `السؤال ${questionNumber} / ${questions.length}`
                : "—"}
            </div>
          </DarkPanel>
          <DarkPanel className="flex items-center justify-between gap-3 p-4">
            <div>
              <div className="mb-1.5 text-[11px] font-bold text-candlelight/50">
                المؤقت
              </div>
              {hasTimer ? (
                <CountdownTimer
                  seconds={displayTimer}
                  expired={timerExpired}
                  size="sm"
                />
              ) : (
                <span className="inline-flex items-center rounded-2xl border-2 border-warm-gold/35 bg-[linear-gradient(180deg,#2c1f16,#150f0b)] px-3 py-1.5 font-mono text-lg font-bold text-candlelight/55">
                  --:--
                </span>
              )}
            </div>
            {session.status === "in_progress" || session.status === "paused" ? (
              <SecondaryButton
                size="sm"
                icon={session.status === "paused" ? "play" : "pause"}
                onClick={handlePauseToggle}
              >
                {session.status === "paused" ? "استئناف" : "إيقاف مؤقت"}
              </SecondaryButton>
            ) : null}
          </DarkPanel>
          <DarkPanel className="p-4">
            <div className="mb-1 text-[11px] font-bold text-candlelight/50">
              حالة اللعبة
            </div>
            <div className="font-display text-lg font-extrabold text-candlelight">
              {PHASE_LABEL[session.phase]}
            </div>
          </DarkPanel>
        </div>

        {/* Stage progress (read-only — progression is automatic) */}
        <DarkPanel className="p-4 md:p-5">
          <PanelHeading
            icon="map"
            title="تقدم المراحل"
            subtitle="تتقدم المراحل تلقائيًا بالترتيب بعد إكمال جميع أسئلة كل مرحلة"
          />
          <div className="flex flex-wrap gap-2">
            {session.stages.map((s, index) => {
              const isCompleted =
                session.completedStageIds.includes(s.id) ||
                (s.challenges.length > 0 &&
                  s.challenges.every((c) => c.status === "completed"));
              const isCurrent =
                index === session.currentStageIndex &&
                session.phase !== "team_setup" &&
                session.phase !== "final_results";
              return (
                <div
                  key={s.id}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-display text-sm font-bold",
                    isCurrent
                      ? "border-[#f9e8bd] bg-[linear-gradient(180deg,#f2d596,#c2924a)] text-[#1b130d] shadow-[0_0_20px_rgba(214,173,98,0.35)]"
                      : isCompleted
                      ? "border-pine-green/60 bg-pine-green/20 text-[#bfe3d5]"
                      : "border-warm-gold/15 bg-midnight/40 text-candlelight/40"
                  )}
                >
                  {isCompleted && !isCurrent ? (
                    <Icon name="check" className="h-4 w-4" />
                  ) : !isCurrent ? (
                    <Icon name="lock" className="h-3.5 w-3.5" />
                  ) : null}
                  {s.order}. {s.titleAr}
                </div>
              );
            })}
          </div>
        </DarkPanel>

        {/* Questions: list + current question controls */}
        <section
          id="questions"
          className="grid gap-3 lg:grid-cols-[1fr_1.65fr]"
        >
          <DarkPanel className="p-4 md:p-5">
            <PanelHeading
              icon="list"
              title="أسئلة المرحلة"
              subtitle={stage ? `${questions.length} أسئلة بالترتيب` : undefined}
            />
            {questions.length === 0 ? (
              <EmptyState
                icon="list"
                title="لم تبدأ المرحلة بعد"
                hint="ستظهر الأسئلة تلقائيًا بعد مقدمة المرحلة."
              />
            ) : (
              <ol className="space-y-2">
                {questions.map((c, idx) => {
                  const isActive = challenge?.id === c.id;
                  const isDone = c.status === "completed";
                  return (
                    <li
                      key={c.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5",
                        isActive
                          ? "border-warm-gold/70 bg-warm-gold/15 text-snow-white"
                          : isDone
                          ? "border-warm-gold/10 bg-midnight/30 text-candlelight/45"
                          : "border-warm-gold/20 bg-midnight/40 text-candlelight"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold",
                            isActive
                              ? "border-warm-gold bg-warm-gold text-[#1b130d]"
                              : "border-warm-gold/30 text-candlelight/65"
                          )}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate font-display text-sm font-bold">
                          {c.title}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-candlelight/55">
                        {DIFFICULTY_LABEL[c.difficulty] ?? c.difficulty}
                        {isDone ? (
                          <Icon name="check" className="h-4 w-4 text-warm-gold" />
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </DarkPanel>

          <DarkPanel className="flex flex-col p-4 md:p-5">
            <PanelHeading
              icon="gamepad"
              title="السؤال الحالي"
              action={
                challenge ? (
                  <span className="rounded-full border border-warm-gold/35 bg-warm-gold/10 px-3 py-1 font-display text-xs font-bold text-warm-gold">
                    {challenge.points} نقطة
                  </span>
                ) : null
              }
            />

            <div className="flex min-h-[260px] flex-1 flex-col items-center justify-center">
              {session.phase === "team_setup" || !stage ? (
                <EmptyState
                  icon="users"
                  title="لم تبدأ اللعبة بعد"
                  hint="أدخل أسماء الفرق ثم اضغط «متابعة» من شاشة إعداد الفرق."
                />
              ) : session.phase === "stage_intro" ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <StarMotif className="h-14 w-14" />
                  <p className="font-display text-xl font-extrabold text-candlelight">
                    مقدمة المرحلة: {stage.titleAr}
                  </p>
                  <p className="max-w-md text-sm leading-7 text-candlelight/65">
                    تُعرض المقدمة السينمائية على شاشة العرض مع التعليق الصوتي
                    والموسيقى. بعد انتهائها يبدأ السؤال الأول تلقائيًا.
                  </p>
                  <PrimaryButton icon="skip" onClick={handleSkipIntro}>
                    تخطي المقدمة وبدء السؤال الأول
                  </PrimaryButton>
                </div>
              ) : isQuestionPhase && challenge ? (
                <div className="flex w-full flex-col gap-3">
                  <ParchmentPanel
                    className="w-full"
                    innerClassName="px-5 py-6 text-center md:px-8"
                  >
                    <div className="mb-1 font-display text-[11px] font-bold tracking-wider text-ink-soft/70">
                      {DIFFICULTY_LABEL[challenge.difficulty] ??
                        challenge.difficulty}{" "}
                      • {challenge.type}
                    </div>
                    <h3 className="font-display text-xl font-extrabold leading-relaxed text-ink md:text-2xl">
                      {challenge.content.prompt}
                    </h3>
                    {challenge.content.options ? (
                      <div className="mx-auto mt-4 grid max-w-lg grid-cols-1 gap-2 text-right sm:grid-cols-2">
                        {challenge.content.options.map((o, idx) => (
                          <div
                            key={o.id}
                            className={cn(
                              "rounded-lg border px-3 py-2 text-sm font-semibold",
                              o.id === challenge.content.correctOptionId
                                ? "border-pine-green/60 bg-pine-green/15 text-[#1f4a3b]"
                                : "border-[#7a5a34]/35 bg-white/25 text-ink"
                            )}
                          >
                            {["أ", "ب", "ج", "د", "هـ", "و"][idx] ?? idx + 1}.{" "}
                            {o.text}
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {challenge.content.bibleReference ? (
                      <div className="mt-4 text-xs font-semibold text-ink-soft/75">
                        {challenge.content.bibleReference}
                      </div>
                    ) : null}
                  </ParchmentPanel>

                  {/* Resolution bar */}
                  <div
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-4 py-3",
                      session.phase === "question_active"
                        ? "border-warm-gold/25 bg-midnight/40"
                        : session.questionOutcome === "correct"
                        ? "border-pine-green/60 bg-pine-green/20"
                        : "border-burgundy/60 bg-burgundy/20"
                    )}
                  >
                    <div className="min-w-0">
                      {session.phase === "question_active" ? (
                        <p className="font-display text-sm font-bold text-candlelight">
                          {timerExpired
                            ? "انتهى الوقت — يُحتسب السؤال منتهيًا دون نقاط"
                            : "بانتظار اعتماد إجابة الفريق"}
                        </p>
                      ) : session.questionOutcome === "correct" ? (
                        <p className="font-display text-sm font-bold text-[#c7e8db]">
                          إجابة صحيحة — {resolvedTeam?.name ?? "الفريق"} حصل على{" "}
                          {challenge.points} نقطة
                        </p>
                      ) : session.questionOutcome === "wrong" ? (
                        <p className="font-display text-sm font-bold text-[#ffd6dc]">
                          إجابة خاطئة — {resolvedTeam?.name ?? "الفريق"} (دون
                          نقاط)
                        </p>
                      ) : (
                        <p className="font-display text-sm font-bold text-[#ffd6dc]">
                          انتهى الوقت — لم تُمنح نقاط. يمكنك اعتماد الفريق الصحيح
                          يدويًا من قسم النقاط.
                        </p>
                      )}
                    </div>
                    {session.phase === "question_resolved" ? (
                      <PrimaryButton
                        size="sm"
                        icon="next"
                        onClick={handleNextQuestion}
                      >
                        {isLastQuestion ? "إنهاء المرحلة" : "السؤال التالي"}
                      </PrimaryButton>
                    ) : (
                      <span className="text-xs text-candlelight/55">
                        حدّد الفريق من قسم «التحكم في النقاط» أدناه
                      </span>
                    )}
                  </div>
                </div>
              ) : session.phase === "stage_completed" ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <StarMotif className="h-14 w-14" />
                  <p className="font-display text-xl font-extrabold text-gold-gradient">
                    اكتملت المرحلة: {stage.titleAr}
                  </p>
                  <p className="max-w-md text-sm leading-7 text-candlelight/65">
                    {nextStage
                      ? `سيتم الانتقال تلقائيًا إلى مقدمة المرحلة التالية: ${nextStage.titleAr}`
                      : "اكتملت جميع المراحل — جاري الانتقال إلى النتائج النهائية"}
                  </p>
                  <PrimaryButton icon="next" onClick={handleProceed}>
                    {nextStage ? "الانتقال إلى المرحلة التالية الآن" : "عرض النتائج"}
                  </PrimaryButton>
                </div>
              ) : session.phase === "final_results" ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <StarMotif className="h-14 w-14" />
                  <p className="font-display text-xl font-extrabold text-gold-gradient">
                    الرحلة اكتملت!
                  </p>
                  <ButtonLink href="/results" variant="gold" size="sm" icon="trophy">
                    عرض النتائج النهائية
                  </ButtonLink>
                </div>
              ) : session.phase === "paused" ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <Icon name="pause" className="h-10 w-10 text-warm-gold" />
                  <p className="font-display text-xl font-extrabold text-candlelight">
                    اللعبة متوقفة مؤقتًا
                  </p>
                  <p className="text-sm text-candlelight/65">
                    المؤقت محفوظ وسيُستأنف من حيث توقّف.
                  </p>
                  <PrimaryButton icon="play" onClick={() => resume()}>
                    استئناف اللعبة
                  </PrimaryButton>
                </div>
              ) : (
                <EmptyState
                  icon="gamepad"
                  title="جاري تجهيز المشهد..."
                  hint="ستبدأ الأسئلة تلقائيًا."
                />
              )}
            </div>
          </DarkPanel>
        </section>

        {/* Scoring controls */}
        <section id="scoring">
          <DarkPanel className="p-4 md:p-5">
            <PanelHeading
              icon="trophy"
              title="التحكم في النقاط"
              subtitle="اختر الفريق الذي أجاب بشكل صحيح لمنحه نقاط السؤال، أو الذي أجاب خطأً"
            />
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {leaderboard.map((t, index) => {
                const theme = getTeamTheme(t.color, index);
                const markedCorrect =
                  session.phase === "question_resolved" &&
                  session.questionOutcome === "correct" &&
                  session.selectedTeamId === t.id;
                const markedWrong =
                  session.phase === "question_resolved" &&
                  session.questionOutcome === "wrong" &&
                  session.selectedTeamId === t.id;
                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-warm-gold/15 bg-midnight/35 p-3"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                          style={{
                            background: `linear-gradient(180deg, ${theme.light}, ${theme.base})`,
                          }}
                        >
                          <Icon
                            name={theme.icon}
                            className="h-3.5 w-3.5 text-[#1a120c]"
                          />
                        </span>
                        <span className="truncate font-display text-sm font-bold text-snow-white">
                          {t.name || "فريق بدون اسم"}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-sm font-bold text-candlelight">
                        {t.score.toLocaleString("en-US")}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleMarkCorrect(t.id)}
                        disabled={!canResolve}
                        className={cn(
                          "flex-1 rounded-lg border px-3 py-2 font-display text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold disabled:cursor-not-allowed disabled:opacity-40",
                          markedCorrect
                            ? "border-pine-green bg-pine-green/50 text-white"
                            : "border-pine-green/70 bg-pine-green/25 text-[#c7e8db] hover:bg-pine-green/40"
                        )}
                      >
                        {markedCorrect ? "صحيح ✓" : "صحيح"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkWrong(t.id)}
                        disabled={!canResolve}
                        className={cn(
                          "flex-1 rounded-lg border px-3 py-2 font-display text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold disabled:cursor-not-allowed disabled:opacity-40",
                          markedWrong
                            ? "border-burgundy bg-burgundy/60 text-white"
                            : "border-burgundy/70 bg-burgundy/30 text-[#ffd6dc] hover:bg-burgundy/45"
                        )}
                      >
                        {markedWrong ? "خطأ ✓" : "خطأ"}
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="rounded-xl border border-warm-gold/15 bg-midnight/35 p-3">
                <div className="mb-2.5 font-display text-sm font-bold text-candlelight">
                  تعديل مخصص
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const pts = prompt("أدخل النقاط (سالب للخصم):");
                      if (pts) {
                        const teamId = leaderboard[0]?.id;
                        if (teamId) {
                          awardPoints(
                            teamId,
                            Number(pts),
                            "تعديل يدوي",
                            challenge?.id
                          );
                        }
                      }
                    }}
                    className="flex-1 rounded-lg border border-warm-gold/35 bg-midnight/50 px-3 py-2 font-display text-sm font-bold text-candlelight transition hover:border-warm-gold hover:bg-warm-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold"
                  >
                    تطبيق
                  </button>
                  <button
                    type="button"
                    onClick={undo}
                    className="flex-1 rounded-lg border border-warm-gold/25 bg-midnight/50 px-3 py-2 font-display text-sm font-bold text-candlelight/80 transition hover:border-warm-gold hover:text-candlelight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold"
                  >
                    تراجع
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-candlelight/45">
                  التعديل المخصص يُطبَّق على الفريق المتصدر
                </p>
              </div>
            </div>
          </DarkPanel>
        </section>

        {/* Power-ups + Tie-breaker */}
        <section id="powerups">
          {tiedTeams.length > 0 ? (
            <DarkPanel className="border-burgundy/50 p-4 md:p-5">
              <PanelHeading icon="trophy" title="تساوي في النقاط!" />
              <p className="mb-4 text-sm text-candlelight/85">
                الفرق المتعادلة: {tiedTeams.map((t) => t.name).join("، ")}
              </p>
              <PrimaryButton icon="star" onClick={() => {}}>
                سؤال كسر التعادل
              </PrimaryButton>
            </DarkPanel>
          ) : (
            <DarkPanel className="p-4 md:p-5">
              <PanelHeading icon="bolt" title="المساعدات (Power-Ups)" />
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {POWER_UPS.map((p) => {
                  const enabled =
                    session.settings.powerUpsEnabled[p.id] ?? false;
                  const teamUses = leaderboard.map((t) => ({
                    id: t.id,
                    name: t.name || "فريق",
                    uses: t.powerUpUsages[p.id] ?? 0,
                  }));
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col gap-2 rounded-xl border border-warm-gold/15 bg-midnight/35 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-snow-white">
                          {p.label}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            enabled
                              ? "bg-warm-gold/15 text-warm-gold"
                              : "bg-midnight/60 text-candlelight/40"
                          )}
                        >
                          {enabled ? "مفعل" : "معطل"}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {teamUses.map((tu) => (
                          <div
                            key={tu.id}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="truncate text-candlelight/55">
                              {tu.name}
                            </span>
                            <span className="shrink-0 text-candlelight/80">
                              {tu.uses} استخدام
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const teamId = leaderboard[0]?.id;
                          if (teamId) {
                            try {
                              activatePowerUp(teamId, p.id, challenge?.id);
                              sendSfxEvent(
                                p.id === "double_points"
                                  ? "double_points"
                                  : p.id === "50_50"
                                  ? "mystery_box_open"
                                  : "stage_unlock"
                              );
                            } catch (e) {
                              alert(
                                e instanceof Error ? e.message : "فشل الاستخدام"
                              );
                            }
                          }
                        }}
                        disabled={!enabled || !canResolve}
                        className={cn(
                          "mt-1 w-full rounded-lg border px-3 py-2 font-display text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold disabled:cursor-not-allowed",
                          enabled && canResolve
                            ? "border-warm-gold/45 bg-warm-gold/10 text-warm-gold hover:bg-warm-gold/20"
                            : "border-warm-gold/10 bg-midnight/30 text-candlelight/35"
                        )}
                      >
                        استخدام
                      </button>
                    </div>
                  );
                })}
              </div>
            </DarkPanel>
          )}
        </section>

        {/* Media controls — drives playback, audio and SFX on /display */}
        <section id="media">
          <DarkPanel className="p-4 md:p-5">
            <PanelHeading
              icon="media"
              title="التحكم بالوسائط"
              subtitle="يشغّل المشاهد والموسيقى والمؤثرات على شاشة العرض"
            />
            <MediaControlGroup
              mode="full"
              currentStageId={session.currentStageId}
            />
          </DarkPanel>
        </section>
      </div>
    </OrganizerShell>
  );
}
