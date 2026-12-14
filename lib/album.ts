export const ALBUM_BUCKET = "album";
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_NAME_LENGTH = 80;
export const MAX_MESSAGE_LENGTH = 1800;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type AlbumStatus = "pending" | "approved" | "rejected";

export type AlbumMemory = {
  id: string;
  name: string;
  graduationYear: number | null;
  message: string;
  imageUrl: string | null;
  photoId: string | null;
  status: AlbumStatus;
  createdAt: string;
  approvedAt: string | null;
};

export type AlbumMemoryInput = {
  name: string;
  graduationYear: number | null;
  message: string;
};

export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.replace(/\r\n/g, "\n").trim().slice(0, maxLength);
}

export function parseGraduationYear(value: unknown): { value: number | null; error: string | null } {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) {
    return { value: null, error: null };
  }
  if (!/^\d{4}$/.test(text)) {
    return { value: null, error: "Mezuniyet yılı dört haneli olmalı." };
  }
  const year = Number(text);
  if (year < 1950 || year > new Date().getFullYear() + 1) {
    return { value: null, error: "Mezuniyet yılı 1950 ile bu yıl arasında olmalı." };
  }
  return { value: year, error: null };
}

export function validateMemoryInput(input: {
  name: unknown;
  graduationYear: unknown;
  message: unknown;
}): { value: AlbumMemoryInput | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const name = cleanText(input.name, MAX_NAME_LENGTH);
  const message = cleanText(input.message, MAX_MESSAGE_LENGTH);
  const year = parseGraduationYear(input.graduationYear);

  if (name.length < 2) {
    errors.name = "Adınızı yazın.";
  }
  if (message.length < 10) {
    errors.message = "Anınız en az 10 karakter olmalı.";
  }
  if (year.error) {
    errors.graduationYear = year.error;
  }

  if (Object.keys(errors).length > 0) {
    return { value: null, errors };
  }
  return { value: { name, graduationYear: year.value, message }, errors };
}

export function extensionForImageType(type: string): string {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}
