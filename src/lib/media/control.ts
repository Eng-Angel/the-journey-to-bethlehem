/**
 * Organizer → projector media control channel.
 *
 * The organizer tab and the `/display` tab are separate documents on the same
 * origin, already synchronized through localStorage (see 07/08 docs). This
 * module adds a dedicated, non-gameplay storage key so the organizer can
 * drive playback on the projector without touching game state or scoring.
 *
 * - `jtb:mediaControl` stores audio settings, the last playback command and
 *   the last one-shot SFX event.
 * - `storage` events notify other tabs; a same-window CustomEvent keeps the
 *   originating tab's React state in sync.
 * - Every write carries a monotonically increasing `nonce` so a tab never
 *   executes the same command or sound twice.
 */

import { useCallback, useEffect, useState } from "react";
import type { AudioCategory, SceneId } from "./manifest";

export const MEDIA_CONTROL_KEY = "jtb:mediaControl";
export const MEDIA_CONTROL_EVENT = "jtb:media-control";

export interface AudioSettings {
  master: number;
  music: number;
  narration: number;
  sfx: number;
  ambience: number;
  muted: boolean;
}

export type MediaCommandType =
  | "play"
  | "replay"
  | "skip"
  | "stop"
  | "pause"
  | "resume"
  | "replay-narration";

export interface MediaCommand {
  type: MediaCommandType;
  sceneId?: SceneId;
  nonce: number;
  at: number;
}

export interface SfxEvent {
  id: string;
  nonce: number;
  at: number;
}

export type MediaPlaybackState = "idle" | "playing" | "paused";

export interface MediaStatus {
  sceneId: SceneId | null;
  state: MediaPlaybackState;
}

export interface MediaControlState {
  command: MediaCommand | null;
  sfx: SfxEvent | null;
  settings: AudioSettings;
  status: MediaStatus;
  updatedAt: string;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  master: 0.8,
  music: 0.55,
  narration: 1,
  sfx: 0.8,
  ambience: 0.45,
  muted: false,
};

export function defaultMediaControl(): MediaControlState {
  return {
    command: null,
    sfx: null,
    settings: { ...DEFAULT_AUDIO_SETTINGS },
    status: { sceneId: null, state: "idle" },
    updatedAt: "",
  };
}

function clamp01(value: number, fallback: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

function sanitizeSettings(raw: unknown): AudioSettings {
  const input = (raw ?? {}) as Partial<AudioSettings>;
  return {
    master: clamp01(input.master as number, DEFAULT_AUDIO_SETTINGS.master),
    music: clamp01(input.music as number, DEFAULT_AUDIO_SETTINGS.music),
    narration: clamp01(
      input.narration as number,
      DEFAULT_AUDIO_SETTINGS.narration
    ),
    sfx: clamp01(input.sfx as number, DEFAULT_AUDIO_SETTINGS.sfx),
    ambience: clamp01(
      input.ambience as number,
      DEFAULT_AUDIO_SETTINGS.ambience
    ),
    muted: Boolean(input.muted),
  };
}

function sanitizeState(raw: unknown): MediaControlState {
  const base = defaultMediaControl();
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Partial<MediaControlState>;
  return {
    command: input.command ?? null,
    sfx: input.sfx ?? null,
    settings: sanitizeSettings(input.settings),
    status: {
      sceneId: input.status?.sceneId ?? null,
      state: input.status?.state ?? "idle",
    },
    updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : "",
  };
}

/** Read the persisted media control state (safe on the server). */
export function loadMediaControl(): MediaControlState {
  if (typeof window === "undefined") return defaultMediaControl();
  try {
    const raw = window.localStorage.getItem(MEDIA_CONTROL_KEY);
    if (!raw) return defaultMediaControl();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return defaultMediaControl();
  }
}

function persist(state: MediaControlState): MediaControlState {
  if (typeof window === "undefined") return state;
  try {
    window.localStorage.setItem(MEDIA_CONTROL_KEY, JSON.stringify(state));
  } catch {
    // localStorage unavailable — the in-tab CustomEvent still works
  }
  try {
    window.dispatchEvent(new CustomEvent(MEDIA_CONTROL_EVENT));
  } catch {
    // Non-browser environment
  }
  return state;
}

function nextNonce(previous?: number): number {
  const now = Date.now();
  return Math.max(now, (previous ?? 0) + 1);
}

/** Send a playback command to the display. */
export function sendMediaCommand(
  type: MediaCommandType,
  sceneId?: SceneId
): MediaControlState {
  const state = loadMediaControl();
  return persist({
    ...state,
    command: {
      type,
      sceneId,
      nonce: nextNonce(state.command?.nonce),
      at: Date.now(),
    },
    updatedAt: new Date().toISOString(),
  });
}

/** Trigger a one-shot sound effect on the display. */
export function sendSfxEvent(id: string): MediaControlState {
  if (!id) return loadMediaControl();
  const state = loadMediaControl();
  return persist({
    ...state,
    sfx: {
      id,
      nonce: nextNonce(state.sfx?.nonce),
      at: Date.now(),
    },
    updatedAt: new Date().toISOString(),
  });
}

/** Update one or more audio settings (applies live on every tab). */
export function updateAudioSettings(
  updates: Partial<AudioSettings>
): MediaControlState {
  const state = loadMediaControl();
  const merged = sanitizeSettings({ ...state.settings, ...updates });
  return persist({
    ...state,
    settings: merged,
    updatedAt: new Date().toISOString(),
  });
}

export function setCategoryVolume(
  category: AudioCategory,
  value: number
): MediaControlState {
  return updateAudioSettings({ [category]: value } as Partial<AudioSettings>);
}

export function setMuted(muted: boolean): MediaControlState {
  return updateAudioSettings({ muted });
}

/** Report what the display is currently playing (for organizer status UI). */
export function reportMediaStatus(status: MediaStatus): MediaControlState {
  const state = loadMediaControl();
  if (
    state.status.sceneId === status.sceneId &&
    state.status.state === status.state
  ) {
    return state;
  }
  return persist({
    ...state,
    status,
    updatedAt: new Date().toISOString(),
  });
}

/** Subscribe to media control updates from this tab or other tabs. */
export function subscribeMediaControl(
  listener: () => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === MEDIA_CONTROL_KEY) listener();
  };
  const onCustom = () => listener();
  window.addEventListener("storage", onStorage);
  window.addEventListener(MEDIA_CONTROL_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(MEDIA_CONTROL_EVENT, onCustom);
  };
}

/** Subscribe to audio settings changes only. */
export function subscribeAudioSettings(
  listener: (settings: AudioSettings) => void
): () => void {
  return subscribeMediaControl(() => listener(loadMediaControl().settings));
}

/**
 * React hook exposing persisted media control state and the organizer actions.
 */
export function useMediaControl() {
  const [state, setState] = useState<MediaControlState>(() =>
    defaultMediaControl()
  );

  useEffect(() => {
    const sync = () => setState(loadMediaControl());
    sync();
    return subscribeMediaControl(sync);
  }, []);

  const sendCommand = useCallback(
    (type: MediaCommandType, sceneId?: SceneId) => {
      sendMediaCommand(type, sceneId);
    },
    []
  );

  const sendSfx = useCallback((id: string) => {
    sendSfxEvent(id);
  }, []);

  const updateSettings = useCallback((updates: Partial<AudioSettings>) => {
    updateAudioSettings(updates);
  }, []);

  const toggleMute = useCallback(() => {
    const current = loadMediaControl().settings.muted;
    setMuted(!current);
  }, []);

  const setMute = useCallback((muted: boolean) => {
    setMuted(muted);
  }, []);

  return {
    command: state.command,
    sfx: state.sfx,
    settings: state.settings,
    status: state.status,
    sendCommand,
    sendSfx,
    updateSettings,
    toggleMute,
    setMute,
  };
}
