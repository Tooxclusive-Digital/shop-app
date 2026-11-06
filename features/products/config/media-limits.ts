/**
 * What a product's gallery may hold, as the backend's product-media rules
 * (backend #190) and admin's photo-limits (#149): photos, plus one short
 * video that plays as the last slide and doesn't count as a photo.
 */

/** Products with options need several photos per colour, which the
 * variant and colour pickers choose from. */
export const MAX_VARIABLE_PHOTOS = 40;
export const MAX_SIMPLE_PHOTOS = 9;

export const maxProductPhotos = (productType?: string | null) =>
  productType === "variable" ? MAX_VARIABLE_PHOTOS : MAX_SIMPLE_PHOTOS;

export const VIDEO_TYPES = ["video/mp4", "video/webm"];
export const MAX_VIDEO_MB = 50;
export const MAX_VIDEO_SECONDS = 60;
/** Above this the clip still saves, with a note that it's heavy on data. */
export const HEAVY_VIDEO_MB = 20;

export const isVideoMime = (mimeType?: string | null) =>
  (mimeType ?? "").toLowerCase().startsWith("video/");

/** "0:24 · 12.3 MB", from whichever of the two is known. */
export function formatVideoMeta(seconds?: number | null, bytes?: number | null) {
  const parts: string[] = [];
  if (seconds != null && Number.isFinite(seconds) && seconds > 0) {
    const s = Math.round(seconds);
    parts.push(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
  }
  if (bytes) parts.push(`${(bytes / 1024 / 1024).toFixed(1)} MB`);
  return parts.join(" · ");
}
