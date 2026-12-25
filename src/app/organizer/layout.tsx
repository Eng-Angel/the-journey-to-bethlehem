"use client";

import { AudioManagerProvider } from "@/components/media/audio-manager";

export default function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AudioManagerProvider>{children}</AudioManagerProvider>;
}
