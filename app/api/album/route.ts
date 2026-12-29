import { connection, NextResponse } from "next/server";

import { catalogById } from "@/lib/archive-catalog";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  extensionForImageType,
  parsePhotoDetails,
  validateMemoryInput,
} from "@/lib/album";
import { isAlbumConfigured, listAlbumMemories } from "@/lib/album-store";
import { getPrisma } from "@/lib/prisma";
import { albumBucket } from "@/lib/supabase-storage";


export async function GET() {
  await connection();
  if (!isAlbumConfigured()) {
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
  if (!isAlbumConfigured()) {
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

  const photoIdValue = form.get("photoId");
  const requestedPhotoId = typeof photoIdValue === "string" ? photoIdValue.trim() : "";
  const catalogEntry = requestedPhotoId ? catalogById.get(requestedPhotoId) : null;
  const selectedPhotoId = catalogEntry?.id ?? null;

  const image = form.get("image");
  const uploadFile = image instanceof File && image.size > 0 ? image : null;
  const hasUpload = uploadFile !== null;
  if (selectedPhotoId && hasUpload) {
    return NextResponse.json(
      { error: "Mevcut bir fotoğraf seçin veya kendi fotoğrafınızı yükleyin; ikisini birden değil." },
      { status: 400 },
    );
  }
  if (!selectedPhotoId && !hasUpload) {
    return NextResponse.json(
      { error: "Albümden bir fotoğraf seçin veya kendi fotoğrafınızı yükleyin." },
      { status: 400 },
    );
  }

  let imagePath: string | null = null;
  let uploadedPath: string | null = null;

  if (uploadFile) {
    if (!ALLOWED_IMAGE_TYPES.includes(uploadFile.type)) {
      return NextResponse.json(
        { error: "Fotoğraf JPEG, PNG veya WebP olmalı." },
        { status: 400 },
      );
    }
    if (uploadFile.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Fotoğraf en fazla 4 MB olabilir." },
        { status: 400 },
      );
    }

    const path = `memories/${crypto.randomUUID()}.${extensionForImageType(uploadFile.type)}`;
    const { error: uploadError } = await albumBucket()
      .upload(path, Buffer.from(await uploadFile.arrayBuffer()), {
        contentType: uploadFile.type,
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

  // Archive photos already have catalogued details; only uploads carry their own.
  const details = uploadedPath
    ? parsePhotoDetails({
        photoPlace: form.get("photoPlace"),
        photoDate: form.get("photoDate"),
        photoDetails: form.get("photoDetails"),
      })
    : null;

  let id: string;
  try {
    const created = await getPrisma().albumMemory.create({
      data: {
        name: parsed.value.name,
        graduationYear: parsed.value.graduationYear,
        message: parsed.value.message,
        imagePath,
        photoId: selectedPhotoId,
        photoPlace: details?.photoPlace,
        photoDate: details?.photoDate,
        photoDetails: details?.photoDetails,
      },
      select: { id: true },
    });
    id = created.id;
  } catch {
    if (uploadedPath) {
      await albumBucket().remove([uploadedPath]);
    }
    return NextResponse.json(
      { error: "Anı kaydedilemedi. Tekrar deneyin." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, id, status: "pending" }, { status: 201 });
}
