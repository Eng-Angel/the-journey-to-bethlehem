import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_AUDIO_SETTINGS,
  MEDIA_CONTROL_KEY,
  defaultMediaControl,
  loadMediaControl,
  reportMediaStatus,
  sendMediaCommand,
  sendSfxEvent,
  setCategoryVolume,
  setMuted,
  subscribeMediaControl,
  updateAudioSettings,
} from "@/lib/media/control";

describe("media control store", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("returns defaults when nothing is stored", () => {
    const state = loadMediaControl();
    expect(state.settings).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(state.command).toBeNull();
    expect(state.sfx).toBeNull();
    expect(state.status).toEqual({ sceneId: null, state: "idle" });
  });

  it("persists clamped audio settings", () => {
    const state = updateAudioSettings({ master: 2, music: -1, narration: 0.5 });
    expect(state.settings.master).toBe(1);
    expect(state.settings.music).toBe(0);
    expect(state.settings.narration).toBe(0.5);

    const stored = JSON.parse(
      window.localStorage.getItem(MEDIA_CONTROL_KEY) ?? "{}"
    );
    expect(stored.settings.narration).toBe(0.5);

    setCategoryVolume("ambience", 0.25);
    expect(loadMediaControl().settings.ambience).toBe(0.25);

    setMuted(true);
    expect(loadMediaControl().settings.muted).toBe(true);
  });

  it("increments command and SFX nonces and notifies subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeMediaControl(listener);

    const first = sendMediaCommand("play", "annunciation");
    const second = sendMediaCommand("skip");
    expect(first.command?.type).toBe("play");
    expect(first.command?.sceneId).toBe("annunciation");
    expect(second.command?.nonce).toBeGreaterThan(first.command?.nonce ?? 0);
    expect(loadMediaControl().command?.type).toBe("skip");

    const sfx1 = sendSfxEvent("correct_answer");
    const sfx2 = sendSfxEvent("wrong_answer");
    expect(sfx2.sfx?.nonce).toBeGreaterThan(sfx1.sfx?.nonce ?? 0);
    expect(loadMediaControl().sfx?.id).toBe("wrong_answer");

    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it("reports display playback status without changing settings", () => {
    reportMediaStatus({ sceneId: "challenge", state: "playing" });
    const state = loadMediaControl();
    expect(state.status).toEqual({ sceneId: "challenge", state: "playing" });
    expect(state.settings).toEqual(DEFAULT_AUDIO_SETTINGS);

    // Identical report is a no-op
    const listener = vi.fn();
    const unsubscribe = subscribeMediaControl(listener);
    reportMediaStatus({ sceneId: "challenge", state: "playing" });
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it("ignores malformed storage data", () => {
    window.localStorage.setItem(MEDIA_CONTROL_KEY, "not-json");
    expect(loadMediaControl()).toEqual(defaultMediaControl());
  });
});
