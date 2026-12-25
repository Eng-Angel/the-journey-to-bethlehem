"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  getSceneMedia,
  resolveSfxSrc,
  type AudioCategory,
} from "@/lib/media/manifest";
import {
  DEFAULT_AUDIO_SETTINGS,
  loadMediaControl,
  setMuted as persistMuted,
  subscribeAudioSettings,
  updateAudioSettings,
  type AudioSettings,
} from "@/lib/media/control";

interface PlaySceneOptions {
  /** Restart the scene music even if it is already the current track. */
  restartMusic?: boolean;
  /** Fade time in ms used for music fade-in. */
  fadeMs?: number;
  /** Set to false to play only music + ambience (no voice-over). */
  narration?: boolean;
}

interface AudioManagerContextValue {
  /** Play scene media (narration + scene music + ambience). */
  playSceneAudio: (sceneId: string, options?: PlaySceneOptions) => void;
  /** Play only the scene music + ambience (no narration). */
  playSceneMusic: (sceneId: string) => void;
  /** Stop scene audio (music + narration + ambience). */
  stopSceneAudio: (fadeMs?: number) => void;
  /** Play a gameplay/ambient/transition sound effect by id or path. */
  playSfx: (sfxId: string) => void;
  /** Play background music (independent of scene). */
  playMusic: (src: string, options?: { loop?: boolean; volume?: number }) => void;
  /** Stop all audio immediately. */
  stopAll: () => void;
  /** Replay the current scene's narration from the start. */
  replayNarration: () => void;
  /** Pause all currently playing audio (resumable). */
  pauseAll: () => void;
  /** Resume audio paused by pauseAll. */
  resumeAll: () => void;
  /** Toggle mute across all categories. */
  toggleMute: () => void;
  /** Set master volume (0-1). */
  setMasterVolume: (v: number) => void;
  /** Set category volume (0-1). */
  setCategoryVolume: (category: AudioCategory, v: number) => void;
  /** Mute all audio. */
  mute: () => void;
  /** Unmute all audio. */
  unmute: () => void;
  isMuted: boolean;
  isPaused: boolean;
  /** Live audio settings (shared with the organizer controls). */
  volumes: AudioSettings;
  /** Current music track src (for crossfade decisions). */
  currentMusicSrc: string | null;
  /** Scene id whose audio is currently active. */
  activeSceneId: string | null;
  /** Whether audio has been initialized (user interaction occurred). */
  isInitialized: boolean;
  /** Mark audio as initialized after first user interaction. */
  markInitialized: () => void;
}

const AudioManagerContext =
  createContext<AudioManagerContextValue | null>(null);

const MAX_VOLUME = 1;
const MIN_VOLUME = 0;
const FADE_TICK_MS = 40;
const NARRATION_DUCK_FACTOR = 0.35;

function clamp(v: number): number {
  return Math.min(MAX_VOLUME, Math.max(MIN_VOLUME, v));
}

interface AudioEntry {
  key: string;
  src: string;
  category: AudioCategory;
  audio: HTMLAudioElement;
  /** Per-play volume multiplier (e.g. quieter ambience beds). */
  baseVolume: number;
  loop: boolean;
  /** Current fade multiplier 0..1. */
  fade: number;
  fadeTimer: ReturnType<typeof setInterval> | null;
  resumeAfterPause: boolean;
  onEnded?: () => void;
}

export function AudioManagerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<AudioSettings>({
    ...DEFAULT_AUDIO_SETTINGS,
  });
  const [isInitialized, setIsInitialized] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentMusicSrc, setCurrentMusicSrc] = useState<string | null>(null);
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);

  const settingsRef = useRef<AudioSettings>(settings);
  const initializedRef = useRef(false);
  const narratingRef = useRef(false);
  const pausedRef = useRef(false);
  const entriesRef = useRef<Map<string, AudioEntry>>(new Map());
  const pendingRef = useRef<Array<() => void>>([]);
  const currentMusicSrcRef = useRef<string | null>(null);
  const activeSceneRef = useRef<string | null>(null);

  /** Effective volume for an entry, accounting for mute, category, ducking. */
  const computeVolume = useCallback((entry: AudioEntry): number => {
    const s = settingsRef.current;
    if (s.muted) return 0;
    const categoryVolume = s[entry.category];
    const duck =
      entry.category === "music" && narratingRef.current
        ? NARRATION_DUCK_FACTOR
        : 1;
    return clamp(s.master * categoryVolume * entry.baseVolume * entry.fade * duck);
  }, []);

  const applyVolume = useCallback(
    (entry: AudioEntry) => {
      try {
        entry.audio.volume = computeVolume(entry);
      } catch {
        // Ignore volume errors on unsupported elements
      }
    },
    [computeVolume]
  );

  const applyAllVolumes = useCallback(() => {
    entriesRef.current.forEach((entry) => applyVolume(entry));
  }, [applyVolume]);

  const refreshNarrationDucking = useCallback(() => {
    let hasNarration = false;
    entriesRef.current.forEach((entry) => {
      if (entry.category === "narration") hasNarration = true;
    });
    if (narratingRef.current !== hasNarration) {
      narratingRef.current = hasNarration;
      applyAllVolumes();
    }
  }, [applyAllVolumes]);

  const fadeEntry = useCallback(
    (
      entry: AudioEntry,
      targetFade: number,
      durationMs: number,
      onDone?: () => void
    ) => {
      if (entry.fadeTimer) {
        clearInterval(entry.fadeTimer);
        entry.fadeTimer = null;
      }
      if (durationMs <= 0) {
        entry.fade = targetFade;
        applyVolume(entry);
        onDone?.();
        return;
      }
      const startFade = entry.fade;
      const startTime = Date.now();
      const tick = () => {
        const t = Math.min(1, (Date.now() - startTime) / durationMs);
        entry.fade = startFade + (targetFade - startFade) * t;
        applyVolume(entry);
        if (t >= 1) {
          if (entry.fadeTimer) clearInterval(entry.fadeTimer);
          entry.fadeTimer = null;
          onDone?.();
        }
      };
      entry.fadeTimer = setInterval(tick, FADE_TICK_MS);
      tick();
    },
    [applyVolume]
  );

  const retireEntry = useCallback(
    (entry: AudioEntry, fadeMs: number) => {
      const finish = () => {
        try {
          entry.audio.pause();
          entry.audio.currentTime = 0;
        } catch {
          // Ignore media reset errors
        }
      };
      if (fadeMs > 0) {
        fadeEntry(entry, 0, fadeMs, finish);
      } else {
        if (entry.fadeTimer) {
          clearInterval(entry.fadeTimer);
          entry.fadeTimer = null;
        }
        entry.fade = 0;
        finish();
      }
    },
    [fadeEntry]
  );

  const stopKey = useCallback(
    (key: string, fadeMs = 0) => {
      const entry = entriesRef.current.get(key);
      if (!entry) return;
      entriesRef.current.delete(key);
      retireEntry(entry, fadeMs);
    },
    [retireEntry]
  );

  const stopCategory = useCallback(
    (category: AudioCategory, fadeMs = 0) => {
      const keys: string[] = [];
      entriesRef.current.forEach((entry, key) => {
        if (entry.category === category) keys.push(key);
      });
      keys.forEach((key) => stopKey(key, fadeMs));
      if (category === "narration") refreshNarrationDucking();
    },
    [stopKey, refreshNarrationDucking]
  );

  const startEntry = useCallback(
    (entry: AudioEntry, fadeInMs: number) => {
      if (pausedRef.current) {
        entry.resumeAfterPause = true;
        entry.fade = fadeInMs > 0 ? 0 : 1;
        applyVolume(entry);
        return;
      }
      try {
        const playResult = entry.audio.play();
        if (playResult && typeof playResult.catch === "function") {
          playResult.catch(() => {
            // Autoplay may be blocked or the file unavailable — non-fatal.
          });
        }
      } catch {
        // Non-fatal playback failure
      }
      if (fadeInMs > 0) {
        entry.fade = 0;
        applyVolume(entry);
        fadeEntry(entry, 1, fadeInMs);
      } else {
        entry.fade = 1;
        applyVolume(entry);
      }
    },
    [applyVolume, fadeEntry]
  );

  const playEntry = useCallback(
    (
      key: string,
      src: string,
      category: AudioCategory,
      options: {
        loop?: boolean;
        baseVolume?: number;
        fadeInMs?: number;
        fadeOutMs?: number;
        dedupe?: boolean;
        onEnded?: () => void;
      } = {}
    ): AudioEntry | null => {
      if (!src) return null;

      const existing = entriesRef.current.get(key);
      if (existing && existing.src === src && options.dedupe !== false) {
        // Already playing this exact asset — never start a duplicate.
        if (existing.audio.paused && initializedRef.current && !pausedRef.current) {
          try {
            existing.audio.play().catch(() => {});
          } catch {
            // ignore
          }
        }
        return existing;
      }
      if (existing) {
        entriesRef.current.delete(key);
        retireEntry(existing, options.fadeOutMs ?? 150);
      }

      let audio: HTMLAudioElement;
      try {
        audio = new Audio(src);
      } catch {
        return null;
      }
      audio.preload = "auto";
      audio.loop = options.loop ?? false;

      const entry: AudioEntry = {
        key,
        src,
        category,
        audio,
        baseVolume: options.baseVolume ?? 1,
        loop: options.loop ?? false,
        fade: 0,
        fadeTimer: null,
        resumeAfterPause: false,
        onEnded: options.onEnded,
      };
      entriesRef.current.set(key, entry);

      const cleanup = () => {
        if (entriesRef.current.get(key) === entry) {
          entriesRef.current.delete(key);
        }
        if (category === "narration") refreshNarrationDucking();
        entry.onEnded?.();
      };
      audio.addEventListener("ended", cleanup);
      audio.addEventListener("error", cleanup);

      if (!initializedRef.current) {
        // Wait for the first user gesture instead of failing silently.
        pendingRef.current.push(() => {
          if (entriesRef.current.get(key) !== entry) return;
          startEntry(entry, options.fadeInMs ?? 0);
        });
      } else {
        startEntry(entry, options.fadeInMs ?? 0);
      }
      return entry;
    },
    [retireEntry, refreshNarrationDucking, startEntry]
  );

  const markInitialized = useCallback(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    setIsInitialized(true);
    const pending = pendingRef.current;
    pendingRef.current = [];
    pending.forEach((fn) => {
      try {
        fn();
      } catch {
        // Ignore individual queue failures
      }
    });
  }, []);

  const playSceneAudio = useCallback(
    (sceneId: string, options?: PlaySceneOptions) => {
      const scene = getSceneMedia(sceneId);
      const fadeMs = options?.fadeMs ?? 700;

      activeSceneRef.current = sceneId;
      setActiveSceneId(sceneId);

      const keepMusic =
        !options?.restartMusic &&
        !!scene.music &&
        currentMusicSrcRef.current === scene.music &&
        entriesRef.current.has("music");

      if (!keepMusic) {
        stopKey("music", 600);
        currentMusicSrcRef.current = null;
        setCurrentMusicSrc(null);
      }
      stopKey("narration", 120);
      refreshNarrationDucking();

      if (scene.music && !keepMusic) {
        currentMusicSrcRef.current = scene.music;
        setCurrentMusicSrc(scene.music);
        playEntry("music", scene.music, "music", {
          loop: scene.musicLoop ?? false,
          baseVolume: 0.9,
          fadeInMs: fadeMs,
          fadeOutMs: 600,
        });
      }

      // Keep the same ambience bed running across scene replays; only swap
      // it when the scene actually uses a different bed.
      const keepAmbience =
        !!scene.ambientSfx &&
        entriesRef.current.get("ambience")?.src === scene.ambientSfx;
      if (!keepAmbience) {
        stopKey("ambience", 350);
        if (scene.ambientSfx) {
          playEntry("ambience", scene.ambientSfx, "ambience", {
            loop: scene.ambientLoop ?? false,
            baseVolume: 0.35,
            fadeInMs: 900,
            fadeOutMs: 400,
          });
        }
      }

      if (options?.narration !== false && scene.narration) {
        playEntry("narration", scene.narration, "narration", {
          baseVolume: 1,
          fadeInMs: 120,
          fadeOutMs: 200,
          dedupe: false,
        });
        refreshNarrationDucking();
      }
      applyAllVolumes();
    },
    [
      playEntry,
      stopKey,
      refreshNarrationDucking,
      applyAllVolumes,
    ]
  );

  const playSceneMusic = useCallback(
    (sceneId: string) => {
      playSceneAudio(sceneId, { narration: false, fadeMs: 700 });
    },
    [playSceneAudio]
  );

  const stopSceneAudio = useCallback(
    (fadeMs = 300) => {
      stopKey("music", fadeMs);
      stopKey("narration", Math.min(fadeMs, 200));
      stopKey("ambience", fadeMs);
      currentMusicSrcRef.current = null;
      setCurrentMusicSrc(null);
      activeSceneRef.current = null;
      setActiveSceneId(null);
      refreshNarrationDucking();
    },
    [stopKey, refreshNarrationDucking]
  );

  const stopAll = useCallback(() => {
    pendingRef.current = [];
    const entries = Array.from(entriesRef.current.values());
    entriesRef.current.clear();
    entries.forEach((entry) => retireEntry(entry, 0));
    currentMusicSrcRef.current = null;
    setCurrentMusicSrc(null);
    activeSceneRef.current = null;
    setActiveSceneId(null);
    narratingRef.current = false;
    pausedRef.current = false;
    setIsPaused(false);
  }, [retireEntry]);

  const playSfx = useCallback(
    (sfxId: string) => {
      const src = resolveSfxSrc(sfxId);
      if (!src) return;
      const key = `sfx:${src}`;
      const existing = entriesRef.current.get(key);
      // Prevent the same effect from stacking on itself.
      if (existing && !existing.audio.paused) return;
      if (existing) {
        entriesRef.current.delete(key);
        retireEntry(existing, 0);
      }
      playEntry(key, src, "sfx", {
        baseVolume: 1,
        fadeInMs: 0,
        fadeOutMs: 0,
        dedupe: false,
      });
    },
    [playEntry, retireEntry]
  );

  const playMusic = useCallback(
    (src: string, options?: { loop?: boolean; volume?: number }) => {
      if (!src) return;
      const existing = entriesRef.current.get("music");
      if (existing && existing.src === src) return;
      stopKey("music", 400);
      currentMusicSrcRef.current = src;
      setCurrentMusicSrc(src);
      playEntry("music", src, "music", {
        loop: options?.loop ?? false,
        baseVolume: options?.volume ?? 0.9,
        fadeInMs: 400,
        fadeOutMs: 400,
      });
    },
    [stopKey, playEntry]
  );

  const replayNarration = useCallback(() => {
    const sceneId = activeSceneRef.current;
    if (!sceneId) return;
    const scene = getSceneMedia(sceneId);
    if (!scene.narration) return;
    stopCategory("narration", 80);
    playEntry("narration", scene.narration, "narration", {
      baseVolume: 1,
      fadeInMs: 100,
      fadeOutMs: 200,
      dedupe: false,
    });
    refreshNarrationDucking();
  }, [stopCategory, playEntry, refreshNarrationDucking]);

  const pauseAll = useCallback(() => {
    pausedRef.current = true;
    entriesRef.current.forEach((entry) => {
      if (!entry.audio.paused) {
        entry.resumeAfterPause = true;
        entry.audio.pause();
      }
    });
    setIsPaused(true);
  }, []);

  const resumeAll = useCallback(() => {
    pausedRef.current = false;
    entriesRef.current.forEach((entry) => {
      if (entry.resumeAfterPause) {
        entry.resumeAfterPause = false;
        try {
          entry.audio.play().catch(() => {});
        } catch {
          // ignore
        }
      }
    });
    setIsPaused(false);
  }, []);

  const mute = useCallback(() => {
    persistMuted(true);
  }, []);

  const unmute = useCallback(() => {
    persistMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    persistMuted(!loadMediaControl().settings.muted);
  }, []);

  const setMasterVolume = useCallback((v: number) => {
    if (typeof v !== "number" || Number.isNaN(v)) return;
    updateAudioSettings({ master: v });
  }, []);

  const setCategoryVolume = useCallback(
    (category: AudioCategory, v: number) => {
      if (typeof v !== "number" || Number.isNaN(v)) return;
      updateAudioSettings({ [category]: v } as Partial<AudioSettings>);
    },
    []
  );

  // Load persisted audio settings and stay in sync with the organizer controls.
  useEffect(() => {
    const sync = (next?: AudioSettings) => {
      const s = next ?? loadMediaControl().settings;
      settingsRef.current = s;
      setSettings(s);
      applyAllVolumes();
    };
    sync();
    return subscribeAudioSettings((s) => sync(s));
  }, [applyAllVolumes]);

  // Respect browser autoplay rules: wait for the first user gesture.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onGesture = () => markInitialized();
    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture);
    window.addEventListener("touchstart", onGesture, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      window.removeEventListener("touchstart", onGesture);
    };
  }, [markInitialized]);

  // Cleanup on unmount
  useEffect(() => {
    const entries = entriesRef.current;
    const pending = pendingRef.current;
    return () => {
      pending.length = 0;
      entries.forEach((entry) => {
        if (entry.fadeTimer) clearInterval(entry.fadeTimer);
        try {
          entry.audio.pause();
        } catch {
          // ignore
        }
      });
      entries.clear();
    };
  }, []);

  const value: AudioManagerContextValue = {
    playSceneAudio,
    playSceneMusic,
    stopSceneAudio,
    playSfx,
    playMusic,
    stopAll,
    replayNarration,
    pauseAll,
    resumeAll,
    toggleMute,
    setMasterVolume,
    setCategoryVolume,
    mute,
    unmute,
    isMuted: settings.muted,
    isPaused,
    volumes: settings,
    currentMusicSrc,
    activeSceneId,
    isInitialized,
    markInitialized,
  };

  return (
    <AudioManagerContext.Provider value={value}>
      {children}
    </AudioManagerContext.Provider>
  );
}

export function useAudio() {
  const ctx = useContext(AudioManagerContext);
  if (!ctx) {
    throw new Error("useAudio must be used within AudioManagerProvider");
  }
  return ctx;
}
