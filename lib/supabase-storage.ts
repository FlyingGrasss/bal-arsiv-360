import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { ALBUM_BUCKET } from "@/lib/album";

// Photo files only. Database queries go through Prisma (lib/prisma.ts).
let cachedClient: SupabaseClient | null = null;

export function isStorageConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

export function albumBucket() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("Supabase Storage is not configured");
  }
  cachedClient ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedClient.storage.from(ALBUM_BUCKET);
}

export function albumImageUrl(imagePath: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) {
    return null;
  }
  const encoded = imagePath
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${ALBUM_BUCKET}/${encoded}`;
}
