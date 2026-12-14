import { NextResponse } from "next/server";

import {
  ALBUM_BUCKET,
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  extensionForImageType,
  validateMemoryInput,
} from "@/lib/album";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  listAlbumMemories,
} from "@/lib/supabase-admin";


export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ memories: [], configured: false });
  }
  try {
    const memories = await listAlbumMemories("approved");
    return NextResponse.json({ memories, configured: true });
  } catch {
    return NextResponse.json(
      { error: "Albüm şu anda yüklenemiyor." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Albüm deposu henüz yapılandırılmadı." },
      { status: 503 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Form okunamadı." }, { status: 400 });
  }

  // Honeypot: real users never fill this hidden field.
  if (typeof form.get("website") === "string" && form.get("website")) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (form.get("consent") !== "on") {
    return NextResponse.json(
      { error: "Yayın izni kutusunu işaretleyin." },
      { status: 400 },
    );
  }

  const parsed = validateMemoryInput({
    name: form.get("name"),
    graduationYear: form.get("graduationYear"),
    message: form.get("message"),
  });
  if (!parsed.value) {
    return NextResponse.json(
      { error: "Formda eksik veya hatalı alanlar var.", fields: parsed.errors },
      { status: 400 },
    );
  }

  const image = form.get("image");
  let imagePath: string | null = null;
  let uploadedPath: string | null = null;

  if (image instanceof File && image.size > 0) {
    if (!ALLOWED_IMAGE_TYPES.includes(image.type)) {
      return NextResponse.json(
        { error: "Fotoğraf JPEG, PNG veya WebP olmalı." },
        { status: 400 },
      );
    }
    if (image.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Fotoğraf en fazla 4 MB olabilir." },
        { status: 400 },
      );
    }

    const path = `memories/${crypto.randomUUID()}.${extensionForImageType(image.type)}`;
    const { error: uploadError } = await supabase.storage
      .from(ALBUM_BUCKET)
      .upload(path, Buffer.from(await image.arrayBuffer()), {
        contentType: image.type,
        upsert: false,
      });
    if (uploadError) {
      return NextResponse.json(
        { error: "Fotoğraf yüklenemedi. Tekrar deneyin." },
        { status: 500 },
      );
    }
    uploadedPath = path;
    imagePath = path;
  }

  const { data, error } = await supabase
    .from("album_memories")
    .insert({
      name: parsed.value.name,
      graduation_year: parsed.value.graduationYear,
      message: parsed.value.message,
      image_path: imagePath,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    if (uploadedPath) {
      await supabase.storage.from(ALBUM_BUCKET).remove([uploadedPath]);
    }
    return NextResponse.json(
      { error: "Anı kaydedilemedi. Tekrar deneyin." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, id: data.id, status: "pending" }, { status: 201 });
}
