import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { locations } from "@/lib/tour-data";

// next.config.ts enables cacheComponents, so the route segment config exports
// `runtime` and `dynamic` are not supported. Node.js is required, and in
// development the async file-system read keeps GET at request time.
const assignmentsPath = path.join(
  process.cwd(),
  "content",
  "photo-locations.json",
);
const MAX_BODY_BYTES = 64 * 1024;

type StoredAssignments = Record<string, number | "skipped">;

function forbiddenResponse() {
  return Response.json(
    { error: "Bu uç nokta yalnızca geliştirme ortamında kullanılabilir." },
    {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

function isStoredAssignments(value: unknown): value is StoredAssignments {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  for (const assignment of Object.values(value)) {
    if (assignment === "skipped") {
      continue;
    }

    if (
      typeof assignment !== "number" ||
      !Number.isInteger(assignment) ||
      assignment < 0 ||
      assignment >= locations.length
    ) {
      return false;
    }
  }

  return true;
}

async function readAssignments(): Promise<StoredAssignments> {
  try {
    const raw = await readFile(assignmentsPath, "utf8");
    const parsed: unknown = JSON.parse(raw.replace(/^\uFEFF/, ""));
    if (!isStoredAssignments(parsed)) {
      throw new Error("Geçersiz atama dosyası");
    }
    return parsed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      await writeFile(assignmentsPath, "{}\n", "utf8");
      return {};
    }
    throw error;
  }
}

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return forbiddenResponse();
  }

  try {
    const assignments = await readAssignments();
    return Response.json(assignments, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "Atama dosyası okunamadı." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return forbiddenResponse();
  }

  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .includes("application/json")
  ) {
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

  let body: string;
  try {
    body = await request.text();
  } catch {
    return Response.json(
      { error: "İstek gövdesi okunamadı." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (body.length > MAX_BODY_BYTES) {
    return Response.json(
      { error: "İstek gövdesi çok büyük." },
      { status: 413, headers: { "Cache-Control": "no-store" } },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return Response.json(
      { error: "Geçersiz JSON." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isStoredAssignments(payload)) {
    return Response.json(
      {
        error: `Değerler 0–${locations.length - 1} arası tam sayı veya "skipped" olmalı.`,
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    await writeFile(
      assignmentsPath,
      `${JSON.stringify(payload, null, 2)}\n`,
      "utf8",
    );
    return Response.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Atama dosyası yazılamadı." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
