import generatedJson from "@/content/scenes.generated.json";
import metaJson from "@/content/scenes.json";

export type Locale = "tr" | "en";
export type Mode = "exhibit" | "portal" | "ai360";
export type Localized = Record<Locale, string>;

export type SceneMeta = {
  id: string;
  order: number;
  sourceFile: string;
  chapter: Localized;
  title: Localized;
  caption: Localized;
  dateLabel: Localized;
  dateCertainty: "unknown" | "decade" | "exact";
  credit: Localized;
};

export type GeneratedAsset = {
  width: number;
  height: number;
  aspect: number;
  image: string;
  preview: string;
  thumb: string;
  blurDataURL: string;
  ai360?: string;
  ai360Preview?: string;
  ai360Width?: number;
  ai360Height?: number;
  ai360Status?: "ready" | "pending" | "error";
  ai360SourceHfov?: number;
  ai360Prompt?: string;
  ai360Seed?: number;
  ai360Provider?: string;
  ai360GeneratedAt?: string;
};

export type Scene = SceneMeta & GeneratedAsset;

const metas = metaJson as SceneMeta[];
const generated = generatedJson as Record<string, GeneratedAsset>;

export const scenes: Scene[] = metas
  .map((meta) => {
    const asset = generated[meta.id];
    if (!asset) {
      throw new Error(`Missing generated assets for scene "${meta.id}"`);
    }
    return { ...meta, ...asset };
  })
  .sort((a, b) => a.order - b.order);

export const sceneById = new Map(scenes.map((scene) => [scene.id, scene]));

export function getScene(id: string | null | undefined): Scene {
  if (id) {
    const scene = sceneById.get(id);
    if (scene) return scene;
  }
  return scenes[0];
}

export function getSceneIndex(id: string): number {
  return scenes.findIndex((scene) => scene.id === id);
}

export const modes = [
  {
    id: "exhibit",
    label: { tr: "Sergi", en: "Exhibit" },
    short: { tr: "Düz", en: "Flat" },
  },
  {
    id: "portal",
    label: { tr: "Portal 360", en: "Portal 360" },
    short: { tr: "360", en: "360" },
  },
  {
    id: "ai360",
    label: { tr: "AI 360", en: "AI 360" },
    short: { tr: "AI", en: "AI" },
  },
] as const satisfies ReadonlyArray<{
  id: Mode;
  label: Localized;
  short: Localized;
}>;

export function isMode(value: string | null | undefined): value is Mode {
  return modes.some((mode) => mode.id === value);
}

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "tr" || value === "en";
}

export const DEFAULT_MODE: Mode = "exhibit";
export const DEFAULT_LOCALE: Locale = "tr";
