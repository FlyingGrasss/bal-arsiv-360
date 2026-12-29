import { NextResponse } from "next/server";

import type { AlbumStatus } from "@/lib/album";
import { isAlbumAdmin } from "@/lib/album-auth";
import { isAlbumConfigured, mapAlbumRow } from "@/lib/album-store";
import { getPrisma } from "@/lib/prisma";
import { albumBucket } from "@/lib/supabase-storage";


type RouteContext = { params: Promise<{ id: string }> };

const ALLOWED_STATUSES: AlbumStatus[] = ["pending", "approved", "rejected"];

export async function PATCH(request: Request, context: RouteContext) {
  if (!isAlbumAdmin(request)) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  if (!isAlbumConfigured()) {
    return NextResponse.json({ error: "Albüm deposu yapılandırılmadı." }, { status: 503 });
  }

  const { id } = await context.params;
  let body: { status?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }
  if (!body.status || !ALLOWED_STATUSES.includes(body.status as AlbumStatus)) {
    return NextResponse.json({ error: "Geçersiz durum." }, { status: 400 });
  }
  const status = body.status as AlbumStatus;

  try {
    const row = await getPrisma().albumMemory.update({
      where: { id },
      data: { status, approvedAt: status === "approved" ? new Date() : null },
    });
    return NextResponse.json({ memory: mapAlbumRow(row) });
  } catch {
    return NextResponse.json({ error: "Kayıt güncellenemedi." }, { status: 404 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isAlbumAdmin(request)) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  if (!isAlbumConfigured()) {
    return NextResponse.json({ error: "Albüm deposu yapılandırılmadı." }, { status: 503 });
  }

  const { id } = await context.params;
  let imagePath: string | null | undefined;
  try {
    const prisma = getPrisma();
    const existing = await prisma.albumMemory.findUnique({ where: { id }, select: { imagePath: true } });
    await prisma.albumMemory.deleteMany({ where: { id } });
    imagePath = existing?.imagePath;
  } catch {
    return NextResponse.json({ error: "Kayıt silinemedi." }, { status: 500 });
  }
  if (imagePath) {
    await albumBucket().remove([imagePath]);
  }
  return NextResponse.json({ ok: true });
}
