import { NextResponse } from "next/server";

import { isAlbumAdmin } from "@/lib/album-auth";
import { isAlbumConfigured, listAlbumMemories } from "@/lib/album-store";


export async function GET(request: Request) {
  if (!isAlbumAdmin(request)) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }
  if (!isAlbumConfigured()) {
    return NextResponse.json({ error: "Albüm deposu yapılandırılmadı." }, { status: 503 });
  }
  try {
    const memories = await listAlbumMemories();
    return NextResponse.json({ memories });
  } catch {
    return NextResponse.json({ error: "Liste yüklenemedi." }, { status: 500 });
  }
}
