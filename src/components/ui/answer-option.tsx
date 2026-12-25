import React from "react";
import { cn } from "@/lib/cn";

export type AnswerOptionState = "idle" | "selected" | "correct" | "wrong";

const LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];

export function optionLetter(index: number): string {
  return LETTERS[index] ?? String(index + 1);
}

interface AnswerOptionProps {
  letter: string;
  text: string;
  onClick?: () => void;
  disabled?: boolean;
  interactive?: boolean;
  state?: AnswerOptionState;
  className?: string;
}

const STATE_CLASS: Record<AnswerOptionState, string> = {
  idle:
    "border-warm-gold/45 bg-[linear-gradient(180deg,rgba(40,29,21,0.92),rgba(20,14,11,0.95))] text-candlelight",
  selected:
    "border-warm-gold bg-warm-gold/15 text-snow-white shadow-[0_0_22px_rgba(214,173,98,0.25)]",
  correct:
    "border-pine-green/80 bg-pine-green/30 text-snow-white shadow-[0_0_22px_rgba(60,138,108,0.3)]",
  wrong:
    "border-burgundy/80 bg-burgundy/30 text-snow-white shadow-[0_0_22px_rgba(160,60,80,0.3)]",
};

/** Dark-wood answer bar with a gold letter medallion. */
export function AnswerOption({
  letter,
  text,
  onClick,
  disabled = false,
  interactive = true,
  state = "idle",
  className,
}: AnswerOptionProps) {
  const clickable = interactive && !disabled;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group flex w-full items-center gap-3 rounded-full border-[1.5px] px-3 py-2.5 text-right shadow-[0_8px_18px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,225,170,0.08)] transition-all duration-200 md:px-4 md:py-3",
        clickable &&
          "hover:border-warm-gold hover:bg-warm-gold/10 hover:shadow-[0_10px_24px_rgba(0,0,0,0.45),0_0_18px_rgba(214,173,98,0.18)] active:translate-y-px",
        disabled && "opacity-55",
        STATE_CLASS[state],
        className
      )}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-warm-gold/60 bg-midnight/60 font-display text-sm font-bold text-warm-gold md:h-9 md:w-9 md:text-base">
        {letter}
      </span>
      <span className="font-display text-lg font-semibold leading-snug md:text-xl xl:text-2xl">
        {text}
      </span>
    </button>
  );
}
