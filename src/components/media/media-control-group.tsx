"use client";

import React, { useState } from "react";
import { useAudio } from "@/components/media/audio-manager";
import { useMediaControl } from "@/lib/media/control";
import {
  AppButton,
  DangerButton,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/buttons";
import { Icon, type IconName } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import {
  getSceneIdForStage,
  SCENE_LABELS,
  SCENE_ORDER,
  type AudioCategory,
  type SceneId,
} from "@/lib/media/manifest";

type VolumeKey = "master" | AudioCategory;

const VOLUME_SLIDERS: Array<{ key: VolumeKey; label: string; icon: IconName }> = [
  { key: "master", label: "الصوت الرئيسي", icon: "volume" },
  { key: "music", label: "الموسيقى", icon: "music" },
  { key: "narration", label: "التعليق الصوتي", icon: "book" },
  { key: "sfx", label: "المؤثرات الصوتية", icon: "sparkles" },
  { key: "ambience", label: "الأجواء", icon: "star" },
];

interface MediaControlGroupProps {
  /** "full" adds scene playback + video commands; "settings" is mixer only. */
  mode?: "full" | "settings";
  /** Current game stage, used to preselect its scene. */
  currentStageId?: string | null;
}

/**
 * Organizer media controls. Writes to the shared media control store so the
 * `/display` tab reacts live (play / replay / skip / pause / mute / volumes).
 */
export function MediaControlGroup({
  mode = "full",
  currentStageId,
}: MediaControlGroupProps) {
  const { playSfx } = useAudio();
  const { settings, status, sendCommand, updateSettings, toggleMute } =
    useMediaControl();

  const stageScene = getSceneIdForStage(currentStageId) ?? "opening";
  const [lastStageScene, setLastStageScene] = useState<SceneId>(stageScene);
  const [selectedScene, setSelectedScene] = useState<SceneId>(stageScene);

  // Follow the current stage unless the organizer picked another scene.
  if (lastStageScene !== stageScene) {
    setLastStageScene(stageScene);
    setSelectedScene(stageScene);
  }

  const click = (action: () => void) => {
    try {
      playSfx("button_click");
    } catch {
      // Button sound is optional
    }
    action();
  };

  const statusLabel = status.sceneId
    ? `${SCENE_LABELS[status.sceneId]} — ${
        status.state === "paused"
          ? "متوقف مؤقتًا"
          : status.state === "playing"
          ? "قيد التشغيل"
          : "متوقف"
      }`
    : "لا يوجد تشغيل حاليًا";

  return (
    <div className="space-y-4">
      {mode === "full" && (
        <>
          <div className="flex flex-wrap items-end gap-2.5">
            <div className="min-w-[190px] flex-1">
              <label
                htmlFor="media-scene-select"
                className="mb-1 block text-xs font-bold text-candlelight/60"
              >
                المشهد
              </label>
              <select
                id="media-scene-select"
                value={selectedScene}
                onChange={(e) => setSelectedScene(e.target.value as SceneId)}
                className="field-input"
              >
                {SCENE_ORDER.map((sceneId) => (
                  <option key={sceneId} value={sceneId}>
                    {SCENE_LABELS[sceneId]}
                  </option>
                ))}
              </select>
            </div>
            <PrimaryButton
              size="sm"
              icon="play"
              onClick={() => click(() => sendCommand("play", selectedScene))}
            >
              تشغيل المشهد
            </PrimaryButton>
            <SecondaryButton
              size="sm"
              icon="refresh"
              onClick={() => click(() => sendCommand("replay", selectedScene))}
            >
              إعادة التشغيل
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              icon="skip"
              onClick={() => click(() => sendCommand("skip"))}
            >
              تخطي المشهد
            </SecondaryButton>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SecondaryButton
              size="sm"
              icon="volume"
              onClick={() => click(() => sendCommand("replay-narration"))}
            >
              إعادة التعليق الصوتي
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              icon={status.state === "paused" ? "play" : "pause"}
              onClick={() =>
                click(() =>
                  sendCommand(status.state === "paused" ? "resume" : "pause")
                )
              }
            >
              {status.state === "paused" ? "استئناف الصوت" : "إيقاف الصوت مؤقتًا"}
            </SecondaryButton>
            <DangerButton
              size="sm"
              icon="volumeOff"
              onClick={() => click(() => sendCommand("stop"))}
            >
              إيقاف كل الصوت
            </DangerButton>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-warm-gold/25 bg-midnight/50 px-3 py-1.5 text-xs text-candlelight/75"
              aria-live="polite"
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  status.state === "playing"
                    ? "bg-pine-green"
                    : status.state === "paused"
                    ? "bg-warm-gold"
                    : "bg-muted-slate"
                )}
                aria-hidden="true"
              />
              حالة العرض: {statusLabel}
            </span>
          </div>
        </>
      )}

      {/* Mixer */}
      <div className="space-y-3 rounded-xl border border-warm-gold/15 bg-midnight/35 p-3.5">
        {VOLUME_SLIDERS.map(({ key, label, icon }) => (
          <div key={key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-sm text-candlelight/85">
              <Icon name={icon} className="h-4 w-4 text-warm-gold/80" />
              {label}
            </span>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings[key]}
                onChange={(e) =>
                  updateSettings({ [key]: Number(e.target.value) })
                }
                className="range-gold w-28 md:w-36"
                aria-label={label}
              />
              <span
                dir="ltr"
                className="w-10 text-left font-mono text-xs text-candlelight/60"
              >
                {Math.round(settings[key] * 100)}%
              </span>
            </div>
          </div>
        ))}
        <AppButton
          variant={settings.muted ? "danger" : "dark"}
          size="sm"
          icon={settings.muted ? "volume" : "volumeOff"}
          onClick={() => click(toggleMute)}
          className="w-full"
          aria-pressed={settings.muted}
        >
          {settings.muted ? "إلغاء كتم الصوت (Unmute)" : "كتم الصوت العام (Mute)"}
        </AppButton>
      </div>
    </div>
  );
}
