import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { catalogById } from "@/lib/archive-catalog";
import {
  ALBUM_BUCKET,
  type AlbumMemory,
  type AlbumStatus,
} from "@/lib/album";

type AlbumMemoryRow = {
  id: string;
  name: string;
  graduation_year: number | null;
  message: string;
  image_path: string | null;
  photo_id: string | null;
  photo_place: string | null;
  photo_date: string | null;
  photo_details: string | null;
  status: AlbumStatus;
  created_at: string;
  approved_at: string | null;
};

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY),
  );
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

export function albumImageUrl(imagePath: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!imagePath || !base) {
    return null;
  }
  const encoded = imagePath
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${ALBUM_BUCKET}/${encoded}`;
}

export function mapAlbumRow(row: AlbumMemoryRow): AlbumMemory {
  return {
    id: row.id,
    name: row.name,
    graduationYear: row.graduation_year,
    message: row.message,
    imageUrl: row.image_path ? albumImageUrl(row.image_path) : row.photo_id ? catalogById.get(row.photo_id)?.image ?? null : null,
    photoId: row.photo_id,
    photoPlace: row.photo_place,
    photoDate: row.photo_date,
    photoDetails: row.photo_details,
    status: row.status,
    createdAt: row.created_at,
    approvedAt: row.approved_at,
  };
}

export async function listAlbumMemories(status?: AlbumStatus): Promise<AlbumMemory[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return [];
  }
  let query = supabase
    .from("album_memories")
    .select("id,name,graduation_year,message,image_path,photo_id,photo_place,photo_date,photo_details,status,created_at,approved_at")
    .order("created_at", { ascending: false });
  if (status) {
    query = query.eq("status", status);
  }
  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return ((data ?? []) as AlbumMemoryRow[]).map(mapAlbumRow);
}
