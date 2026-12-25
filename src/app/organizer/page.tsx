"use client";

import { OrganizerShell } from "@/components/organizer/organizer-shell";
import { useGameState } from "@/features/game/hooks/use-game-state";
import { useAudio } from "@/components/media/audio-manager";
import { useMediaControl } from "@/lib/media/control";
import {
  FALLBACK_POSTER,
  getSceneIdForStage,
  getSceneMedia,
} from "@/lib/media/manifest";
import {
  DarkPanel,
  EmptyState,
  PanelHeading,
} from "@/components/ui/panels";
import {
  ButtonLink,
  DangerButton,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/buttons";
import { getTeamTheme } from "@/components/ui/team-theme";
import { cn } from "@/lib/cn";
import type { GamePhase } from "@/features/game/types";

const STATUS_META: Record<GamePhase, { label: string; dot: string }> = {
  opening: { label: "الافتتاحية", dot: "bg-muted-slate" },
  team_setup: { label: "بانتظار إعداد الفرق", dot: "bg-muted-slate" },
  stage_intro: { label: "مقدمة المرحلة", dot: "bg-warm-gold" },
  question_active: { label: "سؤال نشط", dot: "bg-[#4f9a7c]" },
  question_resolved: { label: "بانتظار السؤال التالي", dot: "bg-[#4f9a7c]" },
  stage_completed: { label: "اكتملت المرحلة", dot: "bg-warm-gold" },
  final_results: { label: "انتهت اللعبة", dot: "bg-warm-gold" },
  paused: { label: "متوقف مؤقتًا", dot: "bg-warm-gold" },
};

export default function OrganizerPage() {
  const {
    session,
    currentStage,
    leaderboard,
    pause,
    resume,
    finish,
    reset,
    completeStageIntro,
  } = useGameState({}, { autoFlow: true });
  const { playSfx } = useAudio();
  const { sendCommand } = useMediaControl();

  const click = (action?: () => void) => {
    try {
      playSfx("button_click");
    } catch {
      // optional
    }
    action?.();
  };

  if (!session) {
    return (
      <div className="relative flex h-screen w-full items-center justify-center bg-midnight text-snow-white">
        <p className="font-display text-lg text-candlelight/80">
          جاري تحميل اللعبة...
        </p>
      </div>
    );
  }

  const status = STATUS_META[session.phase];
  const stage = currentStage;
  const poster =
    getSceneMedia(getSceneIdForStage(stage?.id) ?? "opening").poster ??
    FALLBACK_POSTER;
  const totalChallenges = stage?.challenges.length ?? 0;
  const doneChallenges =
    stage?.challenges.filter((c) => c.status === "completed").length ?? 0;
  const progress =
    totalChallenges > 0 ? Math.round((doneChallenges / totalChallenges) * 100) : 0;
  const currentScene = getSceneIdForStage(session.currentStageId) ?? "opening";
  const canEndGame =
    session.status === "in_progress" || session.status === "paused";

  const handleEndGame = () => {
    if (!confirm("هل أنت متأكد من إنهاء اللعبة وعرض النتائج النهائية؟")) return;
    click(finish);
  };

  const handleReset = () => {
    if (!confirm("هل أنت متأكد من إعادة ضبط اللعبة؟ سيُفقد كل التقدم.")) return;
    click(() => {
      reset();
      // Stop any media playing on the projector as part of the full reset.
      sendCommand("stop");
    });
  };

  return (
    <OrganizerShell
      active="dashboard"
      title="لوحة تحكم المنظم"
      headerAction={
        canEndGame ? (
          <DangerButton size="sm" icon="flag" onClick={handleEndGame}>
            إنهاء اللعبة
          </DangerButton>
        ) : session.status === "finished" ? (
          <ButtonLink href="/results" variant="gold" size="sm" icon="trophy">
            عرض النتائج
          </ButtonLink>
        ) : (
          <ButtonLink
            href="/organizer/setup"
            variant="dark"
            size="sm"
            icon="settings"
          >
            إعداد الفرق
          </ButtonLink>
        )
      }
      footer={
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <SecondaryButton
            size="sm"
            icon="play"
            onClick={() => click(() => sendCommand("play", currentScene))}
          >
            تشغيل الفيديو
          </SecondaryButton>
          <SecondaryButton
            size="sm"
            icon="music"
            onClick={() => click(() => sendCommand("play", "challenge"))}
          >
            تشغيل الموسيقى
          </SecondaryButton>
          <ButtonLink
            href="/organizer/control"
            variant="gold"
            size="sm"
            icon="next"
          >
            السؤال التالي
          </ButtonLink>
        </div>
      }
    >
      <div className="grid gap-3 lg:h-full lg:grid-cols-[1.15fr_1.15fr_0.72fr]">
        {/* Game status */}
        <DarkPanel className="p-4 md:p-5">
          <PanelHeading icon="gamepad" title="حالة اللعبة" />
          <div className="flex items-center gap-2.5">
            <span
              className={cn("h-3 w-3 rounded-full", status.dot)}
              aria-hidden="true"
            />
            <span className="font-display text-lg font-extrabold text-candlelight">
              {status.label}
            </span>
          </div>

          <div className="mt-4 flex gap-4">
            <div className="h-28 w-24 shrink-0 overflow-hidden rounded-xl border border-warm-gold/50 bg-midnight shadow-[0_8px_18px_rgba(0,0,0,0.4)]">
              <div
                className="h-full w-full bg-cover bg-center"
                style={{ backgroundImage: `url(${poster})` }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold text-candlelight/50">
                المرحلة الحالية
              </div>
              <div className="font-display text-xl font-extrabold leading-tight text-gold-gradient">
                {stage
                  ? `المرحلة ${stage.order}: ${stage.titleAr}`
                  : "لم تبدأ الرحلة بعد"}
              </div>
              <p className="mt-1 text-sm leading-6 text-candlelight/65">
                {stage
                  ? stage.description
                  : "أضف الفرق وابدأ اللعبة من صفحة إعداد الجلسة."}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs text-candlelight/60">
              <span>تقدم الأسئلة</span>
              <span className="font-mono text-candlelight/80">
                {doneChallenges} / {totalChallenges}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full border border-warm-gold/25 bg-midnight/70">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#f2d596,#c2924a)] transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {session.phase === "team_setup" ? (
              <ButtonLink
                href="/organizer/setup"
                variant="gold"
                size="sm"
                icon="users"
              >
                إعداد الفرق
              </ButtonLink>
            ) : null}
            {session.phase === "stage_intro" ? (
              <PrimaryButton
                size="sm"
                icon="skip"
                onClick={() => click(completeStageIntro)}
              >
                تخطي المقدمة
              </PrimaryButton>
            ) : null}
            {(session.phase === "question_active" ||
              session.phase === "question_resolved" ||
              session.phase === "stage_completed") &&
            session.status === "in_progress" ? (
              <SecondaryButton
                size="sm"
                icon="pause"
                onClick={() => click(pause)}
              >
                إيقاف مؤقت
              </SecondaryButton>
            ) : null}
            {session.status === "paused" ? (
              <PrimaryButton size="sm" icon="play" onClick={() => click(resume)}>
                استئناف
              </PrimaryButton>
            ) : null}
            {session.phase === "final_results" ? (
              <ButtonLink
                href="/results"
                variant="gold"
                size="sm"
                icon="trophy"
              >
                عرض النتائج النهائية
              </ButtonLink>
            ) : null}
            <ButtonLink
              href="/organizer/control"
              variant="dark"
              size="sm"
              icon="gamepad"
            >
              التحكم بالتحدي
            </ButtonLink>
          </div>
        </DarkPanel>

        {/* Teams overview */}
        <DarkPanel className="p-4 md:p-5">
          <PanelHeading
            icon="users"
            title="نظرة عامة على الفرق"
            subtitle={`${leaderboard.length} فرق`}
          />
          {leaderboard.length === 0 ? (
            <EmptyState
              icon="users"
              title="لا توجد فرق بعد"
              hint="أضف الفرق من صفحة إعداد الجلسة."
            />
          ) : (
            <ul className="space-y-2">
              {leaderboard.map((team, index) => {
                const theme = getTeamTheme(team.color, index);
                return (
                  <li
                    key={team.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-warm-gold/15 bg-midnight/35 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full shadow-[0_0_0_2px_rgba(214,173,98,0.25)]"
                        style={{ background: theme.dot }}
                      />
                      <span className="truncate font-display text-sm font-bold text-snow-white">
                        {team.name || "فريق بدون اسم"}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-candlelight">
                      {team.score.toLocaleString("en-US")}{" "}
                      <span className="font-body text-[11px] font-normal text-candlelight/55">
                        نقطة
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-4">
            <ButtonLink
              href="/organizer/setup"
              variant="ghost"
              size="sm"
              icon="users"
              className="w-full"
            >
              إدارة الفرق
            </ButtonLink>
          </div>
        </DarkPanel>

        {/* Quick actions */}
        <DarkPanel className="p-4 md:p-5">
          <PanelHeading icon="bolt" title="إجراءات سريعة" />
          <div className="flex flex-col gap-2.5">
            <ButtonLink
              href="/organizer/control#powerups"
              variant="dark"
              size="sm"
              icon="bolt"
              className="w-full justify-start"
            >
              إضافة مساعدات
            </ButtonLink>
            <ButtonLink
              href="/organizer/control"
              variant="dark"
              size="sm"
              icon="gamepad"
              className="w-full justify-start"
            >
              التحكم بالتحدي
            </ButtonLink>
            <DangerButton
              size="sm"
              icon="refresh"
              className="w-full justify-start"
              onClick={handleReset}
            >
              إعادة ضبط اللعبة
            </DangerButton>
          </div>
        </DarkPanel>
      </div>
    </OrganizerShell>
  );
}
