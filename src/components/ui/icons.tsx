import React from "react";

export type IconName =
  | "play"
  | "book"
  | "settings"
  | "exit"
  | "home"
  | "back"
  | "map"
  | "trophy"
  | "clock"
  | "users"
  | "star"
  | "sparkles"
  | "media"
  | "gamepad"
  | "list"
  | "bolt"
  | "shield"
  | "music"
  | "video"
  | "next"
  | "skip"
  | "refresh"
  | "check"
  | "x"
  | "plus"
  | "trash"
  | "edit"
  | "volume"
  | "volumeOff"
  | "pause"
  | "lock"
  | "flag"
  | "cross"
  | "crown"
  | "image";

interface IconProps {
  name: IconName;
  className?: string;
  title?: string;
}

/** Consistent stroke icon set (same weight/caps across the app). */
export function Icon({ name, className = "w-5 h-5", title }: IconProps) {
  const stroked = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      {content(name)}
    </svg>
  );
  return stroked;
}

function content(name: IconName) {
  switch (name) {
    case "play":
      return <path d="M7 4.5v15l12-7.5L7 4.5Z" fill="currentColor" stroke="none" />;
    case "book":
      return (
        <>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
          <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16h5.5a2.5 2.5 0 0 1 2.5 2.5v-16Z" />
        </>
      );
    case "settings":
      return (
        <>
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 2.8v2.4M12 18.8v2.4M4.6 7.2l2 1.2M17.4 15.6l2 1.2M4.6 16.8l2-1.2M17.4 8.4l2-1.2M2.8 12h2.4M18.8 12h2.4" />
        </>
      );
    case "exit":
      return (
        <>
          <path d="M10 4h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7" />
          <path d="M13 12H4" />
          <path d="m7 9-3 3 3 3" />
        </>
      );
    case "home":
      return (
        <>
          <path d="m3 11 9-8 9 8" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M10 20v-5h4v5" />
        </>
      );
    case "back":
      return (
        <>
          <path d="M19 12H5" />
          <path d="m13 6 6 6-6 6" />
        </>
      );
    case "next":
      return (
        <>
          <path d="M5 12h14" />
          <path d="m11 6-6 6 6 6" />
        </>
      );
    case "map":
      return (
        <>
          <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
          <path d="M9 3v15M15 6v15" />
        </>
      );
    case "trophy":
      return (
        <>
          <path d="M8 4h8v4a4 4 0 0 1-8 0V4Z" />
          <path d="M8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1" />
          <path d="M12 12v4M8 20h8M10 16h4v4h-4Z" />
        </>
      );
    case "clock":
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </>
      );
    case "users":
      return (
        <>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M2.8 20a6.2 6.2 0 0 1 12.4 0" />
          <path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 14.2A5.3 5.3 0 0 1 21.2 20" />
        </>
      );
    case "star":
      return (
        <path
          d="m12 2.8 2.8 6 6.6.8-4.9 4.6 1.3 6.5L12 17.5l-5.8 3.2 1.3-6.5L2.6 9.6l6.6-.8 2.8-6Z"
          fill="currentColor"
          stroke="none"
        />
      );
    case "sparkles":
      return (
        <>
          <path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" />
          <path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z" />
        </>
      );
    case "media":
      return (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m10 9 5 3-5 3V9Z" fill="currentColor" />
        </>
      );
    case "gamepad":
      return (
        <>
          <rect x="2.5" y="7" width="19" height="10.5" rx="4.5" />
          <path d="M7 10.5v3.5M5.2 12.2h3.6M15 11h.01M17.5 13.5h.01" />
        </>
      );
    case "list":
      return (
        <>
          <path d="M8 6h12M8 12h12M8 18h12" />
          <path d="M4 6h.01M4 12h.01M4 18h.01" />
        </>
      );
    case "bolt":
      return <path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8Z" />;
    case "shield":
      return (
        <>
          <path d="M12 3 4.5 5.8v5.7c0 4.4 3 7.6 7.5 9.5 4.5-1.9 7.5-5.1 7.5-9.5V5.8L12 3Z" />
          <path d="m9 12 2 2 4-4.2" />
        </>
      );
    case "music":
      return (
        <>
          <path d="M9 18V6l10-2v12" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
        </>
      );
    case "video":
      return (
        <>
          <rect x="2.5" y="6" width="13" height="12" rx="2.5" />
          <path d="m15.5 10 6-3v10l-6-3" />
        </>
      );
    case "skip":
      return (
        <>
          <path d="M5 5.5 13 12l-8 6.5v-13Z" fill="currentColor" stroke="none" />
          <path d="M18.5 5v14" />
        </>
      );
    case "refresh":
      return (
        <>
          <path d="M20 12a8 8 0 1 1-2.3-5.7" />
          <path d="M20 4v5h-5" />
        </>
      );
    case "check":
      return <path d="m5 12.5 4.5 4.5L19 7" />;
    case "x":
      return <path d="m6 6 12 12M18 6 6 18" />;
    case "plus":
      return <path d="M12 5v14M5 12h14" />;
    case "trash":
      return (
        <>
          <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" />
          <path d="M10 11v5M14 11v5" />
        </>
      );
    case "edit":
      return (
        <>
          <path d="M4 20h4l10.5-10.5-4-4L4 16v4Z" />
          <path d="m13.5 6.5 4 4" />
        </>
      );
    case "volume":
      return (
        <>
          <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5Z" />
          <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
        </>
      );
    case "volumeOff":
      return (
        <>
          <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5Z" />
          <path d="m16 9.5 5 5M21 9.5l-5 5" />
        </>
      );
    case "pause":
      return (
        <>
          <rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
          <rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
        </>
      );
    case "lock":
      return (
        <>
          <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
        </>
      );
    case "flag":
      return (
        <>
          <path d="M6 21V4" />
          <path d="M6 5h11l-2.2 4L17 13H6" />
        </>
      );
    case "cross":
      return <path d="M12 3v18M6.5 8.5h11" />;
    case "crown":
      return (
        <>
          <path d="M4 17 3 7l5 4 4-6 4 6 5-4-1 10H4Z" />
          <path d="M5.5 20h13" />
        </>
      );
    case "image":
      return (
        <>
          <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" />
        </>
      );
    default:
      return <circle cx="12" cy="12" r="8" />;
  }
}
