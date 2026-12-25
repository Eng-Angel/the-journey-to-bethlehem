import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALL_SFX,
  FALLBACK_POSTER,
  MUSIC_TRACKS,
  SCENE_MEDIA,
  SCENE_TRANSITION_VIDEO,
  STAGE_SCENE_MAP,
  TRANSITION_VIDEO,
  getSceneIdForStage,
  getSceneMedia,
  resolveSfxSrc,
  type SceneId,
} from "@/lib/media/manifest";
import { STAGES } from "@/content/stages/stages";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");

function existsInPublic(publicPath: string): boolean {
  return fs.existsSync(path.join(PUBLIC_DIR, publicPath.replace(/^\//, "")));
}

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else
      files.push(
        "/" + path.relative(PUBLIC_DIR, full).split(path.sep).join("/")
      );
  }
  return files;
}

function collectReferencedPaths(): Set<string> {
  const referenced = new Set<string>();
  const add = (p?: string) => {
    if (p) referenced.add(p);
  };
  Object.values(SCENE_MEDIA).forEach((scene) => {
    [
      scene.video,
      scene.poster,
      scene.narration,
      scene.music,
      scene.ambientSfx,
    ].forEach(add);
  });
  Object.values(ALL_SFX).forEach(add);
  Object.values(TRANSITION_VIDEO).forEach(add);
  Object.values(SCENE_TRANSITION_VIDEO).forEach(add);
  Object.values(MUSIC_TRACKS).forEach(add);
  add(FALLBACK_POSTER);
  return referenced;
}

/** Verify the container header so a truncated/placeholder file cannot pass. */
function hasValidSignature(publicPath: string): boolean {
  const file = path.join(PUBLIC_DIR, publicPath.replace(/^\//, ""));
  const buf = fs.readFileSync(file);
  if (buf.length === 0) return false;
  if (publicPath.endsWith(".mp4")) {
    return buf.length > 12 && buf.subarray(4, 8).toString("ascii") === "ftyp";
  }
  if (publicPath.endsWith(".webm")) {
    return (
      buf.length > 4 &&
      buf[0] === 0x1a &&
      buf[1] === 0x45 &&
      buf[2] === 0xdf &&
      buf[3] === 0xa3
    );
  }
  if (publicPath.endsWith(".jpg") || publicPath.endsWith(".jpeg")) {
    return buf[0] === 0xff && buf[1] === 0xd8;
  }
  if (publicPath.endsWith(".mp3")) {
    return (
      buf.subarray(0, 3).toString("ascii") === "ID3" ||
      (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
    );
  }
  return true;
}

describe("media manifest", () => {
  it("references only files that exist under public/", () => {
    const referenced = collectReferencedPaths();
    const missing = Array.from(referenced).filter((p) => !existsInPublic(p));
    expect(missing).toEqual([]);
    expect(referenced.size).toBeGreaterThan(50);
  });

  it("has no bundled asset left unreferenced in public/media", () => {
    const referenced = collectReferencedPaths();
    const mediaDir = path.join(PUBLIC_DIR, "media");
    const bundled = walk(mediaDir).filter((p) => !referenced.has(p));
    expect(bundled).toEqual([]);
  });

  it("every referenced video, audio track, poster and transition is a valid non-empty file", () => {
    const invalid = Array.from(collectReferencedPaths()).filter((p) => {
      if (!existsInPublic(p)) return true;
      const size = fs.statSync(
        path.join(PUBLIC_DIR, p.replace(/^\//, ""))
      ).size;
      return size === 0 || !hasValidSignature(p);
    });
    expect(invalid).toEqual([]);
  });

  it("uses all seven transition videos in scene mapping", () => {
    const used = new Set(Object.values(SCENE_TRANSITION_VIDEO));
    expect(used.size).toBe(7);
    Object.values(TRANSITION_VIDEO).forEach((p) => {
      expect(used.has(p), `transition ${p} is not mapped to a scene`).toBe(
        true
      );
    });
  });

  it("maps every game stage to a complete scene (video, narration, music)", () => {
    for (const stage of STAGES) {
      const sceneId = getSceneIdForStage(stage.id);
      expect(sceneId, `stage ${stage.id} has no scene mapping`).not.toBeNull();
      const scene = SCENE_MEDIA[sceneId as SceneId];
      expect(scene.video, `${sceneId} video`).toBeTruthy();
      expect(scene.poster, `${sceneId} poster`).toBeTruthy();
      expect(scene.narration, `${sceneId} narration`).toBeTruthy();
      expect(scene.music, `${sceneId} music`).toBeTruthy();
      // Stage definitions resolve their media from the same manifest.
      expect(stage.introVideo).toBe(scene.video);
      expect(stage.musicTrack).toBe(scene.music);
    }
    expect(Object.keys(STAGE_SCENE_MAP).sort()).toEqual(
      STAGES.map((s) => s.id).sort()
    );
  });

  it("captures every scene requested by the game flow", () => {
    const required: SceneId[] = [
      "opening",
      "annunciation",
      "journey",
      "no_room",
      "nativity",
      "shepherds",
      "wise_men",
      "finale",
      "challenge",
      "results",
      "loop",
    ];
    required.forEach((sceneId) => {
      expect(SCENE_MEDIA[sceneId], `missing scene ${sceneId}`).toBeDefined();
    });
  });

  it("resolves SFX ids and explicit paths safely", () => {
    expect(resolveSfxSrc("correct_answer")).toBe(
      "/media/audio/sfx/gameplay/sfx_correct_answer.mp3"
    );
    expect(
      resolveSfxSrc("/media/audio/sfx/gameplay/sfx_correct_answer.mp3")
    ).toBe("/media/audio/sfx/gameplay/sfx_correct_answer.mp3");
    expect(resolveSfxSrc("does_not_exist")).toBeNull();
    expect(resolveSfxSrc("")).toBeNull();
  });

  it("falls back to the opening scene for unknown scene ids", () => {
    expect(getSceneMedia("nope")).toEqual(SCENE_MEDIA.opening);
    expect(getSceneIdForStage("unknown-stage")).toBeNull();
    expect(getSceneIdForStage(null)).toBeNull();
  });
});
