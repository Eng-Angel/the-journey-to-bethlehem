"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { OrganizerShell } from "@/components/organizer/organizer-shell";
import { useGameState } from "@/features/game/hooks/use-game-state";
import { MediaControlGroup } from "@/components/media/media-control-group";
import { DarkPanel, PanelHeading, EmptyState } from "@/components/ui/panels";
import { Icon } from "@/components/ui/icons";
import {
  ButtonLink,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/buttons";
import { getTeamTheme } from "@/components/ui/team-theme";
import { cn } from "@/lib/cn";
import {
  MAX_TEAMS,
  MIN_TEAMS,
  TEAM_COLOR_OPTIONS,
} from "@/features/game/services/game-engine";
import type { PowerUpType } from "@/features/game/types";

const POWER_UPS: Array<{ id: PowerUpType; label: string }> = [
  { id: "50_50", label: "50/50 — حذف اختيارين خاطئين" },
  { id: "extra_time", label: "وقت إضافي" },
  { id: "double_points", label: "مضاعفة النقاط" },
  { id: "second_chance", label: "فرصة ثانية" },
];

const TEAM_COUNT_OPTIONS = Array.from(
  { length: MAX_TEAMS - MIN_TEAMS + 1 },
  (_, i) => MIN_TEAMS + i
);

export default function OrganizerSetupPage() {
  const router = useRouter();
  const {
    session,
    addNewTeam,
    deleteTeam,
    editTeam,
    changeTeamCount,
    changeSettings,
    startNewGame,
  } = useGameState({}, { autoFlow: true });

  const [teamError, setTeamError] = useState<string | null>(null);

  if (!session) {
    return (
      <div className="relative flex h-screen w-full items-center justify-center bg-midnight text-snow-white">
        <p className="font-display text-lg text-candlelight/80">
          جاري تحميل اللعبة...
        </p>
      </div>
    );
  }

  const allNamed =
    session.teams.length > 0 &&
    session.teams.every((t) => t.name.trim().length > 0);
  const canContinue = session.status === "setup" && allNamed;

  const handleNameChange = (teamId: string, name: string) => {
    setTeamError(null);
    try {
      editTeam(teamId, { name });
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      setTeamError(
        message.includes("already exists")
          ? "هذا الاسم مستخدم بالفعل، اختر اسمًا آخر."
          : "تعذر تعديل اسم الفريق."
      );
    }
  };

  const handleContinue = () => {
    if (!allNamed) {
      setTeamError("يرجى إدخال اسم لكل فريق قبل المتابعة.");
      return;
    }
    try {
      startNewGame();
      // Entering the first stage is automatic; the control console shows the
      // stage intro and lets the organizer skip or replay it.
      router.push("/organizer/control");
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      setTeamError(
        message.includes("must have a name") || message.includes("At least one team")
          ? "يرجى إدخال اسم لكل فريق قبل المتابعة."
          : "تعذر بدء اللعبة."
      );
    }
  };

  const handleAddTeam = () => {
    if (session.teams.length >= MAX_TEAMS) return;
    try {
      addNewTeam("");
      setTeamError(null);
    } catch (e) {
      setTeamError(e instanceof Error ? e.message : "فشل إضافة الفريق");
    }
  };

  const handleRemoveTeam = (teamId: string) => {
    if (session.teams.length <= MIN_TEAMS) {
      setTeamError(`يجب أن يكون هناك ${MIN_TEAMS} فرق على الأقل.`);
      return;
    }
    deleteTeam(teamId);
    setTeamError(null);
  };

  return (
    <OrganizerShell
      active="setup"
      title="إعداد الفرق"
      headerAction={
        <ButtonLink href="/organizer" variant="dark" size="sm" icon="back">
          لوحة التحكم
        </ButtonLink>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span
            className={cn(
              "text-xs",
              teamError ? "font-bold text-[#ffb3bd]" : "text-candlelight/55"
            )}
            role={teamError ? "alert" : undefined}
          >
            {teamError ??
              (allNamed
                ? `${session.teams.length} فرق جاهزة — سيبدأ العرض بالمرحلة الأولى تلقائيًا`
                : "أدخل اسمًا لكل فريق للمتابعة")}
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <ButtonLink href="/organizer" variant="dark" size="sm">
              إلغاء
            </ButtonLink>
            <PrimaryButton
              size="sm"
              icon="next"
              onClick={handleContinue}
              disabled={!canContinue}
            >
              متابعة
            </PrimaryButton>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {/* Session info */}
        <DarkPanel className="p-4 md:p-5">
          <PanelHeading icon="book" title="معلومات الجلسة" />
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="session-title"
                className="mb-1.5 block text-xs font-bold text-candlelight/60"
              >
                اسم الجلسة
              </label>
              <input
                id="session-title"
                defaultValue={session.title}
                className="field-input"
              />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold text-candlelight/60">
                عدد الفرق
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TEAM_COUNT_OPTIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      changeTeamCount(n);
                      setTeamError(null);
                    }}
                    aria-pressed={session.teams.length === n}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold",
                      session.teams.length === n
                        ? "border-[#f9e8bd] bg-[linear-gradient(180deg,#f2d596,#c2924a)] text-[#1b130d]"
                        : "border-warm-gold/30 bg-midnight/45 text-candlelight hover:border-warm-gold/70"
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </DarkPanel>

        {/* Teams configuration */}
        <DarkPanel className="p-4 md:p-5">
          <PanelHeading
            icon="users"
            title={`الفرق (${session.teams.length})`}
            subtitle="أدخل اسم كل فريق واختر لونه — لا تُولَّد الأسماء تلقائيًا"
            action={
              <SecondaryButton
                size="sm"
                icon="plus"
                onClick={handleAddTeam}
                disabled={session.teams.length >= MAX_TEAMS}
              >
                إضافة فريق
              </SecondaryButton>
            }
          />

          <div className="space-y-2.5">
            {session.teams.map((team, index) => {
              const theme = getTeamTheme(team.color, index);
              const activeColor = (team.color || "").split(" ")[0];
              return (
                <div
                  key={team.id}
                  className="rounded-xl border border-warm-gold/15 bg-midnight/35 px-3 py-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                      style={{
                        background: `linear-gradient(180deg, ${theme.light}, ${theme.base})`,
                      }}
                    >
                      <Icon name={theme.icon} className="h-4 w-4 text-[#1a120c]" />
                    </span>
                    <div className="min-w-[180px] flex-1">
                      <label
                        htmlFor={`team-name-${team.id}`}
                        className="sr-only"
                      >
                        اسم الفريق {index + 1}
                      </label>
                      <input
                        id={`team-name-${team.id}`}
                        value={team.name}
                        onChange={(e) =>
                          handleNameChange(team.id, e.target.value)
                        }
                        placeholder={`اسم الفريق ${index + 1}`}
                        aria-label={`اسم الفريق ${index + 1}`}
                        aria-invalid={!team.name.trim()}
                        className={cn(
                          "field-input",
                          !team.name.trim() && "border-burgundy/60"
                        )}
                      />
                    </div>
                    <div
                      className="flex items-center gap-1.5"
                      role="group"
                      aria-label={`لون الفريق ${index + 1}`}
                    >
                      {TEAM_COLOR_OPTIONS.map((opt) => {
                        const optTheme = getTeamTheme(opt.color, index);
                        const selected = activeColor === opt.color.split(" ")[0];
                        return (
                          <button
                            key={opt.color}
                            type="button"
                            onClick={() => {
                              setTeamError(null);
                              try {
                                editTeam(team.id, { color: opt.color });
                              } catch {}
                            }}
                            aria-label={`لون ${opt.label}`}
                            aria-pressed={selected}
                            title={opt.label}
                            className={cn(
                              "h-6 w-6 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold",
                              selected
                                ? "scale-110 border-snow-white shadow-[0_0_0_2px_rgba(214,173,98,0.6)]"
                                : "border-transparent opacity-70 hover:opacity-100"
                            )}
                            style={{
                              background: `linear-gradient(180deg, ${optTheme.light}, ${optTheme.base})`,
                            }}
                          />
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveTeam(team.id)}
                      disabled={session.teams.length <= MIN_TEAMS}
                      aria-label={`حذف الفريق ${index + 1}`}
                      title={
                        session.teams.length <= MIN_TEAMS
                          ? `يجب أن يكون هناك ${MIN_TEAMS} فرق على الأقل`
                          : "حذف الفريق"
                      }
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-warm-gold/25 text-candlelight/60 transition hover:border-burgundy hover:bg-burgundy/25 hover:text-[#ffd6dc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {session.teams.length === 0 && (
              <EmptyState
                icon="users"
                title="لا توجد فرق"
                hint="أضف فريقًا للبدء."
              />
            )}
          </div>
          <p className="mt-3 text-[11px] leading-6 text-candlelight/45">
            ابدأ بفريقين ({MIN_TEAMS}) أو أضف حتى {MAX_TEAMS} فرق. يجب إدخال
            اسم لكل فريق قبل الضغط على «متابعة». بعد المتابعة تُختار المرحلة
            الأولى تلقائيًا وتُعرض مقدمتها السينمائية.
          </p>
        </DarkPanel>

        {/* Time & points */}
        <DarkPanel className="p-4 md:p-5">
          <span id="settings" className="block" aria-hidden="true" />
          <PanelHeading icon="clock" title="إعدادات الوقت والنقاط" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="time-preset"
                className="mb-1.5 block text-xs font-bold text-candlelight/60"
              >
                الوقت المحدد (ثانية)
              </label>
              <select
                id="time-preset"
                defaultValue={String(session.settings.timePresetSeconds)}
                onChange={(e) =>
                  changeSettings({
                    timePresetSeconds: Number(e.target.value),
                  })
                }
                className="field-input"
              >
                {[30, 45, 60].map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[10px] text-candlelight/45">
                كل سؤال يبدأ بمؤقت 30 ثانية
              </p>
            </div>
            <div>
              <label
                htmlFor="easy-points"
                className="mb-1.5 block text-xs font-bold text-candlelight/60"
              >
                نقاط سهلة
              </label>
              <input
                id="easy-points"
                type="number"
                defaultValue={session.settings.easyPoints}
                onChange={(e) =>
                  changeSettings({ easyPoints: Number(e.target.value) || 0 })
                }
                className="field-input"
              />
            </div>
            <div>
              <label
                htmlFor="medium-points"
                className="mb-1.5 block text-xs font-bold text-candlelight/60"
              >
                نقاط متوسطة
              </label>
              <input
                id="medium-points"
                type="number"
                defaultValue={session.settings.mediumPoints}
                onChange={(e) =>
                  changeSettings({
                    mediumPoints: Number(e.target.value) || 0,
                  })
                }
                className="field-input"
              />
            </div>
            <div>
              <label
                htmlFor="hard-points"
                className="mb-1.5 block text-xs font-bold text-candlelight/60"
              >
                نقاط صعبة
              </label>
              <input
                id="hard-points"
                type="number"
                defaultValue={session.settings.hardPoints}
                onChange={(e) =>
                  changeSettings({
                    hardPoints: Number(e.target.value) || 0,
                  })
                }
                className="field-input"
              />
            </div>
          </div>
        </DarkPanel>

        {/* Power-ups */}
        <DarkPanel className="p-4 md:p-5">
          <PanelHeading icon="bolt" title="المساعدات (Power-Ups)" />
          <div className="grid gap-2.5 md:grid-cols-2">
            {POWER_UPS.map((p) => {
              const enabled = session.settings.powerUpsEnabled[p.id] ?? false;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-warm-gold/15 bg-midnight/35 px-3.5 py-3"
                >
                  <span className="font-display text-sm font-bold text-snow-white">
                    {p.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const newEnabled: Record<PowerUpType, boolean> = {
                        ...session.settings.powerUpsEnabled,
                        [p.id]: !enabled,
                      };
                      changeSettings({ powerUpsEnabled: newEnabled });
                    }}
                    role="switch"
                    aria-checked={enabled}
                    aria-label={p.label}
                    className={cn(
                      "relative h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold focus-visible:ring-offset-2 focus-visible:ring-offset-midnight",
                      enabled
                        ? "border-[#f9e8bd] bg-[linear-gradient(180deg,#f2d596,#c2924a)]"
                        : "border-warm-gold/25 bg-midnight/70"
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 h-4.5 w-4.5 rounded-full bg-snow-white shadow-[0_2px_4px_rgba(0,0,0,0.4)] transition-all",
                        enabled ? "end-0.5" : "start-0.5"
                      )}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </DarkPanel>

        {/* Sound settings */}
        <DarkPanel className="p-4 md:p-5">
          <PanelHeading
            icon="volume"
            title="إعدادات الصوت"
            subtitle="مشتركة مع لوحة التحكم وشاشة العرض"
          />
          <MediaControlGroup mode="settings" />
        </DarkPanel>
      </div>
    </OrganizerShell>
  );
}
