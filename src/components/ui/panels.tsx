import React from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icons";

export function CornerOrnaments({ tone = "gold" }: { tone?: "gold" | "dark" }) {
  const color = tone === "dark" ? "border-[#7a5a34]/60" : "border-warm-gold/60";
  return (
    <>
      <span className={cn("corner-ornament corner-tl", color)} aria-hidden="true" />
      <span className={cn("corner-ornament corner-tr", color)} aria-hidden="true" />
      <span className={cn("corner-ornament corner-bl", color)} aria-hidden="true" />
      <span className={cn("corner-ornament corner-br", color)} aria-hidden="true" />
    </>
  );
}

interface WoodPanelProps {
  children: React.ReactNode;
  className?: string;
  ornate?: boolean;
}

export function WoodPanel({ children, className, ornate = false }: WoodPanelProps) {
  return (
    <div className={cn("panel-wood relative", className)}>
      {ornate ? <CornerOrnaments /> : null}
      {children}
    </div>
  );
}

interface DarkPanelProps {
  children: React.ReactNode;
  className?: string;
}

export function DarkPanel({ children, className }: DarkPanelProps) {
  return <div className={cn("panel-dark relative", className)}>{children}</div>;
}

interface ParchmentPanelProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  deckle?: boolean;
}

export function ParchmentPanel({
  children,
  className,
  innerClassName,
  deckle = false,
}: ParchmentPanelProps) {
  return (
    <div className={cn("parchment-shadow relative", className)}>
      <div
        className={cn(
          "panel-parchment relative h-full w-full",
          deckle && "parchment-deckle"
        )}
      >
        <div className={cn("relative z-10 h-full w-full", innerClassName)}>
          {children}
        </div>
      </div>
    </div>
  );
}

interface GoldFrameProps {
  children: React.ReactNode;
  className?: string;
}

export function GoldFrame({ children, className }: GoldFrameProps) {
  return (
    <div className={cn("frame-gold", className)}>
      <div className="frame-inner relative h-full w-full">{children}</div>
    </div>
  );
}

interface PanelHeadingProps {
  icon?: IconName;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

export function PanelHeading({
  icon,
  title,
  subtitle,
  action,
  className,
}: PanelHeadingProps) {
  return (
    <div className={cn("flex items-center justify-between gap-3 mb-4", className)}>
      <div className="flex items-center gap-2.5 min-w-0">
        {icon ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-warm-gold/45 bg-midnight/50 text-warm-gold">
            <Icon name={icon} className="w-4 h-4" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold text-candlelight truncate">
            {title}
          </h3>
          {subtitle ? (
            <p className="text-xs text-candlelight/55 truncate">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon = "sparkles",
  title,
  hint,
}: {
  icon?: IconName;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-warm-gold/40 bg-midnight/50 text-warm-gold">
        <Icon name={icon} className="w-5 h-5" />
      </span>
      <p className="font-display font-bold text-candlelight">{title}</p>
      {hint ? <p className="text-sm text-candlelight/55 max-w-xs">{hint}</p> : null}
    </div>
  );
}
