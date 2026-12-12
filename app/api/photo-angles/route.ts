import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const anglesPath = path.join(process.cwd(), "content", "photo-angles.json");
const MAX_BODY_BYTES = 128 * 1024;

type StoredAngles = Record<
  string,
  {
    location: number;
    yaw: number;
    pitch: number;
    span: number;
    source: "manual" | "auto";
  }
>;

function forbidden() {
  return Response.json(
    { error: "Bu uç nokta yalnızca geliştirme ortamında kullanılabilir." },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}

function isStoredAngles(value: unknown): value is StoredAngles {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  for (const angle of Object.values(value)) {
    if (typeof angle !== "object" || angle === null) return false;
    const record = angle as Record<string, unknown>;
    if (
      !Number.isInteger(record.location) ||
      (record.location as number) < 0 ||
      (record.location as number) > 43 ||
      typeof record.yaw !== "number" ||
      record.yaw < 0 ||
      record.yaw > 360 ||
      typeof record.pitch !== "number" ||
      record.pitch < -90 ||
      record.pitch > 90 ||
      typeof record.span !== "number" ||
      record.span < 10 ||
      record.span > 180 ||
      (record.source !== "manual" && record.source !== "auto")
    ) {
      return false;
    }
  }

  return true;
}

export async function GET() {
  if (process.env.NODE_ENV !== "development") return forbidden();

  try {
    const raw = await readFile(anglesPath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredAngles(parsed)) {
      throw new Error("Geçersiz açı dosyası");
    }
    return Response.json(parsed, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "Açı dosyası okunamadı." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return forbidden();

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json(
      { error: "Content-Type application/json olmalı." },
      { status: 415, headers: { "Cache-Control": "no-store" } },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return Response.json(
      { error: "İstek gövdesi çok büyük." },
      { status: 413, headers: { "Cache-Control": "no-store" } },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(await request.text());
  } catch {
    return Response.json(
      { error: "Geçersiz JSON." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isStoredAngles(payload)) {
    return Response.json(
      { error: "Açı kayıtları geçersiz." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    await writeFile(
      anglesPath,
      `${JSON.stringify(payload, null, 2)}\n`,
      "utf8",
    );
    return Response.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Açı dosyası yazılamadı." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
