"use client";

import React from "react";
import Link from "next/link";
import { CinematicBackground } from "@/components/ui/cinematic-background";
import { SceneHeader } from "@/components/ui/scene-header";
import { Icon, type IconName } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export type OrganizerSection = "dashboard" | "control" | "setup";

interface NavItem {
  id: string;
  label: string;
  icon: IconName;
  href: string;
  active: OrganizerSection[];
}

const NAV: NavItem[] = [
  {
    id: "control",
    label: "التحكم باللعبة",
    icon: "gamepad",
    href: "/organizer/control",
    active: ["dashboard", "control"],
  },
  {
    id: "teams",
    label: "الفرق",
    icon: "users",
    href: "/organizer/setup",
    active: ["setup"],
  },
  {
    id: "questions",
    label: "الأسئلة",
    icon: "list",
    href: "/organizer/control#questions",
    active: [],
  },
  {
    id: "powerups",
    label: "المساعدات",
    icon: "bolt",
    href: "/organizer/control#powerups",
    active: [],
  },
  {
    id: "media",
    label: "الوسائط",
    icon: "media",
    href: "/organizer/control#media",
    active: [],
  },
  {
    id: "settings",
    label: "الإعدادات",
    icon: "settings",
    href: "/organizer/setup#settings",
    active: [],
  },
];

interface OrganizerShellProps {
  active: OrganizerSection;
  title: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Organizer console frame: cinematic village backdrop, plaque header,
 * icon sidebar (right in RTL), scrollable main area and optional action bar.
 */
export function OrganizerShell({
  active,
  title,
  headerAction,
  footer,
  children,
}: OrganizerShellProps) {
  return (
    <CinematicBackground
      variant="organizer"
      overlay="light"
      snowCount={14}
      className="h-screen overflow-hidden"
    >
      <div className="flex h-screen w-full flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-4 py-3 md:px-6">
          <Link
            href="/"
            aria-label="العودة إلى الشاشة الرئيسية"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-warm-gold/40 bg-midnight/60 text-warm-gold transition hover:border-warm-gold hover:bg-warm-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold"
          >
            <Icon name="home" className="h-5 w-5" />
          </Link>
          <SceneHeader title={title} icon="crown" size="sm" className="min-w-0" />
          <div className="flex shrink-0 items-center justify-end gap-2">
            {headerAction}
          </div>
        </header>

        {/* Compact nav for narrow screens */}
        <nav
          className="no-scrollbar mx-3 mb-2 flex items-center gap-2 overflow-x-auto md:hidden"
          aria-label="أقسام لوحة المنظم"
        >
          {NAV.map((item) => {
            const isActive = item.active.includes(active);
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-display text-xs font-bold transition",
                  isActive
                    ? "border-[#f9e8bd] bg-[linear-gradient(180deg,#f2d596,#c2924a)] text-[#1b130d]"
                    : "border-warm-gold/30 bg-midnight/55 text-candlelight/80"
                )}
              >
                <Icon name={item.icon} className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3 md:gap-4 md:px-5 md:pb-4">
          <aside
            className="hidden w-[96px] shrink-0 flex-col gap-2 overflow-y-auto rounded-2xl border border-warm-gold/30 bg-[linear-gradient(180deg,rgba(38,26,18,0.92),rgba(16,12,10,0.94))] p-2 shadow-[0_18px_40px_rgba(0,0,0,0.5)] md:flex"
            aria-label="أقسام لوحة المنظم"
          >
            {NAV.map((item) => {
              const isActive = item.active.includes(active);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold",
                    isActive
                      ? "bg-[linear-gradient(180deg,#f2d596,#c2924a)] text-[#1b130d] shadow-[0_6px_16px_rgba(0,0,0,0.4)]"
                      : "text-candlelight/75 hover:bg-warm-gold/10 hover:text-candlelight"
                  )}
                >
                  <Icon name={item.icon} className="h-5 w-5" />
                  <span className="font-display text-[10px] font-bold leading-tight">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </aside>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <main className="min-h-0 flex-1 overflow-y-auto px-0.5">{children}</main>
            {footer ? (
              <div className="shrink-0 rounded-2xl border border-warm-gold/25 bg-[linear-gradient(180deg,rgba(28,20,15,0.92),rgba(13,10,9,0.95))] px-3 py-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </CinematicBackground>
  );
}
