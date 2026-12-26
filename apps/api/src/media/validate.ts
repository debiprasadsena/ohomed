const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_BASE64_BYTES = 3_000_000;

export interface ValidatedImage {
  mimeType: string;
  base64: string;
}

export function parseAndValidateImageDataUrl(dataUrl: string): ValidatedImage | null {
  const match = dataUrl.match(/^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  const mimeType = match[1]!.toLowerCase();
  const base64 = match[2]!;
  if (!ALLOWED_IMAGE_MIME.has(mimeType)) return null;

  const approxBytes = Math.floor((base64.length * 3) / 4);
  if (approxBytes === 0 || approxBytes > MAX_BASE64_BYTES) return null;

  return { mimeType, base64 };
}
