import React, { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AudioManagerProvider,
  useAudio,
} from "@/components/media/audio-manager";
import { SCENE_MEDIA } from "@/lib/media/manifest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

/** Minimal stand-in for HTMLAudioElement that records playback calls. */
class FakeAudio extends EventTarget {
  static instances: FakeAudio[] = [];
  src: string;
  preload = "";
  loop = false;
  volume = 1;
  currentTime = 0;
  paused = true;
  play = vi.fn(() => {
    this.paused = false;
    return Promise.resolve();
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
  load = vi.fn();

  constructor(src?: string) {
    super();
    this.src = src ?? "";
    FakeAudio.instances.push(this);
  }

  emitEnded() {
    this.paused = true;
    this.dispatchEvent(new Event("ended"));
  }
}

let api!: ReturnType<typeof useAudio>;
let container: HTMLDivElement | null = null;
let root: Root | null = null;

function Probe({
  onApi,
}: {
  onApi: (value: ReturnType<typeof useAudio>) => void;
}) {
  const value = useAudio();
  useEffect(() => {
    onApi(value);
  }, [value, onApi]);
  return null;
}

function mount() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root?.render(
      <AudioManagerProvider>
        <Probe
          onApi={(value) => {
            api = value;
          }}
        />
      </AudioManagerProvider>
    );
  });
}

function unmount() {
  if (root) {
    act(() => root?.unmount());
    root = null;
  }
  if (container) {
    container.remove();
    container = null;
  }
}

function initialize() {
  act(() => {
    window.dispatchEvent(new Event("pointerdown"));
  });
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function audiosFor(src?: string): FakeAudio[] {
  return FakeAudio.instances.filter((a) => a.src === src);
}

function fakeAudio(src?: string): FakeAudio {
  const found = audiosFor(src);
  if (!found.length) throw new Error(`No FakeAudio created for ${src}`);
  return found[found.length - 1];
}

describe("AudioManagerProvider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeAudio.instances = [];
    window.localStorage.clear();
    vi.stubGlobal("Audio", FakeAudio);
  });

  afterEach(() => {
    unmount();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("queues scene audio until the first user gesture (autoplay policy)", () => {
    mount();
    act(() => api.playSceneAudio("annunciation"));

    const scene = SCENE_MEDIA.annunciation;
    const srcs = FakeAudio.instances.map((a) => a.src).sort();
    expect(srcs).toEqual(
      [scene.music, scene.narration, scene.ambientSfx].sort()
    );
    FakeAudio.instances.forEach((a) => expect(a.play).not.toHaveBeenCalled());

    initialize();
    FakeAudio.instances.forEach((a) => expect(a.play).toHaveBeenCalledTimes(1));
  });

  it("ducks music under narration and restores it when narration ends", () => {
    mount();
    initialize();
    act(() => api.playSceneAudio("annunciation"));
    advance(1200);

    const scene = SCENE_MEDIA.annunciation;
    const music = fakeAudio(scene.music);
    const narration = fakeAudio(scene.narration);

    const normalMusicVolume = 0.8 * 0.55 * 0.9; // master * music * baseVolume
    expect(music.volume).toBeCloseTo(normalMusicVolume * 0.35, 3);
    expect(narration.volume).toBeCloseTo(0.8 * 1 * 1, 3);

    act(() => narration.emitEnded());
    expect(music.volume).toBeCloseTo(normalMusicVolume, 3);
  });

  it("prevents duplicate music/ambience and restarts narration on replay", () => {
    mount();
    initialize();
    act(() => api.playSceneAudio("annunciation"));
    advance(1200);

    const scene = SCENE_MEDIA.annunciation;
    expect(audiosFor(scene.music)).toHaveLength(1);
    expect(audiosFor(scene.ambientSfx)).toHaveLength(1);
    expect(audiosFor(scene.narration)).toHaveLength(1);

    // Playing the same scene again must not stack music/ambience.
    act(() => api.playSceneAudio("annunciation"));
    advance(300);
    expect(audiosFor(scene.music)).toHaveLength(1);
    expect(audiosFor(scene.ambientSfx)).toHaveLength(1);
    expect(audiosFor(scene.narration)).toHaveLength(2);
    expect(audiosFor(scene.narration)[0].pause).toHaveBeenCalled();

    // Replay narration starts a fresh narration without touching music.
    act(() => api.replayNarration());
    expect(audiosFor(scene.narration)).toHaveLength(3);
    expect(audiosFor(scene.music)).toHaveLength(1);
  });

  it("mutes/unmutes all live audio and updates volume smoothly", () => {
    mount();
    initialize();
    act(() => api.playSceneAudio("challenge"));
    advance(1200);

    const music = fakeAudio(SCENE_MEDIA.challenge.music);
    const normalVolume = 0.8 * 0.55 * 0.9;
    expect(music.volume).toBeCloseTo(normalVolume, 3);

    act(() => api.mute());
    expect(api.isMuted).toBe(true);
    expect(music.volume).toBe(0);

    act(() => api.unmute());
    expect(api.isMuted).toBe(false);
    expect(music.volume).toBeCloseTo(normalVolume, 3);

    act(() => api.setCategoryVolume("music", 0.25));
    expect(music.volume).toBeCloseTo(0.8 * 0.25 * 0.9, 3);
  });

  it("pauses all playback and resumes exactly what was playing", () => {
    mount();
    initialize();
    act(() => api.playSceneAudio("challenge"));
    advance(1200);
    const music = fakeAudio(SCENE_MEDIA.challenge.music);
    expect(music.play).toHaveBeenCalledTimes(1);

    act(() => api.pauseAll());
    expect(api.isPaused).toBe(true);
    expect(music.pause).toHaveBeenCalled();

    act(() => api.resumeAll());
    expect(api.isPaused).toBe(false);
    expect(music.play).toHaveBeenCalledTimes(2);
  });

  it("stops scene audio and clears current music", () => {
    mount();
    initialize();
    act(() => api.playSceneAudio("journey"));
    advance(1200);
    const scene = SCENE_MEDIA.journey;
    expect(api.currentMusicSrc).toBe(scene.music);

    act(() => api.stopSceneAudio(0));
    expect(api.currentMusicSrc).toBeNull();
    expect(api.activeSceneId).toBeNull();
    expect(fakeAudio(scene.music).pause).toHaveBeenCalled();
    expect(fakeAudio(scene.narration).pause).toHaveBeenCalled();
    expect(fakeAudio(scene.ambientSfx).pause).toHaveBeenCalled();
  });

  it("plays resolved SFX, ignores unknown ids, and avoids stacking the same SFX", () => {
    mount();
    initialize();

    act(() => api.playSfx("correct_answer"));
    expect(
      audiosFor("/media/audio/sfx/gameplay/sfx_correct_answer.mp3")
    ).toHaveLength(1);
    const correct = fakeAudio(
      "/media/audio/sfx/gameplay/sfx_correct_answer.mp3"
    );
    expect(correct.play).toHaveBeenCalledTimes(1);

    // Same cue while still playing is skipped.
    act(() => api.playSfx("correct_answer"));
    expect(
      audiosFor("/media/audio/sfx/gameplay/sfx_correct_answer.mp3")
    ).toHaveLength(1);

    // Explicit media paths work too.
    act(() =>
      api.playSfx("/media/audio/sfx/gameplay/sfx_wrong_answer_soft.mp3")
    );
    expect(
      audiosFor("/media/audio/sfx/gameplay/sfx_wrong_answer_soft.mp3")
    ).toHaveLength(1);

    // Unknown cue fails silently.
    const before = FakeAudio.instances.length;
    act(() => api.playSfx("not_a_real_sfx"));
    expect(FakeAudio.instances.length).toBe(before);
  });
});
