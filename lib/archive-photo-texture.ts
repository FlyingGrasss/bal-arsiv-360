"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  LinearFilter,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from "three";

type EntryState = "loading" | "loaded" | "error";

type TextureEntry = {
  texture: Texture;
  state: EntryState;
  listeners: Set<() => void>;
};

const cache = new Map<string, TextureEntry>();
let textureLoader: TextureLoader | null = null;

function applyTextureSettings(texture: Texture): void {
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
}

function emit(entry: TextureEntry): void {
  for (const listener of entry.listeners) {
    listener();
  }
}

function getEntry(url: string): TextureEntry {
  const cached = cache.get(url);
  if (cached) return cached;

  textureLoader ??= new TextureLoader();
  let entry: TextureEntry | null = null;

  const texture = textureLoader.load(
    url,
    (loaded) => {
      if (!entry) return;
      applyTextureSettings(loaded);
      entry.state = "loaded";
      emit(entry);
    },
    undefined,
    () => {
      if (!entry) return;
      entry.state = "error";
      emit(entry);
      // Let a later mount retry instead of caching the failure forever.
      cache.delete(url);
    },
  );

  applyTextureSettings(texture);
  entry = { texture, state: "loading", listeners: new Set() };
  cache.set(url, entry);

  return entry;
}

function subscribe(url: string, onStoreChange: () => void): () => void {
  const entry = getEntry(url);
  entry.listeners.add(onStoreChange);

  return () => {
    entry.listeners.delete(onStoreChange);
  };
}

function getSnapshot(url: string): Texture | null {
  const entry = cache.get(url);
  return entry?.state === "loaded" ? entry.texture : null;
}

const getServerSnapshot = (): null => null;

/**
 * Loads archive preview textures once and shares them across every mounted
 * overlay. Only preview.webp should be passed here; display.webp belongs to
 * the modal.
 */
export function useArchiveTexture(url: string): Texture | null {
  const subscribeToUrl = useCallback(
    (onStoreChange: () => void) => subscribe(url, onStoreChange),
    [url],
  );
  const getTexture = useCallback(() => getSnapshot(url), [url]);

  return useSyncExternalStore(
    subscribeToUrl,
    getTexture,
    getServerSnapshot,
  );
}
