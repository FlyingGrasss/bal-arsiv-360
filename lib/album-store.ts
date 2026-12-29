import "server-only";

import type { AlbumMemory as AlbumMemoryRow } from "@/generated/prisma/client";
import type { AlbumMemory, AlbumStatus } from "@/lib/album";
import { catalogById } from "@/lib/archive-catalog";
import { getPrisma } from "@/lib/prisma";
import { albumImageUrl, isStorageConfigured } from "@/lib/supabase-storage";

export function isAlbumConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL) && isStorageConfigured();
}

export function mapAlbumRow(row: AlbumMemoryRow): AlbumMemory {
  return {
    id: row.id,
    name: row.name,
    graduationYear: row.graduationYear,
    message: row.message,
    imageUrl: row.imagePath
      ? albumImageUrl(row.imagePath)
      : row.photoId
        ? catalogById.get(row.photoId)?.image ?? null
        : null,
    photoId: row.photoId,
    photoPlace: row.photoPlace,
    photoDate: row.photoDate,
    photoDetails: row.photoDetails,
    status: row.status as AlbumStatus,
    createdAt: row.createdAt.toISOString(),
    approvedAt: row.approvedAt?.toISOString() ?? null,
  };
}

export async function listAlbumMemories(status?: AlbumStatus): Promise<AlbumMemory[]> {
  const rows = await getPrisma().albumMemory.findMany({
    where: { status },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapAlbumRow);
}
