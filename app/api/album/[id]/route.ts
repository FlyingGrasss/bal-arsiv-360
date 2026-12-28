import { NextResponse } from "next/server";

import { ALBUM_BUCKET, type AlbumStatus } from "@/lib/album";
import { isAlbumAdmin } from "@/lib/album-auth";
import { getSupabaseAdmin, mapAlbumRow } from "@/lib/supabase-admin";


type RouteContext = { params: Promise<{ id: string }> };

const ALLOWED_STATUSES: AlbumStatus[] = ["pending", "approved", "rejected"];

export async function PATCH(request: Request, context: RouteContext) {
  if (!isAlbumAdmin(request)) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase yapılandırılmadı." }, { status: 503 });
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

  const { data, error } = await supabase
    .from("album_memories")
    .update({
      status,
      approved_at: status === "approved" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select("id,name,graduation_year,message,image_path,photo_id,photo_place,photo_date,photo_details,status,created_at,approved_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Kayıt güncellenemedi." }, { status: 404 });
  }
  return NextResponse.json({ memory: mapAlbumRow(data) });
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isAlbumAdmin(request)) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase yapılandırılmadı." }, { status: 503 });
  }

  const { id } = await context.params;
  const { data: existing } = await supabase
    .from("album_memories")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("album_memories").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: "Kayıt silinemedi." }, { status: 500 });
  }
  if (existing?.image_path) {
    await supabase.storage.from(ALBUM_BUCKET).remove([existing.image_path]);
  }
  return NextResponse.json({ ok: true });
}
