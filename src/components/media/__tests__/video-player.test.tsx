import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { VideoPlayer } from "@/components/media/video-player";
import { TransitionOverlay } from "@/components/media/transition-overlay";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function renderElement(element: React.ReactElement): HTMLDivElement {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root?.render(element);
  });
  return container;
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

function getButton(label: string): HTMLButtonElement {
  if (!container) throw new Error("Not rendered");
  const button = container.querySelector(
    `button[aria-label="${label}"]`
  ) as HTMLButtonElement | null;
  if (!button) throw new Error(`Button not found: ${label}`);
  return button;
}

function getVideo(): HTMLVideoElement {
  if (!container) throw new Error("Not rendered");
  const video = container.querySelector("video");
  if (!video) throw new Error("Video not found");
  return video;
}

function dispatchMediaEvent(
  target: EventTarget,
  type: string
) {
  act(() => {
    target.dispatchEvent(new Event(type, { bubbles: true }));
  });
}

function clickButton(label: string) {
  act(() => {
    getButton(label).click();
  });
}

beforeAll(() => {
  Object.defineProperty(window.HTMLMediaElement.prototype, "play", {
    configurable: true,
    value: vi.fn().mockResolvedValue(undefined),
  });
  Object.defineProperty(window.HTMLMediaElement.prototype, "pause", {
    configurable: true,
    value: vi.fn(),
  });
});

afterEach(unmount);

describe("VideoPlayer", () => {
  it("shows a loading indicator and hides it once the video is ready", () => {
    const view = renderElement(
      <VideoPlayer
        src="/media/video/scenes/journey.mp4"
        poster="/media/images/posters/v03_journey.jpg"
        playing
      />
    );
    expect(view.textContent).toContain("جاري تحميل المشهد...");

    dispatchMediaEvent(getVideo(), "loadeddata");
    expect(view.textContent).not.toContain("جاري تحميل المشهد...");
  });

  it("falls back gracefully on error and lets the game continue", () => {
    const onSkip = vi.fn();
    const onError = vi.fn();
    const view = renderElement(
      <VideoPlayer
        src="/media/video/scenes/missing.mp4"
        playing
        onSkip={onSkip}
        onError={onError}
      />
    );

    dispatchMediaEvent(getVideo(), "error");
    expect(onError).toHaveBeenCalledTimes(1);
    expect(view.textContent).toContain("تعذر تشغيل هذا المشهد");

    clickButton("متابعة بدون فيديو");
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it("offers replay and continue when the scene ends", () => {
    const onEnded = vi.fn();
    const onReplay = vi.fn();
    const onSkip = vi.fn();
    const view = renderElement(
      <VideoPlayer
        src="/media/video/scenes/annunciation.mp4"
        playing
        onEnded={onEnded}
        onReplay={onReplay}
        onSkip={onSkip}
      />
    );

    dispatchMediaEvent(getVideo(), "loadeddata");
    dispatchMediaEvent(getVideo(), "ended");

    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(view.textContent).toContain("انتهى المشهد");

    clickButton("إعادة التشغيل");
    expect(onReplay).toHaveBeenCalledTimes(1);

    // After replay the video element is ready again; end it to reach continue.
    dispatchMediaEvent(getVideo(), "loadeddata");
    dispatchMediaEvent(getVideo(), "ended");
    clickButton("متابعة للمرحلة التالية");
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it("removes a broken transition overlay without blocking interaction", () => {
    const view = renderElement(
      <TransitionOverlay src="/media/video/transitions/star_glint.webm" />
    );
    expect(view.querySelector("video")).not.toBeNull();
    dispatchMediaEvent(getVideo(), "error");
    expect(view.querySelector("video")).toBeNull();
  });
});
