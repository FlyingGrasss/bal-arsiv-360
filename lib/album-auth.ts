import { timingSafeEqual } from "node:crypto";

export function isAlbumAdmin(request: Request): boolean {
  const expected = process.env.ALBUM_ADMIN_KEY;
  const provided = request.headers.get("x-album-key");
  if (!expected || !provided) {
    return false;
  }
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, providedBuffer);
}
