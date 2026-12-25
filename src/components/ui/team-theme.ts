import type { IconName } from "./icons";

export interface TeamTheme {
  /** Main ribbon/icon gradient end. */
  base: string;
  /** Lighter gradient start. */
  light: string;
  /** Solid accent for dots. */
  dot: string;
  icon: IconName;
}

const THEMES: Record<string, TeamTheme> = {
  "bg-warm-gold": {
    base: "#B9853F",
    light: "#F0CD8A",
    dot: "#E3B96B",
    icon: "crown",
  },
  "bg-candlelight": {
    base: "#B99455",
    light: "#F5DFAE",
    dot: "#F4D9A0",
    icon: "star",
  },
  "bg-pine-green": {
    base: "#255746",
    light: "#4E8A72",
    dot: "#3E7A62",
    icon: "shield",
  },
  "bg-burgundy": {
    base: "#8A3646",
    light: "#C26877",
    dot: "#A84A5B",
    icon: "flag",
  },
  "bg-deep-blue": {
    base: "#28517A",
    light: "#5B86B3",
    dot: "#3E6C99",
    icon: "star",
  },
  "bg-muted-slate": {
    base: "#5D6E80",
    light: "#9CAAB8",
    dot: "#8394A5",
    icon: "shield",
  },
};

const FALLBACK: TeamTheme[] = [
  THEMES["bg-warm-gold"],
  THEMES["bg-burgundy"],
  THEMES["bg-pine-green"],
  THEMES["bg-candlelight"],
  THEMES["bg-deep-blue"],
  THEMES["bg-muted-slate"],
];

/** Resolve the session's stored team colour classes to a theme. */
export function getTeamTheme(color: string, index = 0): TeamTheme {
  const token = (color || "").split(" ")[0];
  return THEMES[token] ?? FALLBACK[index % FALLBACK.length];
}
