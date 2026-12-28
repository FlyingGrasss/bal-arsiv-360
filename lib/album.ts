export const ALBUM_BUCKET = "album";
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_NAME_LENGTH = 80;
export const MAX_MESSAGE_LENGTH = 1800;
export const MAX_PHOTO_PLACE_LENGTH = 120;
export const MAX_PHOTO_DATE_LENGTH = 60;
export const MAX_PHOTO_DETAILS_LENGTH = 500;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type AlbumStatus = "pending" | "approved" | "rejected";

export type AlbumMemory = {
  id: string;
  name: string;
  graduationYear: number | null;
  message: string;
  imageUrl: string | null;
  photoId: string | null;
  photoPlace: string | null;
  photoDate: string | null;
  photoDetails: string | null;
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

export type PhotoDetails = Pick<AlbumMemory, "photoPlace" | "photoDate" | "photoDetails">;

/** Optional facts about an uploaded photo. The date is free text because old photos rarely have an exact one. */
export function parsePhotoDetails(input: {
  photoPlace: unknown;
  photoDate: unknown;
  photoDetails: unknown;
}): PhotoDetails {
  return {
    photoPlace: cleanText(input.photoPlace, MAX_PHOTO_PLACE_LENGTH) || null,
    photoDate: cleanText(input.photoDate, MAX_PHOTO_DATE_LENGTH) || null,
    photoDetails: cleanText(input.photoDetails, MAX_PHOTO_DETAILS_LENGTH) || null,
  };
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
