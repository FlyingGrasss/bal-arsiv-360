import { NextResponse } from "next/server";

import { isAlbumAdmin } from "@/lib/album-auth";
import { isSupabaseConfigured, listAlbumMemories } from "@/lib/supabase-admin";


export async function GET(request: Request) {
  if (!isAlbumAdmin(request)) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase yapılandırılmadı." }, { status: 503 });
  }
  try {
    const memories = await listAlbumMemories();
    return NextResponse.json({ memories });
  } catch {
    return NextResponse.json({ error: "Liste yüklenemedi." }, { status: 500 });
  }
}
